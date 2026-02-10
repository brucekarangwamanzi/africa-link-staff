import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './LogisticsTracking.module.css';

const STAGES = [
  { id: 'China', label: 'China', sub: 'Origin' },
  { id: 'In Transit', label: 'In Transit', sub: 'Shipping' },
  { id: 'Rwanda', label: 'Rwanda', sub: 'Destination' },
];

const API_BASE = '/api/logistics';

function LogisticsTracking() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('China');
  const [modalVehicle, setModalVehicle] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [docPath, setDocPath] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetch(API_BASE, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load logistics data');
        return r.json();
      })
      .then((data) => {
        setItems(data);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => load(), [load]);

  const byStage = items.filter((v) => (v.movement_stage || 'China') === activeTab);

  const moveTo = async (vehicleId, toStage) => {
    if (!token) return;
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/${vehicleId}/move`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ toStage }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to move vehicle');
      }
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const markArrived = async (vehicleId) => {
    if (!token) return;
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/${vehicleId}/arrive`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to mark as arrived');
      }
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const openDocModal = (vehicle, type) => {
    setModalVehicle(vehicle);
    setModalType(type);
    setDocPath('');
  };

  const closeModal = () => {
    setModalVehicle(null);
    setModalType(null);
    setDocPath('');
  };

  const addDocPath = async () => {
    if (!token || !modalVehicle || !modalType || !docPath.trim()) return;
    setUploading(true);
    setError(null);
    try {
      const r = await fetch(`${API_BASE}/${modalVehicle.id}/documents`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: modalType, path: docPath.trim() }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to add document');
      }
      load();
      closeModal();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const uploadFile = async (vehicleId, type, file) => {
    if (!token || !file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('type', type);
      form.append('file', file);
      const r = await fetch(`${API_BASE}/${vehicleId}/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to upload document');
      }
      load();
      closeModal();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && modalVehicle && modalType) {
      uploadFile(modalVehicle.id, modalType, file);
    }
    e.target.value = '';
  };

  return (
    <div>
      <h1 className={styles.pageTitle}>Logistics Tracking</h1>
      <p className={styles.viewHeader}>
        Move vehicles from China to In Transit to Rwanda. Upload documents and mark arrivals.
      </p>

      <div className={styles.tabs}>
        {STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={activeTab === s.id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setActiveTab(s.id)}
          >
            {s.label}
            <span className={styles.tabLabel}>{s.sub}</span>
          </button>
        ))}
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading logistics data…</div>
      ) : (
        <>
          <p className={styles.viewHeader}>
            {activeTab} — {byStage.length} vehicle{byStage.length !== 1 ? 's' : ''}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>VIN / Stock ID</th>
                  <th>Make</th>
                  <th>Model</th>
                  <th>Year</th>
                  <th>Documents</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {byStage.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.empty}>
                      No vehicles at this stage.
                    </td>
                  </tr>
                ) : (
                  byStage.map((v) => (
                    <tr key={v.id}>
                      <td>{v.vin_or_stock_id ?? '—'}</td>
                      <td>{v.make ?? '—'}</td>
                      <td>{v.model ?? '—'}</td>
                      <td>{v.year ?? '—'}</td>
                      <td>
                        <div className={styles.docList}>
                          {(v.shipping_document_paths || []).length > 0 && (
                            <span>Shipping: {(v.shipping_document_paths || []).length} file(s)</span>
                          )}
                          {(v.arrival_document_paths || []).length > 0 && (
                            <span>Arrival: {(v.arrival_document_paths || []).length} file(s)</span>
                          )}
                          {(!v.shipping_document_paths || v.shipping_document_paths.length === 0) &&
                            (!v.arrival_document_paths || v.arrival_document_paths.length === 0) && (
                              <span>—</span>
                            )}
                        </div>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          {activeTab === 'China' && (
                            <button
                              type="button"
                              className={`${styles.btnPrimary} ${styles.btnSmall}`}
                              onClick={() => moveTo(v.id, 'In Transit')}
                            >
                              Move to In Transit
                            </button>
                          )}
                          {activeTab === 'In Transit' && (
                            <button
                              type="button"
                              className={`${styles.btnPrimary} ${styles.btnSmall}`}
                              onClick={() => moveTo(v.id, 'Rwanda')}
                            >
                              Move to Rwanda
                            </button>
                          )}
                          {activeTab === 'Rwanda' && v.arrival_status !== 'Arrived' && (
                            <button
                              type="button"
                              className={`${styles.btnPrimary} ${styles.btnSmall}`}
                              onClick={() => markArrived(v.id)}
                            >
                              Mark as arrived
                            </button>
                          )}
                          {activeTab === 'Rwanda' && v.arrival_status === 'Arrived' && (
                            <span className={`${styles.badge} ${styles.badgeArrived}`}>Arrived</span>
                          )}
                          <button
                            type="button"
                            className={`${styles.btnSecondary} ${styles.btnSmall}`}
                            onClick={() => openDocModal(v, 'shipping')}
                          >
                            Upload shipping doc
                          </button>
                          <button
                            type="button"
                            className={`${styles.btnSecondary} ${styles.btnSmall}`}
                            onClick={() => openDocModal(v, 'arrival')}
                          >
                            Upload arrival doc
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {modalVehicle && modalType && (
        <div className={styles.modal} onClick={closeModal}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>
              Add {modalType} document — {modalVehicle.vin_or_stock_id}
            </h2>
            <div className={styles.formGroup}>
              <label className={styles.label}>Upload file</label>
              <input
                type="file"
                className={`${styles.input} ${styles.fileInput}`}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                disabled={uploading}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>Or enter document URL / path</label>
              <input
                type="text"
                className={styles.input}
                placeholder="https://... or path"
                value={docPath}
                onChange={(e) => setDocPath(e.target.value)}
                disabled={uploading}
              />
            </div>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={addDocPath}
                disabled={!docPath.trim() || uploading}
              >
                Add path
              </button>
              <button type="button" className={styles.btnSecondary} onClick={closeModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LogisticsTracking;
