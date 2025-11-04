// frontend/src/pages/reports/VehicleEfficiency.js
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

export default function VehicleEfficiency() {
  const [data, setData] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    period: 'last_30_days',
    department: 'all'
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/reports/vehicle-efficiency', {
          params: filters
        });
        setData(res.data.vehicles);
        setAnomalies(res.data.anomalies);
        
        // Prepare chart data
        const labels = res.data.vehicles.slice(0, 10).map(v => v.plate_number);
        const kmPerLiter = res.data.vehicles.slice(0, 10).map(v => v.km_per_liter);
        
        setChartData({
          labels,
          datasets: [{
            label: 'KM per Liter',
             kmPerLiter,
            backgroundColor: 'rgba(75, 192, 192, 0.6)',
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
        <h2>Vehicle Efficiency Report</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/reports/vehicle-efficiency/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Vehicle_Efficiency.xlsx');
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
            <div className="col-md-6 mb-3">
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
            <div className="col-md-6 mb-3">
              <label className="form-label">Department</label>
              <select
                className="form-control"
                value={filters.department}
                onChange={(e) => setFilters({...filters, department: e.target.value})}
              >
                <option value="all">All Departments</option>
                <option value="HOD">HOD</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Anomalies Alert */}
      {anomalies.length > 0 && (
        <div className="alert alert-danger mb-4">
          <h5>⚠️ Efficiency Anomalies Detected ({anomalies.length})</h5>
          <ul>
            {anomalies.map(anomaly => (
              <li key={anomaly.plate_number}>
                <strong>{anomaly.plate_number}</strong>: {anomaly.km_per_liter.toFixed(2)} km/L (Expected: >2.0 km/L)
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Chart */}
      {chartData && (
        <div className="card mb-4">
          <div className="card-header bg-success text-white">
            <h5 className="mb-0">Top 10 Most Efficient Vehicles</h5>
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
                    text: 'KM per Liter by Vehicle',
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
              <h5 className="card-title">Total Vehicles</h5>
              <h2>{data.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Avg. Efficiency</h5>
              <h2>
                {data.length > 0 
                  ? (data.reduce((sum, d) => sum + d.km_per_liter, 0) / data.length).toFixed(2)
                  : 0
                } km/L
              </h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Anomalous Vehicles</h5>
              <h2>{anomalies.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Total Distance</h5>
              <h2>{data.reduce((sum, d) => sum + d.total_distance, 0).toLocaleString()} km</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Plate Number</th>
              <th>Driver</th>
              <th>Department</th>
              <th>Total Distance (km)</th>
              <th>Total Fuel (L)</th>
              <th>KM per Liter</th>
              <th>Trips</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map(vehicle => (
              <tr key={vehicle.plate_number}>
                <td>{vehicle.plate_number}</td>
                <td>{vehicle.driver_name}</td>
                <td>{vehicle.department}</td>
                <td>{vehicle.total_distance.toLocaleString()}</td>
                <td>{vehicle.total_fuel.toLocaleString()}</td>
                <td>{vehicle.km_per_liter.toFixed(2)}</td>
                <td>{vehicle.trips}</td>
                <td>
                  <span className={`badge ${
                    vehicle.km_per_liter < 2.0 ? 'bg-danger' :
                    vehicle.km_per_liter < 4.0 ? 'bg-warning' : 'bg-success'
                  }`}>
                    {vehicle.km_per_liter < 2.0 ? 'Poor' :
                     vehicle.km_per_liter < 4.0 ? 'Fair' : 'Good'}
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