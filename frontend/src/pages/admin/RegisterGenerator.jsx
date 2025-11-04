// frontend/src/pages/admin/RegisterGenerator.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function RegisterGenerator() {
  const [formData, setFormData] = useState({
    generator_id: '',
    powerhouse_id: '',
    serial_number: '',
    fuel_tank_size_l: '',
    meter_type: 'digital',
    installed_date: new Date().toISOString().split('T')[0],
    is_active: true
  });
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchStations = async () => {
      try {
        const res = await axios.get('/api/admin/stations');
        setStations(res.data);
      } catch (err) {
        console.error('Failed to fetch stations:', err);
      }
    };
    fetchStations();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await axios.post('/api/admin/generators', formData);
      alert('Generator registered successfully!');
      // Reset form
      setFormData({
        generator_id: '',
        powerhouse_id: '',
        serial_number: '',
        fuel_tank_size_l: '',
        meter_type: 'digital',
        installed_date: new Date().toISOString().split('T')[0],
        is_active: true
      });
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid">
      <h2>Register New Generator</h2>
      
      <div className="card">
        <div className="card-header bg-info text-white">
          <h5 className="mb-0">Generator Details</h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Generator ID *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.generator_id}
                  onChange={(e) => setFormData({...formData, generator_id: e.target.value})}
                  placeholder="e.g., KTM-G1"
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Powerhouse *</label>
                <select
                  className="form-control"
                  value={formData.powerhouse_id}
                  onChange={(e) => setFormData({...formData, powerhouse_id: e.target.value})}
                  required
                >
                  <option value="">Select powerhouse</option>
                  {stations.map(station => (
                    <option key={station.id} value={station.id}>{station.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Serial Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.serial_number}
                  onChange={(e) => setFormData({...formData, serial_number: e.target.value})}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Fuel Tank Size (L)</label>
                <input
                  type="number"
                  className="form-control"
                  value={formData.fuel_tank_size_l}
                  onChange={(e) => setFormData({...formData, fuel_tank_size_l: e.target.value})}
                  step="0.01"
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Meter Type</label>
                <select
                  className="form-control"
                  value={formData.meter_type}
                  onChange={(e) => setFormData({...formData, meter_type: e.target.value})}
                >
                  <option value="digital">Digital</option>
                  <option value="analog">Analog</option>
                </select>
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">Installed Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.installed_date}
                  onChange={(e) => setFormData({...formData, installed_date: e.target.value})}
                />
              </div>
            </div>
            <div className="form-check mb-3">
              <input
                type="checkbox"
                className="form-check-input"
                id="isActive"
                checked={formData.is_active}
                onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
              />
              <label className="form-check-label" htmlFor="isActive">
                Active Generator
              </label>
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
                  Registering...
                </>
              ) : 'Register Generator'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}