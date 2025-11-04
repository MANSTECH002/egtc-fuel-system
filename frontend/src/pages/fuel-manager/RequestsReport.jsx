// frontend/src/pages/fuel-manager/RequestsReport.js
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

export default function RequestsReport() {
  const [requests, setRequests] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    period: 'last_30_days',
    station_id: '',
    fuel_type_id: ''
  });

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/fuel-manager/requests', {
          params: filters
        });
        setRequests(res.data);
        
        // Prepare chart data
        const stationData = {};
        res.data.forEach(req => {
          const stationName = req.station_name || 'Unknown';
          if (!stationData[stationName]) {
            stationData[stationName] = { total: 0, approved: 0, pending: 0 };
          }
          stationData[stationName].total += req.qty_requested;
          if (req.status === 'approved') {
            stationData[stationName].approved += req.qty_requested;
          } else if (req.status === 'pending') {
            stationData[stationName].pending += req.qty_requested;
          }
        });

        const labels = Object.keys(stationData);
        const totalData = Object.values(stationData).map(d => d.total);
        const approvedData = Object.values(stationData).map(d => d.approved);
        const pendingData = Object.values(stationData).map(d => d.pending);

        setChartData({
          labels,
          datasets: [
            {
              label: 'Total Requested (L)',
               totalData,
              backgroundColor: 'rgba(54, 162, 235, 0.6)',
            },
            {
              label: 'Approved (L)',
               approvedData,
              backgroundColor: 'rgba(75, 192, 192, 0.6)',
            },
            {
              label: 'Pending (L)',
               pendingData,
              backgroundColor: 'rgba(255, 159, 64, 0.6)',
            }
          ]
        });
      } catch (err) {
        console.error('Failed to load report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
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
        <h2>Fuel Requests Report</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/fuel-manager/requests/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Fuel_Requests_Report.xlsx');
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
          <h5 className="mb-0">Report Filters</h5>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-4 mb-3">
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
                <option value="current_year">Current Year</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      {chartData && (
        <div className="card mb-4">
          <div className="card-header bg-info text-white">
            <h5 className="mb-0">Fuel Requests by Station</h5>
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
                    text: 'Fuel Quantity by Station',
                  },
                },
              }}
            />
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-primary">
            <div className="card-body text-center">
              <h5 className="card-title">Total Requests</h5>
              <h2>{requests.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Total Quantity</h5>
              <h2>{requests.reduce((sum, req) => sum + req.qty_requested, 0).toLocaleString()} L</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Approved</h5>
              <h2>{requests.filter(r => r.status === 'approved').length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Pending</h5>
              <h2>{requests.filter(r => r.status === 'pending').length}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Station</th>
              <th>Fuel Type</th>
              <th>Quantity</th>
              <th>Cost</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {requests.map(req => (
              <tr key={req.id}>
                <td>{req.ref_no}</td>
                <td>{req.station_name}</td>
                <td>{req.fuel_type}</td>
                <td>{req.qty_requested.toLocaleString()} L</td>
                <td>{(req.qty_requested * req.cost_per_litre).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>
                  <span className={`badge ${
                    req.status === 'pending' ? 'bg-warning' :
                    req.status === 'approved' ? 'bg-success' : 'bg-secondary'
                  }`}>
                    {req.status}
                  </span>
                </td>
                <td>{new Date(req.request_date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}