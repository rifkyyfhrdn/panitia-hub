import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  GanttChart,
  Plus,
} from 'lucide-react';
import { formatDateID } from '../lib/format';

const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function parseISO(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function TimelineView({ state, onEditTask, onOpenNewTask }) {
  const [mode, setMode] = useState('gantt'); // 'gantt' | 'calendar'
  const [divFilter, setDivFilter] = useState('all');
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);
  const [calMonth, setCalMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const tasks = useMemo(() => {
    return state.tasks.filter(
      (t) => divFilter === 'all' || String(t.division_id) === String(divFilter)
    );
  }, [state.tasks, divFilter]);

  // Calendar Grid calculation (Monday-first)
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0
    const gridStart = new Date(year, month, 1 - startOffset);

    const days = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const iso = toISO(d);
      days.push({
        date: d,
        iso,
        inMonth: d.getMonth() === month,
        isToday: d.getTime() === today.getTime(),
        tasks: tasks.filter((t) => t.deadline === iso),
      });
    }
    return days;
  }, [calMonth, tasks, today]);

  // Gantt range calculation
  const ganttMeta = useMemo(() => {
    if (tasks.length === 0) {
      const start = new Date(today);
      start.setDate(start.getDate() - 7);
      const end = new Date(today);
      end.setDate(end.getDate() + 45);
      return { start, end, totalDays: 52, ticks: [] };
    }
    const minTs = Math.min(...tasks.map((t) => parseISO(t.start_date || t.deadline).getTime()), today.getTime());
    const maxTs = Math.max(...tasks.map((t) => parseISO(t.deadline).getTime()), today.getTime());
    const start = new Date(minTs);
    start.setDate(start.getDate() - 3);
    const end = new Date(maxTs);
    end.setDate(end.getDate() + 5);
    const totalDays = Math.max(14, Math.round((end - start) / 86400000));

    const ticks = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      ticks.push({
        label: cursor.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        offsetPct: ((cursor - start) / 86400000 / totalDays) * 100,
      });
      cursor.setDate(cursor.getDate() + 7);
    }
    return { start, end, totalDays, ticks };
  }, [tasks, today]);

  const todayPct = ((today - ganttMeta.start) / 86400000 / ganttMeta.totalDays) * 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Timeline Acara</h1>
          <p>Pantau jadwal seluruh jobdesk dalam tampilan Gantt Chart dan Kalender bulanan.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewTask}>
          <Plus size={16} />
          Tambah Jobdesk
        </button>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div className="segmented" role="tablist">
            <button
              type="button"
              className={`seg-btn ${mode === 'gantt' ? 'active' : ''}`}
              onClick={() => setMode('gantt')}
            >
              <GanttChart size={15} />
              Gantt Chart
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'calendar' ? 'active' : ''}`}
              onClick={() => setMode('calendar')}
            >
              <CalendarIcon size={15} />
              Kalender
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {mode === 'calendar' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-icon"
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft size={16} />
                </button>
                <span style={{ fontWeight: 700, fontSize: 14, minWidth: 140, textAlign: 'center', color: 'var(--forest)' }}>
                  {MONTH_NAMES[calMonth.getMonth()]} {calMonth.getFullYear()}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-icon"
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            <select
              className="select"
              value={divFilter}
              onChange={(e) => setDivFilter(e.target.value)}
            >
              <option value="all">Semua Divisi</option>
              {state.divisions.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {mode === 'gantt' ? (
        <div className="gantt-wrap">
          <div className="gantt-row">
            <div className="gantt-header-label">Jobdesk & Divisi</div>
            <div className="gantt-timeline-head" style={{ position: 'relative', height: 38 }}>
              {ganttMeta.ticks.filter((t) => t.offsetPct <= 91).map((tick, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${tick.offsetPct}%`,
                    top: 0,
                    bottom: 0,
                    borderLeft: idx === 0 ? 'none' : '1px solid var(--border)',
                    padding: '10px 6px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--ink-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tick.label}
                </div>
              ))}
            </div>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">Belum ada jobdesk untuk ditampilkan pada Gantt Chart.</div>
          ) : (
            tasks.map((task) => {
              const s = parseISO(task.start_date || task.deadline);
              const e = parseISO(task.deadline);
              const leftPct = Math.max(0, ((s - ganttMeta.start) / 86400000 / ganttMeta.totalDays) * 100);
              const rawWidth = (Math.max(1, (e - s) / 86400000 + 1) / ganttMeta.totalDays) * 100;
              const widthPct = Math.min(100 - leftPct, Math.max(3, rawWidth));

              return (
                <div key={task.id} className="gantt-row">
                  <div className="gantt-label" onClick={() => onEditTask(task)}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--forest)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {task.title}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span className="div-dot" style={{ background: task.division_color }} />
                      {task.division_code} · {formatDateID(task.deadline)}
                    </span>
                  </div>
                  <div className="gantt-track">
                    {todayPct >= 0 && todayPct <= 100 && (
                      <div className="gantt-today-line" style={{ left: `${todayPct}%` }} title="Hari ini" />
                    )}
                    <div
                      className="gantt-bar"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        background: task.division_color,
                        opacity: task.status === 'selesai' ? 0.65 : 1,
                      }}
                      title={`${task.title} (${formatDateID(task.start_date)} – ${formatDateID(task.deadline)}) • ${task.progress}%`}
                      onClick={() => onEditTask(task)}
                    >
                      {task.progress}% · {task.pic_name ? task.pic_name.split(' ')[0] : task.division_code}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 14 }}>
          <div className="calendar-grid">
            {DAY_NAMES.map((dn) => (
              <div key={dn} className="cal-head">{dn}</div>
            ))}
            {calendarDays.map((day) => (
              <div
                key={day.iso}
                className={`cal-cell ${day.inMonth ? '' : 'other-month'} ${day.isToday ? 'today' : ''}`}
              >
                <span className="cal-date">{day.date.getDate()}</span>
                {day.tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    className={`cal-event ${task.status === 'selesai' ? 'done' : ''}`}
                    style={{ background: task.division_color }}
                    title={`${task.title} — ${task.division_name}`}
                    onClick={() => onEditTask(task)}
                  >
                    {task.title}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
