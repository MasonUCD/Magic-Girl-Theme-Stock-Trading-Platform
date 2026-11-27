
-- =====================================================
-- PROJECT: STOCK TRADING SYSTEM
-- DATABASE: stock_trading
-- DBMS: MySQL 8.0+
-- =====================================================

-- 1. CREATE DATABASE
DROP DATABASE IF EXISTS stock_trading;

CREATE DATABASE stock_trading;

USE stock_trading;


-- =====================================================
-- 2. USERS TABLE
-- Stores registered user information
-- =====================================================

CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password VARCHAR(255) NOT NULL,
    balance DECIMAL(15,2) NOT NULL DEFAULT 10000.00,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_users_username UNIQUE (username),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_balance CHECK (balance >= 0)
);


-- =====================================================
-- 3. STOCKS TABLE
-- Stores available stock information
-- =====================================================

CREATE TABLE Stocks (
    stock_id INT AUTO_INCREMENT PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    stock_name VARCHAR(100) NOT NULL,
    current_price DECIMAL(15,2) NOT NULL,
    market VARCHAR(50),

    CONSTRAINT uq_stocks_symbol UNIQUE (symbol),
    CONSTRAINT chk_stocks_price CHECK (current_price > 0)
);


-- =====================================================
-- 4. ORDERS TABLE
-- Stores BUY and SELL orders
-- =====================================================

CREATE TABLE Orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    stock_id INT NOT NULL,
    order_type ENUM('BUY', 'SELL') NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(15,2) NOT NULL,
    total_amount DECIMAL(15,2) NOT NULL,
    order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status ENUM('SUCCESS', 'FAILED') DEFAULT 'SUCCESS',

    CONSTRAINT fk_orders_user
        FOREIGN KEY (user_id)
        REFERENCES Users(user_id),

    CONSTRAINT fk_orders_stock
        FOREIGN KEY (stock_id)
        REFERENCES Stocks(stock_id),

    CONSTRAINT chk_orders_quantity CHECK (quantity > 0),
    CONSTRAINT chk_orders_price CHECK (price > 0),
    CONSTRAINT chk_orders_amount CHECK (total_amount > 0),
    CONSTRAINT chk_orders_total
        CHECK (total_amount = quantity * price)
);


-- =====================================================
-- 5. HOLDINGS TABLE
-- Stores stocks currently owned by users
-- =====================================================

CREATE TABLE Holdings (
    holding_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    stock_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    average_price DECIMAL(15,2) NOT NULL,

    CONSTRAINT uq_holdings_user_stock
        UNIQUE (user_id, stock_id),

    CONSTRAINT fk_holdings_user
        FOREIGN KEY (user_id)
        REFERENCES Users(user_id),

    CONSTRAINT fk_holdings_stock
        FOREIGN KEY (stock_id)
        REFERENCES Stocks(stock_id),

    CONSTRAINT chk_holdings_quantity CHECK (quantity > 0),
    CONSTRAINT chk_holdings_price CHECK (average_price > 0)
);


-- =====================================================
-- 6. TRANSACTIONS TABLE
-- Stores successful transaction records
-- =====================================================

CREATE TABLE Transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    user_id INT NOT NULL,
    transaction_type ENUM('BUY', 'SELL') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_date DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_transactions_order UNIQUE (order_id),

    CONSTRAINT fk_transactions_order
        FOREIGN KEY (order_id)
        REFERENCES Orders(order_id),

    CONSTRAINT fk_transactions_user
        FOREIGN KEY (user_id)
        REFERENCES Users(user_id),

    CONSTRAINT chk_transactions_amount CHECK (amount > 0)
);


-- =====================================================
-- 7. WATCHLIST TABLE
-- Stores users' favourite stocks
-- =====================================================

CREATE TABLE Watchlist (
    watchlist_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    stock_id INT NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_watchlist_user_stock
        UNIQUE (user_id, stock_id),

    CONSTRAINT fk_watchlist_user
        FOREIGN KEY (user_id)
        REFERENCES Users(user_id),

    CONSTRAINT fk_watchlist_stock
        FOREIGN KEY (stock_id)
        REFERENCES Stocks(stock_id)
);


-- =====================================================
-- 8. INDEXING STRATEGY
-- Indexes are designed according to common queries
-- =====================================================

-- Orders: Search orders by user and sort by date
CREATE INDEX idx_orders_user_date
ON Orders(user_id, order_date);

-- Orders: Search orders by stock
-- (InnoDB normally creates this index automatically
-- if required by the foreign key.)
CREATE INDEX idx_orders_stock
ON Orders(stock_id);

-- Transactions: Search transaction history by user
CREATE INDEX idx_transactions_user
ON Transactions(user_id);

-- Stocks: Search stocks by market
CREATE INDEX idx_stocks_market
ON Stocks(market);


-- =====================================================
-- 9. INSERT SAMPLE USERS
-- Demo passwords are placeholders, not production hashes
-- =====================================================

INSERT INTO Users (username, email, password, balance)
VALUES
('alice', 'alice@example.com', 'demo_hash_alice', 10000.00),
('bob', 'bob@example.com', 'demo_hash_bob', 15000.00),
('charlie', 'charlie@example.com', 'demo_hash_charlie', 20000.00);


-- =====================================================
-- 10. INSERT SAMPLE STOCKS
-- =====================================================

INSERT INTO Stocks (symbol, stock_name, current_price, market)
VALUES
('AAPL', 'Apple Inc.', 200.00, 'NASDAQ'),
('TSLA', 'Tesla Inc.', 250.00, 'NASDAQ'),
('MSFT', 'Microsoft Corp.', 420.00, 'NASDAQ'),
('NVDA', 'NVIDIA Corp.', 140.00, 'NASDAQ'),
('AMZN', 'Amazon.com Inc.', 190.00, 'NASDAQ');


-- =====================================================
-- 11. INSERT SAMPLE HOLDINGS
-- =====================================================

INSERT INTO Holdings
(user_id, stock_id, quantity, average_price)
VALUES
(1, 1, 10, 190.00),
(1, 2, 5, 240.00),
(2, 3, 8, 400.00),
(3, 4, 20, 130.00);


-- =====================================================
-- 12. INSERT SAMPLE ORDERS
-- =====================================================

INSERT INTO Orders
(user_id, stock_id, order_type, quantity,
 price, total_amount, status)
VALUES
(1, 1, 'BUY', 10, 190.00, 1900.00, 'SUCCESS'),
(1, 2, 'BUY', 5, 240.00, 1200.00, 'SUCCESS'),
(2, 3, 'BUY', 8, 400.00, 3200.00, 'SUCCESS'),
(3, 4, 'BUY', 20, 130.00, 2600.00, 'SUCCESS'),
(1, 1, 'SELL', 2, 200.00, 400.00, 'SUCCESS');


-- =====================================================
-- 13. INSERT SAMPLE TRANSACTIONS
-- Only successful orders are recorded
-- =====================================================

INSERT INTO Transactions
(order_id, user_id, transaction_type, amount)
VALUES
(1, 1, 'BUY', 1900.00),
(2, 1, 'BUY', 1200.00),
(3, 2, 'BUY', 3200.00),
(4, 3, 'BUY', 2600.00),
(5, 1, 'SELL', 400.00);


-- =====================================================
-- 14. INSERT SAMPLE WATCHLIST
-- =====================================================

INSERT INTO Watchlist (user_id, stock_id)
VALUES
(1, 3),
(1, 4),
(2, 1),
(2, 5),
(3, 1);
