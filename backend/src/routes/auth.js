import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/pool.js';
import { signToken, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password, company_id } = req.body;
    const companyId = company_id || 'a0000000-0000-0000-0000-000000000001';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const r = await pool.query(
      `SELECT u.id, u.company_id, u.name, u.email, u.password_hash, u.role_id, u.assigned_country, u.department_id,
              r.name AS role_name, r.level
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.company_id = $1 AND u.email = $2`,
      [companyId, email.trim().toLowerCase()]
    );

    if (r.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = r.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const payload = {
      id: user.id,
      company_id: user.company_id,
      name: user.name,
      email: user.email,
      role_id: user.role_id,
      role_name: user.role_name,
      assigned_country: user.assigned_country,
      department_id: user.department_id,
    };

    const token = signToken(payload);

    res.json({
      token,
      user: {
        id: payload.id,
        company_id: payload.company_id,
        name: payload.name,
        email: payload.email,
        role_id: payload.role_id,
        role_name: payload.role_name,
        assigned_country: payload.assigned_country,
        department_id: payload.department_id,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

export default router;
