import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'panitia-hub.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS event_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      date_label TEXT NOT NULL,
      venue TEXT NOT NULL,
      target_date TEXT NOT NULL,
      max_users INTEGER NOT NULL DEFAULT 30,
      description TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS divisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT NOT NULL DEFAULT '#246B55',
      coordinator_id INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Staf',
      contact TEXT DEFAULT '',
      division_id INTEGER NOT NULL,
      is_coordinator INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      division_id INTEGER NOT NULL,
      pic_id INTEGER,
      priority TEXT NOT NULL DEFAULT 'sedang',
      status TEXT NOT NULL DEFAULT 'belum',
      progress INTEGER NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      deadline TEXT NOT NULL,
      attachment_name TEXT,
      attachment_stored TEXT,
      attachment_size INTEGER,
      attachment_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE CASCADE,
      FOREIGN KEY (pic_id) REFERENCES members(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Lainnya',
      division_id INTEGER,
      description TEXT DEFAULT '',
      file_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL DEFAULT 0,
      doc_type TEXT NOT NULL DEFAULT 'file',
      external_url TEXT,
      uploaded_by TEXT NOT NULL DEFAULT 'Tim Panitia',
      created_at TEXT NOT NULL,
      FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      summary TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'Tim Panitia',
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing databases already deployed on Railway/Render
  ensureColumn('tasks', 'attachment_url', 'TEXT');
  ensureColumn('documents', 'doc_type', "TEXT NOT NULL DEFAULT 'file'");
  ensureColumn('documents', 'external_url', 'TEXT');

  const existing = db.prepare('SELECT COUNT(*) AS count FROM event_meta').get();
  if (existing.count === 0) {
    seedDatabase();
  }
}

function ensureColumn(tableName, columnName, definition) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = cols.some((c) => c.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition};`);
  }
}

export function logActivity(action, entity, summary, actor = 'Tim Panitia') {
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO activities (action, entity, summary, actor, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(action, entity, summary, actor, now);
}

function seedSampleFile(storedName, content) {
  const filePath = path.join(UPLOADS_DIR, storedName);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content, 'utf-8');
  }
  return fs.statSync(filePath).size;
}

function seedDatabase() {
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO event_meta (id, name, tagline, date_label, venue, target_date, max_users, description, updated_at)
    VALUES (1, ?, ?, ?, ?, ?, 30, ?, ?)
  `).run(
    'Festival Inovasi Nusantara 2027',
    'Kolaborasi lintas divisi dalam satu ruang kerja terbuka untuk suksesnya acara.',
    '14 – 15 Februari 2027',
    'Balai Kartini & Hall Utama, Jakarta Selatan',
    '2027-02-14',
    'Ruang koordinasi resmi panitia Festival Inovasi Nusantara 2027. Kelola seluruh jobdesk, divisi, jadwal, progres, dan dokumen bersama secara sinkron tanpa perlu login.',
    now
  );

  const insertDiv = db.prepare(
    'INSERT INTO divisions (name, code, description, color, created_at) VALUES (?, ?, ?, ?, ?)'
  );

  const divIds = {
    acara: Number(insertDiv.run(
      'Acara & Rundown', 'ACR',
      'Menyusun konsep acara, rundown panggung, koordinasi pembicara, dan MC.',
      '#172B27', now
    ).lastInsertRowid),
    humas: Number(insertDiv.run(
      'Humas & Publikasi', 'HMS',
      'Mengelola komunikasi eksternal, media partner, dan publikasi media sosial.',
      '#246B55', now
    ).lastInsertRowid),
    logistik: Number(insertDiv.run(
      'Logistik & Perlengkapan', 'LOG',
      'Menangani venue, sound system, pencahayaan, booth, dan transportasi.',
      '#3A7D65', now
    ).lastInsertRowid),
    sponsor: Number(insertDiv.run(
      'Sponsor & Dana', 'SPN',
      'Penyusunan proposal sponsorship, negosiasi mitra, dan pengelolaan RAB.',
      '#4F8A70', now
    ).lastInsertRowid),
    dok: Number(insertDiv.run(
      'Dokumentasi & Kreatif', 'DOK',
      'Desain visual, produksi konten foto/video, dan arsip dokumentasi acara.',
      '#2F5D50', now
    ).lastInsertRowid),
    reg: Number(insertDiv.run(
      'Registrasi & Peserta', 'REG',
      'Pengelolaan tiket, meja registrasi, hospitality, dan informasi peserta.',
      '#5C8F7B', now
    ).lastInsertRowid),
  };

  const insertMember = db.prepare(
    'INSERT INTO members (name, role, contact, division_id, is_coordinator, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const setCoord = db.prepare('UPDATE divisions SET coordinator_id = ? WHERE id = ?');

  const membersSeed = [
    ['Raka Pratama', 'Koordinator', '0812-3400-1101', divIds.acara, 1],
    ['Nadia Kusuma', 'Wakil Koordinator', '0812-3400-1102', divIds.acara, 0],
    ['Fajar Hidayat', 'Staf', '0812-3400-1103', divIds.acara, 0],

    ['Siti Rahmawati', 'Koordinator', '0813-5500-2201', divIds.humas, 1],
    ['Bima Saputra', 'Staf', '0813-5500-2202', divIds.humas, 0],
    ['Larasati Putri', 'Staf', '0813-5500-2203', divIds.humas, 0],

    ['Dimas Wijaya', 'Koordinator', '0815-7700-3301', divIds.logistik, 1],
    ['Rizky Maulana', 'Staf', '0815-7700-3302', divIds.logistik, 0],
    ['Teguh Santoso', 'Staf', '0815-7700-3303', divIds.logistik, 0],

    ['Ayu Lestari', 'Koordinator', '0817-8800-4401', divIds.sponsor, 1],
    ['Hendra Gunawan', 'Staf', '0817-8800-4402', divIds.sponsor, 0],

    ['Clara Permata', 'Koordinator', '0818-9900-5501', divIds.dok, 1],
    ['Yusuf Hakim', 'Staf', '0818-9900-5502', divIds.dok, 0],

    ['Dewi Anggraini', 'Koordinator', '0819-1100-6601', divIds.reg, 1],
    ['Arif Budiman', 'Staf', '0819-1100-6602', divIds.reg, 0],
  ];

  const memberIds = [];
  for (const [name, role, contact, divId, isCoord] of membersSeed) {
    const id = Number(insertMember.run(name, role, contact, divId, isCoord, now).lastInsertRowid);
    memberIds.push(id);
    if (isCoord) {
      setCoord.run(id, divId);
    }
  }

  const rundownSize = seedSampleFile(
    'sample-rundown-fin-2027.csv',
    'Waktu,Sesi,PIC,Lokasi,Status\n08:00-09:00,Registrasi Peserta,Dewi Anggraini,Lobby Utama,Siap\n09:00-09:30,Pembukaan & Sambutan,Raka Pratama,Panggung Utama,Siap\n09:30-11:00,Keynote Panel Inovasi,Nadia Kusuma,Panggung Utama,Review\n11:00-12:00,Showcase Startup & Booth,Dimas Wijaya,Hall B,Proses\n13:00-15:00,Workshop Kolaborasi,Fajar Hidayat,Ruang Seminar A,Siap\n'
  );

  const rabSize = seedSampleFile(
    'sample-rab-anggaran-2027.csv',
    'Pos Anggaran,Kategori,Estimasi (IDR),Realisasi (IDR),Status\nSewa Venue Balai Kartini,Logistik,45000000,45000000,Lunas\nSound System & Lighting,Logistik,18000000,9000000,DP 50%\nProduksi Cetak & Merchandise,Kreatif,12000000,0,Rencana\nKonsumsi Panitia & Pembicara,Acara,15000000,0,Rencana\nPublikasi Digital & Ads,Humas,8000000,4000000,Berjalan\n'
  );

  const proposalSize = seedSampleFile(
    'sample-proposal-sponsor.txt',
    'PROPOSAL SPONSORSHIP\nFestival Inovasi Nusantara 2027\nTanggal: 14-15 Februari 2027\nLokasi: Balai Kartini, Jakarta Selatan\n\nPaket Sponsorship:\n- Gold Partner: Rp 35.000.000\n- Silver Partner: Rp 20.000.000\n- Community Partner: Rp 10.000.000\n\nKontak Divisi Sponsor & Dana: Ayu Lestari (0817-8800-4401)\n'
  );

  const pressSize = seedSampleFile(
    'sample-press-release.txt',
    'SIARAN PERS RESMI\nFestival Inovasi Nusantara 2027 hadir kembali mempertemukan lebih dari 1.200 inovator muda, praktisi industri, dan komunitas kreatif selama dua hari penuh di Jakarta.\n\nDisusun oleh Divisi Humas & Publikasi.\n'
  );

  const checklistSize = seedSampleFile(
    'sample-checklist-teknis.txt',
    'CHECKLIST TEKNIS VENUE\n[x] Konfirmasi denah booth 24 tenant\n[x] Survei daya listrik panggung utama\n[ ] Gladi bersih audio visual H-1\n[ ] Penempatan signage arah parkir & registrasi\n[ ] Uji koneksi Wi-Fi area registrasi\n'
  );

  const guidelineSize = seedSampleFile(
    'sample-panduan-visual.txt',
    'PANDUAN IDENTITAS VISUAL\nPalet Warna:\n- Forest Green: #172B27\n- Primary Green: #246B55\n- Off-white: #F5F6F2\n- White: #FFFFFF\n\nTipografi: Plus Jakarta Sans / Inter\n'
  );

  const insertTask = db.prepare(`
    INSERT INTO tasks (
      title, description, division_id, pic_id, priority, status, progress,
      start_date, deadline, attachment_name, attachment_stored, attachment_size,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tasksSeed = [
    ['Finalisasi konsep tema & susunan acara', 'Menyelaraskan brief utama dengan keynote speaker dan sesi panel.', divIds.acara, memberIds[0], 'tinggi', 'selesai', 100, '2026-12-10', '2026-12-22', 'Rundown-Utama-v1.csv', 'sample-rundown-fin-2027.csv', rundownSize],
    ['Konfirmasi 6 pembicara utama', 'Follow-up TOR, CV, dan jadwal kedatangan seluruh narasumber.', divIds.acara, memberIds[1], 'kritis', 'proses', 60, '2026-12-18', '2027-01-08', null, null, null],
    ['Draft rundown teknis gladi bersih', 'Timeline detail per menit untuk operator panggung dan MC.', divIds.acara, memberIds[2], 'sedang', 'review', 80, '2026-12-26', '2027-01-12', null, null, null],
    ['Koordinasi cue card & skrip MC', 'Menyiapkan panduan transisi antar sesi selama dua hari acara.', divIds.acara, memberIds[1], 'rendah', 'belum', 0, '2027-01-18', '2027-02-02', null, null, null],

    ['Rilis press release gelombang pertama', 'Distribusi informasi resmi ke 15 media partner kampus & nasional.', divIds.humas, memberIds[3], 'tinggi', 'selesai', 100, '2026-12-14', '2026-12-24', 'Press-Release-FIN2027.txt', 'sample-press-release.txt', pressSize],
    ['Jadwal kampanye konten Instagram & TikTok', 'Perencanaan 18 konten teaser, countdown, dan profil pembicara.', divIds.humas, memberIds[4], 'sedang', 'proses', 55, '2026-12-20', '2027-01-15', null, null, null],
    ['Kerja sama komunitas & KOL lokal', 'Mengonfirmasi 10 komunitas partner untuk promosi lintas jaringan.', divIds.humas, memberIds[5], 'sedang', 'proses', 40, '2026-12-28', '2027-01-19', null, null, null],

    ['Pembayaran DP venue & perizinan gedung', 'Melengkapi surat izin penggunaan Hall Utama dan Balai Kartini.', divIds.logistik, memberIds[6], 'kritis', 'selesai', 100, '2026-12-08', '2026-12-20', 'Checklist-Teknis.txt', 'sample-checklist-teknis.txt', checklistSize],
    ['Pengadaan sound system, LED & lighting', 'Finalisasi spesifikasi vendor audio visual untuk dua panggung.', divIds.logistik, memberIds[7], 'tinggi', 'review', 85, '2026-12-22', '2027-01-05', null, null, null],
    ['Pemetaan denah booth 24 tenant', 'Mengatur jalur pengunjung, area listrik, dan titik evakuasi.', divIds.logistik, memberIds[8], 'sedang', 'proses', 50, '2026-12-27', '2027-01-14', null, null, null],
    ['Checklist perlengkapan & signage H-3', 'Memastikan stok HT, ID card holder, banner arah, dan meja registrasi.', divIds.logistik, memberIds[6], 'tinggi', 'belum', 0, '2027-01-28', '2027-02-11', null, null, null],

    ['Distribusi proposal sponsorship batch 2', 'Pengiriman proposal ke 20 perusahaan teknologi dan FMCG.', divIds.sponsor, memberIds[9], 'kritis', 'proses', 65, '2026-12-15', '2027-01-04', 'Proposal-Sponsor-2027.txt', 'sample-proposal-sponsor.txt', proposalSize],
    ['Rekonsiliasi RAB & laporan arus kas', 'Pembaruan realisasi DP venue, audio, dan proyeksi pemasukan tiket.', divIds.sponsor, memberIds[10], 'tinggi', 'review', 80, '2026-12-24', '2027-01-07', 'RAB-Anggaran-2027.csv', 'sample-rab-anggaran-2027.csv', rabSize],
    ['Follow-up MoU sponsor Gold & Silver', 'Finalisasi hak tayang logo, booth sponsor, dan jadwal termin kedua.', divIds.sponsor, memberIds[9], 'tinggi', 'belum', 0, '2027-01-10', '2027-01-26', null, null, null],

    ['Panduan identitas visual & template feed', 'Menyusun warna, font, grid media sosial, dan template sertifikat.', divIds.dok, memberIds[11], 'tinggi', 'selesai', 100, '2026-12-09', '2026-12-21', 'Panduan-Visual.txt', 'sample-panduan-visual.txt', guidelineSize],
    ['Desain lanyard, backdrop & e-ticket', 'Finalisasi ukuran cetak untuk seluruh kebutuhan panggung dan peserta.', divIds.dok, memberIds[12], 'sedang', 'proses', 45, '2026-12-28', '2027-01-16', null, null, null],
    ['Brief tim fotografer & videografer', 'Daftar shot wajib, pembagian zona liputan, dan alur upload cepat.', divIds.dok, memberIds[11], 'rendah', 'belum', 0, '2027-01-20', '2027-02-05', null, null, null],

    ['Setup sistem registrasi & QR check-in', 'Pengujian pemindaian tiket, daftar hadir cadangan, dan alur antrean.', divIds.reg, memberIds[13], 'tinggi', 'proses', 70, '2026-12-22', '2027-01-10', null, null, null],
    ['Koordinasi FAQ peserta & desk bantuan', 'Menyiapkan skrip respons cepat untuk pertanyaan tiket dan akses venue.', divIds.reg, memberIds[14], 'sedang', 'selesai', 100, '2026-12-16', '2026-12-27', null, null, null],
  ];

  for (const t of tasksSeed) {
    insertTask.run(...t, now, now);
  }

  const insertDoc = db.prepare(`
    INSERT INTO documents (
      title, category, division_id, description, file_name, stored_name,
      mime_type, file_size, uploaded_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const docsSeed = [
    ['Rundown Utama Festival 2027', 'Rundown', divIds.acara, 'Susunan acara sementara untuk hari pertama beserta PIC tiap sesi.', 'Rundown-Utama-FIN2027.csv', 'sample-rundown-fin-2027.csv', 'text/csv', rundownSize, 'Raka Pratama'],
    ['RAB & Realisasi Anggaran', 'RAB & Keuangan', divIds.sponsor, 'Ringkasan estimasi biaya, realisasi DP, dan status pembayaran.', 'RAB-Anggaran-FIN2027.csv', 'sample-rab-anggaran-2027.csv', 'text/csv', rabSize, 'Ayu Lestari'],
    ['Proposal Sponsorship Resmi', 'Proposal', divIds.sponsor, 'Rincian paket Gold, Silver, dan Community Partner.', 'Proposal-Sponsor-FIN2027.txt', 'sample-proposal-sponsor.txt', 'text/plain', proposalSize, 'Ayu Lestari'],
    ['Press Release Gelombang 1', 'Surat & Perizinan', divIds.humas, 'Naskah siaran pers resmi untuk media partner.', 'Press-Release-FIN2027.txt', 'sample-press-release.txt', 'text/plain', pressSize, 'Siti Rahmawati'],
    ['Checklist Teknis Venue', 'Laporan', divIds.logistik, 'Daftar pemeriksaan listrik, denah booth, dan signage.', 'Checklist-Teknis-Venue.txt', 'sample-checklist-teknis.txt', 'text/plain', checklistSize, 'Dimas Wijaya'],
    ['Panduan Identitas Visual', 'Desain & Aset', divIds.dok, 'Aturan warna, tipografi, dan gaya desain resmi panitia.', 'Panduan-Visual-FIN2027.txt', 'sample-panduan-visual.txt', 'text/plain', guidelineSize, 'Clara Permata'],
  ];

  for (const d of docsSeed) {
    insertDoc.run(...d, now);
  }

  const activitySeed = [
    ['status', 'jobdesk', 'Menyelesaikan jobdesk "Koordinasi FAQ peserta & desk bantuan" (100%)', 'Dewi Anggraini', -2 * 3600000],
    ['ubah', 'jobdesk', 'Memperbarui progres "Rekonsiliasi RAB & laporan arus kas" ke status Review', 'Hendra Gunawan', -5 * 3600000],
    ['upload', 'dokumen', 'Mengunggah dokumen "Checklist Teknis Venue" di kategori Laporan', 'Dimas Wijaya', -14 * 3600000],
    ['tambah', 'jobdesk', 'Menambahkan jobdesk "Desain lanyard, backdrop & e-ticket" pada Dokumentasi & Kreatif', 'Clara Permata', -22 * 3600000],
    ['status', 'jobdesk', 'Menyelesaikan jobdesk "Rilis press release gelombang pertama" (100%)', 'Siti Rahmawati', -30 * 3600000],
    ['tambah', 'anggota', 'Menambahkan 15 anggota lintas 6 divisi panitia', 'Raka Pratama', -48 * 3600000],
  ];

  const insertAct = db.prepare(
    'INSERT INTO activities (action, entity, summary, actor, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  for (const [action, entity, summary, actor, offsetMs] of activitySeed) {
    insertAct.run(action, entity, summary, actor, new Date(Date.now() + offsetMs).toISOString());
  }
}
