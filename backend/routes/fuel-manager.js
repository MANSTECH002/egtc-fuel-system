// backend/routes/fuel-manager.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get fuel requests
router.get('/requests', async (req, res) => {
  try {
    const db = getDB();
    const [requests] = await db.execute(`
      SELECT 
        fr.*, 
        ps.name as station_name,
        ft.name as fuel_type,
        u.full_name as requested_by_name
      FROM fuel_requests fr
      LEFT JOIN power_stations ps ON fr.station_id = ps.id
      LEFT JOIN out_stations os ON fr.out_station_id = os.id
      JOIN fuel_types ft ON fr.fuel_type_id = ft.id
      JOIN users u ON fr.created_by = u.id
      WHERE fr.status IN ('pending', 'approved', 'in_transit', 'delivered')
      ORDER BY fr.request_date DESC, fr.id DESC
    `);
    res.json(requests);
  } catch (err) {
    console.error('Get requests error:', err);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

// Create fuel request
router.post('/requests', async (req, res) => {
  const { station_id, out_station_id, fuel_type_id, qty_requested, comments } = req.body;
  const userId = req.user.id;

  if (!qty_requested || qty_requested <= 0) {
    return res.status(400).json({ error: 'Valid quantity required' });
  }

  try {
    const db = getDB();

    // Get fuel type price
    const [fuelTypes] = await db.execute(
      'SELECT unit_price, ref_prefix FROM fuel_types WHERE id = ?',
      [fuel_type_id]
    );
    if (fuelTypes.length === 0) {
      return res.status(400).json({ error: 'Invalid fuel type' });
    }

    // Generate reference number
    const year = new Date().getFullYear();
    const [count] = await db.execute(
      `SELECT COUNT(*) as cnt FROM fuel_requests 
       WHERE fuel_type_id = ? AND YEAR(request_date) = ?`,
      [fuel_type_id, year]
    );
    const refNo = `${year}E${fuelTypes[0].ref_prefix}-${String(count[0].cnt + 1).padStart(3, '0')}`;

    const result = await db.execute(`
      INSERT INTO fuel_requests (
        ref_no, request_date, station_id, out_station_id, fuel_type_id, 
        qty_requested, cost_per_litre, comments, created_by
      ) VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?)
    `, [
      refNo, 
      station_id || null, 
      out_station_id || null, 
      fuel_type_id, 
      qty_requested, 
      fuelTypes[0].unit_price, 
      comments || null, 
      userId
    ]);

    res.json({ success: true, requestId: result.insertId });
  } catch (err) {
    console.error('Create request error:', err);
    res.status(500).json({ error: 'Failed to create request' });
  }
});

// Get daily station logs
router.get('/daily-logs', async (req, res) => {
  try {
    const db = getDB();
    const [logs] = await db.execute(`
      SELECT 
        dl.*, 
        ps.name as station_name,
        ft.name as fuel_type,
        u.full_name as submitted_by_name
      FROM daily_logs dl
      JOIN power_stations ps ON dl.station_id = ps.id
      JOIN fuel_types ft ON dl.fuel_type_id = ft.id
      JOIN users u ON dl.submitted_by = u.id
      ORDER BY dl.log_date DESC, ps.name
    `);
    res.json(logs);
  } catch (err) {
    console.error('Get daily logs error:', err);
    res.status(500).json({ error: 'Failed to fetch daily logs' });
  }
});

// Approve fuel request
router.patch('/requests/:id/approve', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const db = getDB();
    
    // Update request status
    await db.execute(
      `UPDATE fuel_requests 
       SET status = 'approved', approved_by = ?, approved_at = NOW() 
       WHERE id = ? AND status = 'pending'`,
      [userId, id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Approve request error:', err);
    res.status(500).json({ error: 'Failed to approve request' });
  }
});

module.exports = router;