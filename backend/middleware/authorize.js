// backend/middleware/authorize.js
const { getDB } = require('../config/db');

const authorize = (allowedRoles) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Access denied. Required roles: ${allowedRoles.join(', ')}` 
      });
    }

    // Additional checks based on role
    switch (req.user.role) {
      case 'storekeeper':
        // Verify access to assigned station
        if (req.params.stationId && parseInt(req.params.stationId) !== req.user.station_id) {
          return res.status(403).json({ error: 'Not authorized for this station' });
        }
        break;
      
      case 'generator_operator':
        // Verify access to assigned powerhouse
        if (req.params.powerhouseId && parseInt(req.params.powerhouseId) !== req.user.station_id) {
          return res.status(403).json({ error: 'Not authorized for this powerhouse' });
        }
        break;

      case 'supplier':
        // Verify supplier can only access their own data
        if (req.params.supplierId && parseInt(req.params.supplierId) !== req.user.id) {
          return res.status(403).json({ error: 'Cannot access other supplier data' });
        }
        break;
    }

    next();
  };
};

module.exports = { authorize };