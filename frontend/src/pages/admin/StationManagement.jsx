// frontend/src/pages/admin/StationManagement.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function StationManagement() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    is_active: true
  });

  useEffect(() => {
    const fetchStations = async () => {
      try {
        const res = await axios.get('/api/admin/stations');
        setStations(res.data);
      } catch (err) {
        console.error('Failed to fetch stations:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStations();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingStation) {
        await axios.put(`/api/admin/stations/${editingStation.id}`, formData);
        setStations(stations.map(s => s.id === editingStation.id ? { ...s, ...formData } : s));
      } else {
        const res = await axios.post('/api/admin/stations', formData);
        setStations([...stations, { id: res.data.stationId, ...formData }]);
      }
      
      resetForm();
      alert('Station saved successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Save failed'));
    }
  };

  const handleEdit = (station) => {
    setEditingStation(station);
    setFormData({
      name: station.name,
      location: station.location || '',
      is_active: station.is_active
    });
    setShowForm(true);
  };

  const handleDelete = async (stationId) => {
    if (window.confirm('Are you sure you want to delete this station?')) {
      try {
        await axios.delete(`/api/admin/stations/${stationId}`);
        setStations(stations.filter(s => s.id !== stationId));
        alert('Station deleted successfully!');
      } catch (err) {
        alert('Error: ' + (err.response?.data?.error || 'Delete failed'));
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      location: '',
      is_active: true
    });
    setEditingStation(null);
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
        <h2>Station Management</h2>
        <Button variant="success" onClick={() => setShowForm(true)}>
          Add New Station
        </Button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <div className="card-header bg-success text-white">
            <h5 className="mb-0">{editingStation ? 'Edit Station' : 'Add New Station'}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Station Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                />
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
                  Active Station
                </label>
              </div>
              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">
                  {editingStation ? 'Update' : 'Create'} Station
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
              <th>Name</th>
              <th>Location</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {stations.map(station => (
              <tr key={station.id}>
                <td>{station.name}</td>
                <td>{station.location || '-'}</td>
                <td>
                  <span className={`badge ${station.is_active ? 'bg-success' : 'bg-danger'}`}>
                    {station.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>{new Date(station.created_at).toLocaleDateString()}</td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm" 
                    onClick={() => handleEdit(station)}
                    className="me-2"
                  >
                    Edit
                  </Button>
                  <Button 
                    variant="outline_danger" 
                    size="sm" 
                    onClick={() => handleDelete(station.id)}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}