# CryptoMarket: UML Class & ER Diagram Dictionary

This guide explicitly lists the Entities (Classes), their Attributes, and Methods (mapped to backend controllers/functions and frontend contexts) so you can easily construct accurate UML Class Diagrams, Entity-Relationship (ER) Diagrams, and Use Case Diagrams.

---

## 1. Database Entities (For ER & Data Models)

### `User`
**Attributes:**
*   `id`: `INT` (Primary Key)
*   `email`: `VARCHAR(255)`
*   `password_hash`: `VARCHAR(255)`
*   `role`: `ENUM('ADMIN', 'SELLER', 'BUYER')`
*   `status`: `ENUM('ACTIVE', 'SUSPENDED')`
*   `created_at`: `TIMESTAMP`

**Methods & API Endpoints:**
*   `POST /api/auth/register` (email, password, role) -> `User`
*   `POST /api/auth/login` (email, password) -> `Token`

### `SellerProfile` (Inherits from/One-to-One with User)
**Attributes:**
*   `user_id`: `INT` (Primary Key, Foreign Key)
*   `store_name`: `VARCHAR(255)`
*   `wallet_address`: `VARCHAR(42)`
*   `is_approved`: `BOOLEAN`

**Methods & API Endpoints:**
*   `GET /api/seller/profile` -> `SellerProfile`
*   `POST /api/seller/wallet` (walletAddress) -> `void`
*   `GET /api/seller/orders` -> `List<Order>`
*   `GET /api/seller/products` -> `List<Product>`

### `BuyerProfile` (Inherits from/One-to-One with User)
**Attributes:**
*   `user_id`: `INT` (Primary Key, Foreign Key)
*   `shipping_address`: `TEXT`

### `Product`
**Attributes:**
*   `id`: `INT` (Primary Key)
*   `seller_id`: `INT` (Foreign Key)
*   `category_id`: `INT` (Foreign Key)
*   `name`: `VARCHAR(255)`
*   `description`: `TEXT`
*   `price`: `DECIMAL(18, 8)`
*   `stock`: `INT`
*   `is_active`: `BOOLEAN`
*   `created_at`: `TIMESTAMP`

**Methods & API Endpoints:**
*   `GET /api/products/` -> `List<Product>`
*   `GET /api/products/:id` -> `Product (with images)`
*   `GET /api/products/meta/categories` -> `List<Category>`
*   `POST /api/seller/products` (ProductDTO + multiple images via Multer) -> `Product`
*   `PUT /api/seller/products/:id` (ProductDTO + images via Multer) -> `void`
*   `DELETE /api/seller/products/:id` -> `void`

### `ProductImage`
**Attributes:**
*   `id`: `INT` (Primary Key)
*   `product_id`: `INT` (Foreign Key)
*   `image_url`: `VARCHAR(512)`
*   `is_primary`: `BOOLEAN`

### `Order`
**Attributes:**
*   `id`: `INT` (Primary Key)
*   `buyer_id`: `INT` (Foreign Key)
*   `total_amount`: `DECIMAL(18, 8)`
*   `status`: `ENUM('PENDING_PAYMENT', 'PAID', 'SHIPPED', 'COMPLETED')`
*   `created_at`: `TIMESTAMP`

**Methods & API Endpoints:**
*   `POST /api/orders/checkout` (cartItems via Cart ID) -> `List<Order>`
*   `GET /api/orders/` -> `List<Order>`
*   `GET /api/orders/:id` -> `Order (with items)`

### `OrderItem`
**Attributes:**
*   `id`: `INT` (Primary Key)
*   `order_id`: `INT` (Foreign Key)
*   `product_id`: `INT` (Foreign Key)
*   `seller_id`: `INT` (Foreign Key)
*   `quantity`: `INT`
*   `price_at_time`: `DECIMAL(18, 8)`

### `AdminProfile` (Inherits from/One-to-One with User)
**Attributes:**
*   `user_id`: `INT` (Primary Key, Foreign Key)
*   `wallet_address`: `VARCHAR(42)`

---

## 2. Smart Contract Class (For System Architecture UML)

### `CryptoMarketPayment` (Solidity Contract)
**Attributes:**
*   `admin`: `address` (The deployer of the contract)

**Methods:**
*   `payForOrder(orderId: uint256, seller: address payable, feeAddress: address payable): void` (payable)

**Events:**
*   `PaymentReceived(orderId: uint256, buyer: address, seller: address, amount: uint256)`

### `BlockchainService` (Node.js Background Service)
**Attributes:**
*   `provider`: `ethers.JsonRpcProvider`
*   `contract`: `ethers.Contract`
*   `isInitialized`: `boolean`a

**Methods:**
*   `init()`: Loads contract address from `contract_configs` DB table and instantiates the ethers.js `Contract` object.
*   `listenForPayments()`: Registers a listener on the smart contract for the `PaymentReceived` event.
    *   **Action on Event Emit**: When the contract emits `PaymentReceived`, this method extracts the `txHash`, `orderId`, and `amount`. It queries the DB for the order, and if ``PENDING_PAYMENT`, executes an `UPDATE orders SET status = "PAID"` query and inserts a record into the `payments` table.
*   `verifyPaymentTx(txHash)`: Manually queries the blockchain node to fetch a transaction receipt, decodes the logs to find the `PaymentReceived` event, and returns verification details.

---

## 3. Frontend State Providers (For React Application Diagrams)

### `AuthContext`
**Attributes:**
*   `user`: `Object` (Contains logged-in user data like id, role, token)
*   `loading`: `boolean`

**Methods:**
*   `login(token: String, userData: Object): void`
*   `logout(): void`

### `CartContext`
**Attributes:**
*   `cart`: `Array<Object>` (List of products currently in the user's cart)

**Methods:**
*   `addToCart(productId: INT, quantity: INT): boolean`
*   `removeFromCart(productId: INT): void`
*   `clearCart(): void`

---

## 4. Admin Controllers (Utility Classes)

### `AdminController` (Mapped to Express API Routes)
**Methods & Endpoints:**
*   `GET /api/admin/profile` -> `AdminProfile`
*   `POST /api/admin/wallet` (walletAddress) -> `void`
*   `GET /api/admin/sellers` -> `List<SellerProfile>`
*   `POST /api/admin/sellers/:id/approve` (isApproved) -> `void`
*   `GET /api/admin/products` -> `List<Product>`
*   `POST /api/admin/products/:id/moderate` (isActive) -> `void`
*   `GET /api/admin/buyers` -> `List<User>`
*   `GET /api/admin/sellers/:id/products` -> `List<Product>`
*   `POST /api/admin/config/contract` (address, abiPath, chainId) -> `void`
