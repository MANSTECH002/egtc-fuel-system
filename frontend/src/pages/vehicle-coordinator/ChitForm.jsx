// frontend/src/pages/vehicle-coordinator/ChitForm.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function ChitForm() {
  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_name: '',
    purpose: 'Official duty',
    quantity: '',
    usage_location: 'Regular',
    opening_km: '',
    closing_km: '',
    cost_per_litre: 27.00, // Default to Diesel
    total_amount: 0
  });
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const { makeRequest, isOnline } = useOfflineQueue();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vehiclesRes, driversRes] = await Promise.all([
          axios.get('/api/vehicle-coordinator/vehicles'),
          axios.get('/api/vehicle-coordinator/drivers')
        ]);
        setVehicles(vehiclesRes.data);
        setDrivers(driversRes.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.quantity && formData.cost_per_litre) {
      const total = parseFloat(formData.quantity) * formData.cost_per_litre;
      setFormData(prev => ({ ...prev, total_amount: total }));
    }
  }, [formData.quantity, formData.cost_per_litre]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleVehicleChange = (e) => {
    const vehicleId = e.target.value;
    const vehicle = vehicles.find(v => v.id === parseInt(vehicleId));
    
    setFormData(prev => ({
      ...prev,
      vehicle_id: vehicleId,
      driver_name: vehicle?.driver_name || '',
      cost_per_litre: vehicle?.fuel_type === 'AGO' ? 25.00 : 27.00
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/vehicle-coordinator/chits',
        data: {
          ...formData,
          quantity: parseFloat(formData.quantity),
          opening_km: parseFloat(formData.opening_km) || null,
          closing_km: parseFloat(formData.closing_km) || null
        }
      });

      if (response.data.queued) {
        alert('Vehicle chit saved offline. Will sync when online.');
      } else {
        alert('Vehicle chit created successfully!');
        // Reset form
        setFormData({
          vehicle_id: '',
          driver_name: '',
          purpose: 'Official duty',
          quantity: '',
          usage_location: 'Regular',
          opening_km: '',
          closing_km: '',
          cost_per_litre: 27.00,
          total_amount: 0
        });
      }
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Submission failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Record Vehicle Fuel Chit</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Vehicle</label>
            <select
              className="form-control"
              value={formData.vehicle_id}
              onChange={handleVehicleChange}
              required
            >
              <option value="">Select vehicle</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.plate_number} - {vehicle.description}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Driver Name</label>
            <input
              type="text"
              className="form-control"
              value={formData.driver_name}
              onChange={handleInputChange}
              name="driver_name"
              required
            />
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Purpose</label>
            <select
              className="form-control"
              value={formData.purpose}
              onChange={handleInputChange}
              name="purpose"
              required
            >
              <option value="Official duty">Official duty</option>
              <option value="Provincial trip">Provincial trip</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Emergency">Emergency</option>
              <option value="Others">Others</option>
            </select>
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Usage Location</label>
            <select
              className="form-control"
              value={formData.usage_location}
              onChange={handleInputChange}
              name="usage_location"
              required
            >
              <option value="Regular">Regular</option>
              <option value="Provincial">Provincial</option>
              <option value="Others">Others</option>
            </select>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Quantity (Litres)</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={formData.quantity}
              onChange={handleInputChange}
              name="quantity"
              required
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Cost per Litre (NLe)</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={formData.cost_per_litre}
              onChange={handleInputChange}
              name="cost_per_litre"
              readOnly
            />
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Opening Kilometer</label>
            <input
              type="number"
              step="1"
              className="form-control"
              value={formData.opening_km}
              onChange={handleInputChange}
              name="opening_km"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Closing Kilometer</label>
            <input
              type="number"
              step="1"
              className="form-control"
              value={formData.closing_km}
              onChange={handleInputChange}
              name="closing_km"
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label">Total Amount (NLe)</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            value={formData.total_amount.toFixed(2)}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label>Vehicle Photo (Optional)</label>
          <input
            type="file"
            className="form-control"
            accept="image/*"
          />
          <small className="text-muted">Upload photo of vehicle for verification</small>
        </div>

        <Button 
          type="submit" 
          variant="primary" 
          disabled={loading}
          className="w-100"
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Recording...
            </>
          ) : 'Record Chit'}
        </Button>
      </form>
    </div>
  );
}