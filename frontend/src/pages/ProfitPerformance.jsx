import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './ProfitPerformance.module.css';

function formatMoney(n) {
  if (n == null || Number.isNaN(n)) return '—';
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function ProfitPerformance() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setError(null);
    fetch('/api/dashboard/profit-performance', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) {
          if (r.status === 403) throw new Error('You do not have access to this dashboard.');
          throw new Error('Failed to load dashboard data');
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div>
        <h1 className={styles.pageTitle}>Profit & Performance</h1>
        <div className={styles.loading}>Loading…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h1 className={styles.pageTitle}>Profit & Performance</h1>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  if (!data) return null;

  const { totalCarsSold, totalProfit, averageProfitPerVehicle, stockAging, staffPerformance, rwandaVsChina } = data;

  return (
    <div>
      <h1 className={styles.pageTitle}>Profit & Performance</h1>
      <p className={styles.note}>
        Based on human-entered Purchase Cost, Transport Cost, and Selling Price. Profit = Selling Price − Discount − Purchase Cost − Transport Cost.
      </p>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Summary</h2>
        <div className={styles.cards}>
          <div className={styles.card}>
            <span className={styles.cardLabel}>Total cars sold</span>
            <span className={styles.cardValue}>{totalCarsSold}</span>
          </div>
          <div className={styles.card}>
            <span className={styles.cardLabel}>Total profit</span>
            <span className={styles.cardValue}>{formatMoney(totalProfit)}</span>
          </div>
          <div className={styles.card}>
            <span className={styles.cardLabel}>Profit per vehicle (avg)</span>
            <span className={styles.cardValue}>{formatMoney(averageProfitPerVehicle)}</span>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Stock aging</h2>
        <p className={styles.viewHeader}>
          Vehicles currently in stock (In Stock, Reserved, Added) by how long they have been in inventory.
        </p>
        <div className={styles.cards}>
          <div className={styles.card}>
            <span className={styles.cardLabel}>0–30 days</span>
            <span className={styles.cardValue}>{stockAging?.byBucket?.['0-30 days'] ?? 0}</span>
          </div>
          <div className={styles.card}>
            <span className={styles.cardLabel}>31–90 days</span>
            <span className={styles.cardValue}>{stockAging?.byBucket?.['31-90 days'] ?? 0}</span>
          </div>
          <div className={styles.card}>
            <span className={styles.cardLabel}>91+ days</span>
            <span className={styles.cardValue}>{stockAging?.byBucket?.['91+ days'] ?? 0}</span>
          </div>
        </div>
        {stockAging?.vehicles?.length > 0 && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>VIN / Stock ID</th>
                  <th>Make / Model</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Days in stock</th>
                </tr>
              </thead>
              <tbody>
                {stockAging.vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>{v.vin_or_stock_id ?? '—'}</td>
                    <td>{v.make} {v.model}</td>
                    <td>{v.current_location ?? '—'}</td>
                    <td>{v.availability_status ?? '—'}</td>
                    <td>{v.days_in_stock ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Staff performance</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Staff</th>
                <th>Cars sold</th>
                <th>Total revenue</th>
                <th>Total profit</th>
              </tr>
            </thead>
            <tbody>
              {staffPerformance?.length === 0 ? (
                <tr>
                  <td colSpan={4} className={styles.empty}>
                    No sales data yet.
                  </td>
                </tr>
              ) : (
                staffPerformance?.map((s) => (
                  <tr key={s.staff_id}>
                    <td>{s.staff_name ?? '—'}</td>
                    <td>{s.cars_sold ?? 0}</td>
                    <td>{formatMoney(s.total_revenue)}</td>
                    <td>{formatMoney(s.total_profit)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Rwanda Stock vs China Stock</h2>
        <p className={styles.viewHeader}>
          Performance by stock origin (Rwanda Stock vs China Stock).
        </p>
        <div className={styles.comparison}>
          <div className={styles.comparisonCard}>
            <h3 className={styles.comparisonTitle}>Rwanda Stock</h3>
            <div className={styles.comparisonRow}>
              <span>Cars sold</span>
              <strong>{rwandaVsChina?.rwanda?.cars_sold ?? 0}</strong>
            </div>
            <div className={styles.comparisonRow}>
              <span>Total revenue</span>
              <strong>{formatMoney(rwandaVsChina?.rwanda?.total_revenue)}</strong>
            </div>
            <div className={styles.comparisonRow}>
              <span>Total profit</span>
              <strong>{formatMoney(rwandaVsChina?.rwanda?.total_profit)}</strong>
            </div>
          </div>
          <div className={styles.comparisonCard}>
            <h3 className={styles.comparisonTitle}>China Stock</h3>
            <div className={styles.comparisonRow}>
              <span>Cars sold</span>
              <strong>{rwandaVsChina?.china?.cars_sold ?? 0}</strong>
            </div>
            <div className={styles.comparisonRow}>
              <span>Total revenue</span>
              <strong>{formatMoney(rwandaVsChina?.china?.total_revenue)}</strong>
            </div>
            <div className={styles.comparisonRow}>
              <span>Total profit</span>
              <strong>{formatMoney(rwandaVsChina?.china?.total_profit)}</strong>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
