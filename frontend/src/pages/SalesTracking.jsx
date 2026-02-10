import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './SalesTracking.module.css';

const TABS = [
  { id: 'reserve', label: 'Reserve Rwanda', sub: 'Hold Rwanda vehicles' },
  { id: 'preorder', label: 'Pre-orders (China)', sub: 'Create China pre-orders' },
  { id: 'record', label: 'Record sale', sub: 'Complete a sale' },
  { id: 'records', label: 'Sales records', sub: 'Internal history' },
];

const RWANDA_RESERVABLE = ['In Stock'];
const CHINA_PREORDERABLE = ['China Stock', 'In Stock', 'Added'];
const RWANDA_FOR_SALE = ['In Stock', 'Reserved'];

export default function SalesTracking() {
  const { token } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('reserve');

  const [saleForm, setSaleForm] = useState({
    vehicle_id: '',
    selling_price: '',
    discount: '',
    purchase_cost: '',
    transport_cost: '',
    stock_origin: '',
    sale_date: new Date().toISOString().slice(0, 10),
    payment_status: 'Pending',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadVehicles = useCallback(() => {
    if (!token) return;
    return fetch('/api/vehicles', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load vehicles');
        return r.json();
      })
      .then(setVehicles);
  }, [token]);

  const loadSales = useCallback(() => {
    if (!token) return;
    return fetch('/api/sales', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load sales');
        return r.json();
      })
      .then(setSales);
  }, [token]);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([loadVehicles(), loadSales()]).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [loadVehicles, loadSales]);

  useEffect(() => {
    load();
  }, [load]);

  const reserveRwanda = async (vehicleId) => {
    if (!token) return;
    setError(null);
    try {
      const r = await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ availability_status: 'Reserved' }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to reserve vehicle');
      }
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const createPreOrder = async (vehicleId) => {
    if (!token) return;
    setError(null);
    try {
      const r = await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ availability_status: 'Pre-Order' }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to create pre-order');
      }
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleRecordSale = async (e) => {
    e.preventDefault();
    if (!token || !saleForm.vehicle_id || saleForm.selling_price === '' || !saleForm.sale_date) return;
    setSubmitting(true);
    setError(null);
    try {
      const sellingPrice = Number(saleForm.selling_price);
      const discount = Number(saleForm.discount) || 0;
      if (Number.isNaN(sellingPrice) || sellingPrice < 0) {
        throw new Error('Selling price must be a non-negative number.');
      }
      if (Number.isNaN(discount) || discount < 0) {
        throw new Error('Discount must be a non-negative number.');
      }
      const purchaseCost = saleForm.purchase_cost !== '' ? Number(saleForm.purchase_cost) : undefined;
      const transportCost = saleForm.transport_cost !== '' ? Number(saleForm.transport_cost) : undefined;
      if (purchaseCost != null && (Number.isNaN(purchaseCost) || purchaseCost < 0)) {
        throw new Error('Purchase cost must be a non-negative number.');
      }
      if (transportCost != null && (Number.isNaN(transportCost) || transportCost < 0)) {
        throw new Error('Transport cost must be a non-negative number.');
      }
      const r = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vehicle_id: saleForm.vehicle_id,
          selling_price: sellingPrice,
          discount,
          purchase_cost: purchaseCost,
          transport_cost: transportCost,
          stock_origin: saleForm.stock_origin || undefined,
          sale_date: saleForm.sale_date,
          payment_status: saleForm.payment_status || 'Pending',
        }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to record sale');
      }
      const vehicleId = saleForm.vehicle_id;
      await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ availability_status: 'Sold' }),
      });
      setSaleForm({
        vehicle_id: '',
        selling_price: '',
        discount: '',
        purchase_cost: '',
        transport_cost: '',
        stock_origin: '',
        sale_date: new Date().toISOString().slice(0, 10),
        payment_status: 'Pending',
      });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const rwandaReservable = vehicles.filter(
    (v) => v.current_location === 'Rwanda Stock' && RWANDA_RESERVABLE.includes(v.availability_status)
  );
  const chinaPreorderable = vehicles.filter(
    (v) => v.current_location === 'China Stock' && CHINA_PREORDERABLE.includes(v.availability_status)
  );
  const rwandaForSale = vehicles.filter(
    (v) => v.current_location === 'Rwanda Stock' && RWANDA_FOR_SALE.includes(v.availability_status)
  );

  return (
    <div>
      <h1 className={styles.pageTitle}>Sales Tracking</h1>
      <p className={styles.note}>
        Internal records only. No invoices are generated.
      </p>

      <div className={styles.tabs}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={activeTab === t.id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
            <span className={styles.tabLabel}>{t.sub}</span>
          </button>
        ))}
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {loading ? (
        <div className={styles.loading}>Loading…</div>
      ) : (
        <>
          {activeTab === 'reserve' && (
            <>
              <p className={styles.viewHeader}>
                Rwanda Stock — In Stock: {rwandaReservable.length} vehicle{rwandaReservable.length !== 1 ? 's' : ''} available to reserve
              </p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>VIN / Stock ID</th>
                      <th>Make</th>
                      <th>Model</th>
                      <th>Year</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rwandaReservable.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={styles.empty}>
                          No Rwanda vehicles in stock to reserve.
                        </td>
                      </tr>
                    ) : (
                      rwandaReservable.map((v) => (
                        <tr key={v.id}>
                          <td>{v.vin_or_stock_id ?? '—'}</td>
                          <td>{v.make ?? '—'}</td>
                          <td>{v.model ?? '—'}</td>
                          <td>{v.year ?? '—'}</td>
                          <td>
                            <button
                              type="button"
                              className={`${styles.btnPrimary} ${styles.btnSmall}`}
                              onClick={() => reserveRwanda(v.id)}
                            >
                              Reserve
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'preorder' && (
            <>
              <p className={styles.viewHeader}>
                China Stock — Available for pre-order: {chinaPreorderable.length} vehicle{chinaPreorderable.length !== 1 ? 's' : ''}
              </p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>VIN / Stock ID</th>
                      <th>Make</th>
                      <th>Model</th>
                      <th>Year</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chinaPreorderable.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={styles.empty}>
                          No China vehicles available for pre-order.
                        </td>
                      </tr>
                    ) : (
                      chinaPreorderable.map((v) => (
                        <tr key={v.id}>
                          <td>{v.vin_or_stock_id ?? '—'}</td>
                          <td>{v.make ?? '—'}</td>
                          <td>{v.model ?? '—'}</td>
                          <td>{v.year ?? '—'}</td>
                          <td>
                            <span className={styles.badge}>{v.availability_status}</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`${styles.btnPrimary} ${styles.btnSmall}`}
                              onClick={() => createPreOrder(v.id)}
                            >
                              Create pre-order
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'record' && (
            <>
              <p className={styles.viewHeader}>Record a completed sale. Enter selling price and discount manually.</p>
              <form className={styles.form} onSubmit={handleRecordSale}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-vehicle">Vehicle</label>
                  <select
                    id="sale-vehicle"
                    className={styles.select}
                    value={saleForm.vehicle_id}
                    onChange={(e) => {
                      const vid = e.target.value;
                      const v = rwandaForSale.find((x) => x.id === vid);
                      setSaleForm((f) => ({
                        ...f,
                        vehicle_id: vid,
                        stock_origin: v && (v.current_location === 'Rwanda Stock' || v.current_location === 'China Stock') ? v.current_location : f.stock_origin,
                      }));
                    }}
                    required
                  >
                    <option value="">Select vehicle</option>
                    {rwandaForSale.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.vin_or_stock_id} — {v.make} {v.model} ({v.year})
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-price">Selling price</label>
                  <input
                    id="sale-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className={styles.input}
                    value={saleForm.selling_price}
                    onChange={(e) => setSaleForm((f) => ({ ...f, selling_price: e.target.value }))}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-discount">Discount</label>
                  <input
                    id="sale-discount"
                    type="number"
                    min="0"
                    step="0.01"
                    className={styles.input}
                    value={saleForm.discount}
                    onChange={(e) => setSaleForm((f) => ({ ...f, discount: e.target.value }))}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-purchase-cost">Purchase cost</label>
                  <input
                    id="sale-purchase-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    className={styles.input}
                    value={saleForm.purchase_cost}
                    onChange={(e) => setSaleForm((f) => ({ ...f, purchase_cost: e.target.value }))}
                    placeholder="For profit calculation"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-transport-cost">Transport cost</label>
                  <input
                    id="sale-transport-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    className={styles.input}
                    value={saleForm.transport_cost}
                    onChange={(e) => setSaleForm((f) => ({ ...f, transport_cost: e.target.value }))}
                    placeholder="For profit calculation"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-stock-origin">Stock origin</label>
                  <select
                    id="sale-stock-origin"
                    className={styles.select}
                    value={saleForm.stock_origin}
                    onChange={(e) => setSaleForm((f) => ({ ...f, stock_origin: e.target.value }))}
                  >
                    <option value="">—</option>
                    <option value="Rwanda Stock">Rwanda Stock</option>
                    <option value="China Stock">China Stock</option>
                  </select>
                  <span className={styles.hint}>For Rwanda vs China performance comparison</span>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-date">Sale date</label>
                  <input
                    id="sale-date"
                    type="date"
                    className={styles.input}
                    value={saleForm.sale_date}
                    onChange={(e) => setSaleForm((f) => ({ ...f, sale_date: e.target.value }))}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="sale-payment">Payment status</label>
                  <select
                    id="sale-payment"
                    className={styles.select}
                    value={saleForm.payment_status}
                    onChange={(e) => setSaleForm((f) => ({ ...f, payment_status: e.target.value }))}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div className={styles.formActions}>
                  <button type="submit" className={styles.btnPrimary} disabled={submitting}>
                    {submitting ? 'Saving…' : 'Record sale'}
                  </button>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() =>
                      setSaleForm({
                        vehicle_id: '',
                        selling_price: '',
                        discount: '',
                        purchase_cost: '',
                        transport_cost: '',
                        stock_origin: '',
                        sale_date: new Date().toISOString().slice(0, 10),
                        payment_status: 'Pending',
                      })
                    }
                  >
                    Clear
                  </button>
                </div>
              </form>
              {rwandaForSale.length === 0 && (
                <p className={styles.viewHeader}>No Rwanda vehicles in stock or reserved to record a sale for.</p>
              )}
            </>
          )}

          {activeTab === 'records' && (
            <>
              <p className={styles.viewHeader}>
                Sales records — {sales.length} record{sales.length !== 1 ? 's' : ''}. Internal use only; no invoices.
              </p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>VIN / Stock ID</th>
                      <th>Make / Model</th>
                      <th>Location</th>
                      <th>Selling price</th>
                      <th>Discount</th>
                      <th>Net</th>
                      <th>Sale date</th>
                      <th>Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.length === 0 ? (
                      <tr>
                        <td colSpan={8} className={styles.empty}>
                          No sales records yet.
                        </td>
                      </tr>
                    ) : (
                      sales.map((s) => {
                        const net = (Number(s.selling_price) || 0) - (Number(s.discount) || 0);
                        return (
                          <tr key={s.id}>
                            <td>{s.vin_or_stock_id ?? '—'}</td>
                            <td>{s.make} {s.model}</td>
                            <td>{s.current_location ?? '—'}</td>
                            <td>{s.selling_price != null ? Number(s.selling_price).toFixed(2) : '—'}</td>
                            <td>{s.discount != null ? Number(s.discount).toFixed(2) : '0.00'}</td>
                            <td>{net.toFixed(2)}</td>
                            <td>{s.sale_date ?? '—'}</td>
                            <td>
                              <span className={s.payment_status === 'Completed' ? styles.badgeSold : styles.badge}>
                                {s.payment_status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
