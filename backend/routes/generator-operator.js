// backend/routes/generator-operator.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get generators for assigned powerhouse
router.get('/generators', async (req, res) => {
  const powerhouseId = req.user.station_id;

  try {
    const db = getDB();
    const [generators] = await db.execute(
      'SELECT id, generator_id, serial_number FROM generators WHERE powerhouse_id = ? AND is_active = TRUE',
      [powerhouseId]
    );
    res.json(generators);
  } catch (err) {
    console.error('Get generators error:', err);
    res.status(500).json({ error: 'Failed to fetch generators' });
  }
});

// Get fuel tanks for assigned powerhouse
router.get('/tanks', async (req, res) => {
  const powerhouseId = req.user.station_id;

  try {
    const db = getDB();
    const [tanks] = await db.execute(
      'SELECT id, tank_name, fuel_type_id FROM fuel_tanks WHERE station_id = ?',
      [powerhouseId]
    );
    res.json(tanks);
  } catch (err) {
    console.error('Get tanks error:', err);
    res.status(500).json({ error: 'Failed to fetch tanks' });
  }
});

// Record generator dispense
router.post('/dispense', async (req, res) => {
  const { generator_id, tank_id, meter_before, meter_after, photo } = req.body;
  const operatorId = req.user.id;

  if (!generator_id || !tank_id || meter_before === undefined || meter_after === undefined) {
    return res.status(400).json({ error: 'Generator, tank, and meter readings required' });
  }

  const fuelUsed = parseFloat(meter_before) - parseFloat(meter_after);
  if (fuelUsed <= 0) {
    return res.status(400).json({ error: 'Fuel used must be > 0' });
  }

  const connection = await getDB().getConnection();
  await connection.beginTransaction();

  try {
    // Verify tank belongs to powerhouse
    const [tanks] = await connection.execute(
      'SELECT current_level_litres FROM fuel_tanks WHERE id = ?',
      [tank_id]
    );
    if (tanks.length === 0 || tanks[0].current_level_litres < fuelUsed) {
      return res.status(400).json({ error: 'Insufficient fuel in tank' });
    }

    // Deduct from tank
    await connection.execute(
      'UPDATE fuel_tanks SET current_level_litres = current_level_litres - ? WHERE id = ?',
      [fuelUsed, tank_id]
    );

    // Insert dispense record
    const result = await connection.execute(`
      INSERT INTO generator_dispenses (
        generator_id, tank_id, meter_before, meter_after, 
        operator_id, gps_lat, gps_lng, photo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      generator_id, tank_id, meter_before, meter_after, operatorId,
      req.body.gps_lat || null, req.body.gps_lng || null,
      photo ? `/uploads/dispenses/${photo.filename}` : null
    ]);

    await connection.commit();
    res.json({ success: true, dispenseId: result.insertId });
  } catch (err) {
    await connection.rollback();
    console.error('Record dispense error:', err);
    res.status(500).json({ error: 'Failed to record dispense' });
  } finally {
    connection.release();
  }
});

// Complete pre-run checklist
router.post('/pre-run-check', async (req, res) => {
  const { shift_id, oil_level_ok, coolant_level_ok, fuel_level_ok, battery_ok, notes } = req.body;
  const operatorId = req.user.id;

  if (!shift_id || [oil_level_ok, coolant_level_ok, fuel_level_ok, battery_ok].some(check => check === undefined)) {
    return res.status(400).json({ error: 'Shift ID and all checks required' });
  }

  try {
    const db = getDB();

    // Verify shift belongs to operator
    const [shifts] = await db.execute(
      'SELECT id FROM shifts WHERE id = ? AND operator_id = ?',
      [shift_id, operatorId]
    );
    if (shifts.length === 0) {
      return res.status(403).json({ error: 'Not authorized for this shift' });
    }

    // Insert checklist
    await db.execute(`
      INSERT INTO pre_run_checks (shift_id, oil_level_ok, coolant_level_ok, fuel_level_ok, battery_ok, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [shift_id, oil_level_ok, coolant_level_ok, fuel_level_ok, battery_ok, notes || null]);

    // Update shift status
    await db.execute(
      'UPDATE shifts SET status = "completed" WHERE id = ?',
      [shift_id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Complete checklist error:', err);
    res.status(500).json({ error: 'Failed to complete checklist' });
  }
});

// Get assigned shifts
router.get('/shifts', async (req, res) => {
  const operatorId = req.user.id;

  try {
    const db = getDB();
    const [shifts] = await db.execute(`
      SELECT 
        s.*, ps.name as powerhouse_name
      FROM shifts s
      JOIN power_stations ps ON s.powerhouse_id = ps.id
      WHERE s.operator_id = ?
      ORDER BY s.shift_date DESC
    `, [operatorId]);
    res.json(shifts);
  } catch (err) {
    console.error('Get shifts error:', err);
    res.status(500).json({ error: 'Failed to fetch shifts' });
  }
});

module.exports = router;