// backend/routes/driver.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get assigned vehicles
router.get('/vehicles', async (req, res) => {
  const driverId = req.user.id;

  try {
    const db = getDB();
    const [vehicles] = await db.execute(`
      SELECT 
        v.id,
        v.plate_number,
        v.description,
        v.monthly_allocation_l,
        COALESCE(SUM(fc.quantity), 0) as used_l
      FROM driver_vehicle_assignments dva
      JOIN vehicles v ON dva.vehicle_id = v.id
      LEFT JOIN fuel_chits fc ON v.id = fc.vehicle_id 
        AND fc.requested_by = ?
        AND fc.status = 'approved'
        AND fc.date >= DATE_FORMAT(NOW(), '%Y-%m-01')
      WHERE dva.driver_id = ? AND dva.is_active = TRUE
      GROUP BY v.id
    `, [driverId, driverId]);
    res.json(vehicles);
  } catch (err) {
    console.error('Get assigned vehicles error:', err);
    res.status(500).json({ error: 'Failed to fetch assigned vehicles' });
  }
});

// Request fuel chit
router.post('/chits', async (req, res) => {
  const { 
    vehicle_id, purpose, quantity, usage_location, 
    opening_km, closing_km, photo 
  } = req.body;
  const driverId = req.user.id;

  if (!vehicle_id || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'Vehicle and valid quantity required' });
  }

  try {
    const db = getDB();

    // Verify vehicle is assigned to driver
    const [assignments] = await db.execute(
      `SELECT v.monthly_allocation_l
       FROM driver_vehicle_assignments dva
       JOIN vehicles v ON dva.vehicle_id = v.id
       WHERE dva.driver_id = ? AND dva.vehicle_id = ? AND dva.is_active = TRUE`,
      [driverId, vehicle_id]
    );
    
    if (assignments.length === 0) {
      return res.status(403).json({ error: 'Vehicle not assigned to you' });
    }

    // Check monthly allocation
    const [used] = await db.execute(`
      SELECT COALESCE(SUM(quantity), 0) as used_l
      FROM fuel_chits 
      WHERE requested_by = ? AND status = 'approved'
        AND date >= DATE_FORMAT(NOW(), '%Y-%m-01')
    `, [driverId]);
    
    const remaining = assignments[0].monthly_allocation_l - used[0].used_l;
    if (quantity > remaining) {
      return res.status(400).json({ error: `Exceeds remaining allocation (${remaining.toFixed(2)} L)` });
    }

    // Get vehicle details
    const [vehicles] = await db.execute(
      'SELECT plate_number, description FROM vehicles WHERE id = ?',
      [vehicle_id]
    );
    
    // Generate chit number
    const [count] = await db.execute(
      'SELECT COUNT(*) as cnt FROM fuel_chits WHERE category = "vehicle"'
    );
    const chitNo = String(600000 + count[0].cnt + 1);

    // Use standard cost per litre
    const [vehicle] = await db.execute(
      'SELECT fuel_type FROM vehicles WHERE id = ?',
      [vehicle_id]
    );
    const fuelType = vehicle[0]?.fuel_type || 'DFO';
    const [fuelTypes] = await db.execute(
      'SELECT unit_price FROM fuel_types WHERE id = ?',
      [fuelType]
    );
    const costPerLitre = fuelTypes[0]?.unit_price || 27.00;

    const result = await db.execute(`
      INSERT INTO fuel_chits (
        chit_no, date, vehicle_id, driver_name, purpose, quantity, usage_location,
        cost_per_litre, opening_km, closing_km, vehicle_photo_url, category, status, requested_by, created_by
      ) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, 'vehicle', 'requested', ?, ?)
    `, [
      chitNo, vehicle_id, req.user.full_name, purpose, quantity, usage_location,
      costPerLitre, opening_km || null, closing_km || null, 
      photo ? `/uploads/evidence/${photo.filename}` : null, driverId, driverId
    ]);

    res.json({ success: true, chitId: result.insertId });
  } catch (err) {
    console.error('Request chit error:', err);
    res.status(500).json({ error: 'Failed to request chit' });
  }
});

// Get chit history
router.get('/chits', async (req, res) => {
  const driverId = req.user.id;

  try {
    const db = getDB();
    const [chits] = await db.execute(`
      SELECT 
        id, chit_no, date, quantity, purpose, status, created_at
      FROM fuel_chits 
      WHERE requested_by = ?
      ORDER BY date DESC, id DESC
    `, [driverId]);
    res.json(chits);
  } catch (err) {
    console.error('Get chit history error:', err);
    res.status(500).json({ error: 'Failed to fetch chit history' });
  }
});

module.exports = router;