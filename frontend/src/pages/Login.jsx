import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Login.module.css';

const getRedirectPath = (roleId, roleName) => {
  // China Stock Uploader (role_id: 6)
  if (roleId === 6 || roleName === 'China Stock Uploader') {
    return '/vehicles?view=china_stock';
  }
  // Sales Agent (role_id: 7)
  if (roleId === 7 || roleName === 'Sales Agent') {
    return '/sales';
  }
  // Manager (role_id: 3) or Admin roles (role_id: 1, 2, 4)
  if (roleId <= 3 || ['Super Admin (HQ)', 'Country Admin', 'Manager', 'HR/Admin'].includes(roleName)) {
    return '/dashboard';
  }
  // Default to dashboard
  return '/dashboard';
};

export default function Login() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    // Redirect based on role if user is already logged in
    const redirectPath = getRedirectPath(user.role_id, user.role_name);
    return <Navigate to={redirectPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Invalid Credentials');
        return;
      }
      login(data.user, data.token);
      // Redirect based on role
      const redirectPath = getRedirectPath(data.user.role_id, data.user.role_name);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError('Invalid Credentials');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.wrap}>
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h1 className={styles.title}>Staff App</h1>
        <p className={styles.subtitle}>Sign in</p>
        {error && <p className={styles.error} style={{ color: '#c00' }}>{error}</p>}
        <label className={styles.label}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className={styles.input}
          />
        </label>
        <label className={styles.label}>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className={styles.input}
          />
        </label>
        <button type="submit" className={styles.button} disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
