const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');
const db = require('../config/db');

const router = express.Router();

// Get all sellers (pending and approved)
router.get('/sellers', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const [sellers] = await db.execute(`
            SELECT u.id, u.email, u.status, s.store_name, s.wallet_address, s.is_approved
            FROM users u
            JOIN seller_profiles s ON u.id = s.user_id
            WHERE u.role = 'SELLER'
        `);
        res.json(sellers);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Approve/Reject seller
router.post('/sellers/:id/approve', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const { isApproved } = req.body;
        await db.execute('UPDATE seller_profiles SET is_approved = ? WHERE user_id = ?', [isApproved, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all products for moderation
router.get('/products', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT p.*, s.store_name 
            FROM products p 
            JOIN seller_profiles s ON p.seller_id = s.user_id
        `);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Moderate product (active/inactive)
router.post('/products/:id/moderate', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const { isActive } = req.body;
        await db.execute('UPDATE products SET is_active = ? WHERE id = ?', [isActive, req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Update Contract config
router.post('/config/contract', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const { address, abiPath, chainId, name, version } = req.body;
        
        await db.execute('UPDATE contract_configs SET is_active = FALSE');
        
        await db.execute(
            'INSERT INTO contract_configs (name, version, address, chain_id, abi_path, is_active) VALUES (?, ?, ?, ?, ?, TRUE)',
            [name, version, address, chainId, abiPath]
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});
// Get all buyers
router.get('/buyers', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const [buyers] = await db.execute(`
            SELECT u.id, u.email, u.status, u.created_at, b.shipping_address
            FROM users u
            LEFT JOIN buyer_profiles b ON u.id = b.user_id
            WHERE u.role = 'BUYER'
        `);
        res.json(buyers);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get products by specific seller
router.get('/sellers/:id/products', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT p.*, s.store_name 
            FROM products p 
            JOIN seller_profiles s ON p.seller_id = s.user_id
            WHERE p.seller_id = ?
        `, [req.params.id]);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});
// Get admin profile (wallet)
router.get('/profile', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const [profiles] = await db.execute('SELECT * FROM admin_profiles WHERE user_id = ?', [req.user.id]);
        if (profiles.length === 0) {
            return res.json({ wallet_address: '' });
        }
        res.json(profiles[0]);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Update admin wallet
router.post('/wallet', authenticateToken, requireRole(['ADMIN']), async (req, res) => {
    try {
        const { walletAddress } = req.body;
        const [profiles] = await db.execute('SELECT * FROM admin_profiles WHERE user_id = ?', [req.user.id]);
        
        if (profiles.length > 0) {
            await db.execute('UPDATE admin_profiles SET wallet_address = ? WHERE user_id = ?', [walletAddress, req.user.id]);
        } else {
            await db.execute('INSERT INTO admin_profiles (user_id, wallet_address) VALUES (?, ?)', [req.user.id, walletAddress]);
        }
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
