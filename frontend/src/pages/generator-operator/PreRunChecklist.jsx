// frontend/src/pages/generator-operator/PreRunChecklist.js
import React, { useState } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function PreRunChecklist() {
  const [checks, setChecks] = useState({
    oil_level_ok: false,
    coolant_level_ok: false,
    fuel_level_ok: false,
    battery_ok: false,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { makeRequest, isOnline } = useOfflineQueue();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validate all checks are OK
    if (!checks.oil_level_ok || !checks.coolant_level_ok || !checks.fuel_level_ok || !checks.battery_ok) {
      setError('All checks must be marked as OK to proceed');
      setLoading(false);
      return;
    }

    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/generator-operator/pre-run-check',
        data: checks
      });

      if (response.data.queued) {
        alert('Checklist completed offline. Will sync when online.');
        window.location.href = '/generator-operator/dispense';
      } else {
        alert('Pre-run checklist completed successfully! You may now start the generator.');
        window.location.href = '/generator-operator/dispense';
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Checklist submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckChange = (field) => {
    setChecks(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Pre-Run Checklist</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      <div className="alert alert-info">
        <strong>Important:</strong> Complete all checks before starting the generator.
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="card mb-3">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">Generator Safety Checklist</h5>
          </div>
          <div className="card-body">
            <div className="form-check mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="oil_check"
                checked={checks.oil_level_ok}
                onChange={() => handleCheckChange('oil_level_ok')}
              />
              <label className="form-check-label" htmlFor="oil_check">
                Oil Level OK
              </label>
            </div>
            <div className="form-check mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="coolant_check"
                checked={checks.coolant_level_ok}
                onChange={() => handleCheckChange('coolant_level_ok')}
              />
              <label className="form-check-label" htmlFor="coolant_check">
                Coolant Level OK
              </label>
            </div>
            <div className="form-check mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="fuel_check"
                checked={checks.fuel_level_ok}
                onChange={() => handleCheckChange('fuel_level_ok')}
              />
              <label className="form-check-label" htmlFor="fuel_check">
                Fuel Level OK
              </label>
            </div>
            <div className="form-check mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="battery_check"
                checked={checks.battery_ok}
                onChange={() => handleCheckChange('battery_ok')}
              />
              <label className="form-check-label" htmlFor="battery_check">
                Battery OK
              </label>
            </div>
            <div className="mb-3">
              <label className="form-label">Notes (Optional)</label>
              <textarea
                className="form-control"
                rows="3"
                value={checks.notes}
                onChange={(e) => setChecks({...checks, notes: e.target.value})}
              ></textarea>
            </div>
          </div>
        </div>

        <Button 
          type="submit" 
          variant="success" 
          disabled={loading}
          className="w-100"
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Completing...
            </>
          ) : 'Complete Checklist'}
        </Button>
      </form>
    </div>
  );
}