import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { getDataScope, canAccessVehicleLocation } from '../lib/accessControl.js';
import { logActivity } from '../lib/activityLog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/vehicles'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi/;
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeType = allowedTypes.test(file.mimetype);
    if (mimeType && allowedTypes.test(ext.slice(1))) {
      return cb(null, true);
    }
    cb(new Error('Only images and videos are allowed'));
  },
});

const router = express.Router();

function getCompanyId(req) {
  return req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
}

function buildLocationFilter(scope) {
  if (scope.canAccessAllCountries || scope.allowedLocations === null) return null;
  if (!scope.allowedLocations || scope.allowedLocations.length === 0) return ['__none__'];
  return scope.allowedLocations;
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);
    const locations = buildLocationFilter(scope);

    let query = `
      SELECT id, company_id, vin_or_stock_id, make, model, year, fuel_battery_type,
             mileage, condition_grade, photos_videos_urls, current_location,
             availability_status, created_at, updated_at
      FROM vehicles
      WHERE company_id = $1
    `;
    const params = [companyId];

    if (locations) {
      if (locations[0] === '__none__') {
        return res.json([]);
      }
      query += ` AND current_location = ANY($2::text[])`;
      params.push(locations);
    }

    query += ' ORDER BY updated_at DESC';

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
      'SELECT * FROM vehicles WHERE id = $1 AND company_id = $2',
      [id, companyId]
    );
    if (r.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const vehicle = r.rows[0];
    if (!canAccessVehicleLocation(req.user, vehicle.current_location)) {
      return res.status(403).json({ error: 'You do not have access to this vehicle location.' });
    }

    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', upload.array('photos', 10), async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    if (scope.chinaStockOnly) {
      const location = req.body.current_location || 'China Stock';
      if (location !== 'China Stock') {
        return res.status(403).json({
          error: 'China Stock Uploader can only create vehicles in China Stock.',
        });
      }
    } else if (scope.allowedLocations && !scope.canAccessAllCountries) {
      const location = req.body.current_location;
      if (!location || !scope.allowedLocations.includes(location)) {
        return res.status(403).json({
          error: 'You can only create vehicles in your assigned country locations.',
        });
      }
    }

    const {
      vin_or_stock_id,
      make,
      model,
      year,
      fuel_battery_type,
      mileage,
      condition_grade,
      current_location,
      availability_status,
    } = req.body;

    const location = current_location || 'China Stock';
    const status = availability_status || 'Added';

    if (!vin_or_stock_id || !make || !model || year == null || !fuel_battery_type) {
      return res.status(400).json({
        error: 'Required: vin_or_stock_id, make, model, year, fuel_battery_type.',
      });
    }

    // Get uploaded file paths
    const photos_videos_urls = req.files ? req.files.map(f => `/uploads/vehicles/${f.filename}`) : [];

    const ins = await pool.query(
      `INSERT INTO vehicles (company_id, vin_or_stock_id, make, model, year, fuel_battery_type,
        mileage, condition_grade, photos_videos_urls, current_location, availability_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, company_id, vin_or_stock_id, make, model, year, fuel_battery_type,
         mileage, condition_grade, photos_videos_urls, current_location, availability_status,
         created_at, updated_at`,
      [
        companyId,
        vin_or_stock_id,
        make,
        model,
        year,
        fuel_battery_type,
        mileage ?? null,
        condition_grade ?? null,
        photos_videos_urls.length > 0 ? photos_videos_urls : [],
        location,
        status,
      ]
    );
    res.status(201).json(ins.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A vehicle with this VIN/stock ID already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { id } = req.params;

    const existing = await pool.query(
      'SELECT * FROM vehicles WHERE id = $1 AND company_id = $2',
      [id, companyId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const vehicle = existing.rows[0];
    if (!canAccessVehicleLocation(req.user, vehicle.current_location)) {
      return res.status(403).json({ error: 'You do not have access to this vehicle.' });
    }

    const scope = getDataScope(req.user);
    if (scope.chinaStockOnly && req.body.current_location && req.body.current_location !== 'China Stock') {
      return res.status(403).json({
        error: 'China Stock Uploader cannot move vehicles out of China Stock.',
      });
    }

    const fields = [
      'vin_or_stock_id',
      'make',
      'model',
      'year',
      'fuel_battery_type',
      'mileage',
      'condition_grade',
      'photos_videos_urls',
      'current_location',
      'availability_status',
    ];
    const updates = [];
    const values = [];
    let idx = 1;

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = $${idx}`);
        values.push(req.body[f]);
        idx++;
      }
    }
    if (updates.length === 0) {
      return res.json(vehicle);
    }
    updates.push('updated_at = now()');
    values.push(id);

    await pool.query(
      `UPDATE vehicles SET ${updates.join(', ')} WHERE id = $${idx} AND company_id = $${idx + 1}`,
      [...values, companyId]
    );

    if (req.body.current_location !== undefined && vehicle.current_location !== req.body.current_location) {
      await logActivity({
        userId: req.user.id,
        action: `Vehicle location changed: ${vehicle.current_location} → ${req.body.current_location}`,
        targetVehicleId: id,
      });
    }

    const out = await pool.query('SELECT * FROM vehicles WHERE id = $1', [id]);
    res.json(out.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A vehicle with this VIN/stock ID already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
