import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Link2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOC_CATEGORIES, formatFileSize } from '../lib/format';

export function DocumentsView({ state, onOpenUploadDoc, onRequestDeleteDoc }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.documents.filter((doc) => {
      if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;
      if (q) {
        const hay = `${doc.title} ${doc.description} ${doc.file_name} ${doc.external_url || ''} ${doc.category} ${doc.uploaded_by}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.documents, search, categoryFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1>Dokumen Panitia</h1>
          <p>Simpan file atau tautan (Google Drive, Docs, Figma, dll.), kategorikan, unduh, dan kelola bersama tim.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenUploadDoc}>
          <Upload size={15} />
          Tambah Dokumen
        </button>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Cari nama dokumen, file, tautan, atau pengunggah..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            {DOC_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FileText size={28} />
            <div>Belum ada dokumen pada kategori ini.</div>
          </div>
        </div>
      ) : (
        <div className="docs-grid">
          {filteredDocs.map((doc) => {
            const isLink = doc.doc_type === 'link' || Boolean(doc.external_url);
            return (
              <div key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: 'var(--green-soft)',
                      color: 'var(--green)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {isLink ? <Link2 size={20} /> : <FileText size={20} />}
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {isLink && <span className="badge badge-proses">Tautan</span>}
                    <span className="badge badge-div">{doc.category}</span>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--forest)' }}>{doc.title}</h3>
                  {doc.description && (
                    <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.5 }}>
                      {doc.description}
                    </p>
                  )}
                </div>

                <div style={{ fontSize: 12, color: 'var(--ink-muted)', background: 'var(--offwhite)', padding: '8px 10px', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500, color: 'var(--forest)' }}>
                    {isLink ? doc.external_url : doc.file_name}
                  </div>
                  <div>
                    {isLink ? 'Tautan Eksternal' : formatFileSize(doc.file_size)} · {doc.division_name || 'Umum'} · {doc.uploaded_by}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  {isLink ? (
                    <a
                      href={doc.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                    >
                      <ExternalLink size={14} />
                      Buka Tautan
                    </a>
                  ) : (
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                    >
                      <Download size={14} />
                      Unduh
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-icon"
                    style={{ height: 32, width: 32 }}
                    onClick={() => onRequestDeleteDoc(doc)}
                    title="Hapus dokumen"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
