// scripts/calculate-performance.js
// Run daily at 02:00 to calculate operator and supplier performance

const { createConnection } = require('mysql2/promise');
require('dotenv').config();

async function calculatePerformance() {
  console.log('Starting performance calculation:', new Date().toISOString());

  const db = await createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    // Calculate operator performance
    const [operators] = await db.execute(`
      SELECT DISTINCT operator_id FROM generator_dispenses
      WHERE dispense_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    `);

    for (const op of operators) {
      const [stats] = await db.execute(`
        SELECT 
          COUNT(*) as total_dispenses,
          SUM(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time)) as total_hours,
          AVG(gd.fuel_used / NULLIF(TIMESTAMPDIFF(HOUR, gl.start_time, gl.end_time), 0)) as avg_efficiency,
          COUNT(gf.id) as incidents_reported
        FROM generator_dispenses gd
        LEFT JOIN generator_logs gl ON gd.id = gl.dispense_id
        LEFT JOIN generator_faults gf ON gd.generator_id = gf.generator_id AND gf.reported_by = gd.operator_id
        WHERE gd.operator_id = ? AND gd.dispense_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      `, [op.operator_id]);

      await db.execute(
        `INSERT INTO operator_performance (operator_id, period_start, period_end, total_dispenses, total_hours, avg_efficiency, incidents_reported)
         VALUES (?, DATE_SUB(NOW(), INTERVAL 30 DAY), NOW(), ?, ?, ?, ?)`,
        [
          op.operator_id,
          stats[0].total_dispenses,
          stats[0].total_hours,
          stats[0].avg_efficiency,
          stats[0].incidents_reported
        ]
      );
    }

    // Calculate supplier performance
    const [suppliers] = await db.execute(`
      SELECT DISTINCT supplier_id FROM fuel_requests
      WHERE delivered_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    `);

    for (const sup of suppliers) {
      const [stats] = await db.execute(`
        SELECT 
          COUNT(*) as total_requests,
          SUM(CASE WHEN DATEDIFF(delivered_at, request_date) <= 3 THEN 1 ELSE 0 END) as on_time_deliveries,
          AVG((qty_received / qty_requested) * 100) as quantity_accuracy,
          AVG(DATEDIFF(delivered_at, request_date)) as avg_delivery_time
        FROM fuel_requests
        WHERE supplier_id = ? AND delivered_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      `, [sup.supplier_id]);

      const result = stats[0];
      const onTimeRate = result.total_requests > 0 
        ? Math.round((result.on_time_deliveries / result.total_requests) * 100)
        : 100;
      
      const rating = onTimeRate >= 95 ? 5 :
                     onTimeRate >= 85 ? 4 :
                     onTimeRate >= 75 ? 3 :
                     onTimeRate >= 60 ? 2 : 1;

      await db.execute(
        `INSERT INTO supplier_performance (supplier_id, period_start, period_end, total_requests, on_time_deliveries, quantity_accuracy, avg_delivery_time, rating)
         VALUES (?, DATE_SUB(NOW(), INTERVAL 30 DAY), NOW(), ?, ?, ?, ?, ?)`,
        [
          sup.supplier_id,
          result.total_requests,
          result.on_time_deliveries,
          result.quantity_accuracy,
          result.avg_delivery_time,
          rating
        ]
      );
    }

    console.log('✅ Performance calculation completed');

  } catch (err) {
    console.error('❌ Performance calculation failed:', err);
  } finally {
    await db.end();
    console.log('Performance calculation job completed:', new Date().toISOString());
  }
}

// Run if called directly
if (require.main === module) {
  calculatePerformance().catch(console.error);
}

module.exports = { calculatePerformance };