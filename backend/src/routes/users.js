import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/pool.js';
import { canAssignRole } from '../lib/roleCheck.js';
import { requireAuth } from '../middleware/auth.js';
import { logActivity } from '../lib/activityLog.js';

const router = express.Router();

function getAssignerRoleId(req) {
  return req.user?.role_id ?? null;
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const companyId = req.query.company_id || req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
    const r = await pool.query(
      `SELECT u.id, u.company_id, u.name, u.email, u.role_id, u.assigned_country, u.department_id, u.created_at,
              r.name AS role_name, d.name AS department_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.company_id = $1
       ORDER BY u.name`,
      [companyId]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const assignerRoleId = getAssignerRoleId(req);
    if (assignerRoleId == null) {
      return res.status(401).json({
        error: 'Authentication required.',
      });
    }

    const { name, email, password, role_id, assigned_country, company_id, department_id } = req.body;
    const companyId = company_id || 'a0000000-0000-0000-0000-000000000001';

    if (!name || !email || !password || role_id == null || !assigned_country) {
      return res.status(400).json({
        error: 'Missing required fields: name, email, password, role_id, assigned_country.',
      });
    }

    const check = await canAssignRole(assignerRoleId, role_id);
    if (!check.allowed) {
      return res.status(403).json({ error: check.message });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const r = await pool.query(
      `INSERT INTO users (company_id, name, email, password_hash, role_id, assigned_country, department_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, company_id, name, email, role_id, assigned_country, department_id, created_at`,
      [companyId, name.trim(), email.trim().toLowerCase(), password_hash, role_id, assigned_country.trim(), department_id || null]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A user with this email already exists for this company.' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const assignerRoleId = getAssignerRoleId(req);
    if (assignerRoleId == null) {
      return res.status(401).json({
        error: 'Authentication required.',
      });
    }

    const { id } = req.params;
    const { name, email, password, role_id, assigned_country, department_id } = req.body;

    if (role_id != null) {
      const check = await canAssignRole(assignerRoleId, role_id);
      if (!check.allowed) {
        return res.status(403).json({ error: check.message });
      }
    }

    const existing = await pool.query(
      'SELECT id, name, email, password_hash, role_id, assigned_country, department_id FROM users WHERE id = $1',
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const row = existing.rows[0];
    if (role_id != null && row.role_id !== role_id) {
      const checkExisting = await canAssignRole(assignerRoleId, row.role_id);
      if (!checkExisting.allowed) {
        return res.status(403).json({ error: 'You cannot modify a user with a role higher than your own.' });
      }
    }
    const nextName = name !== undefined ? name.trim() : row.name;
    const nextEmail = email !== undefined ? email.trim().toLowerCase() : row.email;
    const nextRoleId = role_id !== undefined ? role_id : row.role_id;
    const nextCountry = assigned_country !== undefined ? assigned_country.trim() : row.assigned_country;
    const nextDepartmentId = department_id !== undefined ? department_id : row.department_id;
    let nextHash = row.password_hash;
    if (password !== undefined && password !== '') {
      nextHash = await bcrypt.hash(password, 10);
    }

    await pool.query(
      `UPDATE users SET name = $1, email = $2, password_hash = $3, role_id = $4, assigned_country = $5, department_id = $6, updated_at = now()
       WHERE id = $7`,
      [nextName, nextEmail, nextHash, nextRoleId, nextCountry, nextDepartmentId, id]
    );

    if (role_id != null && row.role_id !== role_id) {
      await logActivity({
        userId: req.user.id,
        action: `User role changed from role_id ${row.role_id} to ${role_id}`,
        targetUserId: id,
      });
    }

    const out = await pool.query(
      `SELECT u.id, u.company_id, u.name, u.email, u.role_id, u.assigned_country, u.department_id, u.updated_at
       FROM users u WHERE u.id = $1`,
      [id]
    );
    res.json(out.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A user with this email already exists for this company.' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const companyId = req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
    const r = await pool.query(
      `SELECT u.id, u.company_id, u.name, u.email, u.role_id, u.assigned_country, u.department_id, u.created_at, u.updated_at,
              r.name AS role_name, d.name AS department_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = $1 AND u.company_id = $2`,
      [req.params.id, companyId]
    );
    if (r.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
