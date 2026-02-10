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
    current_location: isChinaUploader ? 'China Stock' : '',
    availability_status: 'Added',
  });
  const [photoFiles, setPhotoFiles] = useState([]);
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

    const formData = new FormData();
    formData.append('vin_or_stock_id', form.vin_or_stock_id.trim());
    formData.append('make', form.make.trim());
    formData.append('model', form.model.trim());
    formData.append('year', form.year === '' ? '' : parseInt(form.year, 10));
    formData.append('fuel_battery_type', form.fuel_battery_type.trim());
    
    if (form.mileage !== '') {
      formData.append('mileage', parseInt(form.mileage, 10));
    }
    if (form.condition_grade.trim()) {
      formData.append('condition_grade', form.condition_grade.trim());
    }
    formData.append('availability_status', form.availability_status);

    if (!isChinaUploader) {
      formData.append('current_location', form.current_location || 'Rwanda Stock');
    } else {
      formData.append('current_location', 'China Stock');
    }

    // Append photo files
    photoFiles.forEach((file) => {
      formData.append('photos', file);
    });

    fetch('/api/vehicles', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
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
          Photos / Videos (optional, max 10 files)
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files).slice(0, 10);
              setPhotoFiles(files);
            }}
            className={styles.input}
          />
          {photoFiles.length > 0 && (
            <div className={styles.filePreview}>
              {photoFiles.map((file, idx) => (
                <div key={idx} className={styles.fileItem}>
                  {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                </div>
              ))}
            </div>
          )}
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
