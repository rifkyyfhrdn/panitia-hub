import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ProgressBar } from '../components/ProgressBar';
import {
  formatDateID,
  PRIORITY_META,
  STATUS_META,
  daysUntil,
} from '../lib/format';

export function JobdeskView({
  state,
  initialDivisionFilter = 'all',
  onOpenNewTask,
  onEditTask,
  onQuickStatus,
  onRequestDeleteTask,
}) {
  const [search, setSearch] = useState('');
  const [divFilter, setDivFilter] = useState(initialDivisionFilter);
  const [statusFilter, setStatusFilter] = useState('all');
  const [prioFilter, setPrioFilter] = useState('all');

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks.filter((t) => {
      if (divFilter !== 'all' && String(t.division_id) !== String(divFilter)) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (prioFilter !== 'all' && t.priority !== prioFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.pic_name || ''} ${t.division_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.tasks, search, divFilter, statusFilter, prioFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Jobdesk Kepanitiaan</h1>
          <p>Kelola seluruh tugas lintas divisi, penanggung jawab, prioritas, deadline, dan lampiran.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewTask}>
          <Plus size={16} />
          Tambah Jobdesk
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 14 }}>
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Cari judul tugas, PIC, atau divisi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" value={divFilter} onChange={(e) => setDivFilter(e.target.value)}>
            <option value="all">Semua Divisi</option>
            {state.divisions.map((d) => (
              <option key={d.id} value={String(d.id)}>{d.name}</option>
            ))}
          </select>

          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Semua Status</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          <select className="select" value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)}>
            <option value="all">Semua Prioritas</option>
            {Object.entries(PRIORITY_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Jobdesk</th>
                <th>Divisi & PIC</th>
                <th>Prioritas</th>
                <th>Deadline</th>
                <th>Status</th>
                <th style={{ minWidth: 120 }}>Progres</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      Tidak ada jobdesk yang sesuai dengan filter.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const prio = PRIORITY_META[task.priority] || PRIORITY_META.sedang;
                  const dLeft = daysUntil(task.deadline);
                  const isOverdue = task.status !== 'selesai' && dLeft !== null && dLeft < 0;
                  return (
                    <tr key={task.id}>
                      <td>
                        <div className="task-title-cell">{task.title}</div>
                        {task.description && <div className="task-desc-cell">{task.description}</div>}
                        {task.attachment_url ? (
                          <a
                            href={task.attachment_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              marginTop: 5,
                              fontSize: 11.5,
                              color: 'var(--green)',
                              fontWeight: 600,
                            }}
                          >
                            <ExternalLink size={12} />
                            {task.attachment_name || 'Buka Tautan'}
                          </a>
                        ) : task.attachment_name ? (
                          <a
                            href={`/api/tasks/${task.id}/attachment`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              marginTop: 5,
                              fontSize: 11.5,
                              color: 'var(--green)',
                              fontWeight: 600,
                            }}
                          >
                            <Paperclip size={12} />
                            {task.attachment_name}
                          </a>
                        ) : null}
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 500 }}>
                          <span className="div-dot" style={{ background: task.division_color }} />
                          {task.division_name}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                          PIC: {task.pic_name || 'Belum ditentukan'}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${prio.badgeClass}`}>{prio.label}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: isOverdue ? '#992F2B' : 'var(--forest)' }}>
                          {formatDateID(task.deadline)}
                        </div>
                        {task.status !== 'selesai' && (
                          <div style={{ fontSize: 11.5, color: isOverdue ? '#992F2B' : 'var(--ink-muted)' }}>
                            {isOverdue ? `Terlambat ${Math.abs(dLeft)} hr` : dLeft === 0 ? 'Hari ini' : `${dLeft} hr lagi`}
                          </div>
                        )}
                      </td>
                      <td>
                        <select
                          className="inline-status-select"
                          value={task.status}
                          onChange={(e) => onQuickStatus(task, e.target.value)}
                          aria-label={`Ubah status ${task.title}`}
                        >
                          {Object.entries(STATUS_META).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <ProgressBar value={task.progress} color={task.division_color} showLabel />
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onEditTask(task)}
                          title="Edit jobdesk"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-icon"
                          onClick={() => onRequestDeleteTask(task)}
                          title="Hapus jobdesk"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
