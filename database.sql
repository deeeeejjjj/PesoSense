-- =============================================
-- PesoSense: Database Schema
-- =============================================

CREATE DATABASE IF NOT EXISTS pesosense_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pesosense_db;

-- =============================================
-- 1. USERS (Students)
-- =============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    student_id VARCHAR(20) UNIQUE,
    school VARCHAR(100),
    boarding_house VARCHAR(100),
    current_balance DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =============================================
-- 2. ALLOWANCES
-- =============================================
CREATE TABLE allowances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source VARCHAR(100) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    frequency ENUM('weekly','monthly','one-time') DEFAULT 'monthly',
    received_date DATE NOT NULL,
    expected_next_date DATE,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =============================================
-- 3. CATEGORIES
-- =============================================
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('need','want') DEFAULT 'need',
    description VARCHAR(255)
);

-- =============================================
-- 4. TRANSACTIONS
-- =============================================
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type ENUM('income','expense') NOT NULL,
    category_id INT,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    transaction_date DATE NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_date (user_id, transaction_date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- =============================================
-- 5. BUDGETS
-- =============================================
CREATE TABLE budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    budget_limit DECIMAL(10,2) NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    spent_amount DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_budget (user_id, category_id, month, year),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- =============================================
-- 6. ACCOUNT SUMMARY
-- =============================================
CREATE TABLE account_summary (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    month INT NOT NULL,
    year INT NOT NULL,
    opening_balance DECIMAL(10,2) DEFAULT 0.00,
    total_income DECIMAL(10,2) DEFAULT 0.00,
    total_expense DECIMAL(10,2) DEFAULT 0.00,
    UNIQUE KEY unique_summary (user_id, month, year),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =============================================
-- CLEAN SEED DATA
-- =============================================

-- Users
INSERT INTO users (username, email, full_name, student_id, school, boarding_house) VALUES
('jdoe', 'john.doe@email.com', 'John Doe', '2023001', 'UP Diliman', 'Kuya Ben Boarding House');

-- Categories (Clean)
INSERT INTO categories (name, type, description) VALUES
('Rent / Accommodation', 'need', 'Monthly room or bed space payment'),
('Utilities', 'need', 'Electricity, water, internet/Wi-Fi'),
('Food / Meals', 'need', 'Daily meals, snacks, cooking ingredients'),
('Transportation', 'need', 'Jeepney, tricycle, commute to school'),
('School Expenses', 'need', 'Supplies, projects, books, printing'),
('Personal & Hygiene', 'need', 'Soap, shampoo, toiletries, laundry detergent'),
('Laundry', 'need', 'Laundry shop or washing materials'),
('Load / Mobile Data', 'want', 'Prepaid load, data plan'),
('Miscellaneous', 'want', 'Repairs, contributions, emergency expenses'),
('Leisure / Allowance', 'want', 'Eating out, entertainment, social activities');

-- Allowances
INSERT INTO allowances (user_id, source, amount, frequency, received_date, expected_next_date, notes) VALUES
(1, 'Parents', 3500.00, 'weekly', DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), 'Weekly allowance'),
(1, 'Part-time Job', 4500.00, 'monthly', DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_ADD(CURDATE(), INTERVAL 23 DAY), 'Tutoring gig'),
(1, 'CHED Scholarship', 2000.00, 'monthly', DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 29 DAY), 'Monthly stipend');

-- Transactions (Your original data)
INSERT INTO transactions (user_id, type, category_id, description, amount, transaction_date, notes) VALUES
-- Income
(1, 'income', NULL, 'Weekly Allowance - Parents', 3500.00, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Week 3'),
(1, 'income', NULL, 'Monthly Salary - Tutoring', 4500.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'Math tutoring'),
(1, 'income', NULL, 'CHED Scholarship Stipend', 2000.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Monthly stipend'),
-- Expenses
(1, 'expense', 1, 'Monthly Rent - Bed Space', 2500.00, DATE_SUB(CURDATE(), INTERVAL 14 DAY), 'Paid for the month'),
(1, 'expense', 2, 'Electric Bill Share', 450.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Shared with 3 roommates'),
(1, 'expense', 2, 'Globe Prepaid WiFi', 299.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), '30-day unlimited'),
(1, 'expense', 3, 'Carinderia - Lunch & Dinner', 120.00, CURDATE(), 'Daily meals'),
(1, 'expense', 3, 'Jollijeep Merienda', 55.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Snacks'),
(1, 'expense', 3, 'Grocery - Instant Noodles & Rice', 380.00, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'Weekly groceries'),
(1, 'expense', 4, 'Jeepney Fare - School', 60.00, CURDATE(), 'Daily commute x2'),
(1, 'expense', 4, 'Tricycle - Late Night', 40.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Tricycle home'),
(1, 'expense', 5, 'Printing - Thesis Chapter', 85.00, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '17 pages'),
(1, 'expense', 5, 'Bond Paper & Pens', 75.00, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'School supplies'),
(1, 'expense', 5, 'Book Photocopy - Accounting', 150.00, DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'Shared cost'),
(1, 'expense', 6, 'Shampoo & Conditioner', 89.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'Head & Shoulders'),
(1, 'expense', 6, 'Toothpaste & Soap Pack', 55.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'Colgate + Safeguard'),
(1, 'expense', 7, 'Laundry Shop - 3kg', 120.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Every 2 weeks'),
(1, 'expense', 8, 'TNT Load - 50 pesos', 50.00, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Calls & texts'),
(1, 'expense', 8, 'GigaSurf 99 - SMART', 99.00, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '7-day data'),
(1, 'expense', 9, 'Broken Chair Fix Contribution', 30.00, DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'Shared repair'),
(1, 'expense', 10, 'Jollibee with Blockmates', 185.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Post-exam celebration'),
(1, 'expense', 10, 'Movie Ticket - SM Cinema', 190.00, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'Friday movie');

-- Budgets
INSERT INTO budgets (user_id, category_id, budget_limit, month, year, spent_amount) VALUES
(1, 1, 2500.00, MONTH(CURDATE()), YEAR(CURDATE()), 2500.00),
(1, 2, 800.00, MONTH(CURDATE()), YEAR(CURDATE()), 749.00),
(1, 3, 3000.00, MONTH(CURDATE()), YEAR(CURDATE()), 555.00),
(1, 4, 1200.00, MONTH(CURDATE()), YEAR(CURDATE()), 100.00),
(1, 5, 600.00, MONTH(CURDATE()), YEAR(CURDATE()), 310.00),
(1, 6, 400.00, MONTH(CURDATE()), YEAR(CURDATE()), 144.00),
(1, 7, 300.00, MONTH(CURDATE()), YEAR(CURDATE()), 120.00),
(1, 8, 300.00, MONTH(CURDATE()), YEAR(CURDATE()), 149.00),
(1, 9, 200.00, MONTH(CURDATE()), YEAR(CURDATE()), 30.00),
(1, 10, 500.00, MONTH(CURDATE()), YEAR(CURDATE()), 375.00);

-- Account Summary
INSERT INTO account_summary (user_id, month, year, opening_balance, total_income, total_expense) VALUES
(1, MONTH(CURDATE()), YEAR(CURDATE()), 0.00, 10000.00, 3367.00);

-- =============================================
-- USEFUL VIEWS
-- =============================================
CREATE VIEW current_month_summary AS
SELECT 
    u.id, u.full_name,
    COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END), 0) as total_income,
    COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END), 0) as total_expense,
    u.current_balance,
    (COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount ELSE 0 END), 0) 
    - COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount ELSE 0 END), 0)) as net_balance
FROM users u
LEFT JOIN transactions t ON u.id = t.user_id 
    AND MONTH(t.transaction_date) = MONTH(CURDATE())
    AND YEAR(t.transaction_date) = YEAR(CURDATE())
GROUP BY u.id;

-- Test the data
SELECT * FROM current_month_summary;