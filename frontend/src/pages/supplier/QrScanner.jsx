// frontend/src/pages/supplier/QrScanner.js
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import QrReader from 'react-qr-reader';
import Button from '../../components/ui/Button';

export default function QrScanner() {
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const handleScan = (data) => {
    if (data) {
      try {
        const payload = JSON.parse(data);
        if (payload.type === 'egtc_vehicle_chit' || payload.type === 'egtc_fuel_request') {
          setResult(data);
          // Navigate to appropriate confirmation page
          if (payload.type === 'egtc_vehicle_chit') {
            navigate(`/supplier/confirm-chit/${payload.chit_id}`);
          } else {
            navigate(`/supplier/confirm-delivery/${payload.request_id}`);
          }
        } else {
          setError('Invalid QR code format');
        }
      } catch (e) {
        setError('QR code is not valid JSON');
      }
    }
  };

  const handleError = (err) => {
    setError('Camera error: ' + err.message);
    console.error(err);
  };

  return (
    <div className="container mt-4">
      <h4>Scan QR Code</h4>
      <p className="text-muted">Point your camera at the QR code on the fuel request or chit.</p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="card mb-4">
        <div className="card-body text-center">
          <QrReader
            delay={300}
            onError={handleError}
            onScan={handleScan}
            style={{ width: '100%' }}
            facingMode="environment"
          />
        </div>
      </div>

      <Button 
        variant="secondary" 
        onClick={() => navigate(-1)}
        className="w-100"
      >
        Cancel
      </Button>

      {result && (
        <div className="alert alert-success mt-3">
          <strong>Scanned Successfully!</strong>
          <pre className="mt-2">{JSON.stringify(JSON.parse(result), null, 2)}</pre>
        </div>
      )}
    </div>
  );
}