const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');
const db = require('../config/db');

const router = express.Router();

// --- CART ENDPOINTS ---

// Get cart
router.get('/cart', authenticateToken, requireRole(['BUYER']), async (req, res) => {
    try {
        const [carts] = await db.execute('SELECT id FROM carts WHERE buyer_id = ?', [req.user.id]);
        if (carts.length === 0) return res.json([]);

        const cartId = carts[0].id;
        const [items] = await db.execute(`
            SELECT ci.id as cart_item_id, ci.quantity, p.*, s.store_name, s.wallet_address as seller_wallet
            FROM cart_items ci
            JOIN products p ON ci.product_id = p.id
            JOIN seller_profiles s ON p.seller_id = s.user_id
            WHERE ci.cart_id = ?
        `, [cartId]);

        res.json(items);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Add to cart
router.post('/cart', authenticateToken, requireRole(['BUYER']), async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        const [carts] = await db.execute('SELECT id FROM carts WHERE buyer_id = ?', [req.user.id]);
        if (carts.length === 0) return res.status(404).json({ error: 'Cart not found' });
        const cartId = carts[0].id;

        // Check if product exists in cart
        const [existing] = await db.execute('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
        
        if (existing.length > 0) {
            await db.execute('UPDATE cart_items SET quantity = quantity + ? WHERE id = ?', [quantity || 1, existing[0].id]);
        } else {
            await db.execute('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)', [cartId, productId, quantity || 1]);
        }

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Clear cart
router.delete('/cart', authenticateToken, requireRole(['BUYER']), async (req, res) => {
    try {
        const [carts] = await db.execute('SELECT id FROM carts WHERE buyer_id = ?', [req.user.id]);
        if (carts.length > 0) {
            await db.execute('DELETE FROM cart_items WHERE cart_id = ?', [carts[0].id]);
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- ORDER ENDPOINTS ---

// Place Order (Checkout)
router.post('/checkout', authenticateToken, requireRole(['BUYER']), async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
        const [carts] = await connection.execute('SELECT id FROM carts WHERE buyer_id = ?', [req.user.id]);
        if (carts.length === 0) throw new Error('Cart not found');
        const cartId = carts[0].id;

        const [items] = await connection.execute(`
            SELECT ci.quantity, p.id as product_id, p.price, p.seller_id, p.stock
            FROM cart_items ci
            JOIN products p ON ci.product_id = p.id
            WHERE ci.cart_id = ?
        `, [cartId]);

        if (items.length === 0) throw new Error('Cart is empty');

        // Only handle single-seller MVP for simplicity in smart contract, or multi-item?
        // Since the smart contract takes a single seller address, let's group by seller and create one order per seller
        // For MVP, we will create one order per seller
        
        const ordersBySeller = {};
        for (let item of items) {
            if (item.stock < item.quantity) throw new Error(`Insufficient stock for product ${item.product_id}`);
            if (!ordersBySeller[item.seller_id]) {
                ordersBySeller[item.seller_id] = { total: 0, items: [] };
            }
            ordersBySeller[item.seller_id].total += Number(item.price) * item.quantity;
            ordersBySeller[item.seller_id].items.push(item);
        }

        const createdOrders = [];

        // Get admin wallet
        const [adminProfile] = await connection.execute('SELECT wallet_address FROM admin_profiles LIMIT 1');
        const adminWallet = adminProfile.length > 0 ? adminProfile[0].wallet_address : null;

        for (let sellerId in ordersBySeller) {
            const sellerOrder = ordersBySeller[sellerId];
            const [orderResult] = await connection.execute(
                'INSERT INTO orders (buyer_id, total_amount, status) VALUES (?, ?, "PENDING_PAYMENT")',
                [req.user.id, sellerOrder.total]
            );
            
            const orderId = orderResult.insertId;

            for (let item of sellerOrder.items) {
                await connection.execute(
                    'INSERT INTO order_items (order_id, product_id, seller_id, quantity, price_at_time) VALUES (?, ?, ?, ?, ?)',
                    [orderId, item.product_id, item.seller_id, item.quantity, item.price]
                );
                
                // Reduce stock
                await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id]);
            }

            // Get seller wallet
            const [sellerProfile] = await connection.execute('SELECT wallet_address FROM seller_profiles WHERE user_id = ?', [sellerId]);

            createdOrders.push({
                orderId,
                totalAmount: sellerOrder.total,
                sellerWallet: sellerProfile.length > 0 ? sellerProfile[0].wallet_address : null,
                adminWallet: adminWallet
            });
        }

        // Clear cart
        await connection.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

        await connection.commit();
        res.json({ success: true, orders: createdOrders });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(400).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// Get buyer orders
router.get('/', authenticateToken, requireRole(['BUYER']), async (req, res) => {
    try {
        const [orders] = await db.execute(`
            SELECT id, total_amount, status, created_at 
            FROM orders 
            WHERE buyer_id = ? 
            ORDER BY created_at DESC
        `, [req.user.id]);
        
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get order details
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.execute('SELECT * FROM orders WHERE id = ?', [req.params.id]);
        if (orders.length === 0) return res.status(404).json({ error: 'Order not found' });
        
        const order = orders[0];
        
        // Check access
        if (req.user.role === 'BUYER' && order.buyer_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });

        const [items] = await db.execute(`
            SELECT oi.*, p.name as product_name
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        `, [order.id]);

        res.json({ ...order, items });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
