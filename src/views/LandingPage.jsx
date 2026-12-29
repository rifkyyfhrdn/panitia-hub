import React from 'react';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  FileText,
  GanttChart,
  LayoutDashboard,
  MapPin,
  TrendingUp,
  Users,
  Link2,
} from 'lucide-react';
import { ProgressBar } from '../components/ProgressBar';

const MODULES = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    desc: 'Ringkasan statistik jobdesk, progres keseluruhan acara, deadline terdekat, dan riwayat aktivitas panitia.',
    icon: LayoutDashboard,
  },
  {
    id: 'jobdesk',
    title: 'Jobdesk',
    desc: 'Kelola tugas lengkap dengan PIC, divisi, tingkat prioritas, deadline, status pengerjaan, dan lampiran file.',
    icon: CheckSquare,
  },
  {
    id: 'divisi',
    title: 'Divisi & Anggota',
    desc: 'Atur struktur divisi, tunjuk koordinator, dan kelola hingga 30 anggota panitia tanpa batas hak akses.',
    icon: Users,
  },
  {
    id: 'timeline',
    title: 'Timeline',
    desc: 'Pantau jadwal acara melalui tampilan Kalender bulanan dan Gantt Chart yang terintegrasi otomatis dengan jobdesk.',
    icon: GanttChart,
  },
  {
    id: 'progress',
    title: 'Progress',
    desc: 'Perhitungan otomatis persentase kesiapan acara secara keseluruhan maupun untuk masing-masing divisi.',
    icon: TrendingUp,
  },
  {
    id: 'dokumen',
    title: 'Dokumen',
    desc: 'Unggah, unduh, kategorikan, dan hapus dokumen penting seperti proposal, rundown, RAB, dan panduan acara.',
    icon: FileText,
  },
];

export function LandingPage({ state, onEnterDashboard, onNavigate, onCopyLink }) {
  const event = state?.event;
  const stats = state?.stats || {
    overallProgress: 0,
    totalTasks: 0,
    completedTasks: 0,
    totalDivisions: 0,
    totalMembers: 0,
    maxUsers: 30,
  };
  const topDivisions = (state?.divisions || []).slice(0, 4);

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark">PH</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, color: 'var(--forest)', letterSpacing: '0.02em' }}>
                PANITIA HUB
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Manajemen Kepanitiaan</div>
            </div>
          </div>

          <nav className="landing-links" aria-label="Navigasi utama">
            <a href="#fitur">Fitur</a>
            <a href="#kolaborasi">Cara Kerja</a>
            <a href="#akses">Akses Terbuka</a>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCopyLink}>
              <Link2 size={14} />
              Salin Tautan
            </button>
            <button type="button" className="btn btn-forest btn-sm" onClick={onEnterDashboard}>
              Buka Dashboard
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div>
            <h1>Kelola satu acara besar, rapi bersama seluruh divisi.</h1>
            <p className="landing-lead">
              <strong>PANITIA HUB</strong> menyatukan jobdesk, struktur divisi, timeline, progres otomatis,
              dan dokumen kepanitiaan dalam satu tautan kolaboratif. Tanpa login, tanpa registrasi—langsung
              terhubung dan sinkron untuk hingga 30 anggota tim.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                id="btn-enter-dashboard"
                className="btn btn-primary btn-lg"
                onClick={onEnterDashboard}
              >
                Masuk ke Dashboard
                <ArrowRight size={17} />
              </button>
              <a href="#fitur" className="btn btn-secondary btn-lg">
                Lihat 6 Fitur Utama
              </a>
            </div>

            <div className="hero-meta-strip">
              <div className="hero-meta-item">
                <span className="hero-meta-val">{stats.totalDivisions}</span>
                <span className="hero-meta-lbl">Divisi Aktif</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-val">{stats.totalMembers}/{stats.maxUsers}</span>
                <span className="hero-meta-lbl">Anggota Panitia</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-val">{stats.totalTasks}</span>
                <span className="hero-meta-lbl">Total Jobdesk</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-val">{stats.overallProgress}%</span>
                <span className="hero-meta-lbl">Kesiapan Acara</span>
              </div>
            </div>
          </div>

          <div className="hero-preview-card" aria-label="Pratinjau langsung progres acara">
            <div className="preview-event-banner">
              <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'rgba(255,255,255,0.62)', marginBottom: 4 }}>
                Ruang Kerja Aktif
              </div>
              <h3>{event?.name || 'Festival Inovasi Nusantara 2027'}</h3>
              <div className="preview-event-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Calendar size={13} />
                  {event?.date_label || '14 – 15 Februari 2027'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={13} />
                  {event?.venue || 'Balai Kartini, Jakarta Selatan'}
                </span>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--forest)' }}>
                  Progres Keseluruhan Acara
                </span>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--green)' }}>
                  {stats.overallProgress}%
                </span>
              </div>
              <ProgressBar value={stats.overallProgress} size="lg" />
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 6 }}>
                {stats.completedTasks} dari {stats.totalTasks} jobdesk telah diselesaikan
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Ringkasan Progres Divisi
              </div>
              {topDivisions.map((div) => (
                <div key={div.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 500, color: 'var(--forest)' }}>
                      <span className="div-dot" style={{ background: div.color }} />
                      {div.name}
                    </span>
                    <span style={{ fontWeight: 700, color: 'var(--forest)' }}>{div.progress}%</span>
                  </div>
                  <ProgressBar value={div.progress} color={div.color} />
                </div>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={onEnterDashboard}
            >
              Kelola Semua Data Sekarang
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        <section className="landing-section" id="fitur">
          <div className="section-heading">
            <h2>Enam modul inti untuk koordinasi tanpa hambatan</h2>
            <p>
              Dirancang ringan dan fokus pada kebutuhan nyata panitia—setiap fitur langsung terhubung ke database bersama.
            </p>
          </div>

          <div className="feature-grid">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  className="feature-card"
                  style={{ textAlign: 'left', fontFamily: 'inherit' }}
                  onClick={() => onNavigate(mod.id)}
                >
                  <div className="feature-icon">
                    <Icon size={20} />
                  </div>
                  <h3>{mod.title}</h3>
                  <p>{mod.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="landing-section" id="kolaborasi" style={{ paddingTop: 12 }}>
          <div className="landing-cta-band" id="akses">
            <div>
              <h2>Satu tautan terbuka, seluruh tim langsung sinkron</h2>
              <p>
                Bagikan tautan halaman ini ke grup panitia Anda. Tidak perlu membuat akun atau mengatur peran—semua
                anggota dapat memperbarui tugas, mengunggah dokumen, dan memantau progres secara real-time.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-lg" onClick={onEnterDashboard}>
                Masuk ke Dashboard
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.22)' }}
                onClick={onCopyLink}
              >
                <Link2 size={16} />
                Salin Tautan Tim
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        PANITIA HUB — Ruang kerja kolaboratif ringan untuk manajemen kepanitiaan satu acara. Data tersimpan permanen di database.
      </footer>
    </div>
  );
}
