// frontend/src/utils/helpers.js

// Format currency
export const formatCurrency = (amount, currency = 'NLe') => {
  return `${currency} ${amount?.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) || '0.00'}`;
};

// Format date
export const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Format time
export const formatTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Calculate percentage
export const calculatePercentage = (part, total) => {
  if (!total || total === 0) return 0;
  return Math.round((part / total) * 100);
};

// Validate email
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

// Validate phone number
export const validatePhone = (phone) => {
  const re = /^[\+]?[1-9][\d]{0,15}$/;
  return re.test(phone.replace(/[\s\-\(\)]/g, ''));
};

// Generate reference number
export const generateRefNo = (prefix, sequence) => {
  return `${new Date().getFullYear()}E${prefix}-${String(sequence).padStart(3, '0')}`;
};

// Get fuel type by ID
export const getFuelType = (id) => {
  const fuelTypes = {
    'DFO': { id: 'DFO', name: 'Diesel', unit_price: 27.00 },
    'HFO': { id: 'HFO', name: 'HFO', unit_price: 23.65 },
    'AGO': { id: 'AGO', name: 'Petrol', unit_price: 25.00 }
  };
  return fuelTypes[id] || { id, name: id, unit_price: 0 };
};

// Calculate fuel efficiency
export const calculateFuelEfficiency = (fuelUsed, runningHours) => {
  if (!runningHours || runningHours === 0) return 0;
  return parseFloat((fuelUsed / runningHours).toFixed(2));
};

// Get status badge class
export const getStatusBadgeClass = (status) => {
  const statusClasses = {
    pending: 'bg-warning',
    approved: 'bg-success',
    rejected: 'bg-danger',
    expired: 'bg-secondary',
    fulfilled: 'bg-primary',
    in_transit: 'bg-info',
    delivered: 'bg-success'
  };
  return statusClasses[status] || 'bg-secondary';
};

// Format large numbers
export const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num?.toLocaleString() || '0';
};

// Debounce function
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Deep clone object
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

// Check if user has role
export const hasRole = (user, role) => {
  return user && user.role === role;
};

// Check if user has any of the roles
export const hasAnyRole = (user, roles) => {
  return user && roles.includes(user.role);
};

// Get initials from name
export const getInitials = (name) => {
  return name?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2) || '';
};

// Generate random string
export const generateRandomString = (length) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

// Validate fuel quantity against allocation
export const validateFuelAllocation = (quantity, used, total) => {
  const remaining = total - used;
  return {
    valid: quantity <= remaining,
    remaining: remaining,
    error: quantity > remaining ? `Exceeds remaining allocation (${remaining.toFixed(2)} L)` : null
  };
};

// Calculate financial position
export const calculateFinancialPosition = (openingBalance, payments, expenses) => {
  return openingBalance + payments - expenses;
};

// Format fuel consumption rate
export const formatConsumptionRate = (liters, hours) => {
  if (!hours || hours === 0) return 'N/A';
  return `${(liters / hours).toFixed(2)} L/hour`;
};

// Get variance color
export const getVarianceColor = (variancePercent) => {
  if (variancePercent > 5) return '#E74C3C'; // Red
  if (variancePercent > 2) return '#F39C12'; // Amber
  return '#27AE60'; // Green
};

// Format variance percentage
export const formatVariance = (delivered, invoiced) => {
  if (invoiced === 0) return 0;
  return Math.abs(((invoiced - delivered) / invoiced) * 100);
};

// Generate QR code data
export const generateQrData = (type, id, details = {}) => {
  return JSON.stringify({
    type,
    id,
    timestamp: Date.now(),
    ...details
  });
};