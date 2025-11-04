// frontend/src/pages/generator-operator/DispenseForm.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function DispenseForm() {
  const [formData, setFormData] = useState({
    generator_id: '',
    tank_id: '',
    meter_before: '',
    meter_after: '',
    photo: null
  });
  const [generators, setGenerators] = useState([]);
  const [tanks, setTanks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { makeRequest, isOnline } = useOfflineQueue();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gensRes, tanksRes] = await Promise.all([
          axios.get('/api/generator-operator/generators'),
          axios.get('/api/generator-operator/tanks')
        ]);
        setGenerators(gensRes.data);
        setTanks(tanksRes.data);
      } catch (err) {
        setError('Failed to load data: ' + (err.response?.data?.error || 'Network error'));
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const fuelUsed = parseFloat(formData.meter_before) - parseFloat(formData.meter_after);
    if (fuelUsed <= 0) {
      setError('Fuel used must be greater than 0');
      setLoading(false);
      return;
    }

    try {
      const payload = new FormData();
      payload.append('generator_id', formData.generator_id);
      payload.append('tank_id', formData.tank_id);
      payload.append('meter_before', parseFloat(formData.meter_before));
      payload.append('meter_after', parseFloat(formData.meter_after));
      if (formData.photo) {
        payload.append('photo', formData.photo);
      }

      const response = await makeRequest({
        method: 'POST',
        url: '/api/generator-operator/dispense',
        data: payload,
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.queued) {
        alert('Dispense recorded offline. Will sync when online.');
        // Reset form
        setFormData({
          generator_id: '',
          tank_id: '',
          meter_before: '',
          meter_after: '',
          photo: null
        });
      } else {
        alert('Generator fuel dispense recorded successfully!');
        // Reset form
        setFormData({
          generator_id: '',
          tank_id: '',
          meter_before: '',
          meter_after: '',
          photo: null
        });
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

  const calculateFuelUsed = () => {
    const before = parseFloat(formData.meter_before) || 0;
    const after = parseFloat(formData.meter_after) || 0;
    return before - after;
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Record Generator Fuel Dispense</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Generator *</label>
            <select
              className="form-control"
              name="generator_id"
              value={formData.generator_id}
              onChange={handleInputChange}
              required
            >
              <option value="">Select generator</option>
              {generators.map(gen => (
                <option key={gen.id} value={gen.id}>{gen.generator_id} - {gen.serial_number}</option>
              ))}
            </select>
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Fuel Tank *</label>
            <select
              className="form-control"
              name="tank_id"
              value={formData.tank_id}
              onChange={handleInputChange}
              required
            >
              <option value="">Select fuel tank</option>
              {tanks.map(tank => (
                <option key={tank.id} value={tank.id}>{tank.tank_name} ({tank.fuel_type})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Meter Before (L) *</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              name="meter_before"
              value={formData.meter_before}
              onChange={handleInputChange}
              required
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Meter After (L) *</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              name="meter_after"
              value={formData.meter_after}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label">Fuel Used (L)</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            value={calculateFuelUsed().toFixed(2)}
            readOnly
          />
        </div>

        <div className="mb-3">
          <label>Photo Evidence (Optional)</label>
          <input
            type="file"
            className="form-control"
            accept="image/*"
            onChange={(e) => setFormData({...formData, photo: e.target.files[0]})}
          />
          <small className="text-muted">Upload photo of meter reading for verification</small>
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
          ) : 'Record Dispense'}
        </Button>
      </form>
    </div>
  );
}