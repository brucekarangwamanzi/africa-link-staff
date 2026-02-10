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
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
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
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className={styles.overlay} onClick={closeSidebar} aria-hidden />}
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
