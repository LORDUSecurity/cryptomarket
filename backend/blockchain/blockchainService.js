const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

class BlockchainService {
    constructor() {
        this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL || 'http://127.0.0.1:8545');
        this.contract = null;
        this.isInitialized = false;
    }

    async init() {
        try {
            // Try to load active contract config from database
            const [rows] = await db.execute('SELECT * FROM contract_configs WHERE is_active = TRUE LIMIT 1');
            let contractAddress = process.env.CONTRACT_ADDRESS;
            let abiPath = 'CryptoMarketPayment.json';

            if (rows.length > 0) {
                const config = rows[0];
                if (config.address && config.address !== 'TO_BE_FILLED_AFTER_DEPLOYMENT') {
                    contractAddress = config.address;
                }
                if (config.abi_path) {
                    abiPath = config.abi_path;
                }
            }

            if (!contractAddress || contractAddress === 'TO_BE_FILLED_AFTER_DEPLOYMENT') {
                console.warn('BlockchainService: No valid contract address found in DB or ENV.');
                return;
            }

            const absoluteAbiPath = path.resolve(__dirname, '..', abiPath);
            if (!fs.existsSync(absoluteAbiPath)) {
                console.warn(`BlockchainService: ABI file not found at ${absoluteAbiPath}`);
                return;
            }

            const abiFile = fs.readFileSync(absoluteAbiPath, 'utf8');
            const abi = JSON.parse(abiFile);

            this.contract = new ethers.Contract(contractAddress, abi, this.provider);
            this.isInitialized = true;
            console.log(`BlockchainService: Initialized with contract ${contractAddress}`);

            this.listenForPayments();
        } catch (error) {
            console.error('BlockchainService Initialization Error:', error);
        }
    }

    listenForPayments() {
        if (!this.contract) return;
        
        console.log('BlockchainService: Listening for PaymentProcessed events...');
        this.contract.on('PaymentProcessed', async (orderId, buyer, seller, amount, fee, event) => {
            console.log(`PaymentProcessed Event: Order ${orderId}, Amount ${ethers.formatEther(amount)} ETH (Fee: ${ethers.formatEther(fee)} ETH)`);
            try {
                // Update order and payment status in database
                const txHash = event.log.transactionHash;
                const orderIdNum = Number(orderId);
                const ethAmount = ethers.formatEther(amount);

                const [orderRows] = await db.execute('SELECT id, status FROM orders WHERE id = ?', [orderIdNum]);
                if (orderRows.length === 0) return;

                if (orderRows[0].status === 'PENDING_PAYMENT') {
                    await db.execute('UPDATE orders SET status = "PAID" WHERE id = ?', [orderIdNum]);
                    
                    // Insert into payments table
                    await db.execute(
                        'INSERT INTO payments (order_id, tx_hash, amount, status) VALUES (?, ?, ?, ?)',
                        [orderIdNum, txHash, ethAmount, 'VERIFIED']
                    );
                    console.log(`Order ${orderIdNum} marked as PAID.`);
                }
            } catch (error) {
                console.error('Error processing PaymentProcessed event:', error);
            }
        });
    }

    async verifyPaymentTx(txHash) {
        if (!this.isInitialized) throw new Error('Blockchain Service not initialized');
        try {
            const tx = await this.provider.getTransaction(txHash);
            if (!tx) return { verified: false, error: 'Transaction not found' };

            const receipt = await this.provider.getTransactionReceipt(txHash);
            if (!receipt || receipt.status !== 1) return { verified: false, error: 'Transaction failed or pending' };

            // Find PaymentProcessed event
            const paymentEventSignature = ethers.id('PaymentProcessed(uint256,address,address,uint256,uint256)');
            const log = receipt.logs.find(l => l.topics[0] === paymentEventSignature && l.address.toLowerCase() === this.contract.target.toLowerCase());

            if (!log) return { verified: false, error: 'Payment event not found in transaction' };

            // Decode log
            const parsedLog = this.contract.interface.parseLog(log);
            const orderId = Number(parsedLog.args.orderId);
            const amount = ethers.formatEther(parsedLog.args.amount);

            return { verified: true, orderId, amount, txHash };
        } catch (error) {
            console.error('verifyPaymentTx Error:', error);
            return { verified: false, error: error.message };
        }
    }
}

const blockchainService = new BlockchainService();
module.exports = blockchainService;
