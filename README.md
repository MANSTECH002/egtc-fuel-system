# EGTC Fuel Management System

A secure, auditable, and mobile-first fuel management platform for the Electricity Generation and Transmission Company (EGTC) of Sierra Leone.

## ✨ Features
- **Generator & Powerhouse Management**: Track runs, efficiency, maintenance
- **Fuel Stock & Inventory**: Multi-tank monitoring with low-stock alerts
- **Vehicle Fueling**: Driver requests → Supplier fulfillment
- **Supplier Collaboration**: Invoice submission, performance tracking
- **Workforce Management**: Shift scheduling, pre-run checks, attendance
- **Financial Reconciliation**: Real-time position tracking, variance detection
- **Audit Ready**: Immutable logs, GPS/photo verification, one-click audit packs

## 🛠️ Technology Stack
- **Frontend**: React.js (PWA, offline support)
- **Backend**: Node.js + Express
- **Database**: MySQL 8.0
- **Deployment**: Docker Compose + NGINX

## 🔐 Security
- Role-based access control (Admin, Fuel Manager, Storekeeper, etc.)
- JWT authentication with session management
- HTTPS with Let's Encrypt SSL
- Secure file storage (outside web root)
- Daily encrypted backups

## 🚀 Deployment
1. Clone this repository
2. Create `.env` from `.env.example`
3. Run `docker-compose up -d --build`
4. Create admin user: `docker-compose exec backend node scripts/create-admin.js`

## 📄 Documentation
- `/docs/system-admin-manual.pdf`
- `/docs/user-guides/` (role-specific guides)

---

© 2025 Electricity Generation and Transmission Company (EGTC), Sierra Leone