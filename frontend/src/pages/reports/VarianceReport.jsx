// frontend/src/pages/reports/VarianceReport.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import Button from '../../components/ui/Button';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function VarianceReport() {
  const [data, setData] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    period: 'last_30_days',
    variance_threshold: '2',
    supplier_id: 'all'
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/reports/variance', {
          params: filters
        });
        setData(res.data);
        
        // Prepare chart data for top 10 variances
        const topVariances = res.data.slice(0, 10);
        const labels = topVariances.map(d => d.invoice_number);
        const variances = topVariances.map(d => d.variance_percent);
        
        setChartData({
          labels,
          datasets: [{
            label: 'Variance (%)',
             variances,
            backgroundColor: variances.map(v => v > 5 ? 'rgba(255, 99, 132, 0.6)' : 'rgba(54, 162, 235, 0.6)'),
          }]
        });
      } catch (err) {
        console.error('Failed to fetch report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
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

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Variance Report</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/reports/variance/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Variance_Report.xlsx');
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
            <div className="col-md-3 mb-3">
              <label className="form-label">Period</label>
              <select
                className="form-control"
                value={filters.period}
                onChange={(e) => setFilters({...filters, period: e.target.value})}
              >
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="current_month">Current Month</option>
                <option value="last_month">Last Month</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Min Variance (%)</label>
              <select
                className="form-control"
                value={filters.variance_threshold}
                onChange={(e) => setFilters({...filters, variance_threshold: e.target.value})}
              >
                <option value="0">All</option>
                <option value="2">2%</option>
                <option value="5">5%</option>
                <option value="10">10%</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Supplier</label>
              <select
                className="form-control"
                value={filters.supplier_id}
                onChange={(e) => setFilters({...filters, supplier_id: e.target.value})}
              >
                <option value="all">All Suppliers</option>
                {/* Populate from API */}
                <option value="1">Leon Oil SL</option>
                <option value="2">Other Supplier</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Type</label>
              <select
                className="form-control"
                value={filters.type || 'all'}
                onChange={(e) => setFilters({...filters, type: e.target.value})}
              >
                <option value="all">All Types</option>
                <option value="invoice">Invoice vs Delivered</option>
                <option value="payment">Payment vs Invoice</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Total Records</h5>
              <h2>{data.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-danger">
            <div className="card-body text-center">
              <h5 className="card-title">High Variance</h5>
              <h2>{data.filter(d => d.variance_percent > 5).length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Medium Variance</h5>
              <h2>{data.filter(d => d.variance_percent > 2 && d.variance_percent <= 5).length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Acceptable</h5>
              <h2>{data.filter(d => d.variance_percent <= 2).length}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      {chartData && (
        <div className="card mb-4">
          <div className="card-header bg-info text-white">
            <h5 className="mb-0">Top 10 Variance Items</h5>
          </div>
          <div className="card-body">
            <Bar
              data={chartData}
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    position: 'top',
                  },
                  title: {
                    display: true,
                    text: 'Variance Percentage by Invoice',
                  },
                },
              }}
            />
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Supplier</th>
              <th>Reference</th>
              <th>Delivered (L)</th>
              <th>Invoiced (L)</th>
              <th>Variance (L)</th>
              <th>Variance (%)</th>
              <th>Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map(item => (
              <tr key={item.id}>
                <td>{item.invoice_number}</td>
                <td>{item.supplier_company}</td>
                <td>{item.reference}</td>
                <td>{item.delivered_quantity.toLocaleString()}</td>
                <td>{item.invoiced_quantity.toLocaleString()}</td>
                <td>
                  <span className={item.variance_liters < 0 ? 'text-danger' : 'text-success'}>
                    {item.variance_liters.toLocaleString()}
                  </span>
                </td>
                <td>
                  <span className={`badge ${
                    item.variance_percent > 5 ? 'bg-danger' :
                    item.variance_percent > 2 ? 'bg-warning' : 'bg-success'
                  }`}>
                    {item.variance_percent.toFixed(2)}%
                  </span>
                </td>
                <td>{new Date(item.invoice_date).toLocaleDateString()}</td>
                <td>
                  <span className={`badge ${
                    item.variance_percent > 5 ? 'bg-danger' :
                    item.variance_percent > 2 ? 'bg-warning' : 'bg-success'
                  }`}>
                    {item.variance_percent > 5 ? 'High' :
                     item.variance_percent > 2 ? 'Medium' : 'Acceptable'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}