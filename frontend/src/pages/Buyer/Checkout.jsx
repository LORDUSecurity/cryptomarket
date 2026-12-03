import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';

// You would typically load this ABI from the backend or a shared folder
import contractAbi from '../../../../backend/CryptoMarketPayment.json';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0x_FILL_ME_IN_ENV';

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const orders = location.state?.orders || [];
  const [contractBalance, setContractBalance] = useState('0');
  const [walletAddress, setWalletAddress] = useState('');
  const [paymentStatus, setPaymentStatus] = useState({});

  const fetchBalance = async (address) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, provider);
      const balance = await contract.balances(address);
      setContractBalance(ethers.formatEther(balance));
    } catch (err) {
      console.error('Error fetching balance:', err);
    }
  };

  useEffect(() => {
    if (walletAddress) fetchBalance(walletAddress);
  }, [walletAddress]);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setWalletAddress(accounts[0]);
      } catch (err) {
        console.error(err);
        alert('Failed to connect wallet');
      }
    } else {
      alert('Please install MetaMask');
    }
  };

  const payOrder = async (orderId, amountStr, sellerWallet) => {
    if (!window.ethereum) return alert('Please install MetaMask');
    if (!walletAddress) return alert('Please connect wallet first');

    const amountWei = ethers.parseEther(amountStr.toString());
    const balanceWei = ethers.parseEther(contractBalance);

    if (balanceWei < amountWei) {
      return alert(`Insufficient contract balance. You need ${amountStr} ETH but only have ${contractBalance} ETH in the contract.`);
    }

    try {
      setPaymentStatus(prev => ({ ...prev, [orderId]: 'Processing...' }));
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer);

      // New signature: payForOrder(uint256 orderId, address seller, uint256 amount)
      const tx = await contract.payForOrder(orderId, sellerWallet, amountWei);
      
      setPaymentStatus(prev => ({ ...prev, [orderId]: 'Confirming...' }));
      await tx.wait();
      
      setPaymentStatus(prev => ({ ...prev, [orderId]: 'Paid! (Pending Backend Verification)' }));
      fetchBalance(walletAddress);
      
    } catch (err) {
      console.error(err);
      setPaymentStatus(prev => ({ ...prev, [orderId]: 'Payment Failed' }));
      alert('Transaction failed: ' + (err.message || 'Unknown error'));
    }
  };

  return (
    <div style={{maxWidth: '800px', margin: '0 auto'}}>
      <h2 className="mb-4">Checkout Process</h2>
      
      <div className="card mb-4 text-center">
        {walletAddress ? (
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div className="text-left">
              <p className="text-muted mb-1">Connected Wallet</p>
              <div className="badge badge-active mb-2" style={{fontSize: '0.7rem'}}>{walletAddress}</div>
              <p className="text-muted mb-1">Contract Balance</p>
              <h3 style={{color: 'var(--secondary-color)'}}>{contractBalance} ETH</h3>
            </div>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={connectWallet}>Connect Wallet (MetaMask)</button>
        )}
      </div>

      <h3 className="mb-4">Pending Payments</h3>
      {orders.map(order => (
        <div key={order.orderId} className="card mb-4 flex justify-between items-center">
          <div>
            <h4 className="mb-1">Order #{order.orderId}</h4>
            <p className="text-muted mb-2">Seller Wallet: {order.sellerWallet || 'Not provided'}</p>
            <h3 style={{color: 'var(--secondary-color)'}}>{Number(order.totalAmount).toFixed(4)} ETH</h3>
            
            {paymentStatus[order.orderId] && (
              <div className="mt-2 text-muted">{paymentStatus[order.orderId]}</div>
            )}
          </div>
          <button 
            className="btn btn-primary"
            disabled={!walletAddress || !order.sellerWallet || paymentStatus[order.orderId] === 'Confirming...'}
            onClick={() => payOrder(order.orderId, order.totalAmount, order.sellerWallet)}
          >
            Pay from Balance
          </button>
        </div>
      ))}
      
      <div className="text-center mt-4">
        <button className="btn btn-secondary" onClick={() => navigate('/orders')}>View Order History</button>
      </div>
    </div>
  );
};

export default Checkout;

