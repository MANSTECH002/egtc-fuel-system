// backend/routes/storekeeper.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get daily logs for assigned station
router.get('/daily-logs', async (req, res) => {
  const stationId = req.user.station_id;

  try {
    const db = getDB();
    const [logs] = await db.execute(`
      SELECT 
        dl.*, ft.name as fuel_type
      FROM daily_logs dl
      JOIN fuel_types ft ON dl.fuel_type_id = ft.id
      WHERE dl.station_id = ?
      ORDER BY dl.log_date DESC
      LIMIT 30
    `, [stationId]);
    res.json(logs);
  } catch (err) {
    console.error('Get daily logs error:', err);
    res.status(500).json({ error: 'Failed to fetch daily logs' });
  }
});

// Submit daily log
router.post('/daily-logs', async (req, res) => {
  const { date, logs } = req.body;
  const stationId = req.user.station_id;
  const userId = req.user.id;

  if (!date || !logs) {
    return res.status(400).json({ error: 'Date and logs required' });
  }

  const connection = await getDB().getConnection();
  await connection.beginTransaction();

  try {
    for (const [fuelTypeId, log] of Object.entries(logs)) {
      const totalIssue = log.issued_ops + log.issued_maint;
      const closingBalance = log.opening_balance + log.received - totalIssue;

      await connection.execute(`
        INSERT INTO daily_logs (
          station_id, fuel_type_id, log_date, opening_balance, fuel_received,
          fuel_issued_ops, fuel_issued_maint, closing_balance, submitted_by,
          gps_lat, gps_lng, ip_address
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        stationId,
        fuelTypeId,
        date,
        log.opening_balance,
        log.received,
        log.issued_ops,
        log.issued_maint,
        closingBalance,
        userId,
        req.body.gps_lat || null,
        req.body.gps_lng || null,
        req.ip
      ]);
    }

    await connection.commit();
    res.json({ success: true });
  } catch (err) {
    await connection.rollback();
    console.error('Submit daily log error:', err);
    res.status(500).json({ error: 'Failed to submit daily log' });
  } finally {
    connection.release();
  }
});

// Get fuel tanks for assigned station
router.get('/fuel-tanks', async (req, res) => {
  const stationId = req.user.station_id;

  try {
    const db = getDB();
    const [tanks] = await db.execute(
      'SELECT * FROM fuel_tanks WHERE station_id = ? ORDER BY tank_name',
      [stationId]
    );
    res.json(tanks);
  } catch (err) {
    console.error('Get fuel tanks error:', err);
    res.status(500).json({ error: 'Failed to fetch fuel tanks' });
  }
});

// Request stock adjustment
router.post('/adjustment-request', async (req, res) => {
  const { tank_id, reason, new_level } = req.body;
  const stationId = req.user.station_id;
  const userId = req.user.id;

  if (!reason || new_level === undefined) {
    return res.status(400).json({ error: 'Reason and new level required' });
  }

  try {
    const db = getDB();

    // Verify tank belongs to station
    const [tanks] = await db.execute(
      'SELECT id FROM fuel_tanks WHERE id = ? AND station_id = ?',
      [tank_id, stationId]
    );
    if (tanks.length === 0) {
      return res.status(403).json({ error: 'Not authorized for this tank' });
    }

    // Create adjustment request
    await db.execute(`
      INSERT INTO stock_adjustments (tank_id, requested_by, reason, new_level)
      VALUES (?, ?, ?, ?)
    `, [tank_id, userId, reason, new_level]);

    res.json({ success: true });
  } catch (err) {
    console.error('Adjustment request error:', err);
    res.status(500).json({ error: 'Failed to create adjustment request' });
  }
});

module.exports = router;