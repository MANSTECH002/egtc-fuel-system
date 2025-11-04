// frontend/src/pages/vehicle-coordinator/DriverManagement.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function DriverManagement() {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [formData, setFormData] = useState({
    driver_id: '',
    vehicle_id: '',
    is_active: true
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [driversRes, vehiclesRes] = await Promise.all([
          axios.get('/api/vehicle-coordinator/drivers'),
          axios.get('/api/vehicle-coordinator/vehicles')
        ]);
        setDrivers(driversRes.data);
        setVehicles(vehiclesRes.data);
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
      if (editingDriver) {
        // Update assignment
        await axios.put(`/api/vehicle-coordinator/driver-assignments/${editingDriver.id}`, formData);
        setDrivers(drivers.map(d => 
          d.assignment_id === editingDriver.id ? { ...d, ...formData } : d
        ));
      } else {
        // Create new assignment
        await axios.post('/api/vehicle-coordinator/driver-assignments', formData);
        // Refresh data
        const res = await axios.get('/api/vehicle-coordinator/drivers');
        setDrivers(res.data);
      }
      
      resetForm();
      alert('Driver assignment saved successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Save failed'));
    }
  };

  const handleEdit = (driver) => {
    setEditingDriver(driver);
    setFormData({
      driver_id: driver.driver_id,
      vehicle_id: driver.vehicle_id,
      is_active: driver.is_active
    });
    setShowForm(true);
  };

  const handleDelete = async (assignmentId) => {
    if (window.confirm('Are you sure you want to remove this driver assignment?')) {
      try {
        await axios.delete(`/api/vehicle-coordinator/driver-assignments/${assignmentId}`);
        // Refresh data
        const res = await axios.get('/api/vehicle-coordinator/drivers');
        setDrivers(res.data);
        alert('Driver assignment removed successfully!');
      } catch (err) {
        alert('Error: ' + (err.response?.data?.error || 'Delete failed'));
      }
    }
  };

  const resetForm = () => {
    setFormData({
      driver_id: '',
      vehicle_id: '',
      is_active: true
    });
    setEditingDriver(null);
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
        <h2>Driver Management</h2>
        <Button variant="success" onClick={() => setShowForm(true)}>
          Assign Driver
        </Button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <div className="card-header bg-success text-white">
            <h5 className="mb-0">{editingDriver ? 'Edit Driver Assignment' : 'Assign Driver to Vehicle'}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Driver</label>
                  <select
                    className="form-control"
                    value={formData.driver_id}
                    onChange={(e) => setFormData({...formData, driver_id: e.target.value})}
                    required
                  >
                    <option value="">Select driver</option>
                    {drivers.filter(d => !d.vehicle_id || d.assignment_id === editingDriver?.id).map(driver => (
                      <option key={driver.driver_id} value={driver.driver_id}>
                        {driver.full_name} ({driver.username})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Vehicle</label>
                  <select
                    className="form-control"
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData({...formData, vehicle_id: e.target.value})}
                    required
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.filter(v => !v.assigned_driver_id || editingDriver?.vehicle_id === v.id).map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.plate_number} - {vehicle.description}
                      </option>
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
                  Active Assignment
                </label>
              </div>
              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">
                  {editingDriver ? 'Update' : 'Assign'} Driver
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
              <th>Driver Name</th>
              <th>Username</th>
              <th>Vehicle</th>
              <th>Plate Number</th>
              <th>Monthly Allocation</th>
              <th>Used This Month</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map(driver => (
              <tr key={driver.assignment_id}>
                <td>{driver.full_name}</td>
                <td>{driver.username}</td>
                <td>{driver.vehicle_description || '-'}</td>
                <td>{driver.plate_number || '-'}</td>
                <td>{driver.monthly_allocation_l?.toLocaleString() || 0} L</td>
                <td>{driver.used_l?.toLocaleString() || 0} L</td>
                <td>
                  <span className={`badge ${driver.is_active ? 'bg-success' : 'bg-danger'}`}>
                    {driver.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm" 
                    onClick={() => handleEdit(driver)}
                    className="me-2"
                  >
                    Edit
                  </Button>
                  <Button 
                    variant="outline_danger" 
                    size="sm" 
                    onClick={() => handleDelete(driver.assignment_id)}
                  >
                    Remove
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