# Multi-Vendor Crypto E-Commerce MVP

A simple full-stack multi-vendor e-commerce platform that handles product browsing, cart management, and order placement off-chain (MariaDB), while using a Solidity smart contract for processing crypto payments.

## Prerequisites
- Node.js (v18+)
- MariaDB (running on localhost:3306)
- Ganache (Local Blockchain RPC)

## Setup Instructions

### 1. Database
Run the `database/bootstrap.sql` script in your MariaDB instance using the root user:
```bash
mysql -u root -p < database/bootstrap.sql
```
(Use your own local MariaDB root password when prompted.) This will create the `crypto_market` database and an app user.

### 2. Smart Contract
1. Start Ganache on `http://127.0.0.1:8545`.
2. Navigate to `contracts/`.
3. Run `npm install`.
4. Deploy the contract:
   ```bash
   node deploy.js
   ```
5. Copy the deployed contract address and the ABI. Update your `.env` file or the database's `contract_configs` table with this info.

### 3. Backend
1. Navigate to `backend/`.
2. Copy `.env.example` to `.env` and fill in the secrets (especially `CONTRACT_ADDRESS`).
3. Run `npm install`.
4. Start the server:
   ```bash
   npm run dev
   ```

### 4. Frontend
1. Navigate to `frontend/`.
2. Run `npm install`.
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Architecture
- **Frontend:** React + Vite (Vanilla CSS)
- **Backend:** Express.js + Ethers.js
- **Database:** MariaDB
- **Blockchain:** Ganache / Ethers.js / Solidity

### Folder Infrastructure
*   **`backend/`**: Contains the Node.js / Express server.
    *   **`config/`**: Database connections (`db.js`).
    *   **`middleware/`**: JWT validation and RBAC logic (`authMiddleware.js`).
    *   **`routes/`**: API controllers mapped to Express routers (`admin.js`, `seller.js`, `products.js`, `orders.js`, `auth.js`).
    *   **`blockchain/`**: Contains `blockchainService.js` which manages Web3 listener connections.
    *   **`uploads/`**: Stores locally saved `multer` images.
*   **`frontend/`**: Contains the React + Vite client-side application.
    *   **`src/context/`**: React Context API providers (`AuthContext.jsx`, `CartContext.jsx`).
    *   **`src/pages/`**: View components organized by Role (`Buyer/`, `Seller/`, `Admin/`).
*   **`contracts/`**: The Truffle workspace.
    *   **`contracts/`**: Contains `CryptoMarketPayment.sol` (the smart contract).
    *   **`migrations/`**: Truffle deployment scripts.
*   **`database/`**: Contains MySQL initialization scripts (`bootstrap.sql`, `seed.sql`).
