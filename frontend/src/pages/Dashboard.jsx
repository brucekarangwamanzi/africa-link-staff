import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    
    fetch('/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div>
        <h1>Dashboard</h1>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h1 className={styles.title}>Dashboard</h1>
        <p className={styles.welcome}>Welcome back, {user?.name || 'User'}!</p>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats?.total_vehicles || 0}</div>
            <div className={styles.statLabel}>Total Vehicles</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats?.available_vehicles || 0}</div>
            <div className={styles.statLabel}>Available</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats?.total_sales || 0}</div>
            <div className={styles.statLabel}>Total Sales</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{stats?.in_transit || 0}</div>
            <div className={styles.statLabel}>In Transit</div>
          </div>
        </div>
      </div>

      <div className={styles.quickLinks}>
        <h2 className={styles.sectionTitle}>Quick Access</h2>
        <div className={styles.linksGrid}>
          <Link to="/vehicles" className={styles.linkCard}>
            <div className={styles.linkTitle}>Vehicle Stock</div>
            <div className={styles.linkDesc}>View and manage inventory</div>
          </Link>

          <Link to="/vehicles/add" className={styles.linkCard}>
            <div className={styles.linkTitle}>Add Vehicle</div>
            <div className={styles.linkDesc}>Register new vehicle</div>
          </Link>

          <Link to="/sales" className={styles.linkCard}>
            <div className={styles.linkTitle}>Sales Tracking</div>
            <div className={styles.linkDesc}>Record and view sales</div>
          </Link>

          <Link to="/logistics" className={styles.linkCard}>
            <div className={styles.linkTitle}>Logistics</div>
            <div className={styles.linkDesc}>Track shipments</div>
          </Link>

          <Link to="/collaboration" className={styles.linkCard}>
            <div className={styles.linkTitle}>Collaboration</div>
            <div className={styles.linkDesc}>Team updates and posts</div>
          </Link>

          <Link to="/profit-performance" className={styles.linkCard}>
            <div className={styles.linkTitle}>Performance</div>
            <div className={styles.linkDesc}>View profit reports</div>
          </Link>
        </div>
      </div>

      <div className={styles.infoSection}>
        <h2 className={styles.sectionTitle}>About This App</h2>
        <p className={styles.infoText}>
          This app is for Africa Link Cargo, Green Road Motor and Fast Lane staff only.
        </p>
      </div>
    </div>
  );
}
