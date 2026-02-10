import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CreateUser() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role_id: '',
    assigned_country: '',
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    fetch('/api/roles/assignable', { headers })
      .then((r) => {
        if (!r.ok) return Promise.reject(new Error('Not allowed to manage users'));
        return r.json();
      })
      .then(setRoles)
      .catch(() => setError('Failed to load roles'));
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === 'role_id' ? (value === '' ? '' : Number(value)) : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    fetch('/api/users', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        password: form.password,
        role_id: form.role_id,
        assigned_country: form.assigned_country,
      }),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => Promise.reject(new Error(d.error || r.statusText)));
        return r.json();
      })
      .then(() => navigate('/users'))
      .catch((err) => setError(err.message))
      .finally(() => setSubmitting(false));
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Add User</h1>
      {error && <p style={{ color: '#c00', marginBottom: '12px' }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '400px' }}>
        <label>
          Name
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            style={{ display: 'block', marginTop: '4px', padding: '8px', width: '100%', border: '2px solid #1a1a1a' }}
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            style={{ display: 'block', marginTop: '4px', padding: '8px', width: '100%', border: '2px solid #1a1a1a' }}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            required
            style={{ display: 'block', marginTop: '4px', padding: '8px', width: '100%', border: '2px solid #1a1a1a' }}
          />
        </label>
        <label>
          Role
          <select
            name="role_id"
            value={form.role_id}
            onChange={handleChange}
            required
            style={{ display: 'block', marginTop: '4px', padding: '8px', width: '100%', border: '2px solid #1a1a1a' }}
          >
            <option value="">Select role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>
        <label>
          Assigned country
          <input
            name="assigned_country"
            value={form.assigned_country}
            onChange={handleChange}
            required
            style={{ display: 'block', marginTop: '4px', padding: '8px', width: '100%', border: '2px solid #1a1a1a' }}
          />
        </label>
        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{ padding: '10px 20px', background: '#1a1a1a', color: '#fff', border: 'none' }}
          >
            {submitting ? 'Saving…' : 'Create user'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/users')}
            style={{ padding: '10px 20px', background: '#fff', color: '#1a1a1a', border: '2px solid #1a1a1a' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
