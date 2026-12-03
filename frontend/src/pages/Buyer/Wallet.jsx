import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import contractAbi from '../../../../backend/CryptoMarketPayment.json';
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

const Wallet = () => {
  const [walletAddress, setWalletAddress] = useState('');
  const [contractBalance, setContractBalance] = useState('0');
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');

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
    const checkConnection = async () => {
      if (window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          setWalletAddress(accounts[0].address);
          fetchBalance(accounts[0].address);
        }
      }
    };
    checkConnection();
  }, []);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setWalletAddress(accounts[0]);
        fetchBalance(accounts[0]);
      } catch (err) {
        console.error(err);
        alert('Failed to connect wallet');
      }
    } else {
      alert('Please install MetaMask');
    }
  };

  const handleDeposit = async () => {
    if (!depositAmount || isNaN(depositAmount)) return alert('Enter valid amount');
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer);
      
      const tx = await contract.deposit({ value: ethers.parseEther(depositAmount) });
      await tx.wait();
      alert('Deposit successful!');
      fetchBalance(walletAddress);
      setDepositAmount('');
    } catch (err) {
      console.error(err);
      alert('Deposit failed: ' + (err.message || 'Unknown error'));
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || isNaN(withdrawAmount)) return alert('Enter valid amount');
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, contractAbi, signer);
      
      const tx = await contract.withdraw(ethers.parseEther(withdrawAmount));
      await tx.wait();
      alert('Withdrawal successful!');
      fetchBalance(walletAddress);
      setWithdrawAmount('');
    } catch (err) {
      console.error(err);
      alert('Withdrawal failed');
    }
  };

  return (
    <div style={{maxWidth: '800px', margin: '0 auto'}}>
      <h2 className="mb-4">My Crypto Wallet</h2>
      
      <div className="card text-center mb-4">
        {!walletAddress ? (
          <button className="btn btn-primary" onClick={connectWallet}>Connect Wallet (MetaMask)</button>
        ) : (
          <div>
            <p className="text-muted mb-2">Connected Address</p>
            <div className="badge badge-active mb-4">{walletAddress}</div>
            
            <p className="text-muted mb-2">Contract Balance (Solde)</p>
            <h1 style={{color: 'var(--secondary-color)', fontSize: '3rem'}}>{contractBalance} ETH</h1>
            <p className="text-muted mt-2">This is your internal balance available for marketplace purchases.</p>
          </div>
        )}
      </div>

      {walletAddress && (
        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <h3 className="card-title">Deposit Funds</h3>
            <p className="card-subtitle">Add ETH from your MetaMask to your internal contract balance.</p>
            <div className="flex gap-2 mt-4">
              <input 
                type="number" 
                className="form-input flex-1" 
                placeholder="ETH Amount" 
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
              />
              <button className="btn btn-secondary" onClick={handleDeposit}>Deposit</button>
            </div>
          </div>
          
          <div className="card">
            <h3 className="card-title">Withdraw Funds</h3>
            <p className="card-subtitle">Move ETH from your internal contract balance back to MetaMask.</p>
            <div className="flex gap-2 mt-4">
              <input 
                type="number" 
                className="form-input flex-1" 
                placeholder="ETH Amount" 
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleWithdraw}>Withdraw</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wallet;
