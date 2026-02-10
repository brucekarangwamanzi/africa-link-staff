import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { getDataScope, canAccessVehicleLocation } from '../lib/accessControl.js';
import { logActivity } from '../lib/activityLog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const STAGE_TO_LOCATION = {
  China: 'China Stock',
  'In Transit': 'In Transit',
  Rwanda: 'Rwanda Stock',
};

const LOCATION_TO_STAGE = {
  'China Stock': 'China',
  'In Transit': 'In Transit',
  'Rwanda Stock': 'Rwanda',
};

const STAGES = ['China', 'In Transit', 'Rwanda'];

function getCompanyId(req) {
  return req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
}

const uploadsDir = path.join(__dirname, '../../uploads/logistics');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const vehicleId = req.params.vehicleId || 'unknown';
    const dir = path.join(uploadsDir, vehicleId);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = express.Router();

router.use(requireAuth);

router.use((req, res, next) => {
  const scope = getDataScope(req.user);
  if (scope.chinaStockOnly) {
    return res.status(403).json({
      error: 'China Stock Uploader cannot access logistics tracking.',
    });
  }
  next();
});

router.get('/', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const scope = getDataScope(req.user);

    let query = `
      SELECT v.id, v.vin_or_stock_id, v.make, v.model, v.year, v.current_location,
             lt.id AS logistics_id, lt.movement_stage, lt.shipping_document_paths,
             lt.arrival_document_paths, lt.arrival_status, lt.updated_at AS logistics_updated_at
      FROM vehicles v
      LEFT JOIN logistics_tracking lt ON lt.vehicle_id = v.id AND lt.company_id = v.company_id
      WHERE v.company_id = $1
        AND v.current_location IN ('China Stock', 'In Transit', 'Rwanda Stock')
    `;
    const params = [companyId];

    if (!scope.canAccessAllCountries && scope.allowedLocations?.length > 0) {
      query += ' AND v.current_location = ANY($2::text[])';
      params.push(scope.allowedLocations);
    }

    query += ' ORDER BY v.current_location, v.updated_at DESC';

    const r = await pool.query(query, params);

    const rows = r.rows.map((row) => {
      const stage = row.movement_stage ?? LOCATION_TO_STAGE[row.current_location] ?? 'China';
      return {
        ...row,
        movement_stage: stage,
      };
    });

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:vehicleId/move', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { vehicleId } = req.params;
    const { toStage } = req.body;

    if (!toStage || !STAGES.includes(toStage)) {
      return res.status(400).json({
        error: 'Invalid toStage. Must be: China, In Transit, or Rwanda.',
      });
    }

    const vehicleRes = await pool.query(
      'SELECT id, current_location FROM vehicles WHERE id = $1 AND company_id = $2',
      [vehicleId, companyId]
    );
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const vehicle = vehicleRes.rows[0];
    if (!canAccessVehicleLocation(req.user, vehicle.current_location)) {
      return res.status(403).json({ error: 'You do not have access to this vehicle.' });
    }

    const newLocation = STAGE_TO_LOCATION[toStage];
    if (!newLocation) {
      return res.status(400).json({ error: 'Invalid stage.' });
    }

    await pool.query('BEGIN');

    try {
      await pool.query(
        `INSERT INTO logistics_tracking (company_id, vehicle_id, movement_stage, updated_at)
         VALUES ($1, $2, $3, now())
         ON CONFLICT (company_id, vehicle_id)
         DO UPDATE SET movement_stage = $3, updated_at = now()`,
        [companyId, vehicleId, toStage]
      );

      await pool.query(
        'UPDATE vehicles SET current_location = $1, updated_at = now() WHERE id = $2',
        [newLocation, vehicleId]
      );

      await logActivity({
        userId: req.user.id,
        action: `Vehicle location changed: ${vehicle.current_location} → ${newLocation}`,
        targetVehicleId: vehicleId,
      });

      await pool.query('COMMIT');
    } catch (e) {
      await pool.query('ROLLBACK');
      throw e;
    }

    const out = await pool.query(
      `SELECT v.*, lt.movement_stage, lt.shipping_document_paths, lt.arrival_document_paths, lt.arrival_status
       FROM vehicles v
       LEFT JOIN logistics_tracking lt ON lt.vehicle_id = v.id AND lt.company_id = v.company_id
       WHERE v.id = $1`,
      [vehicleId]
    );
    res.json(out.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:vehicleId/documents', upload.single('file'), async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { vehicleId } = req.params;
    const { type } = req.body;

    if (!type || !['shipping', 'arrival'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid type. Must be: shipping or arrival.',
      });
    }

    const vehicleRes = await pool.query(
      'SELECT id FROM vehicles WHERE id = $1 AND company_id = $2',
      [vehicleId, companyId]
    );
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const relPath = `/uploads/logistics/${vehicleId}/${req.file.filename}`;

    const col = type === 'shipping' ? 'shipping_document_paths' : 'arrival_document_paths';

    await pool.query(
      `INSERT INTO logistics_tracking (company_id, vehicle_id, ${col}, updated_at)
       VALUES ($1, $2, ARRAY[$3]::text[], now())
       ON CONFLICT (company_id, vehicle_id)
       DO UPDATE SET
         ${col} = array_append(COALESCE(logistics_tracking.${col}, '{}'), $3),
         updated_at = now()`,
      [companyId, vehicleId, relPath]
    );

    const out = await pool.query(
      `SELECT lt.shipping_document_paths, lt.arrival_document_paths
       FROM logistics_tracking lt
       WHERE lt.vehicle_id = $1 AND lt.company_id = $2`,
      [vehicleId, companyId]
    );
    res.json(out.rows[0] || { shipping_document_paths: [], arrival_document_paths: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:vehicleId/documents', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { vehicleId } = req.params;
    const { type, path: docPath } = req.body;

    if (!type || !['shipping', 'arrival'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid type. Must be: shipping or arrival.',
      });
    }
    if (!docPath || typeof docPath !== 'string') {
      return res.status(400).json({ error: 'Document path or URL is required.' });
    }

    const vehicleRes = await pool.query(
      'SELECT id FROM vehicles WHERE id = $1 AND company_id = $2',
      [vehicleId, companyId]
    );
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const col = type === 'shipping' ? 'shipping_document_paths' : 'arrival_document_paths';

    await pool.query(
      `INSERT INTO logistics_tracking (company_id, vehicle_id, ${col}, updated_at)
       VALUES ($1, $2, ARRAY[$3]::text[], now())
       ON CONFLICT (company_id, vehicle_id)
       DO UPDATE SET
         ${col} = array_append(COALESCE(logistics_tracking.${col}, '{}'), $3),
         updated_at = now()`,
      [companyId, vehicleId, docPath.trim()]
    );

    const out = await pool.query(
      `SELECT lt.shipping_document_paths, lt.arrival_document_paths
       FROM logistics_tracking lt
       WHERE lt.vehicle_id = $1 AND lt.company_id = $2`,
      [vehicleId, companyId]
    );
    res.json(out.rows[0] || { shipping_document_paths: [], arrival_document_paths: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:vehicleId/arrive', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const { vehicleId } = req.params;

    const vehicleRes = await pool.query(
      'SELECT id, current_location FROM vehicles WHERE id = $1 AND company_id = $2',
      [vehicleId, companyId]
    );
    if (vehicleRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle not found.' });
    }

    const vehicle = vehicleRes.rows[0];
    if (!canAccessVehicleLocation(req.user, vehicle.current_location)) {
      return res.status(403).json({ error: 'You do not have access to this vehicle.' });
    }

    const loc = vehicle.current_location;
    if (loc !== 'Rwanda Stock') {
      return res.status(400).json({
        error: 'Only vehicles in Rwanda Stock can be marked as arrived. Move the vehicle to Rwanda first.',
      });
    }

    await pool.query(
      `INSERT INTO logistics_tracking (company_id, vehicle_id, movement_stage, arrival_status, updated_at)
       VALUES ($1, $2, 'Rwanda', 'Arrived', now())
       ON CONFLICT (company_id, vehicle_id)
       DO UPDATE SET arrival_status = 'Arrived', updated_at = now()`,
      [companyId, vehicleId]
    );

    const out = await pool.query(
      `SELECT v.*, lt.movement_stage, lt.arrival_status, lt.shipping_document_paths, lt.arrival_document_paths
       FROM vehicles v
       LEFT JOIN logistics_tracking lt ON lt.vehicle_id = v.id AND lt.company_id = v.company_id
       WHERE v.id = $1`,
      [vehicleId]
    );
    res.json(out.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
