import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { DOC_CATEGORIES, DIVISION_COLORS, PRIORITY_META, STATUS_META } from '../lib/format';
import { Link2, Paperclip, Upload, X } from 'lucide-react';

const STATUS_PROGRESS_DEFAULT = { belum: 0, proses: 50, review: 80, selesai: 100 };

export function TaskModal({ open, task, divisions, members, defaultDivisionId, onClose, onSave }) {
  const [form, setForm] = useState({});
  const [attachMode, setAttachMode] = useState('file'); // 'file' | 'link'
  const [attachUrl, setAttachUrl] = useState('');
  const [attachLabel, setAttachLabel] = useState('');
  const [file, setFile] = useState(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        division_id: String(task.division_id || ''),
        pic_id: task.pic_id ? String(task.pic_id) : '',
        priority: task.priority || 'sedang',
        status: task.status || 'belum',
        progress: Number(task.progress ?? 0),
        start_date: task.start_date || today,
        deadline: task.deadline || nextWeek,
      });
      if (task.attachment_url) {
        setAttachMode('link');
        setAttachUrl(task.attachment_url);
        setAttachLabel(task.attachment_name || '');
      } else {
        setAttachMode('file');
        setAttachUrl('');
        setAttachLabel('');
      }
    } else {
      setForm({
        title: '',
        description: '',
        division_id: defaultDivisionId || (divisions[0] ? String(divisions[0].id) : ''),
        pic_id: '',
        priority: 'sedang',
        status: 'belum',
        progress: 0,
        start_date: today,
        deadline: nextWeek,
      });
      setAttachMode('file');
      setAttachUrl('');
      setAttachLabel('');
    }
    setFile(null);
    setRemoveAttachment(false);
    setError('');
  }, [open, task, divisions, defaultDivisionId]);

  const divMembers = members.filter((m) => String(m.division_id) === String(form.division_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title?.trim()) return setError('Judul jobdesk wajib diisi.');
    if (!form.division_id) return setError('Divisi wajib dipilih.');
    if (!form.deadline) return setError('Deadline wajib diisi.');

    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description || '');
      fd.append('division_id', form.division_id);
      fd.append('pic_id', form.pic_id || '');
      fd.append('priority', form.priority);
      fd.append('status', form.status);
      fd.append('progress', String(form.progress));
      fd.append('start_date', form.start_date);
      fd.append('deadline', form.deadline);
      if (removeAttachment) fd.append('remove_attachment', 'true');
      if (attachMode === 'file' && file) {
        fd.append('attachment', file);
      } else if (attachMode === 'link' && attachUrl.trim()) {
        fd.append('attachment_url', attachUrl.trim());
        fd.append('attachment_label', attachLabel.trim());
      }
      await onSave(fd, task?.id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={task ? 'Edit Jobdesk' : 'Tambah Jobdesk Baru'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button type="submit" form="task-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : task ? 'Simpan Perubahan' : 'Buat Jobdesk'}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div style={{ background: '#FCECEB', color: '#992F2B', padding: '9px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}

        <div className="form-group">
          <label className="form-label">Judul Jobdesk *</label>
          <input
            className="input"
            placeholder="Contoh: Finalisasi rundown panggung utama"
            value={form.title || ''}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Deskripsi</label>
          <textarea
            className="textarea"
            placeholder="Detail pelaksanaan, catatan, atau kriteria selesai..."
            value={form.description || ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Divisi *</label>
            <select
              className="select"
              value={form.division_id || ''}
              onChange={(e) => setForm({ ...form, division_id: e.target.value, pic_id: '' })}
            >
              <option value="">Pilih Divisi</option>
              {divisions.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">PIC (Penanggung Jawab)</label>
            <select
              className="select"
              value={form.pic_id || ''}
              onChange={(e) => setForm({ ...form, pic_id: e.target.value })}
            >
              <option value="">Belum Ditentukan</option>
              {divMembers.map((m) => (
                <option key={m.id} value={String(m.id)}>{m.name}{m.is_coordinator ? ' (Koor)' : ''}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Prioritas</label>
            <select
              className="select"
              value={form.priority || 'sedang'}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {Object.entries(PRIORITY_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="select"
              value={form.status || 'belum'}
              onChange={(e) => {
                const st = e.target.value;
                setForm({ ...form, status: st, progress: STATUS_PROGRESS_DEFAULT[st] });
              }}
            >
              {Object.entries(STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tanggal Mulai</label>
            <input
              type="date"
              className="input"
              value={form.start_date || ''}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Deadline *</label>
            <input
              type="date"
              className="input"
              value={form.deadline || ''}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="form-label">Progres Pengerjaan</label>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--green)' }}>{form.progress ?? 0}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={form.progress ?? 0}
            onChange={(e) => {
              const val = Number(e.target.value);
              const nextStatus = val === 100 ? 'selesai' : val === 0 ? 'belum' : form.status === 'selesai' || form.status === 'belum' ? 'proses' : form.status;
              setForm({ ...form, progress: val, status: nextStatus });
            }}
            style={{ accentColor: 'var(--green)', width: '100%' }}
          />
        </div>

        <div className="form-group">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <label className="form-label">Lampiran (opsional)</label>
            <div className="segmented" role="tablist">
              <button
                type="button"
                className={`seg-btn ${attachMode === 'file' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setAttachMode('file')}
              >
                <Upload size={12} />
                Upload File
              </button>
              <button
                type="button"
                className={`seg-btn ${attachMode === 'link' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setAttachMode('link')}
              >
                <Link2 size={12} />
                Tautan (URL)
              </button>
            </div>
          </div>

          {task?.attachment_name && !removeAttachment && !file && !task?.attachment_url && attachMode === 'file' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 10px', background: 'var(--offwhite)', borderRadius: 8, fontSize: 12.5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Paperclip size={13} />
                {task.attachment_name}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 24, height: 24 }}
                onClick={() => setRemoveAttachment(true)}
                title="Hapus lampiran"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {task?.attachment_url && !removeAttachment && attachMode === 'link' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 10px', background: 'var(--offwhite)', borderRadius: 8, fontSize: 12.5 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Link2 size={13} />
                {task.attachment_name || task.attachment_url}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 24, height: 24 }}
                onClick={() => {
                  setRemoveAttachment(true);
                  setAttachUrl('');
                  setAttachLabel('');
                }}
                title="Hapus tautan"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {attachMode === 'file' ? (
            <input
              type="file"
              className="input"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setRemoveAttachment(false);
              }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                type="text"
                className="input"
                placeholder="https://drive.google.com/... atau docs.google.com/..."
                value={attachUrl}
                onChange={(e) => {
                  setAttachUrl(e.target.value);
                  setRemoveAttachment(false);
                }}
              />
              <input
                type="text"
                className="input"
                placeholder="Label tautan (opsional, contoh: Folder Desain Drive)"
                value={attachLabel}
                onChange={(e) => setAttachLabel(e.target.value)}
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}

export function DivisionModal({ open, division, members, onClose, onSave }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (division) {
      setForm({
        name: division.name || '',
        code: division.code || '',
        description: division.description || '',
        color: division.color || '#246B55',
        coordinator_id: division.coordinator_id ? String(division.coordinator_id) : '',
      });
    } else {
      setForm({ name: '', code: '', description: '', color: '#246B55', coordinator_id: '' });
    }
    setError('');
  }, [open, division]);

  const divMembers = division ? members.filter((m) => m.division_id === division.id) : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return setError('Nama divisi wajib diisi.');
    setSaving(true);
    setError('');
    try {
      await onSave(form, division?.id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={division ? 'Edit Divisi' : 'Tambah Divisi Baru'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="div-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : division ? 'Simpan Perubahan' : 'Buat Divisi'}
          </button>
        </>
      }
    >
      <form id="div-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div style={{ background: '#FCECEB', color: '#992F2B', padding: '9px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Nama Divisi *</label>
            <input className="input" placeholder="Contoh: Konsumsi" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Kode Singkat</label>
            <input className="input" placeholder="KNS" maxLength={5} value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Deskripsi Tugas Divisi</label>
          <textarea className="textarea" placeholder="Ringkasan tanggung jawab divisi..." value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        {division && (
          <div className="form-group">
            <label className="form-label">Koordinator Divisi</label>
            <select className="select" value={form.coordinator_id || ''} onChange={(e) => setForm({ ...form, coordinator_id: e.target.value })}>
              <option value="">Belum Ditunjuk</option>
              {divMembers.map((m) => (
                <option key={m.id} value={String(m.id)}>{m.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Warna Identitas Divisi</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {DIVISION_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: c,
                  border: form.color === c ? '3px solid var(--forest)' : '2px solid transparent',
                  boxShadow: form.color === c ? '0 0 0 2px #fff inset' : 'none',
                  cursor: 'pointer',
                }}
                aria-label={`Pilih warna ${c}`}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function MemberModal({ open, member, divisions, defaultDivisionId, onClose, onSave }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (member) {
      setForm({
        name: member.name || '',
        division_id: String(member.division_id || ''),
        role: member.role || 'Staf',
        contact: member.contact || '',
        is_coordinator: Boolean(member.is_coordinator),
      });
    } else {
      setForm({
        name: '',
        division_id: defaultDivisionId || (divisions[0] ? String(divisions[0].id) : ''),
        role: 'Staf',
        contact: '',
        is_coordinator: false,
      });
    }
    setError('');
  }, [open, member, divisions, defaultDivisionId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return setError('Nama anggota wajib diisi.');
    if (!form.division_id) return setError('Divisi wajib dipilih.');
    setSaving(true);
    setError('');
    try {
      await onSave(form, member?.id);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={member ? 'Edit Anggota' : 'Tambah Anggota Panitia'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="member-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : member ? 'Simpan Perubahan' : 'Tambahkan'}
          </button>
        </>
      }
    >
      <form id="member-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div style={{ background: '#FCECEB', color: '#992F2B', padding: '9px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
        <div className="form-group">
          <label className="form-label">Nama Lengkap *</label>
          <input className="input" placeholder="Contoh: Bagas Wibowo" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Divisi *</label>
            <select className="select" value={form.division_id || ''} onChange={(e) => setForm({ ...form, division_id: e.target.value })}>
              <option value="">Pilih Divisi</option>
              {divisions.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Jabatan / Peran</label>
            <input className="input" placeholder="Staf / Wakil Koordinator" value={form.role || ''} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Kontak (No. HP / Email)</label>
          <input className="input" placeholder="0812-xxxx-xxxx" value={form.contact || ''} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, cursor: 'pointer', color: 'var(--forest)', fontWeight: 500 }}>
          <input
            type="checkbox"
            checked={Boolean(form.is_coordinator)}
            onChange={(e) => setForm({
              ...form,
              is_coordinator: e.target.checked,
              role: e.target.checked ? 'Koordinator' : form.role === 'Koordinator' ? 'Staf' : form.role,
            })}
            style={{ width: 16, height: 16, accentColor: 'var(--green)' }}
          />
          Tunjuk sebagai Koordinator Divisi
        </label>
      </form>
    </Modal>
  );
}

export function DocumentModal({ open, divisions, defaultActor, onClose, onUpload }) {
  const [docMode, setDocMode] = useState('file'); // 'file' | 'link'
  const [form, setForm] = useState({});
  const [file, setFile] = useState(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDocMode('file');
    setForm({
      title: '',
      category: 'Proposal',
      division_id: '',
      description: '',
      uploaded_by: defaultActor || 'Tim Panitia',
    });
    setFile(null);
    setExternalUrl('');
    setError('');
  }, [open, defaultActor]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (docMode === 'file' && !file) return setError('Pilih file dokumen terlebih dahulu.');
    if (docMode === 'link' && !externalUrl.trim()) return setError('Masukkan tautan (URL) dokumen terlebih dahulu.');

    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      if (docMode === 'file') {
        fd.append('file', file);
        fd.append('title', form.title || file.name);
      } else {
        fd.append('external_url', externalUrl.trim());
        fd.append('title', form.title || '');
      }
      fd.append('category', form.category);
      fd.append('division_id', form.division_id);
      fd.append('description', form.description || '');
      fd.append('uploaded_by', form.uploaded_by || 'Tim Panitia');
      await onUpload(fd);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Tambah Dokumen Baru"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="doc-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : docMode === 'link' ? 'Simpan Tautan' : 'Unggah Dokumen'}
          </button>
        </>
      }
    >
      <form id="doc-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div style={{ background: '#FCECEB', color: '#992F2B', padding: '9px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}

        <div className="form-group">
          <label className="form-label">Sumber Dokumen</label>
          <div className="segmented" role="tablist" style={{ alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`seg-btn ${docMode === 'file' ? 'active' : ''}`}
              onClick={() => {
                setDocMode('file');
                setError('');
              }}
            >
              <Upload size={14} />
              Upload File
            </button>
            <button
              type="button"
              className={`seg-btn ${docMode === 'link' ? 'active' : ''}`}
              onClick={() => {
                setDocMode('link');
                setError('');
              }}
            >
              <Link2 size={14} />
              Tautan (URL)
            </button>
          </div>
        </div>

        {docMode === 'file' ? (
          <div className="form-group">
            <label className="form-label">Pilih File (maks. 15 MB) *</label>
            <input type="file" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">Tautan / URL Dokumen *</label>
            <input
              type="text"
              className="input"
              placeholder="https://drive.google.com/... atau docs.google.com/..."
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
            />
            <span className="form-hint">Mendukung Google Drive, Docs, Sheets, Slides, Canva, Figma, Notion, dll.</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Judul Dokumen</label>
          <input
            className="input"
            placeholder={docMode === 'link' ? 'Contoh: Folder Dokumentasi Google Drive' : 'Otomatis menggunakan nama file jika kosong'}
            value={form.title || ''}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select className="select" value={form.category || 'Proposal'} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Divisi Terkait</label>
            <select className="select" value={form.division_id || ''} onChange={(e) => setForm({ ...form, division_id: e.target.value })}>
              <option value="">Umum (Semua Divisi)</option>
              {divisions.map((d) => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Catatan / Deskripsi</label>
          <textarea className="textarea" placeholder="Ringkasan isi atau versi dokumen..." value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Ditambahkan Oleh</label>
          <input className="input" placeholder="Nama panitia" value={form.uploaded_by || ''} onChange={(e) => setForm({ ...form, uploaded_by: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}

export function EventModal({ open, event, onClose, onSave }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !event) return;
    setForm({
      name: event.name || '',
      tagline: event.tagline || '',
      date_label: event.date_label || '',
      venue: event.venue || '',
      target_date: event.target_date || '2027-02-14',
      description: event.description || '',
    });
    setError('');
  }, [open, event]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return setError('Nama acara wajib diisi.');
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Edit Informasi Acara"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" form="event-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Info Acara'}
          </button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <div style={{ background: '#FCECEB', color: '#992F2B', padding: '9px 12px', borderRadius: 8, fontSize: 13 }}>{error}</div>}
        <div className="form-group">
          <label className="form-label">Nama Acara *</label>
          <input className="input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Label Tanggal</label>
            <input className="input" placeholder="14 – 15 Februari 2027" value={form.date_label || ''} onChange={(e) => setForm({ ...form, date_label: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Tanggal Hari H (Hitung Mundur)</label>
            <input type="date" className="input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Lokasi Acara</label>
          <input className="input" value={form.venue || ''} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Deskripsi Singkat</label>
          <textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}
