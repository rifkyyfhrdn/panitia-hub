import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckSquare,
  FileText,
  GanttChart,
  Home,
  LayoutDashboard,
  Link2,
  Menu,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { api } from './lib/api';
import { LandingPage } from './views/LandingPage';
import { DashboardView } from './views/DashboardView';
import { JobdeskView } from './views/JobdeskView';
import { DivisionsView } from './views/DivisionsView';
import { TimelineView } from './views/TimelineView';
import { ProgressView } from './views/ProgressView';
import { DocumentsView } from './views/DocumentsView';
import {
  DivisionModal,
  DocumentModal,
  EventModal,
  MemberModal,
  TaskModal,
} from './components/FormModals';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastStack } from './components/ToastStack';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobdesk', label: 'Jobdesk', icon: CheckSquare },
  { id: 'divisi', label: 'Divisi & Anggota', icon: Users },
  { id: 'timeline', label: 'Timeline', icon: GanttChart },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'dokumen', label: 'Dokumen', icon: FileText },
];

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  jobdesk: 'Jobdesk',
  divisi: 'Divisi & Anggota',
  timeline: 'Timeline',
  progress: 'Progress Acara',
  dokumen: 'Dokumen',
};

function readInitialRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (NAV_ITEMS.some((i) => i.id === hash)) return hash;
  return 'landing';
}

export function App() {
  const [route, setRoute] = useState(readInitialRoute);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [actor, setActor] = useState(() => localStorage.getItem('panitia_actor') || 'Tim Panitia');
  const [jobdeskInitialDiv, setJobdeskInitialDiv] = useState('all');

  // Modals state
  const [taskModal, setTaskModal] = useState({ open: false, task: null });
  const [divisionModal, setDivisionModal] = useState({ open: false, division: null });
  const [memberModal, setMemberModal] = useState({ open: false, member: null, defaultDivId: null });
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null, loading: false });

  // Toasts
  const [toasts, setToasts] = useState([]);
  const pushToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setState(data);
    } catch (err) {
      pushToast(`Gagal memuat data: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  // Initial load & SSE real-time sync across all users
  useEffect(() => {
    fetchState();
    const es = new EventSource('/api/events');
    es.onopen = () => setConnected(true);
    es.onmessage = (evt) => {
      try {
        const payload = JSON.parse(evt.data);
        if (payload.type === 'data_changed') {
          fetchState();
        }
      } catch {
        // ignore heartbeat/invalid JSON
      }
    };
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, [fetchState]);

  useEffect(() => {
    const onHashChange = () => setRoute(readInitialRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem('panitia_actor', actor);
  }, [actor]);

  const navigate = (target, opts = {}) => {
    if (target === 'jobdesk') {
      setJobdeskInitialDiv(opts.divisionId || 'all');
    }
    setRoute(target);
    window.location.hash = target === 'landing' ? '' : `#/${target}`;
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyLink = async () => {
    const url = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Tautan ruang kerja berhasil disalin!');
    } catch {
      pushToast(`Salin tautan ini: ${url}`);
    }
  };

  // --- CRUD Handlers ---
  const handleSaveTask = async (formData, id) => {
    formData.append('actor', actor || 'Tim Panitia');
    const res = id ? await api.updateTask(id, formData) : await api.createTask(formData);
    setState(res.state);
    pushToast(id ? 'Jobdesk berhasil diperbarui.' : 'Jobdesk baru ditambahkan.');
  };

  const handleQuickStatus = async (task, newStatus) => {
    try {
      const res = await api.patchTaskStatus(task.id, newStatus, actor);
      setState(res.state);
      pushToast(`Status "${task.title}" diperbarui.`);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleSaveDivision = async (payload, id) => {
    const res = id
      ? await api.updateDivision(id, { ...payload, actor })
      : await api.createDivision({ ...payload, actor });
    setState(res.state);
    pushToast(id ? 'Divisi berhasil diperbarui.' : 'Divisi baru ditambahkan.');
  };

  const handleSaveMember = async (payload, id) => {
    const res = id
      ? await api.updateMember(id, { ...payload, actor })
      : await api.createMember({ ...payload, actor });
    setState(res.state);
    pushToast(id ? 'Data anggota diperbarui.' : 'Anggota baru ditambahkan.');
  };

  const handleUploadDocument = async (formData) => {
    const res = await api.uploadDocument(formData);
    setState(res.state);
    pushToast('Dokumen berhasil diunggah.');
  };

  const handleSaveEvent = async (payload) => {
    const nextState = await api.updateEvent({ ...payload, actor });
    setState(nextState);
    pushToast('Informasi acara berhasil diperbarui.');
  };

  const requestConfirm = (title, message, actionFn) => {
    setConfirmState({
      open: true,
      title,
      message,
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await actionFn();
          setConfirmState({ open: false, title: '', message: '', onConfirm: null, loading: false });
        } catch (err) {
          pushToast(err.message, 'error');
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  if (loading && !state) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--offwhite)', color: 'var(--forest)', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
        Memuat PANITIA HUB...
      </div>
    );
  }

  if (route === 'landing') {
    return (
      <>
        <LandingPage
          state={state}
          onEnterDashboard={() => navigate('dashboard')}
          onNavigate={(view) => navigate(view)}
          onCopyLink={handleCopyLink}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand" onClick={() => navigate('landing')} title="Kembali ke Landing Page">
          <div className="brand-mark">PH</div>
          <div className="brand-text">
            <span className="brand-name">PANITIA HUB</span>
            <span className="brand-sub">Ruang Kolaborasi Terbuka</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Menu utama">
          <div className="nav-section-label">Menu Utama</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const badge =
              item.id === 'jobdesk' ? state?.stats?.totalTasks :
              item.id === 'divisi' ? `${state?.stats?.totalMembers || 0}/${state?.stats?.maxUsers || 30}` :
              item.id === 'dokumen' ? state?.stats?.totalDocuments :
              null;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {badge !== null && badge !== undefined && (
                  <span className="nav-badge">{badge}</span>
                )}
              </button>
            );
          })}

          <div className="nav-section-label" style={{ marginTop: 14 }}>Lainnya</div>
          <button
            type="button"
            className="nav-item"
            onClick={() => navigate('landing')}
          >
            <Home size={17} />
            <span>Landing Page</span>
          </button>
          <button
            type="button"
            className="nav-item"
            onClick={handleCopyLink}
          >
            <Link2 size={17} />
            <span>Salin Tautan Tim</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sync-pill">
            <span className={`sync-dot ${connected ? '' : 'offline'}`} />
            <span>{connected ? 'Sinkron real-time aktif' : 'Menyambung ulang...'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu size={18} />
            </button>
            <span className="topbar-title">{VIEW_TITLES[route] || 'Dashboard'}</span>
          </div>

          <div className="topbar-right">
            <div className="actor-chip" title="Nama ini dicatat pada riwayat aktivitas (tanpa login)">
              <User size={13} />
              <span style={{ color: 'var(--ink-muted)' }}>Aksi sebagai:</span>
              <input
                type="text"
                value={actor}
                onChange={(e) => setActor(e.target.value)}
                placeholder="Nama Anda"
                aria-label="Nama untuk riwayat aktivitas"
              />
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyLink}>
              <Link2 size={14} />
              Bagikan
            </button>
          </div>
        </header>

        <main className="page-content">
          {state && route === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={navigate}
              onOpenNewTask={() => setTaskModal({ open: true, task: null })}
              onEditTask={(task) => setTaskModal({ open: true, task })}
              onOpenEventSettings={() => setEventModalOpen(true)}
            />
          )}

          {state && route === 'jobdesk' && (
            <JobdeskView
              key={jobdeskInitialDiv}
              state={state}
              initialDivisionFilter={jobdeskInitialDiv}
              onOpenNewTask={() => setTaskModal({ open: true, task: null })}
              onEditTask={(task) => setTaskModal({ open: true, task })}
              onQuickStatus={handleQuickStatus}
              onRequestDeleteTask={(task) =>
                requestConfirm(
                  'Hapus Jobdesk',
                  `Apakah Anda yakin ingin menghapus jobdesk "${task.title}"? Data dan lampirannya akan dihapus permanen.`,
                  async () => {
                    const res = await api.deleteTask(task.id, actor);
                    setState(res.state);
                    pushToast('Jobdesk berhasil dihapus.');
                  }
                )
              }
            />
          )}

          {state && route === 'divisi' && (
            <DivisionsView
              state={state}
              onOpenNewDivision={() => setDivisionModal({ open: true, division: null })}
              onEditDivision={(division) => setDivisionModal({ open: true, division })}
              onRequestDeleteDivision={(division) =>
                requestConfirm(
                  'Hapus Divisi',
                  `Menghapus divisi "${division.name}" juga akan menghapus anggota dan jobdesk terkait di dalamnya. Lanjutkan?`,
                  async () => {
                    const res = await api.deleteDivision(division.id, actor);
                    setState(res.state);
                    pushToast('Divisi berhasil dihapus.');
                  }
                )
              }
              onOpenNewMember={(divId) => setMemberModal({ open: true, member: null, defaultDivId: divId })}
              onEditMember={(member) => setMemberModal({ open: true, member, defaultDivId: null })}
              onRequestDeleteMember={(member) =>
                requestConfirm(
                  'Hapus Anggota',
                  `Apakah Anda yakin ingin menghapus "${member.name}" dari daftar panitia?`,
                  async () => {
                    const res = await api.deleteMember(member.id, actor);
                    setState(res.state);
                    pushToast('Anggota berhasil dihapus.');
                  }
                )
              }
            />
          )}

          {state && route === 'timeline' && (
            <TimelineView
              state={state}
              onEditTask={(task) => setTaskModal({ open: true, task })}
              onOpenNewTask={() => setTaskModal({ open: true, task: null })}
            />
          )}

          {state && route === 'progress' && (
            <ProgressView state={state} onNavigate={navigate} />
          )}

          {state && route === 'dokumen' && (
            <DocumentsView
              state={state}
              onOpenUploadDoc={() => setDocModalOpen(true)}
              onRequestDeleteDoc={(doc) =>
                requestConfirm(
                  'Hapus Dokumen',
                  `Apakah Anda yakin ingin menghapus dokumen "${doc.title}" (${doc.file_name})?`,
                  async () => {
                    const res = await api.deleteDocument(doc.id, actor);
                    setState(res.state);
                    pushToast('Dokumen berhasil dihapus.');
                  }
                )
              }
            />
          )}
        </main>
      </div>

      {/* Reusable Modals */}
      <TaskModal
        open={taskModal.open}
        task={taskModal.task}
        divisions={state?.divisions || []}
        members={state?.members || []}
        defaultDivisionId={jobdeskInitialDiv !== 'all' ? jobdeskInitialDiv : undefined}
        onClose={() => setTaskModal({ open: false, task: null })}
        onSave={handleSaveTask}
      />

      <DivisionModal
        open={divisionModal.open}
        division={divisionModal.division}
        members={state?.members || []}
        onClose={() => setDivisionModal({ open: false, division: null })}
        onSave={handleSaveDivision}
      />

      <MemberModal
        open={memberModal.open}
        member={memberModal.member}
        divisions={state?.divisions || []}
        defaultDivisionId={memberModal.defaultDivId}
        onClose={() => setMemberModal({ open: false, member: null, defaultDivId: null })}
        onSave={handleSaveMember}
      />

      <DocumentModal
        open={docModalOpen}
        divisions={state?.divisions || []}
        defaultActor={actor}
        onClose={() => setDocModalOpen(false)}
        onUpload={handleUploadDocument}
      />

      <EventModal
        open={eventModalOpen}
        event={state?.event}
        onClose={() => setEventModalOpen(false)}
        onSave={handleSaveEvent}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null, loading: false })}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}

export default App;
