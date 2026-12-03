import React, { useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { CartContext } from './context/CartContext';
import { ShoppingCart, LogOut, Wallet as WalletIcon } from 'lucide-react';
import { ethers } from 'ethers';
import contractAbi from '../../backend/CryptoMarketPayment.json';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalog from './pages/Buyer/Catalog';
import Cart from './pages/Buyer/Cart';
import Checkout from './pages/Buyer/Checkout';
import OrderHistory from './pages/Buyer/OrderHistory';
import ProductDetail from './pages/Buyer/ProductDetail';
import Wallet from './pages/Buyer/Wallet';
import SellerDashboard from './pages/Seller/Dashboard';
import ManageProducts from './pages/Seller/ManageProducts';
import AdminDashboard from './pages/Admin/Dashboard';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useContext(AuthContext);
  
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  
  return children;
};

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { cart } = useContext(CartContext);
  const [navBalance, setNavBalance] = useState(null);

  useEffect(() => {
    const fetchNavBalance = async () => {
      if (user?.role === 'BUYER' && window.ethereum) {
        try {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.listAccounts();
          if (accounts.length > 0) {
            const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, provider);
            const balance = await contract.balances(accounts[0].address);
            setNavBalance(ethers.formatEther(balance));
          }
        } catch (err) {
          console.error('Error fetching nav balance:', err);
        }
      }
    };
    
    fetchNavBalance();
    
    // Optional: Refresh balance every 10 seconds to keep navbar updated
    const interval = setInterval(fetchNavBalance, 10000);
    return () => clearInterval(interval);
  }, [user]);

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">CryptoMarket</Link>
      <div className="nav-links">
        {user?.role === 'BUYER' && (
          <>
            <Link to="/catalog" className="nav-item">Catalog</Link>
            <Link to="/orders" className="nav-item">Orders</Link>
            <Link to="/wallet" className="nav-item flex items-center gap-2" style={{color: 'var(--secondary-color)', fontWeight: 'bold'}}>
              <WalletIcon size={18} />
              {navBalance !== null ? `${Number(navBalance).toFixed(4)} ETH` : 'Wallet'}
            </Link>
            <Link to="/cart" className="nav-item flex items-center gap-2">
              <ShoppingCart size={20} />
              {totalItems > 0 && <span className="badge badge-active">{totalItems}</span>}
            </Link>
          </>
        )}
        {user?.role === 'SELLER' && (
          <>
            <Link to="/seller/dashboard" className="nav-item">Dashboard</Link>
            <Link to="/seller/products" className="nav-item">My Products</Link>
          </>
        )}
        {user?.role === 'ADMIN' && (
          <>
            <Link to="/admin/dashboard" className="nav-item">Dashboard</Link>
          </>
        )}
        
        {user ? (
          <button onClick={logout} className="btn btn-secondary flex items-center gap-2">
            <LogOut size={16} /> Logout
          </button>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary">Login</Link>
            <Link to="/register" className="btn btn-primary">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Buyer Routes */}
            <Route path="/catalog" element={<PrivateRoute roles={['BUYER']}><Catalog /></PrivateRoute>} />
            <Route path="/product/:id" element={<PrivateRoute roles={['BUYER']}><ProductDetail /></PrivateRoute>} />
            <Route path="/cart" element={<PrivateRoute roles={['BUYER']}><Cart /></PrivateRoute>} />
            <Route path="/checkout" element={<PrivateRoute roles={['BUYER']}><Checkout /></PrivateRoute>} />
            <Route path="/orders" element={<PrivateRoute roles={['BUYER']}><OrderHistory /></PrivateRoute>} />
            <Route path="/wallet" element={<PrivateRoute roles={['BUYER']}><Wallet /></PrivateRoute>} />
            
            {/* Seller Routes */}
            <Route path="/seller/dashboard" element={<PrivateRoute roles={['SELLER']}><SellerDashboard /></PrivateRoute>} />
            <Route path="/seller/products" element={<PrivateRoute roles={['SELLER']}><ManageProducts /></PrivateRoute>} />
            
            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={<PrivateRoute roles={['ADMIN']}><AdminDashboard /></PrivateRoute>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
