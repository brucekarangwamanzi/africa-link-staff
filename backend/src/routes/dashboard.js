import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { canAccessProfit, getDataScope } from '../lib/accessControl.js';

const router = express.Router();

function getCompanyId(req) {
  return req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
}

router.use(requireAuth);

router.get('/stats', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    const locFilter = !scope.canAccessAllCountries && scope.allowedLocations?.length
      ? ' AND v.current_location = ANY($2::text[])'
      : '';
    const params = [companyId];
    if (!scope.canAccessAllCountries && scope.allowedLocations?.length) {
      params.push(scope.allowedLocations);
    }

    // Total vehicles
    const totalVehiclesQuery = `
      SELECT COUNT(*) as count
      FROM vehicles v
      WHERE v.company_id = $1 ${locFilter}
    `;
    const totalVehiclesResult = await pool.query(totalVehiclesQuery, params);
    const total_vehicles = parseInt(totalVehiclesResult.rows[0]?.count || 0, 10);

    // Available vehicles (In Stock, Available, Reserved)
    const availableQuery = `
      SELECT COUNT(*) as count
      FROM vehicles v
      WHERE v.company_id = $1 
        AND v.availability_status IN ('In Stock', 'Reserved', 'Added')
        ${locFilter}
    `;
    const availableResult = await pool.query(availableQuery, params);
    const available_vehicles = parseInt(availableResult.rows[0]?.count || 0, 10);

    // Total sales
    const salesQuery = `
      SELECT COUNT(*) as count
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      WHERE sr.company_id = $1 ${locFilter}
    `;
    const salesResult = await pool.query(salesQuery, params);
    const total_sales = parseInt(salesResult.rows[0]?.count || 0, 10);

    // In transit vehicles
    const transitQuery = `
      SELECT COUNT(*) as count
      FROM vehicles v
      WHERE v.company_id = $1 
        AND v.current_location = 'In Transit'
        ${locFilter}
    `;
    const transitResult = await pool.query(transitQuery, params);
    const in_transit = parseInt(transitResult.rows[0]?.count || 0, 10);

    res.json({
      total_vehicles,
      available_vehicles,
      total_sales,
      in_transit,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/profit-performance', async (req, res) => {
  try {
    if (!canAccessProfit(req.user)) {
      return res.status(403).json({
        error: 'You do not have access to the Profit & Performance dashboard.',
      });
    }
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    const locFilter = !scope.canAccessAllCountries && scope.allowedLocations?.length
      ? ' AND v.current_location = ANY($2::text[])'
      : '';
    const params = [companyId];
    if (!scope.canAccessAllCountries && scope.allowedLocations?.length) {
      params.push(scope.allowedLocations);
    }
    const paramRef = params.length > 1 ? '$2' : '$1';

    // Total cars sold & profit (profit = selling_price - discount - purchase_cost - transport_cost)
    const salesQuery = `
      SELECT COUNT(sr.id) AS total_sold,
             COALESCE(SUM(
               (sr.selling_price - COALESCE(sr.discount, 0) - COALESCE(sr.purchase_cost, 0) - COALESCE(sr.transport_cost, 0))
             ), 0)::numeric AS total_profit
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      WHERE sr.company_id = $1 ${locFilter}
    `;
    const salesResult = await pool.query(salesQuery, params);
    const totalSold = parseInt(salesResult.rows[0]?.total_sold ?? 0, 10);
    const totalProfit = parseFloat(salesResult.rows[0]?.total_profit ?? 0);
    const averageProfitPerVehicle = totalSold > 0 ? totalProfit / totalSold : 0;

    // Stock aging: vehicles still in stock (In Stock, Reserved, Added) by age in days
    const agingQuery = `
      SELECT v.id, v.vin_or_stock_id, v.make, v.model, v.current_location, v.availability_status,
             EXTRACT(DAY FROM (now() - v.created_at))::integer AS days_in_stock
      FROM vehicles v
      WHERE v.company_id = $1
        AND v.availability_status IN ('In Stock', 'Reserved', 'Added')
        ${locFilter}
      ORDER BY v.created_at ASC
    `;
    const agingResult = await pool.query(agingQuery, params);
    const agingRows = agingResult.rows || [];
    const stockAging = {
      byBucket: {
        '0-30 days': agingRows.filter((r) => r.days_in_stock <= 30).length,
        '31-90 days': agingRows.filter((r) => r.days_in_stock > 30 && r.days_in_stock <= 90).length,
        '91+ days': agingRows.filter((r) => r.days_in_stock > 90).length,
      },
      vehicles: agingRows.map((r) => ({
        id: r.id,
        vin_or_stock_id: r.vin_or_stock_id,
        make: r.make,
        model: r.model,
        current_location: r.current_location,
        availability_status: r.availability_status,
        days_in_stock: r.days_in_stock,
      })),
    };

    // Staff performance: by sales_staff_id
    const staffQuery = `
      SELECT u.id AS staff_id, u.name AS staff_name,
             COUNT(sr.id) AS cars_sold,
             COALESCE(SUM(sr.selling_price - COALESCE(sr.discount, 0)), 0)::numeric AS total_revenue,
             COALESCE(SUM(
               sr.selling_price - COALESCE(sr.discount, 0) - COALESCE(sr.purchase_cost, 0) - COALESCE(sr.transport_cost, 0)
             ), 0)::numeric AS total_profit
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      JOIN users u ON u.id = sr.sales_staff_id
      WHERE sr.company_id = $1 ${locFilter}
      GROUP BY u.id, u.name
      ORDER BY cars_sold DESC, total_profit DESC
    `;
    const staffResult = await pool.query(staffQuery, params);
    const staffPerformance = (staffResult.rows || []).map((r) => ({
      staff_id: r.staff_id,
      staff_name: r.staff_name,
      cars_sold: parseInt(r.cars_sold, 10),
      total_revenue: parseFloat(r.total_revenue),
      total_profit: parseFloat(r.total_profit),
    }));

    // Rwanda Stock vs China Stock: use stock_origin when set, else vehicle current_location at time of sale
    const rwandaChinaQuery = `
      SELECT COALESCE(NULLIF(TRIM(sr.stock_origin), ''), v.current_location::text) AS origin,
             COUNT(sr.id) AS cars_sold,
             COALESCE(SUM(sr.selling_price - COALESCE(sr.discount, 0)), 0)::numeric AS total_revenue,
             COALESCE(SUM(
               sr.selling_price - COALESCE(sr.discount, 0) - COALESCE(sr.purchase_cost, 0) - COALESCE(sr.transport_cost, 0)
             ), 0)::numeric AS total_profit
      FROM sales_records sr
      JOIN vehicles v ON v.id = sr.vehicle_id
      WHERE sr.company_id = $1 ${locFilter}
      GROUP BY COALESCE(NULLIF(TRIM(sr.stock_origin), ''), v.current_location::text)
    `;
    const rwandaChinaResult = await pool.query(rwandaChinaQuery, params);
    const byOrigin = (rwandaChinaResult.rows || []).reduce((acc, r) => {
      const key = r.origin === 'China Stock' ? 'china' : r.origin === 'Rwanda Stock' ? 'rwanda' : 'other';
      if (!acc[key]) acc[key] = { cars_sold: 0, total_revenue: 0, total_profit: 0 };
      acc[key].cars_sold += parseInt(r.cars_sold, 10);
      acc[key].total_revenue += parseFloat(r.total_revenue);
      acc[key].total_profit += parseFloat(r.total_profit);
      return acc;
    }, {});
    const rwandaVsChina = {
      rwanda: byOrigin.rwanda || { cars_sold: 0, total_revenue: 0, total_profit: 0 },
      china: byOrigin.china || { cars_sold: 0, total_revenue: 0, total_profit: 0 },
    };

    res.json({
      totalCarsSold: totalSold,
      totalProfit,
      averageProfitPerVehicle,
      stockAging,
      staffPerformance,
      rwandaVsChina,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
