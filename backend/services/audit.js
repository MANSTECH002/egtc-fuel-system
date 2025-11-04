// backend/services/audit.js
const { getDB } = require('../config/db');

const logAction = async (userId, action, entity_type = null, entity_id = null, details = null) => {
  try {
    const db = getDB();
    
    await db.execute(`
      INSERT INTO audit_log (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      userId,
      action,
      entity_type,
      entity_id,
      details ? JSON.stringify(details) : null,
      process.env.NODE_ENV === 'production' ? 'secure_ip' : 'localhost'
    ]);
  } catch (err) {
    console.error('Audit log error:', err);
    // Don't throw - audit logging shouldn't break main functionality
  }
};

// Audit middleware
const auditMiddleware = (action) => {
  return async (req, res, next) => {
    if (req.user) {
      await logAction(
        req.user.id,
        action,
        req.params.id ? req.path.split('/')[1] : null,
        req.params.id || null,
        {
          method: req.method,
          path: req.path,
          body: req.body,
          query: req.query,
          ip: req.ip
        }
      );
    }
    next();
  };
};

// Get audit trail
const getAuditTrail = async (userId = null, limit = 100) => {
  try {
    const db = getDB();
    
    const query = userId 
      ? 'SELECT * FROM audit_log WHERE user_id = ? ORDER BY created_at DESC LIMIT ?'
      : 'SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?';
    
    const params = userId ? [userId, limit] : [limit];
    
    const [logs] = await db.execute(query, params);
    return logs;
  } catch (err) {
    console.error('Get audit trail error:', err);
    return [];
  }
};

module.exports = { logAction, auditMiddleware, getAuditTrail };