// backend/routes/admin.js
const express = require('express');
const bcrypt = require('bcrypt');
const { getDB } = require('../config/db');

const router = express.Router();

// Get all users
router.get('/users', async (req, res) => {
  try {
    const db = getDB();
    const [users] = await db.execute(`
      SELECT 
        id, username, full_name, role, station_id, supplier_company, 
        is_active, created_at
      FROM users 
      ORDER BY created_at DESC
    `);
    res.json(users);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Create user
router.post('/users', async (req, res) => {
  const { username, full_name, role, station_id, supplier_company, password } = req.body;

  if (!username || !full_name || !role || !password) {
    return res.status(400).json({ error: 'Username, full name, role, and password required' });
  }

  try {
    const db = getDB();
    
    // Check if username exists
    const [existing] = await db.execute(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await db.execute(`
      INSERT INTO users (username, full_name, role, station_id, supplier_company, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [username, full_name, role, station_id || null, supplier_company || null, hashedPassword]);

    res.json({ success: true, userId: result.insertId });
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user
router.put('/users/:id', async (req, res) => {
  const { id } = req.params;
  const { full_name, role, station_id, supplier_company, is_active } = req.body;

  try {
    const db = getDB();
    await db.execute(`
      UPDATE users 
      SET full_name = ?, role = ?, station_id = ?, supplier_company = ?, is_active = ?
      WHERE id = ?
    `, [full_name, role, station_id || null, supplier_company || null, is_active, id]);

    res.json({ success: true });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Get all stations
router.get('/stations', async (req, res) => {
  try {
    const db = getDB();
    const [stations] = await db.execute('SELECT * FROM power_stations ORDER BY name');
    res.json(stations);
  } catch (err) {
    console.error('Get stations error:', err);
    res.status(500).json({ error: 'Failed to fetch stations' });
  }
});

// Create station
router.post('/stations', async (req, res) => {
  const { name, location } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Station name required' });
  }

  try {
    const db = getDB();
    const result = await db.execute(
      'INSERT INTO power_stations (name, location) VALUES (?, ?)',
      [name, location || null]
    );
    res.json({ success: true, stationId: result.insertId });
  } catch (err) {
    console.error('Create station error:', err);
    res.status(500).json({ error: 'Failed to create station' });
  }
});

// Get all generators
router.get('/generators', async (req, res) => {
  try {
    const db = getDB();
    const [generators] = await db.execute(`
      SELECT 
        g.*, ps.name as powerhouse_name
      FROM generators g
      JOIN power_stations ps ON g.powerhouse_id = ps.id
      ORDER BY g.generator_id
    `);
    res.json(generators);
  } catch (err) {
    console.error('Get generators error:', err);
    res.status(500).json({ error: 'Failed to fetch generators' });
  }
});

// Create generator
router.post('/generators', async (req, res) => {
  const { generator_id, powerhouse_id, serial_number, fuel_tank_size_l, meter_type, installed_date } = req.body;

  if (!generator_id || !powerhouse_id) {
    return res.status(400).json({ error: 'Generator ID and powerhouse required' });
  }

  try {
    const db = getDB();
    const result = await db.execute(`
      INSERT INTO generators (generator_id, powerhouse_id, serial_number, fuel_tank_size_l, meter_type, installed_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [generator_id, powerhouse_id, serial_number || null, fuel_tank_size_l || null, meter_type || 'digital', installed_date || null]);

    res.json({ success: true, generatorId: result.insertId });
  } catch (err) {
    console.error('Create generator error:', err);
    res.status(500).json({ error: 'Failed to create generator' });
  }
});

// Get all fuel tanks
router.get('/fuel-tanks', async (req, res) => {
  try {
    const db = getDB();
    const [tanks] = await db.execute(`
      SELECT 
        ft.*, ps.name as station_name, ft.name as fuel_type
      FROM fuel_tanks ft
      JOIN power_stations ps ON ft.station_id = ps.id
      JOIN fuel_types ft ON ft.fuel_type_id = ft.id
      ORDER BY ps.name, ft.tank_name
    `);
    res.json(tanks);
  } catch (err) {
    console.error('Get fuel tanks error:', err);
    res.status(500).json({ error: 'Failed to fetch fuel tanks' });
  }
});

module.exports = router;