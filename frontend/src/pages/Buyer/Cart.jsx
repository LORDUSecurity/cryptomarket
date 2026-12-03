import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { CartContext } from '../../context/CartContext';
import { Trash2 } from 'lucide-react';

const Cart = () => {
  const { cart, clearCart } = useContext(CartContext);
  const navigate = useNavigate();

  const total = cart.reduce((acc, item) => acc + (Number(item.price) * item.quantity), 0);

  const handleCheckout = async () => {
    try {
      const res = await axios.post('http://localhost:5000/api/orders/checkout');
      if (res.data.success) {
        navigate('/checkout', { state: { orders: res.data.orders } });
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Checkout failed');
    }
  };

  return (
    <div style={{maxWidth: '800px', margin: '0 auto'}}>
      <h2 className="mb-4">Shopping Cart</h2>
      
      {cart.length === 0 ? (
        <div className="card text-center">
          <p>Your cart is empty.</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/catalog')}>Browse Products</button>
        </div>
      ) : (
        <div className="card">
          <div className="mb-4">
            {cart.map(item => (
              <div key={item.cart_item_id} className="cart-item">
                <div className="cart-item-info">
                  <div style={{width: '60px', height: '60px', background: 'rgba(0,0,0,0.2)', borderRadius: '4px'}}></div>
                  <div>
                    <div style={{fontWeight: 600}}>{item.name}</div>
                    <div className="text-muted" style={{fontSize: '0.9rem'}}>Qty: {item.quantity} | {Number(item.price).toFixed(4)} ETH</div>
                  </div>
                </div>
                <div style={{fontWeight: 700}}>{(Number(item.price) * item.quantity).toFixed(4)} ETH</div>
              </div>
            ))}
          </div>
          
          <div className="flex justify-between items-center mt-4 pt-4" style={{borderTop: '1px solid var(--border-color)'}}>
            <button className="btn btn-secondary flex items-center gap-2" onClick={clearCart}>
              <Trash2 size={16} /> Clear Cart
            </button>
            <div className="text-right">
              <div className="text-muted mb-1">Total Amount</div>
              <h3 style={{color: 'var(--secondary-color)'}}>{total.toFixed(4)} ETH</h3>
            </div>
          </div>
          
          <button className="btn btn-primary mt-4" style={{width: '100%'}} onClick={handleCheckout}>
            Proceed to Checkout
          </button>
        </div>
      )}
    </div>
  );
};

export default Cart;
