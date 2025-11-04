// backend/server.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { connectDB } = require('./config/db');
const { authenticate } = require('./middleware/auth');
const { authorize } = require('./middleware/authorize');

require('dotenv').config();

const app = express();

// Create upload directories if they don't exist
const uploadDirs = [
  path.join(__dirname, 'uploads', 'evidence'),
  path.join(__dirname, 'uploads', 'invoices'),
  path.join(__dirname, 'uploads', 'dispenses')
];

uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://egtc-fuel.store' 
    : 'http://localhost:3000',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads', 
      file.fieldname.includes('photo') ? 'evidence' :
      file.fieldname === 'invoice_file' ? 'invoices' :
      'dispenses'
    );
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images and PDFs allowed'));
    }
  }
});

// Database connection
connectDB();

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const fuelManagerRoutes = require('./routes/fuel-manager');
const storekeeperRoutes = require('./routes/storekeeper');
const vehicleCoordinatorRoutes = require('./routes/vehicle-coordinator');
const driverRoutes = require('./routes/driver');
const supplierRoutes = require('./routes/supplier');
const financeRoutes = require('./routes/finance');
const generatorOperatorRoutes = require('./routes/generator-operator');
const reportRoutes = require('./routes/reports');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', authenticate, authorize(['admin']), adminRoutes);
app.use('/api/fuel-manager', authenticate, authorize(['fuel_manager', 'admin']), fuelManagerRoutes);
app.use('/api/storekeeper', authenticate, authorize(['storekeeper', 'admin']), storekeeperRoutes);
app.use('/api/vehicle-coordinator', authenticate, authorize(['vehicle_coordinator', 'admin']), vehicleCoordinatorRoutes);
app.use('/api/driver', authenticate, authorize(['driver', 'admin']), driverRoutes);
app.use('/api/supplier', authenticate, authorize(['supplier', 'admin']), supplierRoutes);
app.use('/api/finance', authenticate, authorize(['finance', 'admin']), financeRoutes);
app.use('/api/generator-operator', authenticate, authorize(['generator_operator', 'admin']), generatorOperatorRoutes);
app.use('/api/reports', authenticate, reportRoutes);

// Secure file serving
app.get('/api/evidence/image/:filename', authenticate, (req, res) => {
  const filePath = path.join(__dirname, 'uploads', 'evidence', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

app.get('/api/invoices/:filename', authenticate, (req, res) => {
  const filePath = path.join(__dirname, 'uploads', 'invoices', req.params.filename);
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    domain: process.env.APP_URL || 'https://egtc-fuel.store'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
  }
  
  if (err.message.includes('Only images and PDFs allowed')) {
    return res.status(400).json({ error: 'Only images and PDFs allowed' });
  }

  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 EGTC Fuel Management System running on port ${PORT}`);
  console.log(`🌍 Available at: http://localhost:${PORT}`);
  console.log(`🌐 Domain: https://egtc-fuel.store`);
});

module.exports = app;