import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('BUYER');
  const [storeName, setStoreName] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/auth/register', { 
        email, password, role, storeName: role === 'SELLER' ? storeName : undefined 
      });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h2 className="auth-title">Create Account</h2>
        <p className="card-subtitle">Join CryptoMarket today</p>
      </div>
      {error && <div className="badge badge-danger mb-4 text-center" style={{display: 'block'}}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Account Type</label>
          <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="BUYER">Buyer</option>
            <option value="SELLER">Seller</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input 
            type="email" 
            className="form-input" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input 
            type="password" 
            className="form-input" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        {role === 'SELLER' && (
          <div className="form-group">
            <label className="form-label">Store Name</label>
            <input 
              type="text" 
              className="form-input" 
              value={storeName} 
              onChange={(e) => setStoreName(e.target.value)} 
              required 
            />
          </div>
        )}
        <button type="submit" className="btn btn-primary" style={{width: '100%'}}>Register</button>
      </form>
    </div>
  );
};

export default Register;
