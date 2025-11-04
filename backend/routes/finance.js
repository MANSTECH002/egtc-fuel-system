// backend/routes/finance.js
const express = require('express');
const ExcelJS = require('exceljs');
const { getDB } = require('../config/db');

const router = express.Router();

// Get financial position
router.get('/financial-position', async (req, res) => {
  try {
    const db = getDB();
    
    const positions = {};
    for (const category of ['vehicle', 'power_station', 'out_station']) {
      const [latest] = await db.execute(
        'SELECT balance_after FROM financial_ledger WHERE category = ? ORDER BY id DESC LIMIT 1',
        [category]
      );
      positions[category] = latest[0]?.balance_after || 0;
    }
    
    positions.total = positions.vehicle + positions.power_station + positions.out_station;
    
    res.json(positions);
  } catch (err) {
    console.error('Get financial position error:', err);
    res.status(500).json({ error: 'Failed to fetch financial position' });
  }
});

// Record payment
router.post('/payments', async (req, res) => {
  const { date, reference, document_number, description, amount, category } = req.body;
  const userId = req.user.id;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount required' });
  }

  try {
    const db = getDB();

    // Get last balance
    const [lastBalance] = await db.execute(
      'SELECT balance_after FROM financial_ledger WHERE category = ? ORDER BY id DESC LIMIT 1',
      [category || 'power_station']
    );
    const newBalance = (lastBalance[0]?.balance_after || 0) + amount;

    const result = await db.execute(`
      INSERT INTO financial_ledger (
        category, tx_type, date, reference, document_number, description, 
        amount, payment, balance_after, status, created_by
      ) VALUES (?, 'payment', ?, ?, ?, ?, ?, ?, ?, 'Received', ?)
    `, [
      category || 'power_station', date, reference, document_number, description,
      amount, amount, newBalance, userId
    ]);

    res.json({ success: true, transactionId: result.insertId });
  } catch (err) {
    console.error('Record payment error:', err);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// Get mini statement
router.get('/mini-statement', async (req, res) => {
  try {
    const db = getDB();
    const [entries] = await db.execute(`
      SELECT 
        id, date, reference, document_number, description, amount, payment, balance_after, status
      FROM financial_ledger
      ORDER BY date DESC, id DESC
    `);
    res.json(entries);
  } catch (err) {
    console.error('Get mini statement error:', err);
    res.status(500).json({ error: 'Failed to fetch mini statement' });
  }
});

// Export mini statement to Excel
router.get('/mini-statement/export', async (req, res) => {
  try {
    const db = getDB();
    const [entries] = await db.execute(`
      SELECT 
        date, reference, document_number, description, amount, payment, balance_after, status
      FROM financial_ledger
      ORDER BY date DESC, id DESC
    `);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Mini Statement');

    worksheet.addRow(['Date', 'Reference', 'Document Number', 'Description', 'Amount', 'Payment', 'Balance After', 'Status']);
    
    entries.forEach(entry => {
      worksheet.addRow([
        entry.date,
        entry.reference,
        entry.document_number,
        entry.description,
        entry.amount,
        entry.payment,
        entry.balance_after,
        entry.status
      ]);
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=EGTC_Mini_Statement.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Export mini statement error:', err);
    res.status(500).json({ error: 'Failed to export mini statement' });
  }
});

// Get reconciliation report
router.get('/reconciliation', async (req, res) => {
  try {
    const db = getDB();
    const [reconciliation] = await db.execute(`
      SELECT 
        si.invoice_number,
        s.supplier_company,
        si.invoice_date,
        si.total_amount as invoiced_amount,
        SUM(ili.delivered_quantity * ili.unit_price) as delivered_amount,
        si.status
      FROM supplier_invoices si
      JOIN users s ON si.supplier_id = s.id
      JOIN invoice_line_items ili ON si.id = ili.invoice_id
      GROUP BY si.id, s.supplier_company, si.invoice_date, si.total_amount, si.status
      ORDER BY si.invoice_date DESC
    `);
    res.json(reconciliation);
  } catch (err) {
    console.error('Get reconciliation error:', err);
    res.status(500).json({ error: 'Failed to fetch reconciliation' });
  }
});

module.exports = router;