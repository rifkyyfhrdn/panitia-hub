import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Eye, ListTodo } from 'lucide-react';
import { ProgressBar } from '../components/ProgressBar';
import { StatCard } from '../components/StatCard';

export function ProgressView({ state, onNavigate }) {
  const { stats, divisions } = state;

  const total = stats.totalTasks || 1;
  const breakdown = [
    { label: 'Selesai', count: stats.completedTasks, pct: Math.round((stats.completedTasks / total) * 100), color: '#172B27' },
    { label: 'Review', count: stats.reviewTasks, pct: Math.round((stats.reviewTasks / total) * 100), color: '#9A6B21' },
    { label: 'Sedang Proses', count: stats.inProgressTasks, pct: Math.round((stats.inProgressTasks / total) * 100), color: '#246B55' },
    { label: 'Belum Mulai', count: stats.todoTasks, pct: Math.round((stats.todoTasks / total) * 100), color: '#8A9993' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>Progress Acara</h1>
          <p>Perhitungan otomatis kesiapan acara berdasarkan progres setiap jobdesk di seluruh divisi.</p>
        </div>
      </div>

      {/* Hero Overall Progress */}
      <section
        className="card"
        style={{
          background: 'var(--forest)',
          color: '#FFFFFF',
          borderColor: 'var(--forest)',
          padding: 28,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'rgba(255,255,255,0.65)' }}>
              Kesiapan Keseluruhan Acara
            </div>
            <h2 style={{ color: '#FFFFFF', fontSize: 22, marginTop: 4 }}>{state.event?.name}</h2>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 44, fontWeight: 800, lineHeight: 1 }}>
            {stats.overallProgress}%
          </div>
        </div>

        <div style={{ width: '100%', height: 14, background: 'rgba(255,255,255,0.14)', borderRadius: 99, overflow: 'hidden' }}>
          <div
            style={{
              width: `${stats.overallProgress}%`,
              height: '100%',
              background: '#53C29B',
              borderRadius: 99,
              transition: 'width 0.4s ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', fontSize: 13, color: 'rgba(255,255,255,0.82)' }}>
          <span><strong>{stats.completedTasks}</strong> jobdesk selesai</span>
          <span><strong>{stats.inProgressTasks + stats.reviewTasks}</strong> sedang berjalan/review</span>
          <span><strong>{stats.todoTasks}</strong> belum dimulai</span>
          <span><strong>{stats.totalDivisions}</strong> divisi aktif</span>
        </div>
      </section>

      <div className="stat-grid">
        <StatCard label="Selesai" value={stats.completedTasks} subtitle="100% tuntas" icon={CheckCircle2} />
        <StatCard label="Review" value={stats.reviewTasks} subtitle="Menunggu finalisasi" icon={Eye} iconBg="#FAF2E3" iconColor="#8C5E14" />
        <StatCard label="Sedang Proses" value={stats.inProgressTasks} subtitle="Aktif dikerjakan" icon={Clock} />
        <StatCard label="Belum Mulai" value={stats.todoTasks} subtitle="Dijadwalkan" icon={ListTodo} iconBg="#F1F4F2" iconColor="#55645F" />
      </div>

      {/* Stacked Status Bar */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Distribusi Status Jobdesk</h2>
            <p className="card-subtitle">Proporsi seluruh {stats.totalTasks} tugas berdasarkan tahapan pengerjaan</p>
          </div>
        </div>

        <div style={{ display: 'flex', height: 18, borderRadius: 99, overflow: 'hidden', gap: 2, marginBottom: 16 }}>
          {breakdown.map((b) => (
            b.count > 0 && (
              <div
                key={b.label}
                style={{ width: `${(b.count / total) * 100}%`, background: b.color }}
                title={`${b.label}: ${b.count} tugas (${b.pct}%)`}
              />
            )
          ))}
        </div>

        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
          {breakdown.map((b) => (
            <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: b.color }} />
              <span style={{ color: 'var(--ink-secondary)' }}>{b.label}:</span>
              <strong>{b.count} ({b.pct}%)</strong>
            </div>
          ))}
        </div>
      </section>

      {/* Division Breakdown */}
      <div className="divisions-grid">
        {divisions.map((div) => (
          <div key={div.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span className="div-dot" style={{ background: div.color }} />
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>{div.name}</h3>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Koordinator: {div.coordinator_name || 'Belum ditunjuk'}
                </div>
              </div>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: div.color }}>
                {div.progress}%
              </span>
            </div>

            <ProgressBar value={div.progress} color={div.color} size="lg" />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, textAlign: 'center', background: 'var(--offwhite)', borderRadius: 10, padding: '10px 6px' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--forest)' }}>{div.done_count}</div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Selesai</div>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#8C5E14' }}>{div.review_count}</div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Review</div>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--green)' }}>{div.in_progress_count}</div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Proses</div>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--ink-muted)' }}>{div.todo_count}</div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Belum</div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 'auto' }}
              onClick={() => onNavigate('jobdesk', { divisionId: String(div.id) })}
            >
              Lihat Jobdesk Divisi
              <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
