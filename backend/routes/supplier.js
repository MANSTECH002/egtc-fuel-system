// backend/routes/supplier.js
const express = require('express');
const { getDB } = require('../config/db');

const router = express.Router();

// Get assigned fuel requests
router.get('/requests', async (req, res) => {
  const supplierId = req.user.id;

  try {
    const db = getDB();
    const [requests] = await db.execute(`
      SELECT 
        fr.*, 
        ps.name as station_name,
        ft.name as fuel_type
      FROM fuel_requests fr
      LEFT JOIN power_stations ps ON fr.station_id = ps.id
      JOIN fuel_types ft ON fr.fuel_type_id = ft.id
      WHERE fr.supplier_id = ? OR fr.status IN ('pending', 'approved')
      ORDER BY fr.request_date DESC
    `, [supplierId]);
    res.json(requests);
  } catch (err) {
    console.error('Get supplier requests error:', err);
    res.status(500).json({ error: 'Failed to fetch requests' });
  }
});

// Confirm delivery
router.post('/confirm-delivery', async (req, res) => {
  const { request_id, delivered_quantity, delivery_note, delivery_photo } = req.body;
  const supplierId = req.user.id;

  if (!request_id || !delivered_quantity) {
    return res.status(400).json({ error: 'Request ID and delivered quantity required' });
  }

  try {
    const db = getDB();

    // Get request details
    const [requests] = await db.execute(
      'SELECT qty_requested, cost_per_litre, total_cost FROM fuel_requests WHERE id = ?',
      [request_id]
    );
    if (requests.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const request = requests[0];

    // Update request
    const pending = request.qty_requested - delivered_quantity;
    await db.execute(`
      UPDATE fuel_requests 
      SET 
        qty_received = qty_received + ?, 
        qty_pending = ?,
        delivered_at = NOW(),
        fulfilled_by_supplier = ?
      WHERE id = ?
    `, [delivered_quantity, pending, supplierId, request_id]);

    // Update financial ledger
    const totalCost = delivered_quantity * request.cost_per_litre;
    const [lastBalance] = await db.execute(
      'SELECT balance_after FROM financial_ledger WHERE category = "power_station" ORDER BY id DESC LIMIT 1'
    );
    const newBalance = (lastBalance[0]?.balance_after || 0) - totalCost;

    await db.execute(`
      INSERT INTO financial_ledger (category, tx_type, date, amount, balance_after, reference_id, created_by)
      VALUES ('power_station', 'request', CURDATE(), ?, ?, ?, ?)
    `, [-totalCost, newBalance, request_id, supplierId]);

    res.json({ success: true });
  } catch (err) {
    console.error('Confirm delivery error:', err);
    res.status(500).json({ error: 'Failed to confirm delivery' });
  }
});

// Submit invoice
router.post('/submit-invoice', async (req, res) => {
  const { invoice_number, invoice_date, total_amount, line_items } = req.body;
  const supplierId = req.user.id;

  if (!invoice_number || !invoice_date || !total_amount) {
    return res.status(400).json({ error: 'Invoice number, date, and amount required' });
  }

  try {
    const db = getDB();

    // Insert invoice
    const invoiceResult = await db.execute(`
      INSERT INTO supplier_invoices (supplier_id, invoice_number, invoice_date, total_amount, file_url)
      VALUES (?, ?, ?, ?, ?)
    `, [supplierId, invoice_number, invoice_date, total_amount, req.file ? `/uploads/invoices/${req.file.filename}` : null]);

    // Insert line items
    for (const item of JSON.parse(line_items)) {
      await db.execute(`
        INSERT INTO invoice_line_items (invoice_id, request_id, chit_id, delivered_quantity, invoiced_quantity, unit_price)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        invoiceResult.insertId,
        item.request_id || null,
        item.chit_id || null,
        item.delivered_quantity,
        item.invoiced_quantity,
        item.unit_price
      ]);
    }

    res.json({ success: true, invoiceId: invoiceResult.insertId });
  } catch (err) {
    console.error('Submit invoice error:', err);
    res.status(500).json({ error: 'Failed to submit invoice' });
  }
});

// Get performance metrics
router.get('/performance', async (req, res) => {
  const supplierId = req.user.id;

  try {
    const db = getDB();
    const [performance] = await db.execute(`
      SELECT 
        COUNT(*) as total_requests,
        SUM(CASE WHEN DATEDIFF(delivered_at, request_date) <= 3 THEN 1 ELSE 0 END) as on_time_deliveries,
        AVG((qty_received / qty_requested) * 100) as quantity_accuracy,
        AVG(DATEDIFF(delivered_at, request_date)) as avg_delivery_time
      FROM fuel_requests 
      WHERE supplier_id = ? AND delivered_at IS NOT NULL
    `, [supplierId]);

    const result = performance[0];
    const onTimeRate = result.total_requests > 0 
      ? Math.round((result.on_time_deliveries / result.total_requests) * 100)
      : 100;
    
    const rating = onTimeRate >= 95 ? 5 :
                   onTimeRate >= 85 ? 4 :
                   onTimeRate >= 75 ? 3 :
                   onTimeRate >= 60 ? 2 : 1;

    res.json({
      total_requests: result.total_requests,
      on_time_deliveries: result.on_time_deliveries,
      on_time_rate: onTimeRate,
      quantity_accuracy: parseFloat(result.quantity_accuracy || 100).toFixed(2),
      avg_delivery_time: parseFloat(result.avg_delivery_time || 0).toFixed(2),
      rating
    });
  } catch (err) {
    console.error('Get performance error:', err);
    res.status(500).json({ error: 'Failed to fetch performance' });
  }
});

module.exports = router;