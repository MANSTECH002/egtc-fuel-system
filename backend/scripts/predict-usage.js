// scripts/predict-usage.js
// Run daily at 01:00 to predict tank levels and send alerts

const { createConnection } = require('mysql2/promise');
const { sendEmail, alertTemplates } = require('../services/email');
const { sendWhatsApp, whatsappAlerts } = require('../services/whatsapp');
require('dotenv').config();

async function predictTankUsage() {
  console.log('Starting tank usage prediction:', new Date().toISOString());

  const db = await createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    const [tanks] = await db.execute(`
      SELECT id, station_id, fuel_type_id, current_level_litres, capacity_litres, tank_name
      FROM fuel_tanks WHERE is_active = TRUE
    `);

    for (const tank of tanks) {
      // Get last 7 days of fuel issued
      const [logs] = await db.execute(`
        SELECT SUM(fuel_issued_ops + fuel_issued_maint) as total_issued
        FROM daily_logs
        WHERE station_id = ? AND fuel_type_id = ? AND log_date >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      `, [tank.station_id, tank.fuel_type_id]);

      const totalIssued = logs[0]?.total_issued || 0;
      const avgDailyUsage = totalIssued / 7 || 0.1; // Avoid division by zero

      const daysRemaining = tank.current_level_litres / avgDailyUsage;
      const alertLevel = daysRemaining < 1 ? 'critical' : daysRemaining < 3 ? 'low' : 'none';

      // Save prediction
      await db.execute(`
        INSERT INTO tank_usage_predictions (tank_id, predicted_daily_usage, days_remaining, alert_level)
        VALUES (?, ?, ?, ?)
      `, [tank.id, avgDailyUsage, daysRemaining, alertLevel]);

      // Create alert if needed
      if (alertLevel !== 'none') {
        const [station] = await db.execute(
          'SELECT name FROM power_stations WHERE id = ?',
          [tank.station_id]
        );
        const fuelType = tank.fuel_type_id === 'DFO' ? 'Diesel' : tank.fuel_type_id === 'HFO' ? 'HFO' : 'Petrol';
        
        const message = `${station[0].name} ${fuelType} tank has ${daysRemaining.toFixed(1)} days remaining`;
        
        await db.execute(`
          INSERT INTO system_alerts (alert_type, tank_id, message)
          VALUES (?, ?, ?)
        `, [alertLevel, tank.id, message]);

        // Send alerts
        if (alertLevel === 'critical') {
          // WhatsApp to Admin
          await sendWhatsApp(
            '23276123456', // Admin WhatsApp
            whatsappAlerts.criticalLowStock(station[0].name, fuelType, daysRemaining.toFixed(1))
          );
        }

        // Email to relevant staff
        const [recipients] = await db.execute(`
          SELECT email FROM users 
          WHERE role IN ('admin', 'fuel_manager', 'storekeeper') 
          AND (role != 'storekeeper' OR station_id = ?)
        `, [tank.station_id]);

        if (recipients.length > 0) {
          await sendEmail(
            recipients.map(u => u.email),
            `⚠️ Low Stock Alert - ${station[0].name}`,
            alertTemplates.lowStock(station[0].name, fuelType, tank.current_level_litres, daysRemaining.toFixed(1))
          );
        }
      }
    }

    console.log('✅ Tank usage prediction completed');

  } catch (err) {
    console.error('❌ Tank prediction failed:', err);
  } finally {
    await db.end();
    console.log('Tank prediction job completed:', new Date().toISOString());
  }
}

// Run if called directly
if (require.main === module) {
  predictTankUsage().catch(console.error);
}

module.exports = { predictTankUsage };