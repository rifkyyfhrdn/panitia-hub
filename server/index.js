import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initDatabase, logActivity, UPLOADS_DIR } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

initDatabase();

const app = express();
app.use(express.json({ limit: '5mb' }));

// SSE clients for real-time sync across all users
const sseClients = new Set();

function broadcastChange(entity = 'all') {
  const payload = JSON.stringify({ type: 'data_changed', entity, timestamp: Date.now() });
  for (const res of sseClients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeBase = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}-${safeBase}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
});

const STATUS_PROGRESS = {
  belum: 0,
  proses: 50,
  review: 80,
  selesai: 100,
};

function sanitizeActor(actor) {
  return (typeof actor === 'string' && actor.trim()) ? actor.trim().slice(0, 60) : 'Tim Panitia';
}

function normalizeExternalUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Protokol URL harus http:// atau https://');
    }
    return parsed.href;
  } catch {
    throw new Error('Format tautan (URL) tidak valid.');
  }
}

function getAllState() {
  const event = db.prepare('SELECT * FROM event_meta WHERE id = 1').get();
  const divisions = db.prepare(`
    SELECT d.*,
      (SELECT m.name FROM members m WHERE m.id = d.coordinator_id) AS coordinator_name
    FROM divisions d
    ORDER BY d.id ASC
  `).all();

  const members = db.prepare(`
    SELECT m.*, d.name AS division_name, d.code AS division_code, d.color AS division_color
    FROM members m
    LEFT JOIN divisions d ON d.id = m.division_id
    ORDER BY m.is_coordinator DESC, m.name ASC
  `).all();

  const tasks = db.prepare(`
    SELECT t.*,
      d.name AS division_name, d.code AS division_code, d.color AS division_color,
      m.name AS pic_name
    FROM tasks t
    LEFT JOIN divisions d ON d.id = t.division_id
    LEFT JOIN members m ON m.id = t.pic_id
    ORDER BY t.deadline ASC, t.id DESC
  `).all();

  const documents = db.prepare(`
    SELECT doc.*, d.name AS division_name, d.code AS division_code
    FROM documents doc
    LEFT JOIN divisions d ON d.id = doc.division_id
    ORDER BY doc.created_at DESC, doc.id DESC
  `).all();

  const activities = db.prepare(
    'SELECT * FROM activities ORDER BY created_at DESC, id DESC LIMIT 40'
  ).all();

  // Compute progress statistics automatically
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'selesai').length;
  const inProgressTasks = tasks.filter(t => t.status === 'proses').length;
  const reviewTasks = tasks.filter(t => t.status === 'review').length;
  const todoTasks = tasks.filter(t => t.status === 'belum').length;
  const overallProgress = totalTasks > 0
    ? Math.round(tasks.reduce((sum, t) => sum + Number(t.progress ?? STATUS_PROGRESS[t.status] ?? 0), 0) / totalTasks)
    : 0;

  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueTasks = tasks.filter(t => t.status !== 'selesai' && t.deadline < todayStr).length;

  const divisionProgress = divisions.map(div => {
    const divTasks = tasks.filter(t => t.division_id === div.id);
    const divMembers = members.filter(m => m.division_id === div.id);
    const count = divTasks.length;
    const done = divTasks.filter(t => t.status === 'selesai').length;
    const progress = count > 0
      ? Math.round(divTasks.reduce((sum, t) => sum + Number(t.progress ?? 0), 0) / count)
      : 0;
    return {
      ...div,
      task_count: count,
      done_count: done,
      in_progress_count: divTasks.filter(t => t.status === 'proses').length,
      review_count: divTasks.filter(t => t.status === 'review').length,
      todo_count: divTasks.filter(t => t.status === 'belum').length,
      member_count: divMembers.length,
      progress,
    };
  });

  return {
    event,
    divisions: divisionProgress,
    members,
    tasks,
    documents,
    activities,
    stats: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      reviewTasks,
      todoTasks,
      overdueTasks,
      overallProgress,
      totalMembers: members.length,
      maxUsers: event?.max_users || 30,
      totalDivisions: divisions.length,
      totalDocuments: documents.length,
    },
  };
}

// SSE Endpoint
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Bootstrap full synchronized state
app.get('/api/bootstrap', (_req, res) => {
  try {
    res.json(getAllState());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Event Metadata
app.put('/api/event', (req, res) => {
  try {
    const { name, tagline, date_label, venue, target_date, description, actor } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nama acara wajib diisi.' });
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE event_meta
      SET name = ?, tagline = ?, date_label = ?, venue = ?, target_date = ?, description = ?, updated_at = ?
      WHERE id = 1
    `).run(
      name.trim(),
      (tagline || '').trim(),
      (date_label || '').trim(),
      (venue || '').trim(),
      target_date || '2027-02-14',
      (description || '').trim(),
      now
    );
    logActivity('ubah', 'acara', `Memperbarui informasi acara "${name.trim()}"`, sanitizeActor(actor));
    broadcastChange('event');
    res.json(getAllState());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DIVISIONS ---
app.post('/api/divisions', (req, res) => {
  try {
    const { name, code, description, color, actor } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nama divisi wajib diisi.' });
    const divCode = (code || name.trim().slice(0, 3)).toUpperCase().slice(0, 5);
    const now = new Date().toISOString();
    const info = db.prepare(
      'INSERT INTO divisions (name, code, description, color, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(name.trim(), divCode, (description || '').trim(), color || '#246B55', now);

    logActivity('tambah', 'divisi', `Menambahkan divisi baru "${name.trim()}"`, sanitizeActor(actor));
    broadcastChange('divisions');
    res.status(201).json({ id: Number(info.lastInsertRowid), state: getAllState() });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Nama divisi sudah ada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/divisions/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, code, description, color, coordinator_id, actor } = req.body;
    const existing = db.prepare('SELECT * FROM divisions WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Divisi tidak ditemukan.' });

    const updatedName = (name ?? existing.name).trim();
    const updatedCode = (code ?? existing.code).toUpperCase().slice(0, 5);
    const coordId = coordinator_id === undefined ? existing.coordinator_id : (coordinator_id ? Number(coordinator_id) : null);

    db.prepare(`
      UPDATE divisions SET name = ?, code = ?, description = ?, color = ?, coordinator_id = ?
      WHERE id = ?
    `).run(updatedName, updatedCode, (description ?? existing.description).trim(), color || existing.color, coordId, id);

    // Sync is_coordinator flags inside this division if coordinator_id provided
    if (coordinator_id !== undefined) {
      db.prepare('UPDATE members SET is_coordinator = 0 WHERE division_id = ?').run(id);
      if (coordId) {
        db.prepare('UPDATE members SET is_coordinator = 1, role = CASE WHEN role = "Staf" THEN "Koordinator" ELSE role END WHERE id = ? AND division_id = ?').run(coordId, id);
      }
    }

    logActivity('ubah', 'divisi', `Memperbarui divisi "${updatedName}"`, sanitizeActor(actor));
    broadcastChange('divisions');
    res.json({ state: getAllState() });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Nama divisi sudah digunakan.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/divisions/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM divisions WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Divisi tidak ditemukan.' });
    db.prepare('DELETE FROM divisions WHERE id = ?').run(id);
    logActivity('hapus', 'divisi', `Menghapus divisi "${existing.name}"`, sanitizeActor(req.query.actor));
    broadcastChange('divisions');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- MEMBERS ---
app.post('/api/members', (req, res) => {
  try {
    const { name, role, contact, division_id, is_coordinator, actor } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Nama anggota wajib diisi.' });
    if (!division_id) return res.status(400).json({ error: 'Divisi wajib dipilih.' });

    const countRow = db.prepare('SELECT COUNT(*) AS count FROM members').get();
    const meta = db.prepare('SELECT max_users FROM event_meta WHERE id = 1').get();
    const maxUsers = meta?.max_users || 30;
    if (countRow.count >= maxUsers) {
      return res.status(400).json({ error: `Kapasitas maksimal panitia (${maxUsers} pengguna) telah tercapai.` });
    }

    const now = new Date().toISOString();
    const isCoord = is_coordinator ? 1 : 0;
    const divId = Number(division_id);
    const memberRole = (role || (isCoord ? 'Koordinator' : 'Staf')).trim();

    if (isCoord) {
      db.prepare('UPDATE members SET is_coordinator = 0 WHERE division_id = ?').run(divId);
    }

    const info = db.prepare(
      'INSERT INTO members (name, role, contact, division_id, is_coordinator, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(name.trim(), memberRole, (contact || '').trim(), divId, isCoord, now);

    const newId = Number(info.lastInsertRowid);
    if (isCoord) {
      db.prepare('UPDATE divisions SET coordinator_id = ? WHERE id = ?').run(newId, divId);
    }

    const div = db.prepare('SELECT name FROM divisions WHERE id = ?').get(divId);
    logActivity('tambah', 'anggota', `Menambahkan anggota "${name.trim()}" ke divisi ${div?.name || ''}`, sanitizeActor(actor));
    broadcastChange('members');
    res.status(201).json({ id: newId, state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/members/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Anggota tidak ditemukan.' });

    const updatedName = (req.body.name ?? existing.name).trim();
    const updatedDivId = req.body.division_id ? Number(req.body.division_id) : existing.division_id;
    const isCoord = req.body.is_coordinator !== undefined ? (req.body.is_coordinator ? 1 : 0) : existing.is_coordinator;
    const updatedRole = (req.body.role ?? existing.role).trim();
    const updatedContact = (req.body.contact ?? existing.contact).trim();

    if (isCoord) {
      db.prepare('UPDATE members SET is_coordinator = 0 WHERE division_id = ?').run(updatedDivId);
    }
    if (existing.is_coordinator && (!isCoord || existing.division_id !== updatedDivId)) {
      db.prepare('UPDATE divisions SET coordinator_id = NULL WHERE id = ? AND coordinator_id = ?').run(existing.division_id, id);
    }

    db.prepare(`
      UPDATE members SET name = ?, role = ?, contact = ?, division_id = ?, is_coordinator = ?
      WHERE id = ?
    `).run(updatedName, updatedRole, updatedContact, updatedDivId, isCoord, id);

    if (isCoord) {
      db.prepare('UPDATE divisions SET coordinator_id = ? WHERE id = ?').run(id, updatedDivId);
    }

    logActivity('ubah', 'anggota', `Memperbarui data anggota "${updatedName}"`, sanitizeActor(req.body.actor));
    broadcastChange('members');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/members/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Anggota tidak ditemukan.' });
    db.prepare('UPDATE divisions SET coordinator_id = NULL WHERE coordinator_id = ?').run(id);
    db.prepare('DELETE FROM members WHERE id = ?').run(id);
    logActivity('hapus', 'anggota', `Menghapus anggota "${existing.name}"`, sanitizeActor(req.query.actor));
    broadcastChange('members');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TASKS (JOBDESK) ---
app.post('/api/tasks', upload.single('attachment'), (req, res) => {
  try {
    const {
      title, description, division_id, pic_id, priority, status,
      start_date, deadline, progress, actor, attachment_url, attachment_label,
    } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ error: 'Judul jobdesk wajib diisi.' });
    if (!division_id) return res.status(400).json({ error: 'Divisi wajib dipilih.' });
    if (!deadline) return res.status(400).json({ error: 'Deadline wajib diisi.' });

    const validStatus = STATUS_PROGRESS[status] !== undefined ? status : 'belum';
    const computedProgress = progress !== undefined && progress !== ''
      ? Math.max(0, Math.min(100, Number(progress)))
      : STATUS_PROGRESS[validStatus];

    const startDate = start_date || new Date().toISOString().slice(0, 10);
    const now = new Date().toISOString();
    const divId = Number(division_id);
    const picId = pic_id ? Number(pic_id) : null;

    let attName = null;
    let attStored = null;
    let attSize = null;
    let attUrl = null;

    if (req.file) {
      attName = req.file.originalname;
      attStored = req.file.filename;
      attSize = req.file.size;
    } else if (attachment_url && attachment_url.trim()) {
      attUrl = normalizeExternalUrl(attachment_url);
      attName = (attachment_label && attachment_label.trim()) || new URL(attUrl).hostname.replace(/^www\./, '');
    }

    const info = db.prepare(`
      INSERT INTO tasks (
        title, description, division_id, pic_id, priority, status, progress,
        start_date, deadline, attachment_name, attachment_stored, attachment_size, attachment_url,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title.trim(),
      (description || '').trim(),
      divId,
      picId,
      priority || 'sedang',
      validStatus,
      computedProgress,
      startDate <= deadline ? startDate : deadline,
      deadline,
      attName,
      attStored,
      attSize,
      attUrl,
      now,
      now
    );

    const div = db.prepare('SELECT name FROM divisions WHERE id = ?').get(divId);
    logActivity('tambah', 'jobdesk', `Menambahkan jobdesk "${title.trim()}" (${div?.name || 'Divisi'})`, sanitizeActor(actor));
    broadcastChange('tasks');
    res.status(201).json({ id: Number(info.lastInsertRowid), state: getAllState() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/tasks/:id', upload.single('attachment'), (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Jobdesk tidak ditemukan.' });

    const title = (req.body.title ?? existing.title).trim();
    const description = (req.body.description ?? existing.description).trim();
    const divisionId = req.body.division_id ? Number(req.body.division_id) : existing.division_id;
    const picId = req.body.pic_id === undefined
      ? existing.pic_id
      : (req.body.pic_id ? Number(req.body.pic_id) : null);
    const priority = req.body.priority ?? existing.priority;
    const status = (req.body.status && STATUS_PROGRESS[req.body.status] !== undefined)
      ? req.body.status
      : existing.status;

    let progress = existing.progress;
    if (req.body.progress !== undefined && req.body.progress !== '') {
      progress = Math.max(0, Math.min(100, Number(req.body.progress)));
    } else if (req.body.status && req.body.status !== existing.status) {
      progress = STATUS_PROGRESS[status];
    }
    if (status === 'selesai') progress = 100;
    if (status === 'belum' && req.body.status === 'belum' && req.body.progress === undefined) progress = 0;

    const deadline = req.body.deadline ?? existing.deadline;
    let startDate = req.body.start_date ?? existing.start_date;
    if (startDate > deadline) startDate = deadline;

    let attName = existing.attachment_name;
    let attStored = existing.attachment_stored;
    let attSize = existing.attachment_size;
    let attUrl = existing.attachment_url || null;

    if (req.body.remove_attachment === 'true') {
      attName = null;
      attStored = null;
      attSize = null;
      attUrl = null;
    }
    if (req.file) {
      attName = req.file.originalname;
      attStored = req.file.filename;
      attSize = req.file.size;
      attUrl = null;
    } else if (req.body.attachment_url !== undefined) {
      const normalized = normalizeExternalUrl(req.body.attachment_url);
      if (normalized) {
        attUrl = normalized;
        attStored = null;
        attSize = null;
        attName = (req.body.attachment_label && req.body.attachment_label.trim())
          || new URL(normalized).hostname.replace(/^www\./, '');
      }
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE tasks
      SET title = ?, description = ?, division_id = ?, pic_id = ?, priority = ?, status = ?,
          progress = ?, start_date = ?, deadline = ?, attachment_name = ?, attachment_stored = ?,
          attachment_size = ?, attachment_url = ?, updated_at = ?
      WHERE id = ?
    `).run(title, description, divisionId, picId, priority, status, progress, startDate, deadline, attName, attStored, attSize, attUrl, now, id);

    const actionType = status !== existing.status ? 'status' : 'ubah';
    const summary = actionType === 'status'
      ? `Mengubah status jobdesk "${title}" menjadi ${status.toUpperCase()} (${progress}%)`
      : `Memperbarui jobdesk "${title}"`;
    logActivity(actionType, 'jobdesk', summary, sanitizeActor(req.body.actor));
    broadcastChange('tasks');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/tasks/:id/attachment', (req, res) => {
  const id = Number(req.params.id);
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!task || !task.attachment_stored) {
    return res.status(404).json({ error: 'Lampiran tidak ditemukan.' });
  }
  const filePath = path.join(UPLOADS_DIR, path.basename(task.attachment_stored));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File lampiran tidak tersedia di server.' });
  }
  res.download(filePath, task.attachment_name || task.attachment_stored);
});

app.delete('/api/tasks/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Jobdesk tidak ditemukan.' });
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    logActivity('hapus', 'jobdesk', `Menghapus jobdesk "${existing.title}"`, sanitizeActor(req.query.actor));
    broadcastChange('tasks');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCUMENTS ---
app.post('/api/documents', upload.single('file'), (req, res) => {
  try {
    const { title, category, division_id, description, uploaded_by, external_url } = req.body;
    const hasLink = external_url && external_url.trim();

    if (!req.file && !hasLink) {
      return res.status(400).json({ error: 'Unggah file atau masukkan tautan (URL) dokumen.' });
    }

    const docCat = category || 'Lainnya';
    const divId = division_id ? Number(division_id) : null;
    const actor = sanitizeActor(uploaded_by);
    const now = new Date().toISOString();

    let docType = 'file';
    let docTitle = '';
    let fileName = '';
    let storedName = '';
    let mimeType = 'application/octet-stream';
    let fileSize = 0;
    let normalizedUrl = null;

    if (req.file) {
      docTitle = (title && title.trim()) ? title.trim() : req.file.originalname;
      fileName = req.file.originalname;
      storedName = req.file.filename;
      mimeType = req.file.mimetype || 'application/octet-stream';
      fileSize = req.file.size;
    } else {
      docType = 'link';
      normalizedUrl = normalizeExternalUrl(external_url);
      const host = new URL(normalizedUrl).hostname.replace(/^www\./, '');
      docTitle = (title && title.trim()) ? title.trim() : host;
      fileName = normalizedUrl;
      storedName = '';
      mimeType = 'text/uri-list';
      fileSize = 0;
    }

    const info = db.prepare(`
      INSERT INTO documents (
        title, category, division_id, description, file_name, stored_name,
        mime_type, file_size, doc_type, external_url, uploaded_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      docTitle,
      docCat,
      divId,
      (description || '').trim(),
      fileName,
      storedName,
      mimeType,
      fileSize,
      docType,
      normalizedUrl,
      actor,
      now
    );

    const logVerb = docType === 'link' ? 'Menambahkan tautan dokumen' : 'Mengunggah dokumen';
    logActivity('upload', 'dokumen', `${logVerb} "${docTitle}" (${docCat})`, actor);
    broadcastChange('documents');
    res.status(201).json({ id: Number(info.lastInsertRowid), state: getAllState() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/documents/:id/download', (req, res) => {
  try {
    const id = Number(req.params.id);
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
    if (doc.doc_type === 'link' && doc.external_url) {
      return res.redirect(doc.external_url);
    }
    const filePath = path.join(UPLOADS_DIR, path.basename(doc.stored_name));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File fisik dokumen tidak ditemukan.' });
    }
    res.download(filePath, doc.file_name);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/documents/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
    if (!doc) return res.status(404).json({ error: 'Dokumen tidak ditemukan.' });

    db.prepare('DELETE FROM documents WHERE id = ?').run(id);

    // Only unlink file if not a link and not referenced elsewhere
    if (doc.doc_type !== 'link' && doc.stored_name) {
      const usedByTask = db.prepare('SELECT COUNT(*) AS c FROM tasks WHERE attachment_stored = ?').get(doc.stored_name).c;
      const usedByDoc = db.prepare('SELECT COUNT(*) AS c FROM documents WHERE stored_name = ?').get(doc.stored_name).c;
      if (usedByTask === 0 && usedByDoc === 0 && !doc.stored_name.startsWith('sample-')) {
        const filePath = path.join(UPLOADS_DIR, path.basename(doc.stored_name));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    logActivity('hapus', 'dokumen', `Menghapus dokumen "${doc.title}"`, sanitizeActor(req.query.actor));
    broadcastChange('documents');
    res.json({ state: getAllState() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`PANITIA HUB server running at http://localhost:${PORT}`);
});
