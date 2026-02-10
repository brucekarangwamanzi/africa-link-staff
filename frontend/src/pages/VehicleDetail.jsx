import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './VehicleDetail.module.css';

const RWANDA_FLOW = ['Added', 'In Stock', 'Reserved', 'Sold', 'Delivered'];

const CHINA_FLOW = [
  { value: 'China Stock', label: 'China Stock' },
  { value: 'Pre-Order', label: 'Pre-Order' },
  { value: 'Purchased', label: 'Purchased' },
  { value: 'In Transit', label: 'In Transit' },
  { value: 'Rwanda Stock', label: 'Rwanda Stock' },
];

function isRwandaFlow(location) {
  return location === 'Rwanda Stock';
}

function getChinaFlowStatus(vehicle) {
  const loc = vehicle.current_location;
  const status = vehicle.availability_status;
  if (loc === 'Rwanda Stock') return 'Rwanda Stock';
  if (status === 'In Transit' && loc === 'In Transit') return 'In Transit';
  if (['China Stock', 'Pre-Order', 'Purchased'].includes(status)) return status;
  if (loc === 'In Transit') return 'In Transit';
  return 'China Stock';
}

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updateMessage, setUpdateMessage] = useState(null);
  const [updateError, setUpdateError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/vehicles/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) {
          if (r.status === 404) throw new Error('Vehicle not found.');
          if (r.status === 403) throw new Error('You do not have access to this vehicle.');
          throw new Error('Failed to load vehicle');
        }
        return r.json();
      })
      .then(setVehicle)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, id]);

  const handleStatusChange = (newStatus, isChinaRwandaStep) => {
    if (!vehicle || updating) return;
    setUpdateMessage(null);
    setUpdateError(null);
    setUpdating(true);

    const body = {};
    if (isChinaRwandaStep) {
      body.current_location = 'Rwanda Stock';
      body.availability_status = 'In Stock';
    } else {
      body.availability_status = newStatus;
      if (newStatus === 'In Transit') {
        body.current_location = 'In Transit';
      }
    }

    fetch(`/api/vehicles/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => Promise.reject(new Error(d.error || r.statusText)));
        return r.json();
      })
      .then((updated) => {
        setVehicle(updated);
        setUpdateMessage('Status updated.');
      })
      .catch((err) => setUpdateError(err.message))
      .finally(() => setUpdating(false));
  };

  if (loading) return <div className={styles.loading}>Loading vehicle…</div>;
  if (error || !vehicle) {
    return (
      <div>
        <Link to="/vehicles" className={styles.backLink}>
          Back to Vehicle Stock
        </Link>
        <div className={styles.error}>{error || 'Vehicle not found.'}</div>
      </div>
    );
  }

  const photos = vehicle.photos_videos_urls || [];
  const isRwanda = isRwandaFlow(vehicle.current_location);
  const currentRwandaStatus = vehicle.availability_status;
  const currentChinaStatus = getChinaFlowStatus(vehicle);

  return (
    <div>
      <Link to="/vehicles" className={styles.backLink}>
        Back to Vehicle Stock
      </Link>
      <h1 className={styles.pageTitle}>
        {vehicle.make} {vehicle.model} ({vehicle.year})
      </h1>

      <section className={styles.profileSection}>
        <h2 className={styles.sectionTitle}>Profile</h2>
        <div className={styles.grid}>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>VIN / Stock ID</span>
            <span className={styles.fieldValue}>{vehicle.vin_or_stock_id ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Make</span>
            <span className={styles.fieldValue}>{vehicle.make ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Model</span>
            <span className={styles.fieldValue}>{vehicle.model ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Year</span>
            <span className={styles.fieldValue}>{vehicle.year ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Fuel / Battery Type</span>
            <span className={styles.fieldValue}>{vehicle.fuel_battery_type ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Mileage</span>
            <span className={styles.fieldValue}>
              {vehicle.mileage != null ? `${vehicle.mileage} km` : '—'}
            </span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Condition Grade</span>
            <span className={styles.fieldValue}>{vehicle.condition_grade ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Current Location</span>
            <span className={styles.fieldValue}>{vehicle.current_location ?? '—'}</span>
          </div>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Availability Status</span>
            <span className={styles.fieldValue}>{vehicle.availability_status ?? '—'}</span>
          </div>
        </div>

        <div className={styles.photosSection}>
          <h3 className={styles.sectionTitle}>Photos & Videos</h3>
          {photos.length === 0 ? (
            <p className={styles.fieldValue}>No photos or videos.</p>
          ) : (
            <div className={styles.mediaGrid}>
              {photos.map((url, i) => {
                const isImage = /\.(jpe?g|png|gif|webp)$/i.test(url) || url.startsWith('data:');
                return (
                  <div key={i} className={styles.mediaItem}>
                    {isImage ? (
                      <img src={url} alt={`Media ${i + 1}`} />
                    ) : (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {url}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className={styles.statusSection}>
        <h2 className={styles.sectionTitle}>Status Update</h2>
        <p className={styles.manualNote}>All steps are updated manually by staff.</p>
        {isRwanda ? (
          <>
            <p className={styles.statusFlowLabel}>Rwanda flow: set availability status</p>
            <div className={styles.statusButtons}>
              {RWANDA_FLOW.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={
                    currentRwandaStatus === status
                      ? `${styles.statusBtn} ${styles.statusBtnActive}`
                      : styles.statusBtn
                  }
                  disabled={updating}
                  onClick={() => handleStatusChange(status, false)}
                >
                  {status}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={styles.statusFlowLabel}>China flow: set status</p>
            <div className={styles.statusButtons}>
              {CHINA_FLOW.map(({ value, label }) => {
                const isRwandaStep = value === 'Rwanda Stock';
                const isActive =
                  isRwandaStep && vehicle.current_location === 'Rwanda Stock'
                    ? true
                    : !isRwandaStep && currentChinaStatus === value;
                return (
                  <button
                    key={value}
                    type="button"
                    className={
                      isActive ? `${styles.statusBtn} ${styles.statusBtnActive}` : styles.statusBtn
                    }
                    disabled={updating}
                    onClick={() => handleStatusChange(value, isRwandaStep)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {updateMessage && <p className={styles.updateMessage}>{updateMessage}</p>}
        {updateError && <p className={styles.updateError}>{updateError}</p>}
      </section>
    </div>
  );
}
