// frontend/src/pages/admin/UserManagement.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    full_name: '',
    role: 'storekeeper',
    station_id: '',
    supplier_company: '',
    password: '',
    is_active: true
  });
  const [stations, setStations] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, stationsRes] = await Promise.all([
          axios.get('/api/admin/users'),
          axios.get('/api/admin/stations')
        ]);
        setUsers(usersRes.data);
        setStations(stationsRes.data);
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
      if (editingUser) {
        // Update user
        await axios.put(`/api/admin/users/${editingUser.id}`, formData);
        setUsers(users.map(u => u.id === editingUser.id ? { ...u, ...formData } : u));
      } else {
        // Create user
        const res = await axios.post('/api/admin/users', formData);
        setUsers([...users, { id: res.data.userId, ...formData }]);
      }
      
      resetForm();
      alert('User saved successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Save failed'));
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      station_id: user.station_id || '',
      supplier_company: user.supplier_company || '',
      password: '',
      is_active: user.is_active
    });
    setShowForm(true);
  };

  const handleDelete = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await axios.delete(`/api/admin/users/${userId}`);
        setUsers(users.filter(u => u.id !== userId));
        alert('User deleted successfully!');
      } catch (err) {
        alert('Error: ' + (err.response?.data?.error || 'Delete failed'));
      }
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      full_name: '',
      role: 'storekeeper',
      station_id: '',
      supplier_company: '',
      password: '',
      is_active: true
    });
    setEditingUser(null);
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
        <h2>User Management</h2>
        <Button variant="success" onClick={() => setShowForm(true)}>
          Add New User
        </Button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">{editingUser ? 'Edit User' : 'Add New User'}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Username</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.username}
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Role</label>
                  <select
                    className="form-control"
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    required
                  >
                    <option value="admin">Admin</option>
                    <option value="fuel_manager">Fuel Manager</option>
                    <option value="storekeeper">Storekeeper</option>
                    <option value="vehicle_coordinator">Vehicle Coordinator</option>
                    <option value="driver">Driver</option>
                    <option value="finance">Finance Officer</option>
                    <option value="supplier">Supplier</option>
                    <option value="generator_operator">Generator Operator</option>
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Station</label>
                  <select
                    className="form-control"
                    value={formData.station_id}
                    onChange={(e) => setFormData({...formData, station_id: e.target.value})}
                    disabled={!(formData.role === 'storekeeper' || formData.role === 'generator_operator')}
                  >
                    <option value="">Select Station (if applicable)</option>
                    {stations.map(station => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Supplier Company</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.supplier_company}
                    onChange={(e) => setFormData({...formData, supplier_company: e.target.value})}
                    disabled={formData.role !== 'supplier'}
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required={!editingUser}
                    placeholder={editingUser ? "Leave blank to keep current password" : ""}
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
                  Active User
                </label>
              </div>
              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">
                  {editingUser ? 'Update' : 'Create'} User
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
              <th>Username</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Station</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>{user.full_name}</td>
                <td>
                  <span className="badge bg-secondary">{user.role}</span>
                </td>
                <td>{user.station_name || '-'}</td>
                <td>
                  <span className={`badge ${user.is_active ? 'bg-success' : 'bg-danger'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>{new Date(user.created_at).toLocaleDateString()}</td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm" 
                    onClick={() => handleEdit(user)}
                    className="me-2"
                  >
                    Edit
                  </Button>
                  <Button 
                    variant="outline_danger" 
                    size="sm" 
                    onClick={() => handleDelete(user.id)}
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