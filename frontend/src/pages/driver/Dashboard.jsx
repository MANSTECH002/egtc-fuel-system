// frontend/src/pages/driver/Dashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function DriverDashboard() {
  const [vehicles, setVehicles] = useState([]);
  const [chits, setChits] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isOnline, queueSize } = useOfflineQueue();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vehiclesRes, chitsRes] = await Promise.all([
          axios.get('/api/driver/vehicles'),
          axios.get('/api/driver/chits')
        ]);
        setVehicles(vehiclesRes.data);
        setChits(chitsRes.data.slice(0, 5)); // Last 5 chits
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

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

  const getAllocationColor = (used, total) => {
    const pct = (used / total) * 100;
    if (pct >= 90) return '#E74C3C'; // Red
    if (pct >= 70) return '#F39C12'; // Amber
    return '#27AE60'; // Green
  };

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Driver Dashboard</h2>
        <div className="d-flex align-items-center gap-2">
          <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
            {isOnline ? 'Online' : 'Offline'}
          </div>
          {queueSize > 0 && (
            <div className="badge bg-info">
              {queueSize} queued
            </div>
          )}
        </div>
      </div>

      {/* Assigned Vehicles */}
      <div className="mb-4">
        <h4>Assigned Vehicles</h4>
        {vehicles.length === 0 ? (
          <div className="alert alert-info">No vehicles assigned to you yet.</div>
        ) : (
          <div className="row">
            {vehicles.map(vehicle => {
              const used = vehicle.used_l || 0;
              const total = vehicle.monthly_allocation_l || 0;
              const remaining = Math.max(0, total - used);
              const color = getAllocationColor(used, total);
              
              return (
                <div key={vehicle.id} className="col-md-6 mb-3">
                  <div className="card">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h5 className="card-title">{vehicle.plate_number}</h5>
                          <p className="card-text mb-1">
                            <strong>Allocation:</strong> {used.toFixed(2)} / {total.toFixed(2)} L
                          </p>
                          <p className="card-text mb-0" style={{ color }}>
                            <strong>Remaining:</strong> {remaining.toFixed(2)} L
                          </p>
                        </div>
                        <Link 
                          to={`/driver/request-chit/${vehicle.id}`}
                          className="btn btn-primary"
                          style={{ backgroundColor: '#3498DB', borderColor: '#3498DB' }}
                          disabled={remaining <= 0}
                        >
                          Request Fuel
                        </Link>
                      </div>
                      <div className="progress mt-2" style={{ height: '10px' }}>
                        <div
                          className="progress-bar"
                          role="progressbar"
                          style={{ 
                            width: `${Math.min(100, (used / total) * 100)}%`,
                            backgroundColor: color
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Chits */}
      <div className="card">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Recent Fuel Requests</h5>
        </div>
        <div className="card-body">
          {chits.length === 0 ? (
            <p className="text-muted text-center mb-0">No fuel requests yet.</p>
          ) : (
            <div className="list-group list-group-flush">
              {chits.map(chit => (
                <div key={chit.id} className="list-group-item">
                  <div className="d-flex justify-content-between">
                    <div>
                      <strong>{chit.vehicle_plate}</strong> • {chit.quantity} L
                      <br />
                      <small className="text-muted">{chit.purpose}</small>
                    </div>
                    <div className="text-end">
                      <span className={`badge ${
                        chit.status === 'approved' ? 'bg-success' :
                        chit.status === 'rejected' ? 'bg-danger' : 'bg-warning'
                      }`}>
                        {chit.status.charAt(0).toUpperCase() + chit.status.slice(1)}
                      </span>
                      <br />
                      <small>{new Date(chit.created_at).toLocaleDateString()}</small>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row mt-4">
        <div className="col-md-6 mb-3">
          <div className="card text-center">
            <div className="card-body">
              <Link to="/driver/request-chit" className="btn btn-primary w-100">
                Request New Fuel
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-6 mb-3">
          <div className="card text-center">
            <div className="card-body">
              <Link to="/driver/chit-history" className="btn btn-outline-primary w-100">
                View All Requests
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}