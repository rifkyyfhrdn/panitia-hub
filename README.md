# PANITIA HUB

Dashboard manajemen kepanitiaan modern minimalis untuk satu acara dengan beberapa divisi dan maksimal 30 pengguna. Tanpa login atau registrasi—siapa pun dengan tautan dapat langsung mengakses dan mengelola data secara sinkron.

## Fitur Utama
1. **Dashboard** — Statistik jobdesk, progres acara, progres divisi, deadline terdekat, dan riwayat aktivitas.
2. **Jobdesk** — CRUD tugas, PIC, divisi, prioritas, deadline, status, dan lampiran file.
3. **Divisi & Anggota** — CRUD divisi, anggota, dan koordinator (batas 30 anggota).
4. **Timeline** — Kalender bulanan dan Gantt Chart terintegrasi dengan jobdesk.
5. **Progress** — Perhitungan otomatis progres keseluruhan dan setiap divisi.
6. **Dokumen** — Upload, unduh, kategorisasi, dan hapus dokumen.

## Teknologi
- Frontend: React + Vite + Vanilla CSS (`#172B27`, `#246B55`, `#F5F6F2`, `#FFFFFF`, Plus Jakarta Sans / Inter)
- Backend: Node.js 22+, Express 5, Multer, SSE real-time sync
- Database: SQLite (`node:sqlite`, tersimpan di `data/panitia-hub.db`)

## Menjalankan Secara Lokal
```bash
npm install
npm run build
npm start
```
Aplikasi berjalan di `http://localhost:3000`.

## Deploy ke Railway / Render
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Node Version:** `22` atau lebih baru (`engines.node >=22.5.0`)
- **Persistent Volume / Disk:** arahkan ke folder `data/` agar database SQLite dan dokumen unggahan tetap tersimpan permanen.
