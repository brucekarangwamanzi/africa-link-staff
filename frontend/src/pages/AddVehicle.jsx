import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './VehicleStock.module.css';

const CHINA_STOCK_UPLOADER = 'China Stock Uploader';

const LOCATIONS = [
  { id: 'Rwanda Stock', label: 'Rwanda Stock' },
  { id: 'China Stock', label: 'China Stock' },
  { id: 'In Transit', label: 'In Transit' },
];

const STATUSES = [
  { id: 'Added', label: 'Added' },
  { id: 'In Stock', label: 'In Stock' },
  { id: 'Reserved', label: 'Reserved' },
  { id: 'Sold', label: 'Sold' },
  { id: 'Delivered', label: 'Delivered' },
];

export default function AddVehicle() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const isChinaUploader = user?.role_name === CHINA_STOCK_UPLOADER;

  const [form, setForm] = useState({
    vin_or_stock_id: '',
    make: '',
    model: '',
    year: '',
    fuel_battery_type: '',
    mileage: '',
    condition_grade: '',
    photosText: '',
    current_location: isChinaUploader ? 'China Stock' : '',
    availability_status: 'Added',
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const photos_videos_urls = form.photosText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const body = {
      vin_or_stock_id: form.vin_or_stock_id.trim(),
      make: form.make.trim(),
      model: form.model.trim(),
      year: form.year === '' ? null : parseInt(form.year, 10),
      fuel_battery_type: form.fuel_battery_type.trim(),
      mileage: form.mileage === '' ? null : parseInt(form.mileage, 10),
      condition_grade: form.condition_grade.trim() || null,
      photos_videos_urls,
      availability_status: form.availability_status,
    };

    if (!isChinaUploader) {
      body.current_location = form.current_location || 'Rwanda Stock';
    } else {
      body.current_location = 'China Stock';
    }

    fetch('/api/vehicles', {
      method: 'POST',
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
      .then(() => navigate('/vehicles'))
      .catch((err) => setError(err.message))
      .finally(() => setSubmitting(false));
  };

  const locationOptions = isChinaUploader
    ? LOCATIONS.filter((loc) => loc.id === 'China Stock')
    : LOCATIONS;

  return (
    <div>
      <h1 className={styles.pageTitle}>Add Vehicle</h1>
      {error && <div className={styles.error}>{error}</div>}
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.label}>
          VIN / Stock ID
          <input
            name="vin_or_stock_id"
            value={form.vin_or_stock_id}
            onChange={handleChange}
            required
            className={styles.input}
            placeholder="Enter manually"
          />
        </label>
        <label className={styles.label}>
          Make
          <input
            name="make"
            value={form.make}
            onChange={handleChange}
            required
            className={styles.input}
            placeholder="Enter manually"
          />
        </label>
        <label className={styles.label}>
          Model
          <input
            name="model"
            value={form.model}
            onChange={handleChange}
            required
            className={styles.input}
            placeholder="Enter manually"
          />
        </label>
        <label className={styles.label}>
          Year
          <input
            name="year"
            type="number"
            min="1900"
            max="2100"
            value={form.year}
            onChange={handleChange}
            required
            className={styles.input}
            placeholder="e.g. 2024"
          />
        </label>
        <label className={styles.label}>
          Fuel / Battery Type
          <input
            name="fuel_battery_type"
            value={form.fuel_battery_type}
            onChange={handleChange}
            required
            className={styles.input}
            placeholder="Enter manually"
          />
        </label>
        <label className={styles.label}>
          Mileage (optional)
          <input
            name="mileage"
            type="number"
            min="0"
            value={form.mileage}
            onChange={handleChange}
            className={styles.input}
            placeholder="km"
          />
        </label>
        <label className={styles.label}>
          Condition Grade (optional)
          <input
            name="condition_grade"
            value={form.condition_grade}
            onChange={handleChange}
            className={styles.input}
            placeholder="e.g. A, B"
          />
        </label>
        <label className={styles.label}>
          Photos / Videos URLs (optional, one per line)
          <textarea
            name="photosText"
            value={form.photosText}
            onChange={handleChange}
            className={styles.textarea}
            rows={3}
            placeholder="Paste image or video URLs, one per line"
          />
        </label>

        {!isChinaUploader && (
          <label className={styles.label}>
            Current Location
            <select
              name="current_location"
              value={form.current_location}
              onChange={handleChange}
              required
              className={styles.input}
            >
              <option value="">Select location</option>
              {locationOptions.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {isChinaUploader && (
          <p className={styles.hint}>Location: China Stock (fixed for your role)</p>
        )}

        <label className={styles.label}>
          Availability Status
          <select
            name="availability_status"
            value={form.availability_status}
            onChange={handleChange}
            className={styles.input}
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.formActions}>
          <button type="submit" disabled={submitting} className={styles.btnPrimary}>
            {submitting ? 'Saving…' : 'Add Vehicle'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/vehicles')}
            className={styles.btnSecondary}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
