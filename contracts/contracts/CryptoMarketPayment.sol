// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

contract CryptoMarketPayment {
    address public admin;

    mapping(address => uint256) public balances;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event PaymentProcessed(
        uint256 indexed orderId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 fee
    );

    constructor() {
        admin = msg.sender;
    }

    function setAdmin(address newAdmin) external {
        require(msg.sender == admin, "Only admin can change admin");
        require(newAdmin != address(0), "Invalid address");

        // Transfer any existing accumulated fees to the new admin address
        uint256 existingFees = balances[admin];
        if (existingFees > 0) {
            balances[admin] = 0;
            balances[newAdmin] += existingFees;
        }
        
        admin = newAdmin;
    }

    function deposit() external payable {
        require(msg.value > 0);
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function payForOrder(  uint256 orderId,address seller, uint256 amount ) external {
        require(seller != address(0));
        require(amount > 0);
        require(balances[msg.sender] >= amount);

        uint256 fee = (amount * 2) / 100;
        uint256 sellerAmount = amount - fee;

        balances[msg.sender] -= amount;
        balances[seller] += sellerAmount;
        balances[admin] += fee;

        emit PaymentProcessed(orderId, msg.sender, seller, amount, fee);
    }

    function withdraw(uint256 amount) external {
        require(amount > 0);
        require(balances[msg.sender] >= amount);

        balances[msg.sender] -= amount;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success);

        emit Withdrawn(msg.sender, amount);
    }
}