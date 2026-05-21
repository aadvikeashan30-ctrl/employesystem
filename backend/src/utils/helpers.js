const pool = require('../config/database');

// Generate unique employee ID
async function generateEmployeeId() {
  const result = await pool.query(
    "SELECT employee_id FROM employees ORDER BY created_at DESC LIMIT 1"
  );
  
  if (result.rows.length === 0) return 'EMP001';
  
  const lastId = result.rows[0].employee_id;
  const num = parseInt(lastId.replace('EMP', '')) + 1;
  return `EMP${num.toString().padStart(3, '0')}`;
}

// Create audit log
async function createAuditLog(userId, action, entityType, entityId, oldValues, newValues, req) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId, action, entityType, entityId,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        req?.ip || null,
        req?.headers?.['user-agent'] || null
      ]
    );
  } catch (error) {
    console.error('Audit log error:', error.message);
  }
}

// Create notification
async function createNotification(userId, title, message, type, relatedId) {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, related_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, title, message, type, relatedId]
    );
  } catch (error) {
    console.error('Notification error:', error.message);
  }
}

// Calculate business days between dates
function calculateBusinessDays(startDate, endDate) {
  let count = 0;
  let current = new Date(startDate);
  const end = new Date(endDate);
  
  while (current <= end) {
    const day = current.getDay();
    if (day !== 0 && day !== 6) count++;
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}

module.exports = {
  generateEmployeeId,
  createAuditLog,
  createNotification,
  calculateBusinessDays
};
