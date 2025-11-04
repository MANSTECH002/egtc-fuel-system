// frontend/src/pages/storekeeper/DailyLogForm.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function DailyLogForm() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [logs, setLogs] = useState({
    DFO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 },
    HFO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 },
    AGO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 }
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { makeRequest, isOnline, queueSize } = useOfflineQueue();

  // Fetch previous day's closing balance
  useEffect(() => {
    if (!date) return;

    const fetchPreviousBalance = async () => {
      try {
        const res = await axios.get(`/api/storekeeper/previous-balance?date=${date}`);
        setLogs(prev => ({
          ...prev,
          DFO: { ...prev.DFO, opening_balance: res.data.DFO || 0 },
          HFO: { ...prev.HFO, opening_balance: res.data.HFO || 0 },
          AGO: { ...prev.AGO, opening_balance: res.data.AGO || 0 }
        }));
      } catch (err) {
        console.error('Failed to fetch previous balance');
      }
    };
    fetchPreviousBalance();
  }, [date]);

  const handleInputChange = (fuelType, field, value) => {
    const numValue = parseFloat(value) || 0;
    setLogs(prev => ({
      ...prev,
      [fuelType]: { ...prev[fuelType], [field]: numValue }
    }));
  };

  const validate = () => {
    const newErrors = {};
    
    if (!date) newErrors.date = 'Date is required';

    // Validate each fuel type
    ['DFO', 'HFO', 'AGO'].forEach(fuelType => {
      const log = logs[fuelType];
      const totalIssue = log.issued_ops + log.issued_maint;
      const closing = log.opening_balance + log.received - totalIssue;

      if (closing < 0) {
        newErrors[`${fuelType}_adjustment`] = 'Negative closing balance requires adjustment reason';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/storekeeper/daily-logs',
        data: {
          date,
          logs: {
            DFO: {
              opening_balance: logs.DFO.opening_balance,
              received: logs.DFO.received,
              issued_ops: logs.DFO.issued_ops,
              issued_maint: logs.DFO.issued_maint
            },
            HFO: {
              opening_balance: logs.HFO.opening_balance,
              received: logs.HFO.received,
              issued_ops: logs.HFO.issued_ops,
              issued_maint: logs.HFO.issued_maint
            },
            AGO: {
              opening_balance: logs.AGO.opening_balance,
              received: logs.AGO.received,
              issued_ops: logs.AGO.issued_ops,
              issued_maint: logs.AGO.issued_maint
            }
          }
        }
      });
      
      if (response.data.queued) {
        alert('Daily log saved offline. Will sync when online.');
      } else {
        alert('Daily log submitted successfully!');
        // Reset form
        setLogs({
          DFO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 },
          HFO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 },
          AGO: { opening_balance: 0, received: 0, issued_ops: 0, issued_maint: 0 }
        });
      }
    } catch (err) {
      setErrors({ submit: err.response?.data?.error || 'Submission failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Daily Station Log</h4>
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
      
      {errors.submit && (
        <div className="alert alert-danger" role="alert">
          {errors.submit}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="date" className="form-label">Date</label>
          <input
            type="date"
            className={`form-control ${errors.date ? 'is-invalid' : ''}`}
            id="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          {errors.date && <div className="invalid-feedback">{errors.date}</div>}
        </div>

        {/* Diesel Section */}
        <div className="card mb-3">
          <div className="card-header bg-primary text-white">
            DIESEL (DFO)
          </div>
          <div className="card-body">
            <div className="row g-2">
              <div className="col-md-6">
                <label>Opening Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.opening_balance}
                  onChange={(e) => handleInputChange('DFO', 'opening_balance', e.target.value)}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Received (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.received}
                  onChange={(e) => handleInputChange('DFO', 'received', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Fuel Issued to Operations (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.issued_ops}
                  onChange={(e) => handleInputChange('DFO', 'issued_ops', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Issued to Maintenance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.issued_maint}
                  onChange={(e) => handleInputChange('DFO', 'issued_maint', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Total Daily Issue (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.issued_ops + logs.DFO.issued_maint}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Closing Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.DFO.opening_balance + logs.DFO.received - (logs.DFO.issued_ops + logs.DFO.issued_maint)}
                  readOnly
                />
              </div>
            </div>
            {errors.DFO_adjustment && (
              <div className="alert alert-warning mt-2">
                <strong>Adjustment Required:</strong> Closing balance is negative. Please provide reason.
              </div>
            )}
          </div>
        </div>

        {/* HFO Section */}
        <div className="card mb-3">
          <div className="card-header bg-success text-white">
            HFO (MFO)
          </div>
          <div className="card-body">
            <div className="row g-2">
              <div className="col-md-6">
                <label>Opening Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.opening_balance}
                  onChange={(e) => handleInputChange('HFO', 'opening_balance', e.target.value)}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Received (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.received}
                  onChange={(e) => handleInputChange('HFO', 'received', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Fuel Issued to Operations (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.issued_ops}
                  onChange={(e) => handleInputChange('HFO', 'issued_ops', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Issued to Maintenance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.issued_maint}
                  onChange={(e) => handleInputChange('HFO', 'issued_maint', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Total Daily Issue (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.issued_ops + logs.HFO.issued_maint}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Closing Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.HFO.opening_balance + logs.HFO.received - (logs.HFO.issued_ops + logs.HFO.issued_maint)}
                  readOnly
                />
              </div>
            </div>
            {errors.HFO_adjustment && (
              <div className="alert alert-warning mt-2">
                <strong>Adjustment Required:</strong> Closing balance is negative. Please provide reason.
              </div>
            )}
          </div>
        </div>

        {/* Petrol Section */}
        <div className="card mb-3">
          <div className="card-header bg-info text-white">
            PETROL (AGO)
          </div>
          <div className="card-body">
            <div className="row g-2">
              <div className="col-md-6">
                <label>Opening Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.opening_balance}
                  onChange={(e) => handleInputChange('AGO', 'opening_balance', e.target.value)}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Received (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.received}
                  onChange={(e) => handleInputChange('AGO', 'received', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Fuel Issued to Operations (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.issued_ops}
                  onChange={(e) => handleInputChange('AGO', 'issued_ops', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label>Fuel Issued to Maintenance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.issued_maint}
                  onChange={(e) => handleInputChange('AGO', 'issued_maint', e.target.value)}
                />
              </div>
            </div>
            <div className="row g-2 mt-2">
              <div className="col-md-6">
                <label>Total Daily Issue (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.issued_ops + logs.AGO.issued_maint}
                  readOnly
                />
              </div>
              <div className="col-md-6">
                <label>Closing Balance (L)</label>
                <input
                  type="number"
                  step="1"
                  className="form-control"
                  value={logs.AGO.opening_balance + logs.AGO.received - (logs.AGO.issued_ops + logs.AGO.issued_maint)}
                  readOnly
                />
              </div>
            </div>
            {errors.AGO_adjustment && (
              <div className="alert alert-warning mt-2">
                <strong>Adjustment Required:</strong> Closing balance is negative. Please provide reason.
              </div>
            )}
          </div>
        </div>

        {/* Photo Evidence */}
        <div className="mb-3">
          <label>Photo Evidence (Required if any closing balance is negative)</label>
          <input
            type="file"
            className="form-control"
            accept="image/*"
          />
          <small className="text-muted">Upload photo of tank, meter, or spill to justify adjustment</small>
        </div>

        <Button 
          type="submit" 
          variant="primary" 
          disabled={loading}
          className="w-100"
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Submitting...
            </>
          ) : 'Submit Daily Log'}
        </Button>
      </form>
    </div>
  );
}