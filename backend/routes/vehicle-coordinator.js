// backend/routes/vehicle-coordinator.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get all fuel chits
router.get('/chits', async (req, res) => {
  try {
    const db = getDB();
    const [chits] = await db.execute(`
      SELECT 
        fc.*, 
        v.plate_number,
        v.description,
        u.full_name as requested_by_name,
        u2.full_name as approved_by_name
      FROM fuel_chits fc
      JOIN vehicles v ON fc.vehicle_id = v.id
      LEFT JOIN users u ON fc.requested_by = u.id
      LEFT JOIN users u2 ON fc.approved_by = u2.id
      WHERE fc.category = 'vehicle'
      ORDER BY fc.date DESC, fc.id DESC
    `);
    res.json(chits);
  } catch (err) {
    console.error('Get chits error:', err);
    res.status(500).json({ error: 'Failed to fetch chits' });
  }
});

// Create fuel chit
router.post('/chits', async (req, res) => {
  const { 
    vehicle_id, driver_name, purpose, quantity, usage_location, 
    opening_km, closing_km, cost_per_litre 
  } = req.body;
  const userId = req.user.id;

  if (!vehicle_id || !driver_name || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'Vehicle, driver, and valid quantity required' });
  }

  try {
    const db = getDB();

    // Get fuel type to determine cost per litre
    const [vehicles] = await db.execute(
      'SELECT id FROM vehicles WHERE id = ?',
      [vehicle_id]
    );
    if (vehicles.length === 0) {
      return res.status(400).json({ error: 'Invalid vehicle' });
    }

    // Generate chit number
    const [count] = await db.execute(
      'SELECT COUNT(*) as cnt FROM fuel_chits WHERE category = "vehicle"'
    );
    const chitNo = String(600000 + count[0].cnt + 1);

    // Use standard cost per litre based on fuel type
    const [vehicle] = await db.execute(
      'SELECT fuel_type FROM vehicles WHERE id = ?',
      [vehicle_id]
    );
    const fuelType = vehicle[0]?.fuel_type || 'DFO'; // Default to Diesel
    const [fuelTypes] = await db.execute(
      'SELECT unit_price FROM fuel_types WHERE id = ?',
      [fuelType]
    );
    const costPerLitre = fuelTypes[0]?.unit_price || 27.00;

    const totalAmount = -1 * quantity * costPerLitre;

    const result = await db.execute(`
      INSERT INTO fuel_chits (
        chit_no, date, vehicle_id, driver_name, purpose, quantity, usage_location,
        cost_per_litre, opening_km, closing_km, category, status, requested_by, created_by
      ) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, 'vehicle', 'approved', ?, ?)
    `, [
      chitNo, vehicle_id, driver_name, purpose, quantity, usage_location,
      costPerLitre, opening_km || null, closing_km || null, userId, userId
    ]);

    // Update financial ledger
    const [lastBalance] = await db.execute(
      'SELECT balance_after FROM financial_ledger WHERE category = "vehicle" ORDER BY id DESC LIMIT 1'
    );
    const newBalance = (lastBalance[0]?.balance_after || 0) + totalAmount;

    await db.execute(`
      INSERT INTO financial_ledger (category, tx_type, date, amount, balance_after, reference_id, created_by)
      VALUES ('vehicle', 'chit', CURDATE(), ?, ?, ?, ?)
    `, [totalAmount, newBalance, result.insertId, userId]);

    res.json({ success: true, chitId: result.insertId });
  } catch (err) {
    console.error('Create chit error:', err);
    res.status(500).json({ error: 'Failed to create chit' });
  }
});

// Get all drivers
router.get('/drivers', async (req, res) => {
  try {
    const db = getDB();
    const [drivers] = await db.execute(
      'SELECT id, username, full_name FROM users WHERE role = "driver" ORDER BY full_name'
    );
    res.json(drivers);
  } catch (err) {
    console.error('Get drivers error:', err);
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
});

// Get all vehicles
router.get('/vehicles', async (req, res) => {
  try {
    const db = getDB();
    const [vehicles] = await db.execute('SELECT * FROM vehicles ORDER BY plate_number');
    res.json(vehicles);
  } catch (err) {
    console.error('Get vehicles error:', err);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

// Approve driver fuel chit request
router.patch('/chits/:id/approve', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const db = getDB();
    
    // Update chit status
    await db.execute(
      `UPDATE fuel_chits 
       SET status = 'approved', approved_by = ?, approved_at = NOW() 
       WHERE id = ? AND status = 'requested'`,
      [userId, id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Approve chit error:', err);
    res.status(500).json({ error: 'Failed to approve chit' });
  }
});

module.exports = router;