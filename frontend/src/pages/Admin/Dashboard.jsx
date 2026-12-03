import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ethers } from 'ethers';
import contractAbi from '../../../../backend/CryptoMarketPayment.json';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

const AdminDashboard = () => {
  const [sellers, setSellers] = useState([]);
  const [products, setProducts] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [selectedSellerId, setSelectedSellerId] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [contractBalance, setContractBalance] = useState('0');
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const [connectedAccount, setConnectedAccount] = useState('');
  const [contractAdmin, setContractAdmin] = useState('');

  const fetchContractBalance = async (address) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, provider);
      const balance = await contract.balances(address);
      setContractBalance(ethers.formatEther(balance));
      
      const adminAddress = await contract.admin();
      setContractAdmin(adminAddress);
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

  const fetchData = async () => {
    try {
      const [sellersRes, productsRes, buyersRes, profileRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/sellers'),
        axios.get('http://localhost:5000/api/admin/products'),
        axios.get('http://localhost:5000/api/admin/buyers'),
        axios.get('http://localhost:5000/api/admin/profile')
      ]);
      setSellers(sellersRes.data);
      setProducts(productsRes.data);
      setBuyers(buyersRes.data);
      if (profileRes.data && profileRes.data.wallet_address) {
        setWalletAddress(profileRes.data.wallet_address);
      }
    } catch (err) {
      console.error(err);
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

  const handleApproveSeller = async (id, isApproved) => {
    try {
      await axios.post(`http://localhost:5000/api/admin/sellers/${id}/approve`, { isApproved });
      fetchData();
    } catch (err) {
      alert('Failed to update seller status');
    }
  };

  const handleModerateProduct = async (id, isActive) => {
    try {
      await axios.post(`http://localhost:5000/api/admin/products/${id}/moderate`, { isActive });
      if (selectedSellerId) {
        fetchSellerProducts(selectedSellerId);
      } else {
        fetchData();
      }
    } catch (err) {
      alert('Failed to update product status');
    }
  };

  const fetchSellerProducts = async (sellerId) => {
    setSelectedSellerId(sellerId);
    if (!sellerId) {
      // fetch all products
      const productsRes = await axios.get('http://localhost:5000/api/admin/products');
      setProducts(productsRes.data);
      return;
    }
    try {
      const res = await axios.get(`http://localhost:5000/api/admin/sellers/${sellerId}/products`);
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const updateWallet = async (e) => {
    e.preventDefault();
    if (!walletAddress || !ethers.isAddress(walletAddress)) return alert('Enter a valid Ethereum address');

    try {
      // 1. First update on the smart contract!
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer);

      // We call setAdmin on the contract, which transfers existing fees and redirects future fees
      const tx = await contract.setAdmin(walletAddress);
      await tx.wait();

      // 2. Then save to the backend database
      await axios.post('http://localhost:5000/api/admin/wallet', { walletAddress });
      
      alert('Wallet address successfully updated on-chain and in database!');
      
      // Refresh the connected admin
      fetchContractBalance(connectedAccount);
    } catch (err) {
      console.error(err);
      alert('Failed to update wallet. Are you sure you are connected as the current admin?');
    }
  };

  return (
    <div>
      <h2 className="mb-4">Admin Dashboard</h2>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="card">
          <h3 className="card-title">Collected Platform Fees</h3>
          <p className="card-subtitle">ETH collected from the 2% platform fee on all marketplace orders.</p>
          
          {!connectedAccount ? (
            <div className="mt-4">
              <button className="btn btn-primary" onClick={connectWallet}>Connect Wallet to View Fees</button>
            </div>
          ) : (
            <div className="mt-4">
              <div className="mb-2">
                <span className="text-muted" style={{fontSize: '0.8rem'}}>Connected Account:</span>
                <span className="badge badge-active ml-2" style={{fontSize: '0.7rem'}}>{connectedAccount}</span>
              </div>
              
              {contractAdmin && connectedAccount.toLowerCase() !== contractAdmin.toLowerCase() && (
                <div className="mb-4 p-2 bg-red-100 text-red-700 rounded" style={{border: '1px solid var(--danger-color)', color: 'var(--danger-color)'}}>
                  <strong>Warning:</strong> You are not connected with the contract's deployer wallet. Platform fees are sent to: {contractAdmin}. Please switch to the deployer account in MetaMask to view and withdraw fees.
                </div>
              )}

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
                    disabled={contractAdmin && connectedAccount.toLowerCase() !== contractAdmin.toLowerCase()}
                  />
                  <button 
                    className="btn btn-primary" 
                    onClick={handleWithdraw}
                    disabled={contractAdmin && connectedAccount.toLowerCase() !== contractAdmin.toLowerCase()}
                  >
                    Withdraw Fees
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">Fee-Collection Wallet Address</h3>
          <p className="card-subtitle">Informational address where fees are eventually sent.</p>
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
      
      <div className="grid grid-cols-2 gap-4">
        <div className="card">
          <h3 className="card-title mb-4">Seller Approvals</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Store Name</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sellers.map(seller => (
                  <tr key={seller.id}>
                    <td>{seller.store_name}</td>
                    <td>
                      <span className={`badge badge-${seller.is_approved ? 'active' : 'pending'}`}>
                        {seller.is_approved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      {!seller.is_approved ? (
                        <button className="btn btn-primary" style={{padding: '0.4rem 0.8rem', fontSize: '0.8rem'}} onClick={() => handleApproveSeller(seller.id, true)}>Approve</button>
                      ) : (
                        <button className="btn btn-danger" style={{padding: '0.4rem 0.8rem', fontSize: '0.8rem'}} onClick={() => handleApproveSeller(seller.id, false)}>Revoke</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title mb-4">Product Moderation</h3>
          <div className="mb-4">
            <select className="form-select" value={selectedSellerId} onChange={(e) => fetchSellerProducts(e.target.value)}>
              <option value="">All Sellers</option>
              {sellers.map(s => (
                <option key={s.id} value={s.id}>{s.store_name} ({s.email})</option>
              ))}
            </select>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map(product => (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>{product.store_name}</td>
                    <td>
                      <span className={`badge badge-${product.is_active ? 'active' : 'danger'}`}>
                        {product.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td>
                      {!product.is_active ? (
                        <button className="btn btn-primary" style={{padding: '0.4rem 0.8rem', fontSize: '0.8rem'}} onClick={() => handleModerateProduct(product.id, true)}>Activate</button>
                      ) : (
                        <button className="btn btn-danger" style={{padding: '0.4rem 0.8rem', fontSize: '0.8rem'}} onClick={() => handleModerateProduct(product.id, false)}>Suspend</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div className="card mt-4">
        <h3 className="card-title mb-4">Registered Buyers</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {buyers.map(buyer => (
                <tr key={buyer.id}>
                  <td>{buyer.id}</td>
                  <td>{buyer.email}</td>
                  <td>
                    <span className={`badge badge-${buyer.status === 'ACTIVE' ? 'active' : 'danger'}`}>
                      {buyer.status}
                    </span>
                  </td>
                  <td>{new Date(buyer.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

