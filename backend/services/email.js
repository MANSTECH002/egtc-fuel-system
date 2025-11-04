// backend/services/email.js
const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify connection
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email configuration error:', error);
  } else {
    console.log('✅ Email server is ready');
  }
});

const sendEmail = async (to, subject, html, attachments = []) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'noreply@egtc-fuel.store',
      to,
      subject,
      html,
      attachments
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`📧 Email sent to ${to}: ${subject}`);
    return result;
  } catch (err) {
    console.error('❌ Email sending failed:', err);
    throw err;
  }
};

// Alert templates
const alertTemplates = {
  newChitRequest: (driverName, vehicle, quantity, purpose) => `
    <h3>🚗 New Fuel Chit Request</h3>
    <p><strong>Driver:</strong> ${driverName}</p>
    <p><strong>Vehicle:</strong> ${vehicle}</p>
    <p><strong>Quantity:</strong> ${quantity} L</p>
    <p><strong>Purpose:</strong> ${purpose}</p>
    <p><a href="https://egtc-fuel.store/vehicle-coordinator/chits">View and approve</a></p>
  `,

  lowStock: (station, fuelType, currentLevel, daysRemaining) => `
    <h3>⚠️ Low Stock Alert</h3>
    <p><strong>Station:</strong> ${station}</p>
    <p><strong>Fuel Type:</strong> ${fuelType}</p>
    <p><strong>Current Level:</strong> ${currentLevel} L</p>
    <p><strong>Days Remaining:</strong> ${daysRemaining}</p>
    <p><a href="https://egtc-fuel.store/admin/fuel-tanks">View tanks</a></p>
  `,

  deliveryConfirmed: (requestRef, station, quantity) => `
    <h3>✅ Delivery Confirmed</h3>
    <p><strong>Request:</strong> ${requestRef}</p>
    <p><strong>Station:</strong> ${station}</p>
    <p><strong>Quantity:</strong> ${quantity} L</p>
    <p>Supplier has confirmed delivery.</p>
  `,

  chitApproved: (chitNo, vehicle, amount) => `
    <h3>✅ Fuel Chit Approved</h3>
    <p><strong>Chit No:</strong> ${chitNo}</p>
    <p><strong>Vehicle:</strong> ${vehicle}</p>
    <p><strong>Amount:</strong> NLe ${amount.toFixed(2)}</p>
    <p>You may now proceed to the fuel station.</p>
  `,

  varianceDetected: (invoiceNumber, variancePercent) => `
    <h3>⚠️ Variance Detected in Invoice</h3>
    <p><strong>Invoice:</strong> ${invoiceNumber}</p>
    <p><strong>Variance:</strong> ${variancePercent}%</p>
    <p>Please review this invoice for discrepancies.</p>
  `
};

module.exports = { sendEmail, alertTemplates };