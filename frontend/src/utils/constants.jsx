// frontend/src/utils/constants.js

// Roles
export const ROLES = {
  ADMIN: 'admin',
  FUEL_MANAGER: 'fuel_manager',
  STOREKEEPER: 'storekeeper',
  VEHICLE_COORDINATOR: 'vehicle_coordinator',
  DRIVER: 'driver',
  FINANCE: 'finance',
  SUPPLIER: 'supplier',
  GENERATOR_OPERATOR: 'generator_operator'
};

// Fuel Types
export const FUEL_TYPES = {
  DFO: { id: 'DFO', name: 'Diesel (LFO)', unit_price: 27.00, ref_prefix: 'EDFO' },
  HFO: { id: 'HFO', name: 'Heavy Fuel Oil (MFO)', unit_price: 23.65, ref_prefix: 'EHFO' },
  AGO: { id: 'AGO', name: 'Petrol (AGO)', unit_price: 25.00, ref_prefix: 'EPET' }
};

// Shift Types
export const SHIFT_TYPES = {
  MORNING: 'morning',
  AFTERNOON: 'afternoon',
  NIGHT: 'night'
};

// Status Types
export const STATUS_TYPES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
  FULFILLED: 'fulfilled',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  RECEIVED: 'received'
};

// EGTC Branding Colors
export const COLORS = {
  NAVY: '#2C3E50',
  SKY_BLUE: '#3498DB',
  DARK_BLUE: '#2980B9',
  WHITE: '#FFFFFF',
  LIGHT_GRAY: '#ECF0F1',
  DARK_GRAY: '#7F8C8D'
};

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    LOGOUT: '/api/auth/logout',
    CHANGE_PASSWORD: '/api/auth/change-password'
  },
  ADMIN: {
    USERS: '/api/admin/users',
    STATIONS: '/api/admin/stations',
    GENERATORS: '/api/admin/generators',
    FUEL_TANKS: '/api/admin/fuel-tanks'
  },
  FUEL_MANAGER: {
    REQUESTS: '/api/fuel-manager/requests',
    DAILY_LOGS: '/api/fuel-manager/daily-logs'
  },
  STOREKEEPER: {
    DAILY_LOGS: '/api/storekeeper/daily-logs',
    FUEL_TANKS: '/api/storekeeper/fuel-tanks',
    ADJUSTMENT_REQUEST: '/api/storekeeper/adjustment-request'
  },
  VEHICLE_COORDINATOR: {
    CHITS: '/api/vehicle-coordinator/chits',
    DRIVERS: '/api/vehicle-coordinator/drivers',
    VEHICLES: '/api/vehicle-coordinator/vehicles'
  },
  DRIVER: {
    VEHICLES: '/api/driver/vehicles',
    CHITS: '/api/driver/chits'
  },
  SUPPLIER: {
    REQUESTS: '/api/supplier/requests',
    CONFIRM_DELIVERY: '/api/supplier/confirm-delivery',
    SUBMIT_INVOICE: '/api/supplier/submit-invoice',
    PERFORMANCE: '/api/supplier/performance'
  },
  FINANCE: {
    PAYMENTS: '/api/finance/payments',
    FINANCIAL_POSITION: '/api/finance/financial-position',
    MINI_STATEMENT: '/api/finance/mini-statement'
  },
  GENERATOR_OPERATOR: {
    GENERATORS: '/api/generator-operator/generators',
    TANKS: '/api/generator-operator/tanks',
    DISPENSE: '/api/generator-operator/dispense',
    PRE_RUN_CHECK: '/api/generator-operator/pre-run-check'
  },
  REPORTS: {
    GENERATOR_CONSUMPTION: '/api/reports/generator-consumption',
    STOCK_FORECAST: '/api/reports/stock-forecast',
    VEHICLE_EFFICIENCY: '/api/reports/vehicle-efficiency',
    VARIANCE: '/api/reports/variance',
    EXPORT: '/api/reports/export'
  }
};

// Date Formats
export const DATE_FORMATS = {
  DISPLAY: 'DD/MM/YYYY',
  API: 'YYYY-MM-DD',
  TIME: 'HH:mm:ss'
};

// Validation Rules
export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 8,
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/jpg'],
  DOCUMENT_TYPES: ['application/pdf']
};

// Default Opening Balance
export const DEFAULT_OPENING_BALANCE = 56732.00; // NLe 56,732.00