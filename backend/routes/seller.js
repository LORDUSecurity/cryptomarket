const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');
const db = require('../config/db');

const router = express.Router();

// Middleware to check if seller is approved
const requireApprovedSeller = async (req, res, next) => {
    try {
        const [profiles] = await db.execute('SELECT is_approved FROM seller_profiles WHERE user_id = ?', [req.user.id]);
        if (profiles.length === 0 || !profiles[0].is_approved) {
            return res.status(403).json({ error: 'Your seller account is pending approval.' });
        }
        next();
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};

// Get seller profile
router.get('/profile', authenticateToken, requireRole(['SELLER']), async (req, res) => {
    try {
        const [profiles] = await db.execute('SELECT * FROM seller_profiles WHERE user_id = ?', [req.user.id]);
        if (profiles.length === 0) return res.status(404).json({ error: 'Profile not found' });
        res.json(profiles[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Update wallet address
router.post('/wallet', authenticateToken, requireRole(['SELLER']), async (req, res) => {
    try {
        const { walletAddress } = req.body;
        await db.execute('UPDATE seller_profiles SET wallet_address = ? WHERE user_id = ?', [walletAddress, req.user.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get seller products
router.get('/products', authenticateToken, requireRole(['SELLER']), async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT p.*, pi.image_url 
            FROM products p 
            LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = TRUE 
            WHERE p.seller_id = ?
        `, [req.user.id]);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

const multer = require('multer');
const path = require('path');

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Create product
router.post('/products', authenticateToken, requireRole(['SELLER']), requireApprovedSeller, upload.array('images', 5), async (req, res) => {
    try {
        const { name, description, price, stock, categoryId } = req.body;
        
        // Ensure price is numeric
        if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });

        const [result] = await db.execute(
            'INSERT INTO products (seller_id, category_id, name, description, price, stock) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, categoryId || null, name, description, price, stock || 0]
        );
        
        // Save uploaded images
        if (req.files && req.files.length > 0) {
            for (let i = 0; i < req.files.length; i++) {
                const imageUrl = `http://localhost:5000/uploads/${req.files[i].filename}`;
                const isPrimary = i === 0;
                await db.execute('INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)', [result.insertId, imageUrl, isPrimary]);
            }
        }

        res.json({ success: true, productId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get seller orders
router.get('/orders', authenticateToken, requireRole(['SELLER']), async (req, res) => {
    try {
        const [orders] = await db.execute(`
            SELECT DISTINCT o.id, o.total_amount, o.status, o.created_at, u.email as buyer_email
            FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            JOIN users u ON o.buyer_id = u.id
            WHERE oi.seller_id = ?
            ORDER BY o.created_at DESC
        `, [req.user.id]);
        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update product
router.put('/products/:id', authenticateToken, requireRole(['SELLER']), requireApprovedSeller, upload.array('images', 5), async (req, res) => {
    try {
        const { name, description, price, stock, categoryId } = req.body;
        
        // Ensure product belongs to seller
        const [existing] = await db.execute('SELECT * FROM products WHERE id = ? AND seller_id = ?', [req.params.id, req.user.id]);
        if (existing.length === 0) return res.status(403).json({ error: 'Not authorized or product not found' });

        await db.execute(
            'UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, stock = ? WHERE id = ?',
            [categoryId || null, name, description, price, stock || 0, req.params.id]
        );
        
        // If new images provided, optionally replace old ones (for simplicity here, we append or replace based on logic. Let's replace.)
        if (req.files && req.files.length > 0) {
            await db.execute('DELETE FROM product_images WHERE product_id = ?', [req.params.id]);
            for (let i = 0; i < req.files.length; i++) {
                const imageUrl = `http://localhost:5000/uploads/${req.files[i].filename}`;
                const isPrimary = i === 0;
                await db.execute('INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)', [req.params.id, imageUrl, isPrimary]);
            }
        }

        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete product
router.delete('/products/:id', authenticateToken, requireRole(['SELLER']), async (req, res) => {
    try {
        const [existing] = await db.execute('SELECT * FROM products WHERE id = ? AND seller_id = ?', [req.params.id, req.user.id]);
        if (existing.length === 0) return res.status(403).json({ error: 'Not authorized or product not found' });

        await db.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
