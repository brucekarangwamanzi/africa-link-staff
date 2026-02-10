import pool from '../db/pool.js';

/**
 * Get role level by role_id (1 = highest privilege).
 */
export async function getRoleLevel(roleId) {
  const r = await pool.query('SELECT level FROM roles WHERE id = $1', [roleId]);
  if (r.rows.length === 0) return null;
  return r.rows[0].level;
}

/**
 * Enforce: assigner cannot assign a role with higher privilege (lower level number).
 * Returns { allowed: boolean, message?: string }.
 */
export async function canAssignRole(assignerRoleId, targetRoleId) {
  const assignerLevel = await getRoleLevel(assignerRoleId);
  const targetLevel = await getRoleLevel(targetRoleId);
  if (assignerLevel == null || targetLevel == null) {
    return { allowed: false, message: 'Invalid role.' };
  }
  if (targetLevel < assignerLevel) {
    return { allowed: false, message: 'You cannot assign a role higher than your own.' };
  }
  return { allowed: true };
}
