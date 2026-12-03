const CryptoMarketPayment = artifacts.require("CryptoMarketPayment");
const fs = require('fs');
const path = require('path');

module.exports = function(deployer) {
  deployer.deploy(CryptoMarketPayment).then(() => {
    // Save ABI for backend
    const contractABI = CryptoMarketPayment.abi;
    fs.writeFileSync(
      path.resolve(__dirname, '../../backend/CryptoMarketPayment.json'),
      JSON.stringify(contractABI, null, 2)
    );
    console.log('ABI saved to backend/CryptoMarketPayment.json');
    console.log(`Contract deployed at address: ${CryptoMarketPayment.address}`);
    console.log('Please update your .env and database contract_configs table with this address.');
  });
};
