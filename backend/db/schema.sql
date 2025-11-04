-- EGTC Fuel Management System - Complete Schema
-- MySQL 8.0+

-- 1. Core Users & Roles
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'fuel_manager', 'storekeeper', 'vehicle_coordinator', 'driver', 'finance', 'supplier', 'generator_operator') NOT NULL,
    station_id INT NULL, -- For storekeepers/generators
    supplier_company VARCHAR(100) NULL, -- For suppliers
    operator_license VARCHAR(50) NULL, -- For generator operators
    emergency_contact VARCHAR(100) NULL,
    certification_expiry DATE NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (station_id) REFERENCES power_stations(id)
);

-- 2. Power Stations & Generators
CREATE TABLE power_stations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    location VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE generators (
    id INT AUTO_INCREMENT PRIMARY KEY,
    generator_id VARCHAR(50) NOT NULL UNIQUE, -- e.g., "KTM-G1"
    powerhouse_id INT NOT NULL,
    serial_number VARCHAR(100),
    fuel_tank_size_l DECIMAL(10,2),
    meter_type ENUM('digital', 'analog') DEFAULT 'digital',
    installed_date DATE,
    total_running_hours DECIMAL(10,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (powerhouse_id) REFERENCES power_stations(id)
);

-- 3. Fuel Types & Tanks
CREATE TABLE fuel_types (
    id VARCHAR(10) PRIMARY KEY, -- 'DFO', 'HFO', 'AGO'
    name VARCHAR(50) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    ref_prefix VARCHAR(10) NOT NULL -- 'EDFO', 'EHFO', 'EPET'
);

INSERT INTO fuel_types VALUES
('DFO', 'Diesel (LFO)', 27.00, 'EDFO'),
('HFO', 'Heavy Fuel Oil (MFO)', 23.65, 'EHFO'),
('AGO', 'Petrol (AGO)', 25.00, 'EPET');

CREATE TABLE fuel_tanks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    station_id INT NOT NULL,
    fuel_type_id VARCHAR(10) NOT NULL,
    tank_name VARCHAR(50) NOT NULL,
    capacity_litres DECIMAL(12,2) NOT NULL,
    current_level_litres DECIMAL(12,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (station_id) REFERENCES power_stations(id),
    FOREIGN KEY (fuel_type_id) REFERENCES fuel_types(id)
);

-- 4. Power Station Requests
CREATE TABLE fuel_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ref_no VARCHAR(20) NOT NULL UNIQUE, -- e.g., 2025EDFO-001
    request_date DATE NOT NULL,
    station_id INT NULL, -- For power stations
    out_station_id INT NULL, -- For out-stations
    fuel_type_id VARCHAR(10) NOT NULL,
    qty_requested DECIMAL(12,2) NOT NULL CHECK (qty_requested > 0),
    qty_received DECIMAL(12,2) DEFAULT 0,
    cost_per_litre DECIMAL(10,2) NOT NULL,
    total_cost DECIMAL(14,2) GENERATED ALWAYS AS (qty_received * cost_per_litre) STORED,
    comments TEXT,
    status ENUM('pending', 'approved', 'in_transit', 'delivered', 'fulfilled') DEFAULT 'pending',
    supplier_id INT NULL, -- Assigned supplier
    delivered_at DATETIME NULL,
    fuel_quality_compliant BOOLEAN NULL,
    quality_notes TEXT NULL,
    quality_declaration_at DATETIME NULL,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (station_id) REFERENCES power_stations(id),
    FOREIGN KEY (out_station_id) REFERENCES out_stations(id),
    FOREIGN KEY (fuel_type_id) REFERENCES fuel_types(id),
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 5. Daily Station Logs
CREATE TABLE daily_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    station_id INT NOT NULL,
    fuel_type_id VARCHAR(10) NOT NULL,
    log_date DATE NOT NULL,
    opening_balance DECIMAL(12,2) NOT NULL,
    fuel_received DECIMAL(12,2) NOT NULL DEFAULT 0,
    fuel_issued_ops DECIMAL(12,2) NOT NULL DEFAULT 0,
    fuel_issued_maint DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_issued DECIMAL(12,2) GENERATED ALWAYS AS (fuel_issued_ops + fuel_issued_maint) STORED,
    closing_balance DECIMAL(12,2) GENERATED ALWAYS AS (opening_balance + fuel_received - fuel_issued_ops - fuel_issued_maint) STORED,
    submitted_by INT NOT NULL,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    gps_lat DECIMAL(10,7),
    gps_lng DECIMAL(10,7),
    ip_address VARCHAR(45),
    UNIQUE(station_id, fuel_type_id, log_date),
    FOREIGN KEY (station_id) REFERENCES power_stations(id),
    FOREIGN KEY (fuel_type_id) REFERENCES fuel_types(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id)
);

-- 6. Vehicles & Vehicle Chits
CREATE TABLE vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    plate_number VARCHAR(20) NOT NULL UNIQUE,
    description VARCHAR(100),
    monthly_allocation_l DECIMAL(10,2) DEFAULT 0,
    department VARCHAR(50)
);

CREATE TABLE driver_vehicle_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (driver_id) REFERENCES users(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    UNIQUE(driver_id, vehicle_id, is_active)
);

CREATE TABLE fuel_chits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chit_no VARCHAR(10) NOT NULL UNIQUE, -- e.g., 600123
    date DATE NOT NULL,
    vehicle_id INT NOT NULL,
    driver_name VARCHAR(100) NOT NULL,
    purpose VARCHAR(100),
    quantity DECIMAL(10,2) NOT NULL CHECK (quantity > 0),
    usage_location ENUM('Regular', 'Provincial', 'Others') NOT NULL,
    cost_per_litre DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(12,2) GENERATED ALWAYS AS (-1 * quantity * cost_per_litre) STORED,
    opening_km DECIMAL(10,2) NULL,
    closing_km DECIMAL(10,2) NULL,
    distance_covered DECIMAL(10,2) GENERATED ALWAYS AS (closing_km - opening_km) STORED,
    category ENUM('vehicle', 'power_station', 'out_station') DEFAULT 'vehicle',
    status ENUM('requested', 'approved', 'fulfilled', 'rejected', 'expired') DEFAULT 'requested',
    requested_by INT NOT NULL,
    approved_by INT NULL,
    approved_at DATETIME NULL,
    fulfilled_by_supplier INT NULL,
    fulfilled_at DATETIME NULL,
    vehicle_photo_url VARCHAR(255) NULL,
    delivered_quantity DECIMAL(10,2) NULL,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (requested_by) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id),
    FOREIGN KEY (fulfilled_by_supplier) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 7. Generator Operations
CREATE TABLE generator_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    generator_id INT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    meter_before DECIMAL(12,2) NOT NULL,
    meter_after DECIMAL(12,2) NOT NULL,
    kwh_generated DECIMAL(12,2) GENERATED ALWAYS AS (meter_after - meter_before) STORED,
    fuel_used DECIMAL(10,2) NOT NULL,
    operator_id INT NOT NULL,
    sfc DECIMAL(8,4) GENERATED ALWAYS AS (fuel_used / NULLIF(meter_after - meter_before, 0)) STORED,
    cost_per_kwh DECIMAL(10,4) GENERATED ALWAYS AS (sfc * (SELECT unit_price FROM fuel_types WHERE id = 'DFO')) STORED,
    FOREIGN KEY (generator_id) REFERENCES generators(id),
    FOREIGN KEY (operator_id) REFERENCES users(id),
    CHECK (meter_after > meter_before),
    CHECK (fuel_used > 0)
);

CREATE TABLE generator_dispenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    generator_id INT NOT NULL,
    tank_id INT NOT NULL,
    meter_before DECIMAL(12,2) NOT NULL,
    meter_after DECIMAL(12,2) NOT NULL,
    fuel_used DECIMAL(10,2) GENERATED ALWAYS AS (meter_before - meter_after) STORED,
    operator_id INT NOT NULL,
    dispense_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    gps_lat DECIMAL(10,7),
    gps_lng DECIMAL(10,7),
    photo_url VARCHAR(255) NULL,
    FOREIGN KEY (generator_id) REFERENCES generators(id),
    FOREIGN KEY (tank_id) REFERENCES fuel_tanks(id),
    FOREIGN KEY (operator_id) REFERENCES users(id)
);

-- 8. Financial Ledger
CREATE TABLE financial_ledger (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category ENUM('vehicle', 'power_station', 'out_station') NOT NULL,
    tx_type ENUM('opening_balance', 'payment', 'chit', 'request', 'adjustment') NOT NULL,
    date DATE NOT NULL,
    reference VARCHAR(50) NULL, -- e.g., '2025EDFO-001', 'BTN'
    document_number VARCHAR(50) NULL,
    description TEXT NULL,
    station_id INT NULL,
    fuel_type_id VARCHAR(10) NULL,
    quantity DECIMAL(12,2) DEFAULT 0,
    cost_per_litre DECIMAL(10,2) DEFAULT 0,
    amount DECIMAL(14,2) NOT NULL, -- Negative for disbursements
    payment DECIMAL(14,2) DEFAULT 0,
    balance_after DECIMAL(14,2) NOT NULL,
    status ENUM('Received', 'In progress', 'Pending') DEFAULT 'Received',
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (station_id) REFERENCES power_stations(id),
    FOREIGN KEY (fuel_type_id) REFERENCES fuel_types(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 9. Supplier Management
CREATE TABLE supplier_invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    invoice_number VARCHAR(50) NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount DECIMAL(14,2) NOT NULL,
    file_url VARCHAR(255) NOT NULL,
    status ENUM('submitted', 'pending_approval', 'approved', 'rejected') DEFAULT 'submitted',
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_by INT NULL,
    approved_at DATETIME NULL,
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE invoice_line_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_id INT NOT NULL,
    request_id INT NULL,
    chit_id INT NULL,
    delivered_quantity DECIMAL(12,2) NOT NULL,
    invoiced_quantity DECIMAL(12,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    variance_percent DECIMAL(5,2) GENERATED ALWAYS AS (
        ABS((invoiced_quantity - delivered_quantity) / NULLIF(delivered_quantity, 0)) * 100
    ) STORED,
    FOREIGN KEY (invoice_id) REFERENCES supplier_invoices(id),
    FOREIGN KEY (request_id) REFERENCES fuel_requests(id),
    FOREIGN KEY (chit_id) REFERENCES fuel_chits(id)
);

-- 10. Workforce Management
CREATE TABLE shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    operator_id INT NOT NULL,
    powerhouse_id INT NOT NULL,
    shift_date DATE NOT NULL,
    shift_type ENUM('morning', 'afternoon', 'night') NOT NULL,
    status ENUM('scheduled', 'completed', 'missed') DEFAULT 'scheduled',
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (operator_id) REFERENCES users(id),
    FOREIGN KEY (powerhouse_id) REFERENCES power_stations(id),
    FOREIGN KEY (created_by) REFERENCES users(id),
    UNIQUE(operator_id, shift_date)
);

CREATE TABLE pre_run_checks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shift_id INT NOT NULL,
    oil_level_ok BOOLEAN NOT NULL,
    coolant_level_ok BOOLEAN NOT NULL,
    fuel_level_ok BOOLEAN NOT NULL,
    battery_ok BOOLEAN NOT NULL,
    notes TEXT NULL,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shift_id) REFERENCES shifts(id)
);

-- 11. Alerts & Audit
CREATE TABLE system_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    alert_type VARCHAR(50) NOT NULL, -- 'low_stock', 'critical_stock', 'variance'
    tank_id INT NULL,
    message TEXT NOT NULL,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tank_id) REFERENCES fuel_tanks(id),
    FOREIGN KEY (acknowledged_by) REFERENCES users(id)
);

CREATE TABLE audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details JSON,
    ip_address VARCHAR(45),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 12. Performance Tracking
CREATE TABLE supplier_performance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_requests INT DEFAULT 0,
    on_time_deliveries INT DEFAULT 0,
    quantity_accuracy DECIMAL(5,2) DEFAULT 100.00,
    avg_delivery_time DECIMAL(4,2) DEFAULT 0.00,
    rating TINYINT DEFAULT 5,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES users(id)
);

CREATE TABLE operator_performance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    operator_id INT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_dispenses INT DEFAULT 0,
    total_hours DECIMAL(8,2) DEFAULT 0,
    avg_efficiency DECIMAL(5,2) DEFAULT 0,
    incidents_reported INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (operator_id) REFERENCES users(id)
);

-- 13. Pre-Delivery Notifications
CREATE TABLE pre_delivery_notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    request_id INT NOT NULL,
    planned_delivery_date DATETIME NOT NULL,
    message TEXT NULL,
    status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    FOREIGN KEY (request_id) REFERENCES fuel_requests(id)
);

-- 14. Stock Adjustments
CREATE TABLE stock_adjustments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tank_id INT NOT NULL,
    requested_by INT NOT NULL,
    approved_by INT NULL,
    reason TEXT NOT NULL,
    new_level DECIMAL(12,2) NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME NULL,
    FOREIGN KEY (tank_id) REFERENCES fuel_tanks(id),
    FOREIGN KEY (requested_by) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- 15. Import Jobs
CREATE TABLE import_jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    total_rows INT DEFAULT 0,
    processed_rows INT DEFAULT 0,
    error_log TEXT NULL,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Insert opening balances
INSERT INTO financial_ledger (category, tx_type, date, description, amount, payment, balance_after, status, created_by)
VALUES 
  ('vehicle', 'opening_balance', '2025-06-09', 'Opening Balance', 20000.00, 0, 20000.00, 'Received', 1),
  ('power_station', 'opening_balance', '2025-06-09', 'Opening Balance', 30000.00, 0, 30000.00, 'Received', 1),
  ('out_station', 'opening_balance', '2025-06-09', 'Opening Balance', 6732.00, 0, 6732.00, 'Received', 1);