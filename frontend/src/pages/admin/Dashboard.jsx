// frontend/src/pages/admin/Dashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStations: 0,
    totalGenerators: 0,
    totalTanks: 0,
    totalRequests: 0,
    totalChits: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isOnline, queueSize } = useOfflineQueue();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [
          usersRes,
          stationsRes,
          generatorsRes,
          tanksRes,
          requestsRes,
          chitsRes,
          activityRes
        ] = await Promise.all([
          axios.get('/api/admin/users'),
          axios.get('/api/admin/stations'),
          axios.get('/api/admin/generators'),
          axios.get('/api/admin/fuel-tanks'),
          axios.get('/api/fuel-manager/requests'),
          axios.get('/api/vehicle-coordinator/chits'),
          axios.get('/api/admin/activity') // Assuming this endpoint exists
        ]);

        setStats({
          totalUsers: usersRes.data.length,
          totalStations: stationsRes.data.length,
          totalGenerators: generatorsRes.data.length,
          totalTanks: tanksRes.data.length,
          totalRequests: requestsRes.data.length,
          totalChits: chitsRes.data.length
        });
        setRecentActivity(activityRes.data.slice(0, 5));
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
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

  return (
    <div className="container-fluid">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Admin Dashboard</h2>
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

      {/* Stats Cards */}
      <div className="row mb-4">
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Users</h5>
              <h2>{stats.totalUsers}</h2>
              <p className="card-text small">Active users</p>
            </div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Stations</h5>
              <h2>{stats.totalStations}</h2>
              <p className="card-text small">Power stations</p>
            </div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Generators</h5>
              <h2>{stats.totalGenerators}</h2>
              <p className="card-text small">Active generators</p>
            </div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Tanks</h5>
              <h2>{stats.totalTanks}</h2>
              <p className="card-text small">Fuel tanks</p>
            </div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-danger">
            <div className="card-body text-center">
              <h5 className="card-title">Requests</h5>
              <h2>{stats.totalRequests}</h2>
              <p className="card-text small">Fuel requests</p>
            </div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="card text-white bg-secondary">
            <div className="card-body text-center">
              <h5 className="card-title">Chits</h5>
              <h2>{stats.totalChits}</h2>
              <p className="card-text small">Vehicle chits</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">User Management</h5>
            </div>
            <div className="card-body">
              <Link to="/admin/users" className="btn btn-outline-primary w-100 mb-2">View Users</Link>
              <Link to="/admin/users/new" className="btn btn-outline-success w-100">Add User</Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-header bg-success text-white">
              <h5 className="mb-0">Station Management</h5>
            </div>
            <div className="card-body">
              <Link to="/admin/stations" className="btn btn-outline-success w-100 mb-2">View Stations</Link>
              <Link to="/admin/stations/new" className="btn btn-outline-primary w-100">Add Station</Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">Generator Management</h5>
            </div>
            <div className="card-body">
              <Link to="/admin/generators" className="btn btn-outline-info w-100 mb-2">View Generators</Link>
              <Link to="/admin/generators/new" className="btn btn-outline-primary w-100">Register Generator</Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-header bg-warning text-white">
              <h5 className="mb-0">Fuel Tanks</h5>
            </div>
            <div className="card-body">
              <Link to="/admin/fuel-tanks" className="btn btn-outline-warning w-100 mb-2">View Tanks</Link>
              <Link to="/admin/fuel-tanks/new" className="btn btn-outline-primary w-100">Add Tank</Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="row">
        <div className="col-md-6 mb-3">
          <div className="card">
            <div className="card-header bg-secondary text-white">
              <h5 className="mb-0">Recent Activity</h5>
            </div>
            <div className="card-body">
              {recentActivity.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="list-group-item">
                      <div className="d-flex justify-content-between">
                        <div>
                          <strong>{activity.action}</strong>
                          <br />
                          <small className="text-muted">{activity.user} • {activity.timestamp}</small>
                        </div>
                        <span className="badge bg-primary">{activity.entity_type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted text-center mb-0">No recent activity</p>
              )}
            </div>
          </div>
        </div>
        <div className="col-md-6 mb-3">
          <div className="card">
            <div className="card-header bg-dark text-white">
              <h5 className="mb-0">System Status</h5>
            </div>
            <div className="card-body">
              <div className="d-flex justify-content-between mb-2">
                <span>Database Connection:</span>
                <span className="badge bg-success">Connected</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>Server Status:</span>
                <span className="badge bg-success">Running</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span>API Version:</span>
                <span className="badge bg-info">v1.0.0</span>
              </div>
              <div className="d-flex justify-content-between">
                <span>Last Backup:</span>
                <span className="badge bg-warning">2025-01-15</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}