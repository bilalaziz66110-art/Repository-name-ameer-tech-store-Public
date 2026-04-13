import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Download, Trash2, RotateCcw, Database, Plus } from 'lucide-react';
import api from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function formatDate(d) {
  return new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function Backup() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoring, setRestoring] = useState(false);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const r = await api.get('/backup/list');
      setBackups(r.data);
    } catch { toast.error('Failed to load backups'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadBackups(); }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const r = await api.post('/backup/create');
      toast.success(`Backup created: ${r.data.name}`);
      loadBackups();
    } catch (err) { toast.error(err.response?.data?.error || 'Backup failed'); }
    finally { setCreating(false); }
  };

  const handleDownload = (filename) => {
    const token = localStorage.getItem('ats_token');
    const a = document.createElement('a');
    a.href = `/api/backup/download/${filename}`;
    a.setAttribute('download', filename);
    // Add auth via query param for file download
    fetch(`/api/backup/download/${filename}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => toast.error('Download failed'));
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/backup/${deleteTarget.name}`);
      toast.success('Backup deleted');
      setDeleteTarget(null);
      loadBackups();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
    finally { setDeleting(false); }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      await api.post(`/backup/restore/${restoreTarget.name}`);
      toast.success('Database restored! Please restart the server.');
      setRestoreTarget(null);
    } catch (err) { toast.error(err.response?.data?.error || 'Restore failed'); }
    finally { setRestoring(false); }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="page-header">
        <div><div className="page-title">Backup & Restore</div><div className="page-subtitle">Manage database backups</div></div>
        <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
          <Plus size={15} />{creating ? 'Creating...' : 'Create Backup'}
        </button>
      </div>

      {/* Info card */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px', background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <Database size={20} color="#2563EB" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 600, color: '#1E40AF', marginBottom: 4 }}>About Backups</div>
            <div style={{ fontSize: 13, color: '#3730A3', lineHeight: 1.6 }}>
              Backups are stored as SQLite database files. Create a backup before making major changes. 
              Restoring will replace your current data — a pre-restore backup is automatically created before each restore.
            </div>
          </div>
        </div>
      </div>

      {/* Backup list */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Backup Files</span>
          <span className="badge badge-primary">{backups.length} backups</span>
        </div>
        {loading ? (
          <div className="loading-center"><div className="loading-spinner" /></div>
        ) : backups.length === 0 ? (
          <div className="empty-state" style={{ padding: 60 }}>
            <Database size={40} />
            <div className="empty-state-title">No backups yet</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Click "Create Backup" to make your first backup</div>
          </div>
        ) : (
          <div className="table-container" style={{ borderRadius: 0, border: 'none', borderTop: '1px solid var(--border)' }}>
            <table>
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Size</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {backups.map(b => (
                  <tr key={b.name}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Database size={14} color="var(--primary)" />
                        <span className="imei-text" style={{ fontSize: 12 }}>{b.name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatBytes(b.size)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDate(b.created_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDownload(b.name)}
                          title="Download"
                          style={{ gap: 4, fontSize: 12 }}
                        >
                          <Download size={12} /> Download
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setRestoreTarget(b)}
                          title="Restore"
                          style={{ gap: 4, fontSize: 12, color: 'var(--warning)' }}
                        >
                          <RotateCcw size={12} /> Restore
                        </button>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => setDeleteTarget(b)}
                          title="Delete"
                        >
                          <Trash2 size={13} color="var(--danger)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Backup?"
        message={`Permanently delete "${deleteTarget?.name}"? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      <ConfirmModal
        open={!!restoreTarget}
        title="Restore Database?"
        message={`Restore from "${restoreTarget?.name}"? Your current data will be replaced. A pre-restore backup will be created automatically.`}
        onConfirm={handleRestore}
        onCancel={() => setRestoreTarget(null)}
        loading={restoring}
                      />
    </div>
  );
}
