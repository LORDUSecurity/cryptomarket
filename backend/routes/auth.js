const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const router = express.Router();

router.post('/register', async (req, res) => {
    try {
        const { email, password, role, storeName } = req.body;
        
        if (!['SELLER', 'BUYER'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email already in use' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const [result] = await connection.execute(
                'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
                [email, hashedPassword, role]
            );
            
            const userId = result.insertId;

            if (role === 'SELLER') {
                if (!storeName) throw new Error('Store name required for seller');
                await connection.execute(
                    'INSERT INTO seller_profiles (user_id, store_name, is_approved) VALUES (?, ?, ?)',
                    [userId, storeName, false] // Requires admin approval
                );
            } else if (role === 'BUYER') {
                await connection.execute(
                    'INSERT INTO buyer_profiles (user_id) VALUES (?)',
                    [userId]
                );
                // Create an empty cart for buyer
                await connection.execute(
                    'INSERT INTO carts (buyer_id) VALUES (?)',
                    [userId]
                );
            }

            await connection.commit();
            res.status(201).json({ message: 'Registration successful', userId });
        } catch (error) {
            await connection.rollback();
            res.status(400).json({ error: error.message });
        } finally {
            connection.release();
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const [users] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = users[0];

        if (user.status === 'SUSPENDED') return res.status(403).json({ error: 'Account suspended' });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

        // Add additional profile info based on role
        let isApproved = false;
        let storeName = null;
        if (user.role === 'SELLER') {
            const [profiles] = await db.execute('SELECT is_approved, store_name FROM seller_profiles WHERE user_id = ?', [user.id]);
            if (profiles.length > 0) {
                isApproved = !!profiles[0].is_approved;
                storeName = profiles[0].store_name;
            }
        }

        const token = jwt.sign(
            { id: user.id, role: user.role, email: user.email, isApproved },
            process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_prod',
            { expiresIn: '1d' }
        );

        res.json({ token, user: { id: user.id, email: user.email, role: user.role, isApproved, storeName } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
