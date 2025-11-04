// frontend/src/components/layout/MobileNav.js
import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';

export default function MobileNav() {
  const { user } = useAuth();
  const location = useLocation();

  const getNavItems = () => {
    switch (user?.role) {
      case 'admin':
        return [
          { to: '/admin', icon: 'fas fa-tachometer-alt', label: 'Home' },
          { to: '/admin/users', icon: 'fas fa-users', label: 'Users' },
          { to: '/admin/stations', icon: 'fas fa-building', label: 'Stations' },
          { to: '/admin/reports', icon: 'fas fa-chart-bar', label: 'Reports' }
        ];
      case 'fuel_manager':
        return [
          { to: '/fuel-manager', icon: 'fas fa-tachometer-alt', label: 'Home' },
          { to: '/fuel-manager/requests', icon: 'fas fa-file-invoice', label: 'Requests' },
          { to: '/fuel-manager/logs', icon: 'fas fa-clipboard-list', label: 'Logs' },
          { to: '/fuel-manager/reports', icon: 'fas fa-chart-bar', label: 'Reports' }
        ];
      case 'storekeeper':
        return [
          { to: '/storekeeper', icon: 'fas fa-tachometer-alt', label: 'Home' },
          { to: '/storekeeper/logs', icon: 'fas fa-clipboard-list', label: 'Logs' },
          { to: '/storekeeper/tanks', icon: 'fas fa-gas-pump', label: 'Tanks' },
          { to: '/storekeeper/reports', icon: 'fas fa-chart-bar', label: 'Reports' }
        ];
      case 'driver':
        return [
          { to: '/driver', icon: 'fas fa-tachometer-alt', label: 'Home' },
          { to: '/driver/chits', icon: 'fas fa-car', label: 'Chits' },
          { to: '/driver/requests', icon: 'fas fa-gas-pump', label: 'Request' },
          { to: '/driver/history', icon: 'fas fa-history', label: 'History' }
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  if (navItems.length === 0) return null;

  return (
    <nav className="mobile-nav">
      <div className="container-fluid">
        <div className="row g-0">
          {navItems.map((item, index) => (
            <div key={index} className="col">
              <Link
                to={item.to}
                className={`nav-link text-center ${
                  location.pathname === item.to ? 'active' : ''
                }`}
              >
                <div>
                  <i className={item.icon} style={{ fontSize: '1.2rem' }}></i>
                  <div className="small mt-1">{item.label}</div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}