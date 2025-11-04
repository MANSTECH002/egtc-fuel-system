// frontend/src/pages/reports/StockForecast.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import Button from '../../components/ui/Button';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function StockForecast() {
  const [forecasts, setForecasts] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/reports/stock-forecast');
        setForecasts(res.data);
        
        // Prepare chart data
        const labels = res.data.map(f => `${f.station_name} - ${f.fuel_type}`);
        const data = res.data.map(f => f.current_level);
        
        setChartData({
          labels,
          datasets: [{
            data,
            backgroundColor: [
              'rgba(255, 99, 132, 0.6)',
              'rgba(54, 162, 235, 0.6)',
              'rgba(255, 206, 86, 0.6)',
              'rgba(75, 192, 192, 0.6)',
              'rgba(153, 102, 255, 0.6)',
            ],
            borderWidth: 1,
          }]
        });
      } catch (err) {
        console.error('Failed to fetch forecast:', err);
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
        <h2>Stock Depletion Forecast</h2>
        <Button 
          variant="outline_primary"
          onClick={async () => {
            const res = await axios.get('/api/reports/stock-forecast/export', {
              responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EGTC_Stock_Forecast.xlsx');
            document.body.appendChild(link);
            link.click();
          }}
        >
          Export to Excel
        </Button>
      </div>

      {/* Chart */}
      {chartData && (
        <div className="card mb-4">
          <div className="card-header bg-info text-white">
            <h5 className="mb-0">Current Stock Levels</h5>
          </div>
          <div className="card-body">
            <Doughnut data={chartData} />
          </div>
        </div>
      )}

      {/* Forecast Cards */}
      <div className="row">
        {forecasts.map(forecast => {
          const daysRemaining = forecast.days_remaining;
          let statusClass = 'bg-success';
          let statusText = 'Good';
          
          if (daysRemaining < 1) {
            statusClass = 'bg-danger';
            statusText = 'CRITICAL';
          } else if (daysRemaining < 3) {
            statusClass = 'bg-warning';
            statusText = 'Low';
          }

          return (
            <div key={forecast.tank_id} className="col-md-4 mb-3">
              <div className={`card text-white ${statusClass}`}>
                <div className="card-body">
                  <h5 className="card-title">{forecast.station_name} - {forecast.fuel_type}</h5>
                  <p><strong>Current Level:</strong> {forecast.current_level.toLocaleString()} L</p>
                  <p><strong>Avg. Daily Usage:</strong> {forecast.avg_daily_usage.toFixed(2)} L</p>
                  <h3>
                    {daysRemaining < 0.1 ? 'CRITICAL' : 
                     daysRemaining < 1 ? 'TODAY' : 
                     `${Math.ceil(daysRemaining)} days`}
                  </h3>
                  <p className="mb-0">until depletion</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Table */}
      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Station</th>
              <th>Fuel Type</th>
              <th>Current Level (L)</th>
              <th>Avg. Daily Usage (L)</th>
              <th>Days Remaining</th>
              <th>Status</th>
              <th>Capacity (L)</th>
              <th>Utilization</th>
            </tr>
          </thead>
          <tbody>
            {forecasts.map(forecast => {
              const daysRemaining = forecast.days_remaining;
              const utilization = (forecast.current_level / forecast.capacity) * 100;
              let statusClass = 'bg-success';
              let statusText = 'Good';
              
              if (daysRemaining < 1) {
                statusClass = 'bg-danger';
                statusText = 'CRITICAL';
              } else if (daysRemaining < 3) {
                statusClass = 'bg-warning';
                statusText = 'Low';
              }

              return (
                <tr key={forecast.tank_id}>
                  <td>{forecast.station_name}</td>
                  <td>{forecast.fuel_type}</td>
                  <td>{forecast.current_level.toLocaleString()}</td>
                  <td>{forecast.avg_daily_usage.toFixed(2)}</td>
                  <td>{daysRemaining < 0.1 ? 'CRITICAL' : daysRemaining.toFixed(1)}</td>
                  <td>
                    <span className={`badge ${statusClass}`}>
                      {statusText}
                    </span>
                  </td>
                  <td>{forecast.capacity.toLocaleString()}</td>
                  <td>
                    <div className="d-flex align-items-center">
                      <div className="progress flex-grow-1 me-2" style={{ height: '10px' }}>
                        <div 
                          className={`progress-bar ${
                            utilization < 20 ? 'bg-danger' :
                            utilization < 50 ? 'bg-warning' : 'bg-success'
                          }`}
                          role="progressbar"
                          style={{ width: `${utilization}%` }}
                        ></div>
                      </div>
                      <span>{utilization.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}