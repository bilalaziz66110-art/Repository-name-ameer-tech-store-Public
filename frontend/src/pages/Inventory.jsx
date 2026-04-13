import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Package, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { useSettings } from '../context/SettingsContext';

const EMPTY_FORM = {
  imei: '',
  brand: '',
  model: '',
  variant: '',
  purchase_price: '',
  sale_price: '',
};

export default function Inventory() {
  const { fmt } = useSettings();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [bulkBase, setBulkBase] = useState({
    brand: '',
    model: '',
    variant: '',
    purchase_price: '',
    sale_price: '',
  });
  const [bulkText, setBulkText] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory');
      const rows = Array.isArray(res.data) ? res.data : [];
      setData(rows);
    } catch (err) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = data.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;

    return (
      String(item.imei || '').toLowerCase().includes(q) ||
      String(item.brand || '').toLowerCase().includes(q) ||
      String(item.model || '').toLowerCase().includes(q) ||
      String(item.variant || '').toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.imei || !form.brand || !form.model || !form.variant) {
      toast.error('IMEI, Brand, Model, Variant required');
      return;
    }

    try {
      await api.post('/inventory', {
        mobiles: [
          {
            brand: form.brand,
            model: form.model,
            variant: form.variant,
            imei: form.imei,
            purchase_price: Number(form.purchase_price || 0),
            sale_price: Number(form.sale_price || 0),
          },
        ],
      });

      toast.success('IMEI added successfully');
      setForm(EMPTY_FORM);
      setShowAddModal(false);
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Save error');
    }
  };

  const handleBulkAdd = async () => {
    const imeis = bulkText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!bulkBase.brand || !bulkBase.model || !bulkBase.variant) {
      toast.error('Brand, Model, Variant required');
      return;
    }

    if (imeis.length === 0) {
      toast.error('Paste at least one IMEI');
      return;
    }

    try {
      await api.post('/inventory', {
        mobiles: imeis.map((imei) => ({
          brand: bulkBase.brand,
          model: bulkBase.model,
          variant: bulkBase.variant,
          imei,
          purchase_price: Number(bulkBase.purchase_price || 0),
          sale_price: Number(bulkBase.sale_price || 0),
        })),
      });

      toast.success(`${imeis.length} IMEI(s) added`);
      setShowBulkModal(false);
      setBulkText('');
      setBulkBase({
        brand: '',
        model: '',
        variant: '',
        purchase_price: '',
        sale_price: '',
      });
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Bulk save error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      toast.error('Inventory delete route abhi backend me add nahi hai');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20,
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Inventory</h2>
          <p style={{ margin: '6px 0 0', color: '#6b7280' }}>
            IMEI-based stock management
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowBulkModal(true)}
            style={btnOutline}
          >
            <Plus size={15} />
            Bulk Add
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            style={btnPrimary}
          >
            <Plus size={15} />
            Add IMEI
          </button>
        </div>
      </div>

      <div style={cardStyle}>
        <div style={{ position: 'relative', maxWidth: 340 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#6b7280',
            }}
          />
          <input
            type="text"
            placeholder="Search IMEI, brand, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px 10px 32px',
              border: '1px solid #d1d5db',
              borderRadius: 10,
              outline: 'none',
            }}
          />
        </div>
      </div>

      <div style={{ ...cardStyle, marginTop: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 700 }}>IMEI List</div>
          <div
            style={{
              background: '#eff6ff',
              color: '#2563eb',
              padding: '6px 10px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {filteredData.length} unit(s)
          </div>
        </div>

        {loading ? (
          <div style={emptyBox}>Loading...</div>
        ) : filteredData.length === 0 ? (
          <div style={emptyBox}>
            <Package size={36} />
            <div style={{ marginTop: 10, fontWeight: 600 }}>No items found</div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>IMEI</th>
                  <th style={thStyle}>Brand</th>
                  <th style={thStyle}>Model</th>
                  <th style={thStyle}>Variant</th>
                  <th style={thStyle}>Purchase Price</th>
                  <th style={thStyle}>Sale Price</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item) => (
                  <tr key={item.id}>
                    <td style={tdStyle}>{item.imei}</td>
                    <td style={tdStyle}>{item.brand}</td>
                    <td style={tdStyle}>{item.model}</td>
                    <td style={tdStyle}>{item.variant}</td>
                    <td style={tdStyle}>{fmt(item.purchase_price)}</td>
                    <td style={tdStyle}>{fmt(item.sale_price)}</td>
                    <td style={tdStyle}>
                      <span
                        style={{
                          background:
                            item.status === 'IN_STOCK' ? '#dcfce7' : '#e5e7eb',
                          color:
                            item.status === 'IN_STOCK' ? '#166534' : '#374151',
                          padding: '4px 8px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {item.status === 'IN_STOCK' ? 'In Stock' : item.status}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <button
                        onClick={() => setDeleteTarget(item)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#ef4444',
                        }}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddModal && (
        <div style={overlayStyle} onClick={() => setShowAddModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ margin: 0 }}>Add New IMEI</h3>
              <button
                onClick={() => setShowAddModal(false)}
                style={closeBtnStyle}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={formGrid}>
                <div>
                  <label style={labelStyle}>IMEI *</label>
                  <input
                    style={inputStyle}
                    value={form.imei}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, imei: e.target.value }))
                    }
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Brand *</label>
                  <input
                    style={inputStyle}
                    value={form.brand}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, brand: e.target.value }))
                    }
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Model *</label>
                  <input
                    style={inputStyle}
                    value={form.model}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, model: e.target.value }))
                    }
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Variant *</label>
                  <input
                    style={inputStyle}
                    value={form.variant}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, variant: e.target.value }))
                    }
                    required
                  />
                </div>

                <div>
                  <label style={labelStyle}>Purchase Price</label>
                  <input
                    type="number"
                    style={inputStyle}
                    value={form.purchase_price}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        purchase_price: e.target.value,
                      }))
                    }
                  />
                </div>

                <div>
                  <label style={labelStyle}>Sale Price</label>
                  <input
                    type="number"
                    style={inputStyle}
                    value={form.sale_price}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sale_price: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div style={footerStyle}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={btnOutline}
                >
                  Cancel
                </button>
                <button type="submit" style={btnPrimary}>
                  Add IMEI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div style={overlayStyle} onClick={() => setShowBulkModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ margin: 0 }}>Bulk Add IMEIs</h3>
              <button
                onClick={() => setShowBulkModal(false)}
                style={closeBtnStyle}
              >
                ✕
              </button>
            </div>

            <div style={formGrid}>
              <div>
                <label style={labelStyle}>Brand *</label>
                <input
                  style={inputStyle}
                  value={bulkBase.brand}
                  onChange={(e) =>
                    setBulkBase((f) => ({ ...f, brand: e.target.value }))
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Model *</label>
                <input
                  style={inputStyle}
                  value={bulkBase.model}
                  onChange={(e) =>
                    setBulkBase((f) => ({ ...f, model: e.target.value }))
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Variant *</label>
                <input
                  style={inputStyle}
                  value={bulkBase.variant}
                  onChange={(e) =>
                    setBulkBase((f) => ({ ...f, variant: e.target.value }))
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Purchase Price</label>
                <input
                  type="number"
                  style={inputStyle}
                  value={bulkBase.purchase_price}
                  onChange={(e) =>
                    setBulkBase((f) => ({
                      ...f,
                      purchase_price: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label style={labelStyle}>Sale Price</label>
                <input
                  type="number"
                  style={inputStyle}
                  value={bulkBase.sale_price}
                  onChange={(e) =>
                    setBulkBase((f) => ({ ...f, sale_price: e.target.value }))
                  }
                />
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={labelStyle}>IMEIs (one per line)</label>
              <textarea
                rows={8}
                style={{ ...inputStyle, resize: 'vertical', width: '100%' }}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'356938035643809\n354269081234560\n490154203237518'}
              />
            </div>

            <div style={footerStyle}>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                style={btnOutline}
              >
                Cancel
              </button>
              <button onClick={handleBulkAdd} style={btnPrimary}>
                Add All IMEIs
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div style={overlayStyle} onClick={() => setDeleteTarget(null)}>
          <div
            style={{ ...modalStyle, maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0 }}>Delete IMEI?</h3>
            <p style={{ color: '#6b7280' }}>
              Current backend me inventory delete route abhi available nahi hai.
            </p>

            <div style={footerStyle}>
              <button
                onClick={() => setDeleteTarget(null)}
                style={btnOutline}
                disabled={deleting}
              >
                Close
              </button>
              <button
                onClick={handleDelete}
                style={{
                  ...btnPrimary,
                  background: '#ef4444',
                }}
                disabled={deleting}
              >
                {deleting ? 'Please wait...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: 16,
  padding: 16,
  boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
};

const btnPrimary = {
  background: '#2563eb',
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '10px 14px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontWeight: 600,
};

const btnOutline = {
  background: '#fff',
  color: '#111827',
  border: '1px solid #d1d5db',
  borderRadius: 10,
  padding: '10px 14px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontWeight: 600,
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
};

const thStyle = {
  textAlign: 'left',
  padding: '12px 10px',
  borderBottom: '1px solid #e5e7eb',
  fontSize: 13,
  color: '#6b7280',
};

const tdStyle = {
  padding: '12px 10px',
  borderBottom: '1px solid #f3f4f6',
  fontSize: 14,
};

const emptyBox = {
  minHeight: 180,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'column',
  color: '#6b7280',
};

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 9999,
  padding: 20,
};

const modalStyle = {
  background: '#fff',
  width: '100%',
  maxWidth: 760,
  borderRadius: 16,
  padding: 20,
  boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
};

const modalHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 16,
};

const closeBtnStyle = {
  border: 'none',
  background: 'transparent',
  fontSize: 18,
  cursor: 'pointer',
};

const formGrid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: 12,
};

const labelStyle = {
  display: 'block',
  marginBottom: 6,
  fontSize: 13,
  fontWeight: 600,
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #d1d5db',
  borderRadius: 10,
  outline: 'none',
  boxSizing: 'border-box',
};

const footerStyle = {
  marginTop: 18,
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 10,
};