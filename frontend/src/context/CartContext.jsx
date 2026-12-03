import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from './AuthContext';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const { user } = useContext(AuthContext);

  const fetchCart = async () => {
    if (user && user.role === 'BUYER') {
      try {
        const res = await axios.get('http://localhost:5000/api/orders/cart');
        setCart(res.data);
      } catch (err) {
        console.error(err);
      }
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const addToCart = async (productId, quantity = 1) => {
    try {
      await axios.post('http://localhost:5000/api/orders/cart', { productId, quantity });
      fetchCart();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const clearCart = async () => {
    try {
      await axios.delete('http://localhost:5000/api/orders/cart');
      setCart([]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <CartContext.Provider value={{ cart, fetchCart, addToCart, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};
