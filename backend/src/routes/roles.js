import express from 'express';
import pool from '../db/pool.js';
import { getRoleLevel } from '../lib/roleCheck.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT id, name, level FROM roles ORDER BY level ASC'
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Roles the current user is allowed to assign (same or lower privilege = same or higher level).
 * Used by Admin Panel to restrict role dropdown.
 */
router.get('/assignable', async (req, res) => {
  try {
    const assignerRoleId = req.user?.role_id;
    if (assignerRoleId == null) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const assignerLevel = await getRoleLevel(assignerRoleId);
    if (assignerLevel == null) {
      return res.status(403).json({ error: 'Invalid role.' });
    }
    const r = await pool.query(
      'SELECT id, name, level FROM roles WHERE level >= $1 ORDER BY level ASC',
      [assignerLevel]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
