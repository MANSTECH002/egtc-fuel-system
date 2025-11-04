// frontend/src/pages/fuel-manager/Requests.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function Requests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    station_id: '',
    fuel_type_id: '',
    qty_requested: '',
    comments: '',
    supplier_id: ''
  });
  const [stations, setStations] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [requestsRes, stationsRes, typesRes, suppliersRes] = await Promise.all([
          axios.get('/api/fuel-manager/requests'),
          axios.get('/api/admin/stations'),
          axios.get('/api/admin/fuel-types'),
          axios.get('/api/admin/suppliers')
        ]);
        setRequests(requestsRes.data);
        setStations(stationsRes.data);
        setFuelTypes(typesRes.data);
        setSuppliers(suppliersRes.data);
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
      const res = await axios.post('/api/fuel-manager/requests', formData);
      setRequests([...requests, { id: res.data.requestId, ...formData, status: 'pending' }]);
      resetForm();
      setShowForm(false);
      alert('Fuel request created successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Request failed'));
    }
  };

  const handleApprove = async (requestId) => {
    try {
      await axios.patch(`/api/fuel-manager/requests/${requestId}/approve`);
      setRequests(requests.map(r => 
        r.id === requestId ? { ...r, status: 'approved' } : r
      ));
      alert('Request approved successfully!');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.error || 'Approval failed'));
    }
  };

  const resetForm = () => {
    setFormData({
      station_id: '',
      fuel_type_id: '',
      qty_requested: '',
      comments: '',
      supplier_id: ''
    });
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
        <h2>Fuel Requests</h2>
        <Button variant="success" onClick={() => setShowForm(true)}>
          Create Request
        </Button>
      </div>

      {showForm && (
        <div className="card mb-4">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">Create New Fuel Request</h5>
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
                  <label className="form-label">Quantity Requested (L) *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.qty_requested}
                    onChange={(e) => setFormData({...formData, qty_requested: e.target.value})}
                    step="0.01"
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Assigned Supplier</label>
                  <select
                    className="form-control"
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({...formData, supplier_id: e.target.value})}
                  >
                    <option value="">Select supplier (optional)</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>{supplier.supplier_company}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">Comments</label>
                <textarea
                  className="form-control"
                  value={formData.comments}
                  onChange={(e) => setFormData({...formData, comments: e.target.value})}
                  rows="3"
                ></textarea>
              </div>
              <div className="d-flex gap-2">
                <Button type="submit" variant="primary">
                  Create Request
                </Button>
                <Button variant="secondary" onClick={() => setShowForm(false)}>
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
              <th>Reference</th>
              <th>Station</th>
              <th>Fuel Type</th>
              <th>Quantity Requested</th>
              <th>Quantity Received</th>
              <th>Cost</th>
              <th>Status</th>
              <th>Supplier</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map(request => (
              <tr key={request.id}>
                <td>{request.ref_no}</td>
                <td>{request.station_name || 'N/A'}</td>
                <td>{request.fuel_type}</td>
                <td>{request.qty_requested.toLocaleString()} L</td>
                <td>{request.qty_received?.toLocaleString() || 0} L</td>
                <td>{(request.qty_received * request.cost_per_litre).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>
                  <span className={`badge ${
                    request.status === 'pending' ? 'bg-warning' :
                    request.status === 'approved' ? 'bg-success' :
                    request.status === 'in_transit' ? 'bg-info' :
                    request.status === 'delivered' ? 'bg-primary' : 'bg-secondary'
                  }`}>
                    {request.status}
                  </span>
                </td>
                <td>{request.supplier_company || 'N/A'}</td>
                <td>{new Date(request.created_at).toLocaleDateString()}</td>
                <td>
                  {request.status === 'pending' && (
                    <Button 
                      variant="outline_success" 
                      size="sm" 
                      onClick={() => handleApprove(request.id)}
                    >
                      Approve
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}