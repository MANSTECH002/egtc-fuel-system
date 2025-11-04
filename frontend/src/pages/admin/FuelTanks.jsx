// frontend/src/pages/admin/FuelTanks.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function FuelTanks() {
  const [tanks, setTanks] = useState([]);
  const [stations, setStations] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTank, setEditingTank] = useState(null);
  const [formData, setFormData] = useState({
    station_id: '',
    fuel_type_id: '',
    tank_name: '',
    capacity_litres: '',
    current_level_litres: 0,
    is_active: true
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tanksRes, stationsRes, typesRes] = await Promise.all([
          axios.get('/api/admin/fuel-tanks'),
          axios.get('/api/admin/stations'),
          axios.get('/api/admin/fuel-types') // Assuming this endpoint exists
        ]);
        setTanks(tanksRes.data);
        setStations(stationsRes.data);
        setFuelTypes(typesRes.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingTank) {
        await axios.put(`/api/admin/fuel-tanks/${editingTank.id}`, formData);
        setTanks(tanks.map(t => t.id === editingTank.id ? { ...t, ...formData } : t));
      } else {
        const res = await axios.post('/api/admin/fuel-tanks', formData);
        setTanks([...tanks, { id: res.data.tankId, ...formData }]);
      }
      
      resetForm();
      alert('Fuel tank saved successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Save failed'));
    }
  };

  const handleEdit = (tank) => {
    setEditingTank(tank);
    setFormData({
      station_id: tank.station_id,
      fuel_type_id: tank.fuel_type_id,
      tank_name: tank.tank_name,
      capacity_litres: tank.capacity_litres,
      current_level_litres: tank.current_level_litres,
      is_active: tank.is_active
    });
    setShowForm(true);
  };

  const handleDelete = async (tankId) => {
    if (window.confirm('Are you sure you want to delete this fuel tank?')) {
      try {
        await axios.delete(`/api/admin/fuel-tanks/${tankId}`);
        setTanks(tanks.filter(t => t.id !== tankId));
        alert('Fuel tank deleted successfully!');
      } catch (err) {
        alert('Error: ' + (err.response?.data?.error || 'Delete failed'));
      }
    }
  };

  const resetForm = () => {
    setFormData({
      station_id: '',
      fuel_type_id: '',
      tank_name: '',
      capacity_litres: '',
      current_level_litres: 0,
      is_active: true
    });
    setEditingTank(null);
    setShowForm(false);
  };

  if (loading) {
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
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Fuel Tank Management</h2>
        <Button variant="success" onClick={() => setShowForm(true)}>
          Add New Tank
        </Button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <div className="card-header bg-warning text-white">
            <h5 className="mb-0">{editingTank ? 'Edit Fuel Tank' : 'Add New Fuel Tank'}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Powerhouse *</label>
                  <select
                    className="form-control"
                    value={formData.station_id}
                    onChange={(e) => setFormData({...formData, station_id: e.target.value})}
                    required
                  >
                    <option value="">Select powerhouse</option>
                    {stations.map(station => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Fuel Type *</label>
                  <select
                    className="form-control"
                    value={formData.fuel_type_id}
                    onChange={(e) => setFormData({...formData, fuel_type_id: e.target.value})}
                    required
                  >
                    <option value="">Select fuel type</option>
                    {fuelTypes.map(type => (
                      <option key={type.id} value={type.id}>{type.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Tank Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.tank_name}
                    onChange={(e) => setFormData({...formData, tank_name: e.target.value})}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Capacity (L) *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.capacity_litres}
                    onChange={(e) => setFormData({...formData, capacity_litres: e.target.value})}
                    step="0.01"
                    required
                  />
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Current Level (L)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.current_level_litres}
                    onChange={(e) => setFormData({...formData, current_level_litres: e.target.value})}
                    step="0.01"
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Fuel Type</label>
                  <select
                    className="form-control"
                    value={formData.fuel_type_id}
                    onChange={(e) => setFormData({...formData, fuel_type_id: e.target.value})}
                  >
                    {fuelTypes.map(type => (
                      <option key={type.id} value={type.id}>{type.name}</option>
                    ))}
                  </select>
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
                  Active Tank
                </label>
              </div>
              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">
                  {editingTank ? 'Update' : 'Create'} Tank
                </Button>
                <Button variant="secondary" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Powerhouse</th>
              <th>Tank Name</th>
              <th>Fuel Type</th>
              <th>Capacity (L)</th>
              <th>Current Level (L)</th>
              <th>Utilization</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tanks.map(tank => {
              const utilization = (tank.current_level_litres / tank.capacity_litres) * 100;
              return (
                <tr key={tank.id}>
                  <td>{tank.station_name}</td>
                  <td>{tank.tank_name}</td>
                  <td>{tank.fuel_type}</td>
                  <td>{tank.capacity_litres.toLocaleString()}</td>
                  <td>{tank.current_level_litres.toLocaleString()}</td>
                  <td>
                    <div className="d-flex align-items-center">
                      <div className="progress flex-grow-1 me-2" style={{ height: '10px' }}>
                        <div 
                          className={`progress-bar ${
                            utilization < 20 ? 'bg-danger' :
                            utilization < 50 ? 'bg-warning' : 'bg-success'
                          }`}
                          role="progressbar"
                          style={{ width: `${utilization}%` }}
                        ></div>
                      </div>
                      <span>{utilization.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${tank.is_active ? 'bg-success' : 'bg-danger'}`}>
                      {tank.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <Button 
                      variant="outline_primary" 
                      size="sm" 
                      onClick={() => handleEdit(tank)}
                      className="me-2"
                    >
                      Edit
                    </Button>
                    <Button 
                      variant="outline_danger" 
                      size="sm" 
                      onClick={() => handleDelete(tank.id)}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}