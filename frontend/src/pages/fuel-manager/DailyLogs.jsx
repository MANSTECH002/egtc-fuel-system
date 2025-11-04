// frontend/src/pages/fuel-manager/DailyLogs.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function DailyLogs() {
  const [logs, setLogs] = useState([]);
  const [stations, setStations] = useState([]);
  const [fuelTypes, setFuelTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    station_id: '',
    fuel_type_id: '',
    date_from: '',
    date_to: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsRes, stationsRes, typesRes] = await Promise.all([
          axios.get('/api/fuel-manager/daily-logs'),
          axios.get('/api/admin/stations'),
          axios.get('/api/admin/fuel-types')
        ]);
        setLogs(logsRes.data);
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

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const applyFilters = () => {
    // In a real app, this would make an API call with filters
    // For now, just filter client-side
    let filtered = logs;
    
    if (filters.station_id) {
      filtered = filtered.filter(log => log.station_id === parseInt(filters.station_id));
    }
    if (filters.fuel_type_id) {
      filtered = filtered.filter(log => log.fuel_type_id === filters.fuel_type_id);
    }
    if (filters.date_from) {
      filtered = filtered.filter(log => new Date(log.log_date) >= new Date(filters.date_from));
    }
    if (filters.date_to) {
      filtered = filtered.filter(log => new Date(log.log_date) <= new Date(filters.date_to));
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

  const filteredLogs = applyFilters();

  return (
    <div className="container-fluid">
      <h2>Daily Station Logs</h2>
      
      {/* Filters */}
      <div className="card mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Filters</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-3 mb-3">
              <label className="form-label">Station</label>
              <select
                className="form-control"
                value={filters.station_id}
                onChange={(e) => handleFilterChange('station_id', e.target.value)}
              >
                <option value="">All Stations</option>
                {stations.map(station => (
                  <option key={station.id} value={station.id}>{station.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Fuel Type</label>
              <select
                className="form-control"
                value={filters.fuel_type_id}
                onChange={(e) => handleFilterChange('fuel_type_id', e.target.value)}
              >
                <option value="">All Types</option>
                {fuelTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Date From</label>
              <input
                type="date"
                className="form-control"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="col-md-3 mb-3">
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
              <th>Date</th>
              <th>Station</th>
              <th>Fuel Type</th>
              <th>Opening Balance</th>
              <th>Fuel Received</th>
              <th>Issued to Operations</th>
              <th>Issued to Maintenance</th>
              <th>Total Issue</th>
              <th>Closing Balance</th>
              <th>Submitted By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map(log => (
              <tr key={log.id}>
                <td>{new Date(log.log_date).toLocaleDateString()}</td>
                <td>{log.station_name}</td>
                <td>{log.fuel_type}</td>
                <td>{log.opening_balance.toLocaleString()} L</td>
                <td>{log.fuel_received.toLocaleString()} L</td>
                <td>{log.fuel_issued_ops.toLocaleString()} L</td>
                <td>{log.fuel_issued_maint.toLocaleString()} L</td>
                <td>{log.total_issued.toLocaleString()} L</td>
                <td>{log.closing_balance.toLocaleString()} L</td>
                <td>{log.submitted_by_name}</td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm"
                    onClick={() => window.open(`/api/evidence/image/${log.photo_url}`, '_blank')}
                    disabled={!log.photo_url}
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
          const res = await axios.get('/api/fuel-manager/daily-logs/export', {
            responseType: 'blob'
          });
          const url = window.URL.createObjectURL(new Blob([res.data]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', 'EGTC_Daily_Logs.xlsx');
          document.body.appendChild(link);
          link.click();
        }}
      >
        Export to Excel
      </Button>
    </div>
  );
}