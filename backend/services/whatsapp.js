// backend/services/whatsapp.js
const axios = require('axios');
require('dotenv').config();

const sendWhatsApp = async (phone, message) => {
  try {
    const response = await axios.post(`https://api.chat-api.com/instance${process.env.CHAT_API_INSTANCE}/sendMessage`, {
      phone: phone,
      body: message
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.CHAT_API_TOKEN}`
      }
    });

    console.log(`📱 WhatsApp sent to ${phone}: ${message.substring(0, 50)}...`);
    return response.data;
  } catch (err) {
    console.error('❌ WhatsApp sending failed:', err.response?.data || err.message);
    throw err;
  }
};

// WhatsApp alert templates
const whatsappAlerts = {
  criticalLowStock: (station, fuelType, daysRemaining) => 
    `🚨 CRITICAL: Low stock alert!\n${station} ${fuelType} tank has ${daysRemaining} days remaining.\nView: https://egtc-fuel.store/admin`,

  newRequest: (driver, vehicle, quantity) => 
    `🚗 New fuel request:\nDriver: ${driver}\nVehicle: ${vehicle}\nQuantity: ${quantity} L\nApprove at: https://egtc-fuel.store/vehicle-coordinator`,

  deliveryConfirmed: (ref, station, quantity) => 
    `✅ Delivery confirmed:\nRef: ${ref}\nStation: ${station}\nQuantity: ${quantity} L`,

  systemError: (error) => 
    `⚠️ SYSTEM ERROR:\n${error}`
};

module.exports = { sendWhatsApp, whatsappAlerts };