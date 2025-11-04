// frontend/src/components/layout/Sidebar.js
import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();

  const getNavItems = () => {
    switch (user?.role) {
      case 'admin':
        return [
          { to: '/admin', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/admin/users', label: 'Users', icon: 'fas fa-users' },
          { to: '/admin/stations', label: 'Stations', icon: 'fas fa-building' },
          { to: '/admin/generators', label: 'Generators', icon: 'fas fa-gas-pump' },
          { to: '/admin/fuel-tanks', label: 'Fuel Tanks', icon: 'fas fa-gas-pump' },
          { to: '/admin/reports', label: 'Reports', icon: 'fas fa-chart-bar' }
        ];
      case 'fuel_manager':
        return [
          { to: '/fuel-manager', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/fuel-manager/requests', label: 'Fuel Requests', icon: 'fas fa-file-invoice' },
          { to: '/fuel-manager/daily-logs', label: 'Daily Logs', icon: 'fas fa-clipboard-list' },
          { to: '/fuel-manager/reports', label: 'Reports', icon: 'fas fa-chart-bar' }
        ];
      case 'storekeeper':
        return [
          { to: '/storekeeper', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/storekeeper/daily-logs', label: 'Daily Logs', icon: 'fas fa-clipboard-list' },
          { to: '/storekeeper/fuel-tanks', label: 'Fuel Tanks', icon: 'fas fa-gas-pump' },
          { to: '/storekeeper/reports', label: 'Reports', icon: 'fas fa-chart-bar' }
        ];
      case 'vehicle_coordinator':
        return [
          { to: '/vehicle-coordinator', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/vehicle-coordinator/chits', label: 'Vehicle Chits', icon: 'fas fa-car' },
          { to: '/vehicle-coordinator/drivers', label: 'Drivers', icon: 'fas fa-user' },
          { to: '/vehicle-coordinator/vehicles', label: 'Vehicles', icon: 'fas fa-car' }
        ];
      case 'driver':
        return [
          { to: '/driver', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/driver/chits', label: 'My Chits', icon: 'fas fa-car' },
          { to: '/driver/requests', label: 'Request Fuel', icon: 'fas fa-gas-pump' }
        ];
      case 'supplier':
        return [
          { to: '/supplier', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/supplier/requests', label: 'Fuel Requests', icon: 'fas fa-file-invoice' },
          { to: '/supplier/invoices', label: 'Invoices', icon: 'fas fa-file-invoice-dollar' },
          { to: '/supplier/performance', label: 'Performance', icon: 'fas fa-chart-line' }
        ];
      case 'finance':
        return [
          { to: '/finance', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/finance/payments', label: 'Payments', icon: 'fas fa-money-bill' },
          { to: '/finance/mini-statement', label: 'Mini Statement', icon: 'fas fa-file-invoice' },
          { to: '/finance/reports', label: 'Reports', icon: 'fas fa-chart-bar' }
        ];
      case 'generator_operator':
        return [
          { to: '/generator-operator', label: 'Dashboard', icon: 'fas fa-tachometer-alt' },
          { to: '/generator-operator/dispense', label: 'Dispense Fuel', icon: 'fas fa-gas-pump' },
          { to: '/generator-operator/logs', label: 'Generator Logs', icon: 'fas fa-clipboard-list' }
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="sidebar bg-light border-end" style={{ width: '250px', height: '100vh', position: 'fixed', top: '56px', zIndex: 100 }}>
      <div className="list-group list-group-flush">
        {navItems.map((item, index) => (
          <Link
            key={index}
            to={item.to}
            className={`list-group-item list-group-item-action ${
              location.pathname === item.to ? 'active' : ''
            }`}
          >
            <i className={`${item.icon} me-2`}></i>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}