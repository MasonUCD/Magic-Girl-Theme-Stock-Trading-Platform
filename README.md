# SAKURA EXCHANGE

A stock trading platform course design project themed around "Magical Girl Sakura" was implemented using "React + Flask + MySQL".

The interface integrates cherry-pink magic squares, Kurou cards, falling cherry blossoms, and futuristic fluorescent panels. It also features animated effects for page transitions, digital scrolling, and flashing market information.

> The interface language of the platform is English. It only offers a desktop layout (with a fixed sidebar and a minimum width of 1340px), and does not include mobile device compatibility. The currency unit is displayed as `$`.

## Function Module

| module | statement |
| --- | --- |
| Dashboard | Account balance, total position value, total assets, floating profit and loss, asset allocation pie chart, most recent transaction |
| Stock Market | Stock list, real-time prices, percentage changes, search function, quick access to buy/sell options |
| Buy / Sell | Select stocks, quantity increments, quick ratios, order confirmation pop-up window, successful transaction animation |
| My Portfolio | Current holdings, cost price, current price, market value, profit and loss, position proportion |
| Transaction History | Historical transaction records, type filtering, stock search, transaction summary |
| Login / Register | JWT login, registration, password encryption, demo account, expired login redirection |

The `Watchlist` table in the database has been retained; the core transaction link has been fully implemented: orders are written synchronously to `Orders` and `Transactions`, and `Users.balance` and `Holdings` are updated when placing an order.

## Technical Stack

- frontend：React 18、Vite 6、React Router 6、Framer Motion、Recharts、Axios、Lucide Icons
- backend：Flask 3、PyMySQL、PyJWT、Werkzeug password hash
- database：MariaDB(The project has been verified to be successful on the local MariaDB 13.)

## Directory Structure

```text
stock transaction/
├─ backend/
│  ├─ app.py                 # Flask entry point, error handling
│  ├─ config.py              # Environment variable configuration
│  ├─ db.py                  # MySQL Connection and Serialization Tools
│  ├─ auth_utils.py          # JWT Generation and Authentication Decorator
│  ├─ services.py            # Reuse query for holdings, transaction 
│  ├─ routes/                # auth / market / trade / portfolio / transactions / dashboard
│  ├─ schema.sql             # Table creation statement (original SQL)
│  ├─ setup_db.py            # Rebuild the database in one click and import sample data
│  ├─ requirements.txt
│  └─ .env                   # Local database passwords and others (already ignored in .gitignore)
├─ frontend/
│  ├─ src/
│  │  ├─ pages/              # Login / Dashboard / Market / Trade / Portfolio / Transactions
│  │  ├─ components/         # Layout, magic circle, cherry blossom particles, market bar, pop-up window, etc.
│  │  ├─ context/            # AuthContext、ToastContext
│  │  ├─ hooks/              # Digital scrolling
│  │  ├─ styles/             # Global theme and page style
│  │  ├─ api.js
│  │  └─ App.jsx
│  ├─ vite.config.js         # Redirecting /api to Flask
│  └─ package.json
├─ run-backend.bat
├─ run-frontend.bat
└─ README.md
```

## Quick Start

### 0. Environmental Requirement

- Python 3.10+
- Node.js 18+
- MySQL / MariaDB started

### 1. Configuration Database

The database connection information is in `backend/.env` (refer to `.env.example`):

```ini
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=123456
MYSQL_DB=stock_trading
```

If there is no table in the database, execute:

```bash
cd backend
python setup_db.py
```

> Note: `setup_db.py` will drop and rebuild the `stock_trading` database, and then import the sample users, stocks, holdings and transaction records from `schema.sql`.

### 2. Start the backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Backend address: `http://127.0.0.1:5000`, health examination: `GET /api/health`.

When the system is first launched, the backend will automatically replace the placeholder password in the sample user with the hash value of `sakura123`, so you can directly log in using the sample account.

You can also simply double-click on the `run-backend.bat` file in the root directory.

### 3. Start the front end

```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Vite has already proxied `/api` to Flask, so there is no need for additional cross-domain configuration.

If PowerShell prompts to prohibit running `npm.ps1`, please use:

```powershell
npm.cmd run dev
```

Or simply double-click on `run-frontend.bat`.

## Demo account

| username | password | Initial balance |
| --- | --- | --- |
| alice | sakura123 | $10,000 |
| bob | sakura123 | $15,000 |
| charlie | sakura123 | $20,000 |

On the login page, by clicking on `alice / bob / charlie`, you can fill in the demo account in one click. New registered users will be automatically granted $10,000 as the initial capital.

## API Overview

| method | path | statement |
| --- | --- | --- |
| POST | `/api/auth/register` | Register and return JWT |
| POST | `/api/auth/login` | Username / Email + Password Login |
| GET | `/api/auth/me` | Obtain the current user information |
| GET | `/api/dashboard` | Overview of data (balance, holdings, profit/loss, recent transactions) |
| GET | `/api/stocks?q=` | Stock list and search, along with the current number of holdings for the user |
| POST | `/api/orders` | Buy or sell (`stock_id`, `order_type`, `quantity`) |
| GET | `/api/portfolio` | Position details, cost, market value, profit and loss, position |
| GET | `/api/transactions?type=&q=&limit=` | Transaction records and summaries |
| GET | `/api/health` | Service and Database Health Check |

Apart from registration, login and health check, all the other interfaces require a request header:

```http
Authorization: Bearer <token>
```

## Key points of design and implementation

- Magic theme visuals: Canvas cherry particles, rotating magic square SVG, glass-like pseudo-panel, neon gradient, scan lines and star point background.
- Smooth transition: Framer Motion's `AnimatePresence` performs a blurry + displacement transition for route switching; the sidebar navigation uses a shared layout animation; the changes in stock prices have color flashes.
- Transaction security: The order placement is completed within a database transaction. The `SELECT ... FOR UPDATE` statement is used to lock the user, stock, and position rows, preventing overbought/oversold situations.
- Password security: `werkzeug.security.generate_password_hash` stores passwords but does not save them in plaintext; JWT expires by default after 72 hours.
- Real-time market data: The backend performs a small-scale random walk on the prices when obtaining the data (up to once every 3 seconds, within the range of the opening reference price ±15%), and the frontend polls every 6 seconds to simulate the effect of a real-time terminal.
- Only for desktop: Fixed sidebar + top status bar layout, optimized for screens larger than 1366px (minimum content width 1340px), no mobile device compatibility provided; all interface text is in English.

> This project is solely for course design and demonstration purposes. All market data and funds are simulated data and do not constitute any real investment advice.
