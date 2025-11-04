// frontend/src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/Dashboard';
import FuelManagerDashboard from './pages/fuel-manager/Dashboard';
import StorekeeperDashboard from './pages/storekeeper/Dashboard';
import VehicleCoordinatorDashboard from './pages/vehicle-coordinator/Dashboard';
import DriverDashboard from './pages/driver/Dashboard';
import SupplierDashboard from './pages/supplier/Dashboard';
import FinanceDashboard from './pages/finance/Dashboard';
import GeneratorOperatorDashboard from './pages/generator-operator/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Admin Routes */}
          <Route path="/admin/*" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          
          {/* Fuel Manager Routes */}
          <Route path="/fuel-manager/*" element={
            <ProtectedRoute allowedRoles={['fuel_manager']}>
              <FuelManagerDashboard />
            </ProtectedRoute>
          } />
          
          {/* Storekeeper Routes */}
          <Route path="/storekeeper/*" element={
            <ProtectedRoute allowedRoles={['storekeeper']}>
              <StorekeeperDashboard />
            </ProtectedRoute>
          } />
          
          {/* Vehicle Coordinator Routes */}
          <Route path="/vehicle-coordinator/*" element={
            <ProtectedRoute allowedRoles={['vehicle_coordinator']}>
              <VehicleCoordinatorDashboard />
            </ProtectedRoute>
          } />
          
          {/* Driver Routes */}
          <Route path="/driver/*" element={
            <ProtectedRoute allowedRoles={['driver']}>
              <DriverDashboard />
            </ProtectedRoute>
          } />
          
          {/* Supplier Routes */}
          <Route path="/supplier/*" element={
            <ProtectedRoute allowedRoles={['supplier']}>
              <SupplierDashboard />
            </ProtectedRoute>
          } />
          
          {/* Finance Routes */}
          <Route path="/finance/*" element={
            <ProtectedRoute allowedRoles={['finance']}>
              <FinanceDashboard />
            </ProtectedRoute>
          } />
          
          {/* Generator Operator Routes */}
          <Route path="/generator-operator/*" element={
            <ProtectedRoute allowedRoles={['generator_operator']}>
              <GeneratorOperatorDashboard />
            </ProtectedRoute>
          } />
          
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;