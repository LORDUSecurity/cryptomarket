const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Get all active products
router.get('/', async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT p.*, s.store_name, c.name as category_name, pi.image_url
            FROM products p
            JOIN seller_profiles s ON p.seller_id = s.user_id
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = TRUE
            WHERE p.is_active = TRUE AND p.stock > 0
            ORDER BY p.created_at DESC
        `);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get a specific product
router.get('/:id', async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT p.*, s.store_name, s.wallet_address as seller_wallet, c.name as category_name, pi.image_url
            FROM products p
            JOIN seller_profiles s ON p.seller_id = s.user_id
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = TRUE
            WHERE p.id = ?
        `, [req.params.id]);

        if (products.length === 0) return res.status(404).json({ error: 'Product not found' });

        const [images] = await db.execute('SELECT image_url FROM product_images WHERE product_id = ?', [req.params.id]);
        products[0].images = images.map(img => img.image_url);

        res.json(products[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all categories
router.get('/meta/categories', async (req, res) => {
    try {
        const [categories] = await db.execute('SELECT * FROM categories');
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
