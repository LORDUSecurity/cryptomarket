import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="text-center" style={{ marginTop: '10vh' }}>
      <h1 className="nav-brand" style={{ fontSize: '4rem', marginBottom: '1rem' }}>CryptoMarket</h1>
      <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem auto' }}>
        A decentralized multi-vendor e-commerce platform where you can buy and sell goods using cryptocurrency.
      </p>
      
      <div className="grid grid-cols-3 gap-4" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div className="card">
          <h3 className="card-title">For Buyers</h3>
          <p className="card-subtitle">Browse thousands of products and pay securely with your crypto wallet.</p>
          <Link to="/register" className="btn btn-primary mt-2">Start Shopping</Link>
        </div>
        <div className="card">
          <h3 className="card-title">For Sellers</h3>
          <p className="card-subtitle">Open your store, list your products, and receive payments directly in crypto.</p>
          <Link to="/register" className="btn btn-secondary mt-2">Become a Seller</Link>
        </div>
        <div className="card">
          <h3 className="card-title">Secure Payments</h3>
          <p className="card-subtitle">Powered by smart contracts ensuring transparent and immutable transactions.</p>
        </div>
      </div>
    </div>
  );
};

export default Home;
