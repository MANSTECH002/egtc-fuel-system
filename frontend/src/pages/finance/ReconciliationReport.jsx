// frontend/src/pages/finance/ReconciliationReport.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function ReconciliationReport() {
  const [reconciliation, setReconciliation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    period: 'last_30_days'
  });

  useEffect(() => {
    const fetchReconciliation = async () => {
      try {
        const res = await axios.get('/api/finance/reconciliation', {
          params: filters
        });
        setReconciliation(res.data);
      } catch (err) {
        console.error('Failed to fetch reconciliation:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReconciliation();
  }, [filters]);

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

  if (!reconciliation) {
    return (
      <div className="container mt-4">
        <div className="alert alert-info text-center">
          No reconciliation data available.
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Payment Reconciliation Report</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/finance/reconciliation/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Payment_Reconciliation.xlsx');
            document.body.appendChild(link);
            link.click();
          }}
        >
          Export to Excel
        </Button>
      </div>

      {/* Summary */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row">
            <div className="col-md-6">
              <h5>Summary</h5>
              <table className="table table-sm">
                <tbody>
                  <tr>
                    <td><strong>Opening Balance</strong></td>
                    <td className="text-end">NLe {reconciliation.opening_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td><strong>Total Payments</strong></td>
                    <td className="text-end">NLe {reconciliation.total_payments.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td><strong>Total Fuel Cost</strong></td>
                    <td className="text-end">NLe {reconciliation.total_fuel_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td><strong>Difference (Payments - Fuel Cost)</strong></td>
                    <td className="text-end">
                      <strong>NLe {reconciliation.variance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="col-md-6">
              <h5>Period</h5>
              <select
                className="form-control"
                value={filters.period}
                onChange={(e) => setFilters({ period: e.target.value })}
              >
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="current_month">Current Month</option>
                <option value="last_month">Last Month</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <div className="card">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Detailed Breakdown</h5>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {reconciliation.details.map(detail => (
                  <tr key={detail.id}>
                    <td>{new Date(detail.date).toLocaleDateString()}</td>
                    <td>{detail.reference}</td>
                    <td>{detail.description}</td>
                    <td>{detail.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td>
                      <span className={`badge ${
                        detail.type === 'Payment' ? 'bg-success' :
                        detail.type === 'Fuel Disbursement' ? 'bg-primary' : 'bg-secondary'
                      }`}>
                        {detail.type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}