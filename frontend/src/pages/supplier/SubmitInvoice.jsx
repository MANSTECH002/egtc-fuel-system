// frontend/src/pages/supplier/SubmitInvoice.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Button from '../../components/ui/Button';
import useOfflineQueue from '../../hooks/useOfflineQueue';

export default function SubmitInvoice() {
  const [formData, setFormData] = useState({
    invoice_number: '',
    invoice_date: new Date().toISOString().split('T')[0],
    total_amount: '',
    invoice_file: null,
    line_items: []
  });
  const [uninvoicedRequests, setUninvoicedRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { makeRequest, isOnline } = useOfflineQueue();

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await axios.get('/api/supplier/uninvoiced-requests');
        setUninvoicedRequests(res.data);
        
        // Initialize line items with delivered quantities
        const lineItems = res.data.map(req => ({
          id: req.id,
          type: 'request', // or 'chit'
          reference: req.ref_no,
          delivered_quantity: req.qty_received || req.qty_requested,
          invoiced_quantity: req.qty_received || req.qty_requested,
          unit_price: req.cost_per_litre
        }));
        setFormData(prev => ({ ...prev, line_items: lineItems }));
      } catch (err) {
        setError('Failed to load requests: ' + (err.response?.data?.error || 'Network error'));
      }
    };
    fetchRequests();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('invoice_number', formData.invoice_number);
      payload.append('invoice_date', formData.invoice_date);
      payload.append('total_amount', parseFloat(formData.total_amount));
      payload.append('line_items', JSON.stringify(formData.line_items));
      if (formData.invoice_file) {
        payload.append('invoice_file', formData.invoice_file);
      }

      const response = await makeRequest({
        method: 'POST',
        url: '/api/supplier/submit-invoice',
        data: payload,
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.queued) {
        alert('Invoice saved offline. Will sync when online.');
        window.history.back();
      } else {
        alert('Invoice submitted successfully! Awaiting approval.');
        window.history.back();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.line_items];
    newItems[index][field] = parseFloat(value) || 0;
    setFormData(prev => ({ ...prev, line_items: newItems }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4>Submit Invoice</h4>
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
            <label className="form-label">Invoice Number *</label>
            <input
              type="text"
              className="form-control"
              name="invoice_number"
              value={formData.invoice_number}
              onChange={handleInputChange}
              required
            />
          </div>
          <div className="col-md-6 mb-3">
            <label className="form-label">Invoice Date *</label>
            <input
              type="date"
              className="form-control"
              name="invoice_date"
              value={formData.invoice_date}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label">Total Amount (NLe) *</label>
          <input
            type="number"
            step="0.01"
            className="form-control"
            name="total_amount"
            value={formData.total_amount}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label">Invoice File *</label>
          <input
            type="file"
            className="form-control"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setFormData({...formData, invoice_file: e.target.files[0]})}
            required
          />
          <small className="text-muted">Upload PDF or image of invoice</small>
        </div>

        <h5>Delivery Line Items</h5>
        <div className="table-responsive">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Delivered (L)</th>
                <th>Invoiced (L)</th>
                <th>Unit Price</th>
                <th>Amount</th>
                <th>Variance</th>
              </tr>
            </thead>
            <tbody>
              {formData.line_items.map((item, index) => {
                const amount = item.invoiced_quantity * item.unit_price;
                const variance = Math.abs(item.invoiced_quantity - item.delivered_quantity);
                const variancePercent = item.delivered_quantity > 0 
                  ? Math.abs((variance / item.delivered_quantity) * 100)
                  : 0;
                
                return (
                  <tr key={index}>
                    <td>{item.reference}</td>
                    <td>{item.delivered_quantity.toLocaleString()}</td>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control form-control-sm"
                        value={item.invoiced_quantity}
                        onChange={(e) => handleItemChange(index, 'invoiced_quantity', e.target.value)}
                        style={{ width: '100px' }}
                      />
                    </td>
                    <td>{item.unit_price.toFixed(2)}</td>
                    <td>{amount.toFixed(2)}</td>
                    <td>
                      {variancePercent > 2 && (
                        <span className="badge bg-warning">{variancePercent.toFixed(2)}%</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
          ) : 'Submit Invoice'}
        </Button>
      </form>
    </div>
  );
}