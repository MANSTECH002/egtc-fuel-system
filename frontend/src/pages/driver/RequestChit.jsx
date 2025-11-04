// frontend/src/pages/driver/RequestChit.js
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function RequestChit() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(null);
  const [formData, setFormData] = useState({
    purpose: 'Official duty',
    quantity: '',
    usage_location: 'Regular'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { makeRequest, isOnline } = useOfflineQueue();

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        const res = await axios.get(`/api/driver/vehicles/${vehicleId}`);
        if (!res.data.is_assigned) {
          alert('You are not assigned to this vehicle');
          navigate('/driver');
        } else {
          setVehicle(res.data);
        }
      } catch (err) {
        alert('Vehicle not found');
        navigate('/driver');
      }
    };
    fetchVehicle();
  }, [vehicleId, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!vehicle) return;

    // Validate allocation
    const remaining = vehicle.monthly_allocation_l - vehicle.used_l;
    if (parseFloat(formData.quantity) > remaining) {
      setError(`Exceeds remaining allocation (${remaining.toFixed(2)} L)`);
      return;
    }

    setLoading(true);
    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/driver/chits',
        data: {
          ...formData,
          vehicle_id: vehicleId,
          quantity: parseFloat(formData.quantity)
        }
      });
      
      if (response.data.queued) {
        alert('Fuel chit request saved offline. Will sync when online.');
        navigate('/driver');
      } else {
        alert('Fuel chit request submitted successfully! You will be notified when approved.');
        navigate('/driver');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (!vehicle) {
    return (
      <div className="container mt-4">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Request Fuel for {vehicle.plate_number}</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>
      
      <div className="card mb-3">
        <div className="card-body">
          <p><strong>Monthly Allocation:</strong> {vehicle.used_l} / {vehicle.monthly_allocation_l} L used</p>
          <p><strong>Remaining:</strong> {(vehicle.monthly_allocation_l - vehicle.used_l).toFixed(2)} L</p>
          <div className="progress" style={{ height: '10px' }}>
            <div 
              className="progress-bar" 
              role="progressbar" 
              style={{ 
                width: `${((vehicle.used_l || 0) / vehicle.monthly_allocation_l) * 100}%`,
                backgroundColor: (vehicle.used_l / vehicle.monthly_allocation_l) >= 0.9 ? '#E74C3C' : '#3498DB'
              }}
            ></div>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">Quantity (Litres)</label>
          <input
            type="number"
            className="form-control"
            name="quantity"
            value={formData.quantity}
            onChange={handleInputChange}
            min="1"
            max={vehicle.monthly_allocation_l - vehicle.used_l}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Purpose</label>
          <select
            className="form-control"
            name="purpose"
            value={formData.purpose}
            onChange={handleInputChange}
            required
          >
            <option>Official duty</option>
            <option>Provincial trip</option>
            <option>Maintenance</option>
            <option>Emergency</option>
            <option>Others</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Usage Location</label>
          <select
            className="form-control"
            name="usage_location"
            value={formData.usage_location}
            onChange={handleInputChange}
            required
          >
            <option>Regular</option>
            <option>Provincial</option>
            <option>Others</option>
          </select>
        </div>

        <div className="mb-3">
          <label>Vehicle Photo (Optional but Recommended)</label>
          <input
            type="file"
            className="form-control"
            accept="image/*"
          />
          <small className="text-muted">Photo helps prevent fraudulent requests</small>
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
              Requesting...
            </>
          ) : 'Request Fuel'}
        </Button>
      </form>
    </div>
  );
}