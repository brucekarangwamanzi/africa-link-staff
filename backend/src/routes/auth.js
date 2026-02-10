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

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'All password fields are required.' });
    }

    // Validate password match
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirmation do not match.' });
    }

    // Validate password length
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    }

    // Get current user's password hash
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const currentPasswordHash = userResult.rows[0].password_hash;

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentPasswordHash);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2',
      [newPasswordHash, userId]
    );

    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
