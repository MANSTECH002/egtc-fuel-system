// frontend/src/pages/finance/Dashboard.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function FinanceDashboard() {
  const [positions, setPositions] = useState({
    total: 0,
    vehicle: 0,
    power_station: 0,
    out_station: 0
  });
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isOnline, queueSize } = useOfflineQueue();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [positionsRes, paymentsRes] = await Promise.all([
          axios.get('/api/finance/financial-position'),
          axios.get('/api/finance/recent-payments')
        ]);
        setPositions(positionsRes.data);
        setRecentPayments(paymentsRes.data.slice(0, 5)); // Last 5 payments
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
        <h2>Finance Dashboard</h2>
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

      {/* Financial Positions */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Total Position</h5>
              <h2>NLe {positions.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
              <p className="card-text small">Overall financial position</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Vehicle Fuel</h5>
              <h2>NLe {positions.vehicle.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
              <p className="card-text small">For official vehicles</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Power Station</h5>
              <h2>NLe {positions.power_station.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
              <p className="card-text small">For generators</p>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Out Station</h5>
              <h2>NLe {positions.out_station.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
              <p className="card-text small">For provincial offices</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Record Payment</h5>
              <Link to="/finance/payments/new" className="btn btn-primary w-100">
                Log New Payment
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Mini Statement</h5>
              <Link to="/finance/mini-statement" className="btn btn-success w-100">
                View Statement
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Reconciliation</h5>
              <Link to="/finance/reconciliation" className="btn btn-info w-100">
                Reconciliation Report
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card">
            <div className="card-body text-center">
              <h5>Export Data</h5>
              <Link to="/finance/reports" className="btn btn-warning w-100">
                Export Reports
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Payments */}
      <div className="card mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Recent Payments</h5>
        </div>
        <div className="card-body">
          {recentPayments.length === 0 ? (
            <p className="text-muted text-center mb-0">No recent payments.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Reference</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map(payment => (
                    <tr key={payment.id}>
                      <td>{new Date(payment.date).toLocaleDateString()}</td>
                      <td>{payment.reference}</td>
                      <td>{payment.description}</td>
                      <td>{payment.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td>
                        <span className="badge bg-primary">{payment.category}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Financial Alerts */}
      <div className="card">
        <div className="card-header bg-dark text-white">
          <h5 className="mb-0">Financial Alerts</h5>
        </div>
        <div className="card-body">
          <div className="alert alert-warning">
            <strong>Low Balance Alert:</strong> Vehicle fuel position is approaching zero. Consider making a payment.
          </div>
          <div className="alert alert-info">
            <strong>Payment Due:</strong> Invoice XYZ-2025-001 is due in 3 days.
          </div>
        </div>
      </div>
    </div>
  );
}