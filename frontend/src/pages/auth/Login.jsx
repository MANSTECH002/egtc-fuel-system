// frontend/src/pages/auth/Login.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Login.css';

export default function Login() {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(formData.username, formData.password);
    
    if (result.success) {
      // Redirect based on role
      switch (result.user.role) {
        case 'admin':
          navigate('/admin');
          break;
        case 'fuel_manager':
          navigate('/fuel-manager');
          break;
        case 'storekeeper':
          navigate('/storekeeper');
          break;
        case 'vehicle_coordinator':
          navigate('/vehicle-coordinator');
          break;
        case 'driver':
          navigate('/driver');
          break;
        case 'supplier':
          navigate('/supplier');
          break;
        case 'finance':
          navigate('/finance');
          break;
        case 'generator_operator':
          navigate('/generator-operator');
          break;
        default:
          setError('Unknown role');
      }
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="text-center mb-4">
          <img 
            src="/egtc-logo.png" 
            alt="EGTC Logo" 
            className="login-logo"
            style={{ width: '80px', height: '80px' }}
          />
          <h3 className="mt-3" style={{ color: '#2C3E50' }}>EGTC Fuel Management</h3>
          <p className="text-muted">Sign in to your account</p>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="username" className="form-label">Username</label>
            <input
              type="text"
              className="form-control"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              required
              autoComplete="username"
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              autoComplete="current-password"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary w-100"
            disabled={loading}
            style={{ 
              backgroundColor: '#3498DB', 
              borderColor: '#3498DB' 
            }}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                Signing in...
              </>
            ) : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-3">
          <small className="text-muted">
            © 2025 EGTC Fuel Management System
          </small>
        </div>
      </div>
    </div>
  );
}