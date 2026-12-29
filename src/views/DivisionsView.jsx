import React, { useState } from 'react';
import {
  Crown,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { ProgressBar } from '../components/ProgressBar';

export function DivisionsView({
  state,
  onOpenNewDivision,
  onEditDivision,
  onRequestDeleteDivision,
  onOpenNewMember,
  onEditMember,
  onRequestDeleteMember,
}) {
  const [selectedDivId, setSelectedDivId] = useState('all');
  const { divisions, members, stats } = state;

  const visibleMembers = selectedDivId === 'all'
    ? members
    : members.filter((m) => String(m.division_id) === String(selectedDivId));

  const isAtCapacity = stats.totalMembers >= stats.maxUsers;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Divisi & Anggota</h1>
          <p>
            Kelola struktur divisi, koordinator, dan anggota panitia ({stats.totalMembers}/{stats.maxUsers} kuota pengguna terpakai).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onOpenNewDivision}>
            <Plus size={15} />
            Tambah Divisi
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onOpenNewMember(selectedDivId !== 'all' ? selectedDivId : null)}
            disabled={isAtCapacity}
            title={isAtCapacity ? `Maksimal ${stats.maxUsers} anggota tercapai` : 'Tambah anggota baru'}
          >
            <UserPlus size={15} />
            Tambah Anggota
          </button>
        </div>
      </div>

      {/* Divisions Cards */}
      <div className="divisions-grid">
        {divisions.map((div) => (
          <div key={div.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: div.color,
                    color: '#FFFFFF',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {div.code}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>{div.name}</h3>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {div.member_count} anggota · {div.task_count} jobdesk
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 2 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => onEditDivision(div)}
                  title="Edit divisi"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-icon"
                  onClick={() => onRequestDeleteDivision(div)}
                  title="Hapus divisi"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {div.description && (
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                {div.description}
              </p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--forest)', background: 'var(--offwhite)', padding: '7px 10px', borderRadius: 8 }}>
              <Crown size={14} color="var(--green)" />
              <span style={{ color: 'var(--ink-muted)' }}>Koordinator:</span>
              <strong style={{ marginLeft: 'auto' }}>{div.coordinator_name || 'Belum ditunjuk'}</strong>
            </div>

            <div style={{ marginTop: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                <span style={{ color: 'var(--ink-muted)' }}>Progres Divisi</span>
                <span style={{ fontWeight: 700, color: 'var(--forest)' }}>{div.progress}%</span>
              </div>
              <ProgressBar value={div.progress} color={div.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Members Directory */}
      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={17} color="var(--green)" />
            <h2 className="card-title">Daftar Anggota Panitia</h2>
            <span className="badge badge-div">{visibleMembers.length} orang</span>
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 180 }}
            value={selectedDivId}
            onChange={(e) => setSelectedDivId(e.target.value)}
          >
            <option value="all">Semua Divisi</option>
            {divisions.map((d) => (
              <option key={d.id} value={String(d.id)}>{d.name}</option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama Anggota</th>
                <th>Divisi</th>
                <th>Peran</th>
                <th>Kontak</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleMembers.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">Belum ada anggota pada divisi ini.</div>
                  </td>
                </tr>
              ) : (
                visibleMembers.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: 'var(--green-soft)',
                            color: 'var(--forest)',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {m.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--forest)' }}>{m.name}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span className="div-dot" style={{ background: m.division_color }} />
                        {m.division_name}
                      </span>
                    </td>
                    <td>
                      {m.is_coordinator ? (
                        <span className="badge badge-selesai">
                          <Crown size={11} />
                          Koordinator
                        </span>
                      ) : (
                        <span className="badge badge-todo">{m.role || 'Staf'}</span>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--ink-secondary)' }}>
                        <Phone size={12} />
                        {m.contact || '-'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onEditMember(m)}
                        title="Edit anggota"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-icon"
                        onClick={() => onRequestDeleteMember(m)}
                        title="Hapus anggota"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
