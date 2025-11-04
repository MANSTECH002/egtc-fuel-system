// backend/routes/reports.js
const express = require('express');
const ExcelJS = require('exceljs');
const { getDB } = require('../config/db');

const router = express.Router();

// Get generator consumption report
router.get('/generator-consumption', async (req, res) => {
  const { powerhouse, period } = req.query;
  const dateRange = getDateRange(period);

  try {
    const db = getDB();
    const query = `
      SELECT 
        g.generator_id,
        ps.name as powerhouse_name,
        SUM(gd.fuel_used) as total_fuel_used,
        SUM(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time)) as total_running_hours,
        AVG(gd.fuel_used / NULLIF(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time), 0)) as avg_liters_per_hour,
        SUM(gd.fuel_used * ft.unit_price) as total_cost
      FROM generators g
      JOIN power_stations ps ON g.powerhouse_id = ps.id
      JOIN generator_dispenses gd ON g.id = gd.generator_id
      JOIN generator_logs gl ON gd.id = gl.dispense_id
      JOIN fuel_types ft ON gd.tank_id = (SELECT tank_id FROM fuel_tanks WHERE id = gd.tank_id)
      WHERE gd.dispense_time BETWEEN ? AND ?
      ${powerhouse !== 'all' ? 'AND ps.id = ?' : ''}
      GROUP BY g.id, ps.name
      ORDER BY total_fuel_used DESC
    `;

    const params = [dateRange.start, dateRange.end];
    if (powerhouse !== 'all') params.push(powerhouse);

    const [data] = await db.execute(query, params);
    res.json(data);
  } catch (err) {
    console.error('Get generator consumption error:', err);
    res.status(500).json({ error: 'Failed to fetch generator consumption' });
  }
});

// Get stock forecast
router.get('/stock-forecast', async (req, res) => {
  try {
    const db = getDB();
    const [tanks] = await db.execute(`
      SELECT 
        ft.id as tank_id,
        ft.current_level_litres,
        ps.name as station_name,
        ft.fuel_type_id,
        ft.capacity_litres
      FROM fuel_tanks ft
      JOIN power_stations ps ON ft.station_id = ps.id
      WHERE ft.is_active = TRUE
    `);

    const forecasts = [];
    for (const tank of tanks) {
      const [logs] = await db.execute(`
        SELECT SUM(fuel_issued_ops + fuel_issued_maint) as total_issued
        FROM daily_logs
        WHERE station_id = ? AND fuel_type_id = ? AND log_date >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      `, [tank.station_id, tank.fuel_type_id]);

      const totalIssued = logs[0]?.total_issued || 0;
      const avgDailyUsage = totalIssued / 7 || 0.1;
      const daysRemaining = tank.current_level_litres / avgDailyUsage;

      forecasts.push({
        tank_id: tank.tank_id,
        station_name: tank.station_name,
        fuel_type: tank.fuel_type_id === 'DFO' ? 'Diesel' : 
                   tank.fuel_type_id === 'HFO' ? 'HFO' : 'Petrol',
        current_level: tank.current_level_litres,
        avg_daily_usage: avgDailyUsage,
        days_remaining: daysRemaining,
        capacity: tank.capacity_litres
      });
    }

    res.json(forecasts);
  } catch (err) {
    console.error('Get stock forecast error:', err);
    res.status(500).json({ error: 'Failed to fetch stock forecast' });
  }
});

// Get vehicle efficiency report
router.get('/vehicle-efficiency', async (req, res) => {
  try {
    const db = getDB();
    const [vehicles] = await db.execute(`
      SELECT 
        v.plate_number,
        v.description,
        SUM(fc.quantity) as total_fuel,
        MAX(fc.closing_km) - MIN(fc.opening_km) as total_distance,
        CASE 
          WHEN (MAX(fc.closing_km) - MIN(fc.opening_km)) > 0 
          THEN (MAX(fc.closing_km) - MIN(fc.opening_km)) / SUM(fc.quantity)
          ELSE 0
        END as km_per_liter
      FROM vehicles v
      JOIN fuel_chits fc ON v.id = fc.vehicle_id
      WHERE fc.status = 'fulfilled'
      GROUP BY v.id
      HAVING total_distance > 0
      ORDER BY km_per_liter ASC
    `);

    const anomalies = vehicles.filter(v => v.km_per_liter < 2.0);

    res.json({ vehicles, anomalies });
  } catch (err) {
    console.error('Get vehicle efficiency error:', err);
    res.status(500).json({ error: 'Failed to fetch vehicle efficiency' });
  }
});

// Helper function for date ranges
function getDateRange(period) {
  const now = new Date();
  let start, end;

  switch (period) {
    case 'last_7_days':
      start = new Date(now);
      start.setDate(now.getDate() - 7);
      end = now;
      break;
    case 'last_30_days':
      start = new Date(now);
      start.setDate(now.getDate() - 30);
      end = now;
      break;
    case 'current_month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;
    case 'last_month':
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    default:
      start = new Date(now);
      start.setDate(now.getDate() - 30);
      end = now;
  }

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0]
  };
}

// Export report to Excel
router.get('/export/:type', async (req, res) => {
  const { type } = req.params;
  const { powerhouse, period } = req.query;

  try {
    const db = getDB();
    let data, filename;

    switch (type) {
      case 'generator-consumption':
        const dateRange = getDateRange(period);
        const [consumption] = await db.execute(`
          SELECT 
            g.generator_id,
            ps.name as powerhouse_name,
            SUM(gd.fuel_used) as total_fuel_used,
            SUM(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time)) as total_running_hours,
            AVG(gd.fuel_used / NULLIF(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time), 0)) as avg_liters_per_hour
          FROM generators g
          JOIN power_stations ps ON g.powerhouse_id = ps.id
          JOIN generator_dispenses gd ON g.id = gd.generator_id
          JOIN generator_logs gl ON gd.id = gl.dispense_id
          WHERE gd.dispense_time BETWEEN ? AND ?
          ${powerhouse !== 'all' ? 'AND ps.id = ?' : ''}
          GROUP BY g.id, ps.name
          ORDER BY total_fuel_used DESC
        `, [
          dateRange.start, 
          dateRange.end, 
          powerhouse !== 'all' ? powerhouse : null
        ].filter(p => p !== null));

        data = consumption;
        filename = 'EGTC_Generator_Consumption.xlsx';
        break;

      default:
        return res.status(404).json({ error: 'Report type not found' });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Report');

    if (data.length > 0) {
      worksheet.addRow(Object.keys(data[0]));
      data.forEach(row => worksheet.addRow(Object.values(row)));
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Export report error:', err);
    res.status(500).json({ error: 'Failed to export report' });
  }
});

module.exports = router;