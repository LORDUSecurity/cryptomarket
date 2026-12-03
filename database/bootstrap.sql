-- Drop database if exists and recreate
DROP DATABASE IF EXISTS crypto_market;
CREATE DATABASE crypto_market;
USE crypto_market;

-- Create dedicated app user
CREATE USER IF NOT EXISTS 'crypto_app_user'@'localhost' IDENTIFIED BY 'crypto_app_pass';
GRANT ALL PRIVILEGES ON crypto_market.* TO 'crypto_app_user'@'localhost';
FLUSH PRIVILEGES;

-- 1. Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'SELLER', 'BUYER') NOT NULL,
    status ENUM('ACTIVE', 'SUSPENDED') DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Seller Profiles Table
CREATE TABLE seller_profiles (
    user_id INT PRIMARY KEY,
    store_name VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(42),
    is_approved BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2.5 Admin Profiles Table
CREATE TABLE admin_profiles (
    user_id INT PRIMARY KEY,
    wallet_address VARCHAR(42),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Buyer Profiles Table
CREATE TABLE buyer_profiles (
    user_id INT PRIMARY KEY,
    shipping_address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Categories Table
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE
);

-- 5. Products Table
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    category_id INT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(18, 8) NOT NULL, -- Storing price in ETH/crypto
    stock INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- 6. Product Images Table
CREATE TABLE product_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    image_url VARCHAR(512) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 7. Carts Table
CREATE TABLE carts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id INT NOT NULL UNIQUE,
    FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Cart Items Table
CREATE TABLE cart_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cart_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT DEFAULT 1,
    FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 9. Orders Table
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id INT NOT NULL,
    total_amount DECIMAL(18, 8) NOT NULL,
    status ENUM('PENDING_PAYMENT', 'PAID', 'SHIPPED', 'COMPLETED') DEFAULT 'PENDING_PAYMENT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 10. Order Items Table
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    seller_id INT NOT NULL,
    quantity INT NOT NULL,
    price_at_time DECIMAL(18, 8) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (seller_id) REFERENCES users(id)
);

-- 11. Payments Table
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    tx_hash VARCHAR(66) NOT NULL UNIQUE,
    amount DECIMAL(18, 8) NOT NULL,
    status ENUM('VERIFIED', 'FAILED') DEFAULT 'VERIFIED',
    verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- 12. Contract Configs Table
CREATE TABLE contract_configs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    version VARCHAR(50) NOT NULL,
    address VARCHAR(42) NOT NULL,
    chain_id INT NOT NULL,
    abi_path VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed Initial Data
INSERT INTO users (email, password_hash, role, status) VALUES 
('admin@market.com', '$2b$10$j1v3koWXVRXtTJLW.UjeXuRmCO09X52XUFZWv8g5NGjjuDKYYNOWO', 'ADMIN', 'ACTIVE'); -- Password is 'password'

INSERT INTO admin_profiles (user_id, wallet_address) VALUES (1, '0x0000000000000000000000000000000000000000');

INSERT INTO categories (name) VALUES ('Electronics'), ('Clothing'), ('Books'), ('Digital Goods');

INSERT INTO contract_configs (name, version, address, chain_id, abi_path, is_active)
VALUES ('CryptoMarketPayment', '1.0.0', 'TO_BE_FILLED_AFTER_DEPLOYMENT', 1337, 'CryptoMarketPayment.json', TRUE);
