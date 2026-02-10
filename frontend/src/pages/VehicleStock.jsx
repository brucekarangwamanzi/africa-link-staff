import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './VehicleStock.module.css';

const LOCATIONS = [
  { id: 'Rwanda Stock', label: 'Rwanda Stock', sub: 'Local stock (Rwanda)' },
  { id: 'China Stock', label: 'China Stock', sub: 'Foreign stock (China)' },
  { id: 'In Transit', label: 'In Transit', sub: 'Between locations' },
];

export default function VehicleStock() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Initialize activeTab from URL query parameter or default to 'Rwanda Stock'
  const viewParam = searchParams.get('view');
  const initialTab = viewParam === 'china_stock' ? 'China Stock' : 'Rwanda Stock';
  const [activeTab, setActiveTab] = useState(initialTab);
  
  // Update activeTab when view parameter changes
  useEffect(() => {
    if (viewParam === 'china_stock') {
      setActiveTab('China Stock');
    }
  }, [viewParam]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch('/api/vehicles', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load vehicles');
        return r.json();
      })
      .then(setVehicles)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token]);

  const byLocation = vehicles.filter((v) => v.current_location === activeTab);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Vehicle & Stock Management</h1>
        <button
          type="button"
          onClick={() => navigate('/vehicles/add')}
          className={styles.btnPrimary}
        >
          Add Vehicle
        </button>
      </div>

      <div className={styles.tabs}>
        {LOCATIONS.map((loc) => (
          <button
            key={loc.id}
            type="button"
            className={activeTab === loc.id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setActiveTab(loc.id)}
          >
            {loc.label}
            <span className={styles.tabLabel}>{loc.sub}</span>
          </button>
        ))}
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading vehicles…</div>
      ) : (
        <>
          <p className={styles.viewHeader}>
            Showing: <strong>{activeTab}</strong> — {byLocation.length} vehicle{byLocation.length !== 1 ? 's' : ''}
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>VIN / Stock ID</th>
                  <th>Make</th>
                  <th>Model</th>
                  <th>Year</th>
                </tr>
              </thead>
              <tbody>
                {byLocation.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={styles.empty}>
                      No vehicles in this location.
                    </td>
                  </tr>
                ) : (
                  byLocation.map((v) => (
                    <tr
                      key={v.id}
                      className={styles.rowClickable}
                      onClick={() => navigate(`/vehicles/${v.id}`)}
                    >
                      <td>{v.vin_or_stock_id ?? '—'}</td>
                      <td>{v.make ?? '—'}</td>
                      <td>{v.model ?? '—'}</td>
                      <td>{v.year ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
