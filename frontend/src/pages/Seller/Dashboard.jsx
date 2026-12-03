import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';
import { ethers } from 'ethers';
import contractAbi from '../../../../backend/CryptoMarketPayment.json';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

const SellerDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [walletAddress, setWalletAddress] = useState('');
  const [contractBalance, setContractBalance] = useState('0');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const { user } = useContext(AuthContext);

  const [connectedAccount, setConnectedAccount] = useState('');

  const fetchContractBalance = async (address) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, provider);
      const balance = await contract.balances(address);
      setContractBalance(ethers.formatEther(balance));
    } catch (err) {
      console.error(err);
    }
  };

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          setConnectedAccount(accounts[0]);
          fetchContractBalance(accounts[0]);
        }
      } catch (err) {
        console.error(err);
        alert('Failed to connect wallet');
      }
    } else {
      alert('Please install MetaMask');
    }
  };

  useEffect(() => {
    const checkConnection = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.listAccounts();
          if (accounts.length > 0) {
            setConnectedAccount(accounts[0].address);
            fetchContractBalance(accounts[0].address);
          }
        } catch (err) {
          console.error(err);
        }
      }
    };
    checkConnection();

    const fetchData = async () => {
      try {
        const [ordersRes, profileRes] = await Promise.all([
          axios.get('http://localhost:5000/api/seller/orders'),
          axios.get('http://localhost:5000/api/seller/profile')
        ]);
        setOrders(ordersRes.data);
        if (profileRes.data && profileRes.data.wallet_address) {
          setWalletAddress(profileRes.data.wallet_address);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  const handleWithdraw = async () => {
    if (!withdrawAmount || isNaN(withdrawAmount)) return alert('Invalid amount');
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer);
      
      const tx = await contract.withdraw(ethers.parseEther(withdrawAmount));
      await tx.wait();
      alert('Withdrawal successful!');
      fetchContractBalance(connectedAccount);
      setWithdrawAmount('');
    } catch (err) {
      console.error(err);
      alert('Withdrawal failed');
    }
  };

  const updateWallet = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/seller/wallet', { walletAddress });
      alert('Wallet address updated successfully!');
    } catch (err) {
      alert('Failed to update wallet');
    }
  };

  return (
    <div>
      <h2 className="mb-4">Seller Dashboard</h2>
      
      {!user.isApproved && (
        <div className="card mb-4" style={{borderColor: 'var(--danger-color)'}}>
          <h3 className="text-danger mb-2">Account Pending Approval</h3>
          <p>Your seller account is currently pending approval by an administrator. You cannot list products until approved.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <h3 className="card-title">Accumulated Balance</h3>
          <p className="card-subtitle">ETH earned from your sales waiting in the contract.</p>
          
          {!connectedAccount ? (
            <div className="mt-4">
              <button className="btn btn-primary" onClick={connectWallet}>Connect Wallet to View Balance</button>
            </div>
          ) : (
            <div className="mt-4">
              <div className="mb-2">
                <span className="text-muted" style={{fontSize: '0.8rem'}}>Connected Account:</span>
                <span className="badge badge-active ml-2" style={{fontSize: '0.7rem'}}>{connectedAccount}</span>
              </div>
              
              <div className="flex items-end gap-4 mt-4">
                <div>
                  <span className="text-muted" style={{fontSize: '0.8rem'}}>Available to Withdraw</span>
                  <h2 style={{color: 'var(--secondary-color)'}}>{contractBalance} ETH</h2>
                </div>
                <div className="flex-1 flex gap-2">
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="Amount"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                  />
                  <button className="btn btn-primary" onClick={handleWithdraw}>Withdraw</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">Profile Wallet Address</h3>
          <p className="card-subtitle">Public address displayed to buyers.</p>
          <form onSubmit={updateWallet} className="flex gap-4">
            <input 
              type="text" 
              className="form-input flex-1" 
              placeholder="0x..." 
              value={walletAddress} 
              onChange={(e) => setWalletAddress(e.target.value)} 
              required 
            />
            <button type="submit" className="btn btn-secondary">Save</button>
          </form>
        </div>
      </div>

      <h3 className="mb-4 mt-6">Recent Orders (Your Products)</h3>
      <div className="table-container card">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Date</th>
              <th>Buyer Email</th>
              <th>Total Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(order => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>{new Date(order.created_at).toLocaleDateString()}</td>
                <td>{order.buyer_email}</td>
                <td>{Number(order.total_amount).toFixed(4)} ETH</td>
                <td>
                  <span className={`badge badge-${order.status === 'PAID' ? 'active' : 'pending'}`}>
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="text-center mt-4 mb-2">No orders received yet.</p>}
      </div>
    </div>
  );
};

export default SellerDashboard;

