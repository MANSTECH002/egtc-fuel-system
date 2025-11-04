// frontend/src/pages/supplier/Dashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function SupplierDashboard() {
  const [requests, setRequests] = useState([]);
  const [performance, setPerformance] = useState({
    total_requests: 0,
    on_time_rate: 0,
    avg_delivery_time: 0,
    rating: 0
  });
  const [loading, setLoading] = useState(true);
  const { isOnline, queueSize } = useOfflineQueue();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [requestsRes, performanceRes] = await Promise.all([
          axios.get('/api/supplier/requests'),
          axios.get('/api/supplier/performance')
        ]);
        setRequests(requestsRes.data);
        setPerformance(performanceRes.data);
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

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Supplier Dashboard</h2>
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

      {/* Performance Summary */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Total Requests</h5>
              <h2>{performance.total_requests}</h2>
              <p className="card-text small">Deliveries completed</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">On-Time Rate</h5>
              <h2>{performance.on_time_rate}%</h2>
              <p className="card-text small">Delivery performance</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Avg. Delivery Time</h5>
              <h2>{performance.avg_delivery_time} days</h2>
              <p className="card-text small">Average delivery time</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Rating</h5>
              <h2>
                {'★'.repeat(performance.rating)}
                {'☆'.repeat(5 - performance.rating)}
              </h2>
              <p className="card-text small">Supplier rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row mb-4">
        <div className="col-md-4 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Confirm Delivery</h5>
              <Link to="/supplier/confirm-delivery" className="btn btn-primary w-100">
                Confirm New Delivery
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Submit Invoice</h5>
              <Link to="/supplier/submit-invoice" className="btn btn-success w-100">
                Upload Invoice
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>View Performance</h5>
              <Link to="/supplier/performance" className="btn btn-info w-100">
                Performance Report
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Requests */}
      <div className="card mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Pending Requests</h5>
        </div>
        <div className="card-body">
          {requests.length === 0 ? (
            <div className="text-center text-muted">
              <p>No pending requests</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Station</th>
                    <th>Fuel Type</th>
                    <th>Quantity (L)</th>
                    <th>Cost (NLe)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map(request => (
                    <tr key={request.id}>
                      <td>{request.ref_no}</td>
                      <td>{request.station_name}</td>
                      <td>{request.fuel_type}</td>
                      <td>{request.qty_requested.toLocaleString()}</td>
                      <td>{(request.qty_requested * request.cost_per_litre).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td>
                        <span className={`badge ${
                          request.status === 'pending' ? 'bg-warning' :
                          request.status === 'approved' ? 'bg-info' :
                          request.status === 'in_transit' ? 'bg-primary' :
                          'bg-success'
                        }`}>
                          {request.status}
                        </span>
                      </td>
                      <td>
                        <Button 
                          variant="outline_primary" 
                          size="sm"
                          onClick={() => window.location.href = `/supplier/confirm-delivery/${request.id}`}
                          disabled={request.status !== 'approved'}
                        >
                          Confirm Delivery
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Deliveries */}
      <div className="card">
        <div className="card-header bg-dark text-white">
          <h5 className="mb-0">Recent Deliveries</h5>
        </div>
        <div className="card-body">
          <p className="text-muted">Your recent delivery confirmations will appear here...</p>
        </div>
      </div>
    </div>
  );
}