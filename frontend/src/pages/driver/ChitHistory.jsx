// frontend/src/pages/driver/ChitHistory.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function ChitHistory() {
  const [chits, setChits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: 'all',
    date_from: '',
    date_to: ''
  });

  useEffect(() => {
    const fetchChits = async () => {
      try {
        const res = await axios.get('/api/driver/chits');
        setChits(res.data);
      } catch (err) {
        console.error('Failed to fetch chits:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchChits();
  }, []);

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const applyFilters = () => {
    let filtered = chits;
    
    if (filters.status !== 'all') {
      filtered = filtered.filter(chit => chit.status === filters.status);
    }
    if (filters.date_from) {
      filtered = filtered.filter(chit => new Date(chit.date) >= new Date(filters.date_from));
    }
    if (filters.date_to) {
      filtered = filtered.filter(chit => new Date(chit.date) <= new Date(filters.date_to));
    }
    
    return filtered;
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

  const filteredChits = applyFilters();

  return (
    <div className="container-fluid">
      <h2>My Fuel Request History</h2>
      
      {/* Filters */}
      <div className="card mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Filters</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-4 mb-3">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="fulfilled">Fulfilled</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div className="col-md-4 mb-3">
              <label className="form-label">Date From</label>
              <input
                type="date"
                className="form-control"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="col-md-4 mb-3">
              <label className="form-label">Date To</label>
              <input
                type="date"
                className="form-control"
                value={filters.date_to}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Chit No.</th>
              <th>Vehicle</th>
              <th>Date</th>
              <th>Quantity (L)</th>
              <th>Amount (NLe)</th>
              <th>Purpose</th>
              <th>Location</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredChits.map(chit => (
              <tr key={chit.id}>
                <td>{chit.chit_no || 'Pending'}</td>
                <td>{chit.vehicle_plate}</td>
                <td>{new Date(chit.date).toLocaleDateString()}</td>
                <td>{chit.quantity}</td>
                <td>{chit.total_amount?.toFixed(2) || 0}</td>
                <td>{chit.purpose}</td>
                <td>{chit.usage_location}</td>
                <td>
                  <span className={`badge ${
                    chit.status === 'approved' ? 'bg-success' :
                    chit.status === 'rejected' ? 'bg-danger' :
                    chit.status === 'pending' ? 'bg-warning' :
                    'bg-secondary'
                  }`}>
                    {chit.status}
                  </span>
                </td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm"
                    onClick={() => window.open(`/api/evidence/image/${chit.vehicle_photo_url}`, '_blank')}
                    disabled={!chit.vehicle_photo_url}
                  >
                    View Photo
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button 
        variant="outline_primary" 
        className="mt-3"
        onClick={async () => {
          const res = await axios.get('/api/driver/chits/export', {
            params: filters,
            responseType: 'blob'
          });
          const url = window.URL.createObjectURL(new Blob([res.data]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', 'EGTC_Driver_Chits.xlsx');
          document.body.appendChild(link);
          link.click();
        }}
      >
        Export to Excel
      </Button>
    </div>
  );
}