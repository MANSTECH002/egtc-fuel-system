// frontend/src/pages/finance/PaymentForm.js
import React, { useState } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function PaymentForm() {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    reference: '',
    document_number: '',
    description: '',
    amount: '',
    category: 'power_station',
    linked_request_ids: []
  });
  const [unpaidRequests, setUnpaidRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { makeRequest, isOnline } = useOfflineQueue();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await makeRequest({
        method: 'POST',
        url: '/api/finance/payments',
        data: {
          ...formData,
          amount: parseFloat(formData.amount),
          linked_request_ids: formData.linked_request_ids
        }
      });

      if (response.data.queued) {
        alert('Payment saved offline. Will sync when online.');
        window.history.back();
      } else {
        alert('Payment recorded successfully!');
        window.history.back();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Payment recording failed');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const toggleRequestLink = (requestId) => {
    const newLinked = [...formData.linked_request_ids];
    if (newLinked.includes(requestId)) {
      setFormData(prev => ({
        ...prev,
        linked_request_ids: newLinked.filter(id => id !== requestId)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        linked_request_ids: [...newLinked, requestId]
      }));
    }
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Record New Payment</h4>
        <div className={`badge ${isOnline ? 'bg-success' : 'bg-warning'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Payment Date *</label>
            <input
              type="date"
              className="form-control"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              required
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Reference *</label>
            <input
              type="text"
              className="form-control"
              name="reference"
              value={formData.reference}
              onChange={handleInputChange}
              placeholder="e.g., BTN-2025-001"
              required
            />
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 mb-3">
            <label className="form-label">Document Number</label>
            <input
              type="text"
              className="form-control"
              name="document_number"
              value={formData.document_number}
              onChange={handleInputChange}
              placeholder="e.g., INV-2025-001"
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Category *</label>
            <select
              className="form-control"
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              required
            >
              <option value="vehicle">Vehicle Fuel</option>
              <option value="power_station">Power Station Fuel</option>
              <option value="out_station">Out Station Fuel</option>
            </select>
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label">Description *</label>
          <textarea
            className="form-control"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows="3"
            required
          ></textarea>
        </div>

        <div className="mb-3">
          <label className="form-label">Amount (NLe) *</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            name="amount"
            value={formData.amount}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Link to Fuel Requests (Optional)</label>
          <div className="table-responsive">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Select</th>
                  <th>Reference</th>
                  <th>Station</th>
                  <th>Amount Due</th>
                </tr>
              </thead>
              <tbody>
                {unpaidRequests.map(req => (
                  <tr key={req.id}>
                    <td>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={formData.linked_request_ids.includes(req.id)}
                        onChange={() => toggleRequestLink(req.id)}
                      />
                    </td>
                    <td>{req.ref_no}</td>
                    <td>{req.station_name}</td>
                    <td>NLe {req.total_cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              Recording...
            </>
          ) : 'Record Payment'}
        </Button>
      </form>
    </div>
  );
}