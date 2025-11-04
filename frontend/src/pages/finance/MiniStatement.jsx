// frontend/src/pages/finance/MiniStatement.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';

export default function MiniStatement() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: 'all',
    date_from: '',
    date_to: ''
  });

  useEffect(() => {
    const fetchStatement = async () => {
      try {
        const res = await axios.get('/api/finance/mini-statement', {
          params: filters
        });
        setEntries(res.data);
      } catch (err) {
        console.error('Failed to fetch statement:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatement();
  }, [filters]);

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const calculateTotals = () => {
    const totals = {
      total_paid: 0,
      total_cost: 0,
      diesel_total: 0,
      hfo_total: 0,
      petrol_total: 0
    };

    entries.forEach(entry => {
      if (entry.payment) {
        totals.total_paid += entry.payment;
      }
      if (entry.amount < 0) { // Fuel cost
        totals.total_cost += Math.abs(entry.amount);
        if (entry.fuel_type === 'DFO') {
          totals.diesel_total += Math.abs(entry.amount);
        } else if (entry.fuel_type === 'HFO') {
          totals.hfo_total += Math.abs(entry.amount);
        } else if (entry.fuel_type === 'AGO') {
          totals.petrol_total += Math.abs(entry.amount);
        }
      }
    });

    return {
      ...totals,
      difference: totals.total_paid - totals.total_cost,
      final_position: entries.length > 0 ? entries[entries.length - 1].balance_after : 0
    };
  };

  const totals = calculateTotals();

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
        <h2>Mini Statement</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/finance/mini-statement/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Mini_Statement.xlsx');
            document.body.appendChild(link);
            link.click();
          }}
        >
          Export to Excel
        </Button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-header bg-secondary text-white">
          <h5 className="mb-0">Filters</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-4 mb-3">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="all">All Categories</option>
                <option value="vehicle">Vehicle Fuel</option>
                <option value="power_station">Power Station Fuel</option>
                <option value="out_station">Out Station Fuel</option>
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

      {/* Summary Cards */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Total Paid</h5>
              <h2>NLe {totals.total_paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Total Cost</h5>
              <h2>NLe {totals.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Difference</h5>
              <h2>NLe {totals.difference.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Final Position</h5>
              <h2>NLe {totals.final_position.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Date</th>
              <th>Reference</th>
              <th>Document No.</th>
              <th>Description</th>
              <th>Station</th>
              <th>Quantity</th>
              <th>Fuel Type</th>
              <th>Cost/Litre</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Position</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(entry => (
              <tr key={entry.id}>
                <td>{new Date(entry.date).toLocaleDateString()}</td>
                <td>{entry.reference}</td>
                <td>{entry.document_number}</td>
                <td>{entry.description}</td>
                <td>{entry.station_name}</td>
                <td>{entry.quantity?.toLocaleString() || '-'}</td>
                <td>{entry.fuel_type}</td>
                <td>{entry.cost_per_litre?.toFixed(2) || '-'}</td>
                <td>{entry.amount?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '-'}</td>
                <td>{entry.payment?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '-'}</td>
                <td>{entry.balance_after?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || '-'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="table-active">
            <tr>
              <td colSpan="8"><strong>Total</strong></td>
              <td><strong>NLe {totals.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
              <td><strong>NLe {totals.total_paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
              <td><strong>NLe {totals.final_position.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}