// scripts/expiry-cron.js
// Run daily at 00:01 to expire unfulfilled chits older than 7 days

const { createConnection } = require('mysql2/promise');
require('dotenv').config();

async function expireOldChits() {
  console.log('Starting chit expiry job:', new Date().toISOString());

  const db = await createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    // Find approved but unfulfilled chits older than 7 days
    const [expired] = await db.execute(`
      UPDATE fuel_chits 
      SET status = 'expired'
      WHERE status = 'approved'
        AND created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
        AND fulfilled_at IS NULL
    `);

    console.log(`✅ Expired ${expired.affectedRows} chits`);

    // Log in audit trail
    if (expired.affectedRows > 0) {
      await db.execute(`
        INSERT INTO audit_log (user_id, action, details)
        VALUES (0, 'auto_expired_chits', ?)
      `, [JSON.stringify({ count: expired.affectedRows })]);
    }

  } catch (err) {
    console.error('❌ Failed to expire chits:', err);
  } finally {
    await db.end();
    console.log('Chit expiry job completed:', new Date().toISOString());
  }
}

// Run if called directly
if (require.main === module) {
  expireOldChits().catch(console.error);
}

module.exports = { expireOldChits };