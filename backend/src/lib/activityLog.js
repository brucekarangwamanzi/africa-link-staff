import pool from '../db/pool.js';

/**
 * Insert a security audit log entry.
 * @param {Object} opts
 * @param {string} opts.userId - Who performed the action
 * @param {string} opts.action - What was done (action description)
 * @param {string} [opts.targetVehicleId] - Target vehicle if applicable
 * @param {string} [opts.targetSaleId] - Target sale if applicable
 * @param {string} [opts.targetUserId] - Target user if applicable
 */
export async function logActivity({ userId, action, targetVehicleId, targetSaleId, targetUserId }) {
  if (!userId || !action) return;
  try {
    await pool.query(
      `INSERT INTO user_activity_logs (user_id, action_description, target_vehicle_id, target_sale_id, target_user_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, targetVehicleId || null, targetSaleId || null, targetUserId || null]
    );
  } catch (err) {
    console.error('Activity log insert failed:', err.message);
  }
}
