// frontend/src/pages/reports/GeneratorConsumption.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import Button from '../../components/ui/Button';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

export default function GeneratorConsumption() {
  const [data, setData] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    powerhouse: 'all',
    period: 'last_30_days',
    fuel_type: 'all'
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/reports/generator-consumption', {
          params: filters
        });
        setData(res.data);
        
        // Prepare chart data
        const labels = res.data.map(d => d.generator_id);
        const fuelUsed = res.data.map(d => d.total_fuel_used);
        const efficiency = res.data.map(d => d.avg_liters_per_hour);
        
        setChartData({
          labels,
          datasets: [
            {
              label: 'Fuel Used (L)',
               fuelUsed,
              backgroundColor: 'rgba(54, 162, 235, 0.6)',
              yAxisID: 'y'
            },
            {
              label: 'Efficiency (L/hour)',
               efficiency,
              borderColor: 'rgba(255, 99, 132, 1)',
              type: 'line',
              yAxisID: 'y1'
            }
          ]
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
        <h2>Generator Consumption Report</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/reports/generator-consumption/export', {
              params: filters,
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Generator_Consumption.xlsx');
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
              <label className="form-label">Powerhouse</label>
              <select
                className="form-control"
                value={filters.powerhouse}
                onChange={(e) => setFilters({...filters, powerhouse: e.target.value})}
              >
                <option value="all">All Powerhouses</option>
                <option value="1">Kingtom</option>
                <option value="2">Bo</option>
                <option value="3">Lungi</option>
              </select>
            </div>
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
              <label className="form-label">Fuel Type</label>
              <select
                className="form-control"
                value={filters.fuel_type}
                onChange={(e) => setFilters({...filters, fuel_type: e.target.value})}
              >
                <option value="all">All Fuel Types</option>
                <option value="DFO">Diesel</option>
                <option value="HFO">HFO</option>
                <option value="AGO">Petrol</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Sort By</label>
              <select
                className="form-control"
                value={filters.sort_by || 'fuel_used'}
                onChange={(e) => setFilters({...filters, sort_by: e.target.value})}
              >
                <option value="fuel_used">Fuel Used</option>
                <option value="efficiency">Efficiency</option>
                <option value="hours">Running Hours</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      {chartData && (
        <div className="card mb-4">
          <div className="card-header bg-info text-white">
            <h5 className="mb-0">Fuel Consumption & Efficiency Chart</h5>
          </div>
          <div className="card-body">
            <Bar
              data={chartData}
              options={{
                responsive: true,
                interaction: { mode: 'index', intersect: false },
                scales: {
                  y: { type: 'linear', display: true, position: 'left' },
                  y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false } }
                }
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
              <h5 className="card-title">Total Generators</h5>
              <h2>{data.length}</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-success">
            <div className="card-body text-center">
              <h5 className="card-title">Total Fuel Used</h5>
              <h2>{data.reduce((sum, d) => sum + d.total_fuel_used, 0).toLocaleString()} L</h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-info">
            <div className="card-body text-center">
              <h5 className="card-title">Avg. Efficiency</h5>
              <h2>
                {data.length > 0 
                  ? (data.reduce((sum, d) => sum + d.avg_liters_per_hour, 0) / data.length).toFixed(2)
                  : 0
                } L/hour
              </h2>
            </div>
          </div>
        </div>
        <div className="col-md-3 mb-3">
          <div className="card text-white bg-warning">
            <div className="card-body text-center">
              <h5 className="card-title">Total Running Hours</h5>
              <h2>{data.reduce((sum, d) => sum + d.total_running_hours, 0).toFixed(2)} H</h2>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Generator ID</th>
              <th>Powerhouse</th>
              <th>Total Fuel Used (L)</th>
              <th>Total Running Hours</th>
              <th>Avg. Efficiency (L/hour)</th>
              <th>Cost (NLe)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr key={row.id}>
                <td>{row.generator_id}</td>
                <td>{row.powerhouse_name}</td>
                <td>{row.total_fuel_used.toLocaleString()}</td>
                <td>{row.total_running_hours.toFixed(2)}</td>
                <td>{row.avg_liters_per_hour.toFixed(2)}</td>
                <td>{row.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                <td>
                  <Button 
                    variant="outline_primary" 
                    size="sm"
                    onClick={() => window.open(`/api/reports/generator/${row.id}/details`, '_blank')}
                  >
                    Details
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="table-active">
              <td colSpan="2"><strong>Total</strong></td>
              <td><strong>{data.reduce((sum, d) => sum + d.total_fuel_used, 0).toLocaleString()} L</strong></td>
              <td><strong>{data.reduce((sum, d) => sum + d.total_running_hours, 0).toFixed(2)} H</strong></td>
              <td><strong>{data.length > 0 ? (data.reduce((sum, d) => sum + d.avg_liters_per_hour, 0) / data.length).toFixed(2) : 0} L/hour</strong></td>
              <td><strong>{data.reduce((sum, d) => sum + d.total_cost, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}