// frontend/src/pages/storekeeper/AdjustmentRequest.js
import React, { useState } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function AdjustmentRequest() {
  const [formData, setFormData] = useState({
    tank_id: '',
    reason: '',
    new_level: '',
    adjustment_type: 'manual'
  });
  const [tanks, setTanks] = useState([]);
  const [loading, setLoading] = useState(false);
  const { makeRequest, isOnline } = useOfflineQueue();

  // Fetch tanks for this storekeeper's station
  React.useEffect(() => {
    const fetchTanks = async () => {
      try {
        const res = await axios.get('/api/storekeeper/fuel-tanks');
        setTanks(res.data);
      } catch (err) {
        console.error('Failed to fetch tanks:', err);
      }
    };
    fetchTanks();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/storekeeper/adjustment-request',
        data: {
          tank_id: formData.tank_id,
          reason: formData.reason,
          new_level: parseFloat(formData.new_level),
          adjustment_type: formData.adjustment_type
        }
      });

      if (response.data.queued) {
        alert('Adjustment request saved offline. Will sync when online.');
      } else {
        alert('Adjustment request submitted successfully! Awaiting approval.');
        // Reset form
        setFormData({
          tank_id: '',
          reason: '',
          new_level: '',
          adjustment_type: 'manual'
        });
      }
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Submission failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Request Stock Adjustment</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      <div className="alert alert-info">
        <strong>Important:</strong> Stock adjustments require manager approval. 
        Provide a clear reason for the adjustment.
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">Fuel Tank</label>
          <select
            className="form-control"
            name="tank_id"
            value={formData.tank_id}
            onChange={handleInputChange}
            required
          >
            <option value="">Select fuel tank</option>
            {tanks.map(tank => (
              <option key={tank.id} value={tank.id}>
                {tank.tank_name} ({tank.fuel_type}) - Current: {tank.current_level_litres} L
              </option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">Adjustment Type</label>
          <select
            className="form-control"
            name="adjustment_type"
            value={formData.adjustment_type}
            onChange={handleInputChange}
            required
          >
            <option value="manual">Manual Adjustment</option>
            <option value="spill">Spill Loss</option>
            <option value="theft">Theft Detection</option>
            <option value="meter_error">Meter Error</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label">New Stock Level (L)</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            name="new_level"
            value={formData.new_level}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Reason for Adjustment</label>
          <textarea
            className="form-control"
            name="reason"
            value={formData.reason}
            onChange={handleInputChange}
            rows="3"
            placeholder="Explain why this adjustment is needed..."
            required
          ></textarea>
        </div>

        <div className="mb-3">
          <label className="form-label">Photo Evidence (Optional)</label>
          <input
            type="file"
            className="form-control"
            accept="image/*"
          />
          <small className="text-muted">Upload photo of tank, meter, or incident for verification</small>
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
              Submitting Request...
            </>
          ) : 'Submit Adjustment Request'}
        </Button>
      </form>

      <div className="mt-4">
        <h5>Recent Adjustments</h5>
        <p className="text-muted">Your recent adjustment requests will appear here...</p>
      </div>
    </div>
  );
}