USE crypto_market;

-- Add a Buyer
INSERT IGNORE INTO users (email, password_hash, role, status) VALUES 
('buyer@market.com', '$2b$10$j1v3koWXVRXtTJLW.UjeXuRmCO09X52XUFZWv8g5NGjjuDKYYNOWO', 'BUYER', 'ACTIVE');
SET @buyer_id = LAST_INSERT_ID();
INSERT IGNORE INTO buyer_profiles (user_id, shipping_address) VALUES (@buyer_id, '123 Crypto Lane');
INSERT IGNORE INTO carts (buyer_id) VALUES (@buyer_id);

-- Add a Seller
INSERT IGNORE INTO users (email, password_hash, role, status) VALUES 
('seller@market.com', '$2b$10$j1v3koWXVRXtTJLW.UjeXuRmCO09X52XUFZWv8g5NGjjuDKYYNOWO', 'SELLER', 'ACTIVE');
SET @seller_id = LAST_INSERT_ID();
-- Note: Provide a dummy wallet address for the seller, or user can update it later.
INSERT IGNORE INTO seller_profiles (user_id, store_name, wallet_address, is_approved) VALUES 
(@seller_id, 'Tech Gadgets Store', '0x1234567890123456789012345678901234567890', TRUE);

-- Add some products
INSERT IGNORE INTO products (seller_id, category_id, name, description, price, stock) VALUES 
(@seller_id, 1, 'Crypto Hardware Wallet', 'Secure your digital assets with our top-of-the-line hardware wallet. Supports Bitcoin, Ethereum, and over 1000 altcoins.', 0.05, 50),
(@seller_id, 1, 'Premium Noise-Cancelling Headphones', 'Immersive audio experience with industry-leading noise cancellation.', 0.08, 20),
(@seller_id, 4, 'Mastering Solidity eBook', 'Learn how to write secure and scalable smart contracts from scratch.', 0.01, 1000);
