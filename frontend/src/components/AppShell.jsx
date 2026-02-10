import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './AppShell.module.css';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/vehicles', label: 'Vehicle & Stock Management' },
  { to: '/sales', label: 'Sales Tracking' },
  { to: '/logistics', label: 'Logistics Tracking' },
  { to: '/profit-performance', label: 'Profit & Performance', managerOnly: true },
  { to: '/collaboration', label: 'Internal Collaboration Board' },
  { to: '/users', label: 'User Management', adminOnly: true },
];

export default function AppShell() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    // Validation
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError('All fields are required.');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }

    setPasswordSubmitting(true);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(passwordData),
      });

      const data = await res.json();

      if (!res.ok) {
        setPasswordError(data.error || 'Failed to change password.');
        return;
      }

      setPasswordSuccess('Password changed successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      // Close modal after 2 seconds
      setTimeout(() => {
        setShowChangePassword(false);
        setPasswordSuccess('');
      }, 2000);
    } catch (err) {
      setPasswordError('Network error. Please try again.');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  return (
    <div className={styles.layout}>
      <button
        type="button"
        className={styles.menuToggle}
        onClick={() => setSidebarOpen((o) => !o)}
        aria-label="Toggle menu"
      >
        Menu
      </button>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <span className={styles.appName}>Staff App</span>
        </div>
        <nav className={styles.nav}>
          {NAV_ITEMS.filter((item) => {
          if (item.adminOnly) return user?.role_id != null && [1, 2, 4].includes(user.role_id);
          if (item.managerOnly) return user?.role_id != null && user.role_id <= 3;
          return true;
        }).map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => (isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink)}
              onClick={closeSidebar}
              end={to === '/'}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className={styles.userBlock}>
          <div className={styles.userContext}>
            <span className={styles.userLabel}>Role</span>
            <span className={styles.userValue}>{user?.role_name ?? '—'}</span>
          </div>
          <div className={styles.userContext}>
            <span className={styles.userLabel}>Country</span>
            <span className={styles.userValue}>{user?.assigned_country ?? '—'}</span>
          </div>
          <div className={styles.userName}>{user?.name ?? user?.email ?? '—'}</div>
          <button
            type="button"
            className={styles.changePasswordBtn}
            onClick={() => {
              setShowChangePassword(true);
              setPasswordError('');
              setPasswordSuccess('');
            }}
          >
            Change Password
          </button>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className={styles.overlay} onClick={closeSidebar} aria-hidden />}
      {showChangePassword && (
        <div className={styles.modalOverlay} onClick={() => setShowChangePassword(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Change Password</h2>
            <form onSubmit={handleChangePassword}>
              {passwordError && <p className={styles.modalError} style={{ color: '#c00' }}>{passwordError}</p>}
              {passwordSuccess && <p className={styles.modalSuccess} style={{ color: '#0a0' }}>{passwordSuccess}</p>}
              <label className={styles.modalLabel}>
                Current Password
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  required
                  className={styles.modalInput}
                  autoComplete="current-password"
                />
              </label>
              <label className={styles.modalLabel}>
                New Password
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  required
                  minLength={8}
                  className={styles.modalInput}
                  autoComplete="new-password"
                />
              </label>
              <label className={styles.modalLabel}>
                Confirm New Password
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  required
                  minLength={8}
                  className={styles.modalInput}
                  autoComplete="new-password"
                />
              </label>
              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.modalCancelBtn}
                  onClick={() => {
                    setShowChangePassword(false);
                    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                    setPasswordError('');
                    setPasswordSuccess('');
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.modalSubmitBtn} disabled={passwordSubmitting}>
                  {passwordSubmitting ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
