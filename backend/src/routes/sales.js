import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { canAccessSales, canAccessProfit, getDataScope } from '../lib/accessControl.js';
import { logActivity } from '../lib/activityLog.js';

const router = express.Router();

function getCompanyId(req) {
  return req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
}

router.use(requireAuth);

router.use((req, res, next) => {
  if (!canAccessSales(req.user)) {
    return res.status(403).json({
      error: 'You do not have access to sales data. China Stock Uploader can only access China Stock data.',
    });
  }
  next();
});

router.get('/summary', async (req, res) => {
  try {
    if (!canAccessProfit(req.user)) {
      return res.status(403).json({
        error: 'You do not have access to profit/summary data.',
      });
    }
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    let query = `
      SELECT v.current_location,
             COUNT(sr.id) AS sale_count,
             COALESCE(SUM(sr.selling_price - sr.discount), 0) AS total_revenue
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      WHERE sr.company_id = $1
    `;
    const params = [companyId];
    if (!scope.canAccessAllCountries && scope.allowedLocations?.length > 0) {
      query += ' AND v.current_location = ANY($2::text[])';
      params.push(scope.allowedLocations);
    }
    query += ' GROUP BY v.current_location';

    const r = await pool.query(query, params);
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    let query = `
      SELECT sr.id, sr.company_id, sr.vehicle_id, sr.sales_staff_id, sr.selling_price,
             sr.discount, sr.purchase_cost, sr.transport_cost, sr.stock_origin, sr.sale_date, sr.payment_status, sr.created_at, sr.updated_at,
             v.vin_or_stock_id, v.current_location, v.make, v.model
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      WHERE sr.company_id = $1
    `;
    const params = [companyId];

    if (!scope.canAccessAllCountries && scope.allowedLocations && scope.allowedLocations.length > 0) {
      query += ' AND v.current_location = ANY($2::text[])';
      params.push(scope.allowedLocations);
    }

    query += ' ORDER BY sr.sale_date DESC';

    const r = await pool.query(query, params);
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { id } = req.params;

    const r = await pool.query(
      `SELECT sr.*, v.vin_or_stock_id, v.current_location, v.make, v.model
       FROM sales_records sr
       JOIN vehicles v ON v.id = sr.vehicle_id
       WHERE sr.id = $1 AND sr.company_id = $2`,
      [id, companyId]
    );
    if (r.rows.length === 0) {
      return res.status(404).json({ error: 'Sales record not found.' });
    }

    const scope = getDataScope(req.user);
    if (!scope.canAccessAllCountries && scope.allowedLocations) {
      const loc = r.rows[0].current_location;
      if (!scope.allowedLocations.includes(loc)) {
        return res.status(403).json({ error: 'You do not have access to this sales record.' });
      }
    }

    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);
    const { vehicle_id, selling_price, discount, purchase_cost, transport_cost, stock_origin, sale_date, payment_status } = req.body;
    const sales_staff_id = req.user.id;

    if (!vehicle_id || selling_price == null || !sale_date) {
      return res.status(400).json({
        error: 'Required: vehicle_id, selling_price, sale_date.',
      });
    }

    const vehicleCheck = await pool.query(
      'SELECT id, current_location FROM vehicles WHERE id = $1 AND company_id = $2',
      [vehicle_id, companyId]
    );
    if (vehicleCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const loc = vehicleCheck.rows[0].current_location;
    if (!scope.canAccessAllCountries && scope.allowedLocations && !scope.allowedLocations.includes(loc)) {
      return res.status(403).json({
        error: 'You can only create sales for vehicles in your assigned country.',
      });
    }

    const purchaseCost = purchase_cost != null ? Number(purchase_cost) : 0;
    const transportCost = transport_cost != null ? Number(transport_cost) : 0;
    const r = await pool.query(
      `INSERT INTO sales_records (company_id, vehicle_id, sales_staff_id, selling_price, discount, purchase_cost, transport_cost, stock_origin, sale_date, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, company_id, vehicle_id, sales_staff_id, selling_price, discount, purchase_cost, transport_cost, stock_origin, sale_date, payment_status, created_at`,
      [companyId, vehicle_id, sales_staff_id, selling_price, discount || 0, purchaseCost, transportCost, stock_origin || null, sale_date, payment_status || 'Pending']
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { id } = req.params;
    const { selling_price, discount, purchase_cost, transport_cost, payment_status } = req.body;

    const existing = await pool.query(
      'SELECT * FROM sales_records WHERE id = $1 AND company_id = $2',
      [id, companyId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Sales record not found.' });
    }

    const sale = existing.rows[0];
    const scope = getDataScope(req.user);
    const vehicleCheck = await pool.query(
      'SELECT current_location FROM vehicles WHERE id = $1',
      [sale.vehicle_id]
    );
    if (vehicleCheck.rows.length > 0 && !scope.canAccessAllCountries && scope.allowedLocations?.length > 0) {
      const loc = vehicleCheck.rows[0].current_location;
      if (!scope.allowedLocations.includes(loc)) {
        return res.status(403).json({ error: 'You do not have access to this sales record.' });
      }
    }

    const updates = [];
    const values = [];
    let idx = 1;

    if (selling_price !== undefined) {
      const sp = Number(selling_price);
      if (Number.isNaN(sp) || sp < 0) {
        return res.status(400).json({ error: 'selling_price must be a non-negative number.' });
      }
      updates.push(`selling_price = $${idx}`);
      values.push(sp);
      idx++;
    }
    if (discount !== undefined) {
      const d = Number(discount);
      if (Number.isNaN(d) || d < 0) {
        return res.status(400).json({ error: 'discount must be a non-negative number.' });
      }
      updates.push(`discount = $${idx}`);
      values.push(d);
      idx++;
    }
    if (purchase_cost !== undefined) {
      updates.push(`purchase_cost = $${idx}`);
      values.push(Number(purchase_cost) || 0);
      idx++;
    }
    if (transport_cost !== undefined) {
      updates.push(`transport_cost = $${idx}`);
      values.push(Number(transport_cost) || 0);
      idx++;
    }
    if (payment_status !== undefined) {
      if (!['Pending', 'Completed'].includes(payment_status)) {
        return res.status(400).json({ error: 'payment_status must be Pending or Completed.' });
      }
      updates.push(`payment_status = $${idx}`);
      values.push(payment_status);
      idx++;
    }

    if (updates.length === 0) {
      return res.json(sale);
    }

    updates.push('updated_at = now()');
    values.push(id, companyId);

    await pool.query(
      `UPDATE sales_records SET ${updates.join(', ')} WHERE id = $${idx} AND company_id = $${idx + 1}`,
      values
    );

    const newPrice = selling_price !== undefined ? Number(selling_price) : sale.selling_price;
    const newDiscount = discount !== undefined ? Number(discount) : Number(sale.discount);
    const priceChanged =
      (selling_price !== undefined && Number(sale.selling_price) !== newPrice) ||
      (discount !== undefined && Number(sale.discount) !== newDiscount);
    if (priceChanged) {
      await logActivity({
        userId: req.user.id,
        action: `Sale price updated: selling_price=${newPrice}, discount=${newDiscount}`,
        targetSaleId: id,
        targetVehicleId: sale.vehicle_id,
      });
    }

    const out = await pool.query(
      'SELECT * FROM sales_records WHERE id = $1',
      [id]
    );
    res.json(out.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
