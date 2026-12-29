import React from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FilePlus2,
  ListTodo,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { ProgressBar } from '../components/ProgressBar';
import {
  daysUntil,
  formatDateID,
  formatRelativeTime,
  PRIORITY_META,
  STATUS_META,
} from '../lib/format';

export function DashboardView({
  state,
  onNavigate,
  onOpenNewTask,
  onEditTask,
  onOpenEventSettings,
}) {
  const { event, stats, divisions, tasks, activities } = state;

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'selesai')
    .slice(0, 6);

  const eventDaysLeft = daysUntil(event?.target_date);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1>{event?.name || 'Dashboard Kepanitiaan'}</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={14} />
              {event?.date_label}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={14} />
              {event?.venue}
            </span>
            {eventDaysLeft !== null && (
              <span className="badge badge-proses">
                {eventDaysLeft > 0 ? `H-${eventDaysLeft} Menuju Acara` : eventDaysLeft === 0 ? 'Hari H Acara' : 'Acara Telah Berlalu'}
              </span>
            )}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onOpenEventSettings}>
            <Pencil size={15} />
            Edit Info Acara
          </button>
          <button type="button" className="btn btn-primary" onClick={onOpenNewTask}>
            <Plus size={16} />
            Tambah Jobdesk
          </button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="stat-grid">
        <StatCard
          label="Progres Acara"
          value={`${stats.overallProgress}%`}
          subtitle={`${stats.completedTasks} dari ${stats.totalTasks} jobdesk selesai`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Total Jobdesk"
          value={stats.totalTasks}
          subtitle={`${stats.inProgressTasks} proses · ${stats.reviewTasks} review · ${stats.todoTasks} belum`}
          icon={ListTodo}
        />
        <StatCard
          label="Anggota Panitia"
          value={`${stats.totalMembers}/${stats.maxUsers}`}
          subtitle={`Tersebar di ${stats.totalDivisions} divisi aktif`}
          icon={Users}
        />
        <StatCard
          label="Perlu Perhatian"
          value={stats.overdueTasks}
          subtitle={stats.overdueTasks > 0 ? 'Jobdesk melewati deadline' : 'Semua jadwal tepat waktu'}
          icon={AlertCircle}
          iconBg={stats.overdueTasks > 0 ? '#FCECEB' : undefined}
          iconColor={stats.overdueTasks > 0 ? '#992F2B' : undefined}
        />
      </div>

      <div className="dash-grid">
        {/* Progress per Division */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Progres per Divisi</h2>
              <p className="card-subtitle">Dihitung otomatis dari rata-rata progres seluruh jobdesk tiap divisi</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('progress')}
            >
              Detail
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {divisions.length === 0 ? (
              <div className="empty-state">Belum ada divisi terdaftar.</div>
            ) : (
              divisions.map((div) => (
                <div
                  key={div.id}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6, cursor: 'pointer' }}
                  onClick={() => onNavigate('jobdesk', { divisionId: String(div.id) })}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <span className="div-dot" style={{ background: div.color }} />
                      <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--forest)' }}>
                        {div.name}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        ({div.done_count}/{div.task_count} selesai)
                      </span>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--forest)' }}>
                      {div.progress}%
                    </span>
                  </div>
                  <ProgressBar value={div.progress} color={div.color} />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Upcoming Deadlines */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Deadline Terdekat</h2>
              <p className="card-subtitle">Jobdesk aktif yang paling dekat jatuh tempo</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('timeline')}
            >
              Timeline
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="list-stack">
            {upcomingDeadlines.length === 0 ? (
              <div className="empty-state">Semua jobdesk telah selesai.</div>
            ) : (
              upcomingDeadlines.map((task) => {
                const dLeft = daysUntil(task.deadline);
                const statusInfo = STATUS_META[task.status] || STATUS_META.belum;
                const prioInfo = PRIORITY_META[task.priority] || PRIORITY_META.sedang;
                return (
                  <div
                    key={task.id}
                    className="list-item"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onEditTask(task)}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--forest)' }}>
                        {task.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <span className="div-dot" style={{ background: task.division_color }} />
                          {task.division_name}
                        </span>
                        <span>· {task.pic_name || 'Belum ada PIC'}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        <span className={`badge ${statusInfo.badgeClass}`}>{statusInfo.label}</span>
                        <span className={`badge ${prioInfo.badgeClass}`}>{prioInfo.label}</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: dLeft < 0 ? '#992F2B' : 'var(--forest)' }}>
                        {formatDateID(task.deadline)}
                      </div>
                      <div style={{ fontSize: 11.5, color: dLeft < 0 ? '#992F2B' : 'var(--ink-muted)', marginTop: 2, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} />
                        {dLeft < 0
                          ? `Lewat ${Math.abs(dLeft)} hr`
                          : dLeft === 0
                          ? 'Hari ini'
                          : `${dLeft} hr lagi`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Aktivitas Terbaru</h2>
            <p className="card-subtitle">Riwayat perubahan otomatis dari seluruh anggota panitia</p>
          </div>
          <span className="badge badge-div">{activities.length} catatan</span>
        </div>

        <div className="list-stack">
          {activities.slice(0, 8).map((act) => {
            const isDelete = act.action === 'hapus';
            const isUpload = act.action === 'upload';
            return (
              <div key={act.id} className="list-item">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, minWidth: 0, flex: 1 }}>
                  <div className={`activity-dot ${isDelete ? 'hapus' : ''}`}>
                    {isDelete ? (
                      <Trash2 size={13} />
                    ) : isUpload ? (
                      <FilePlus2 size={13} />
                    ) : (
                      <Activity size={13} />
                    )}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, color: 'var(--forest)' }}>{act.summary}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      oleh <strong>{act.actor}</strong> · {act.entity}
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: 12, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(act.created_at)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
