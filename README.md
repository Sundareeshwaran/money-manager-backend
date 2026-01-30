# Money Manager Backend API

This is the backend service for the Money Manager application, providing a robust REST API for managing financial data, including transactions, accounts, categories, and analytical insights. Built for **GUVI's Career Carnival Hackathon 2026**.

## 🛠️ Tech Stack

- **Runtime**: [Node.js](https://nodejs.org/)
- **Framework**: [Express.js](https://expressjs.com/)
- **Database**: [MongoDB](https://www.mongodb.com/) (ODM: [Mongoose](https://mongoosejs.com/))
- **Validation**: [Zod](https://zod.dev/)
- **Authentication**: JWT (JSON Web Tokens) - _Planned/Integrated_

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or higher)
- [pnpm](https://pnpm.io/) (or npm/yarn)
- A running [MongoDB](https://www.mongodb.com/) instance (Local or Atlas)

### Installation

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Setup Environment Variables:
   Create a `.env` file in the root of the `backend` directory with the following variables:
   ```env
   PORT=3001
   MONGODB_URI=mongodb://localhost:27017/money-manager
   FRONTEND_URL=http://localhost:5173
   NODE_ENV=development
   ```

### Running the Server

- **Development Mode** (with hot-reload):
  ```bash
  pnpm dev
  ```
- **Production Mode**:
  ```bash
  pnpm build
  pnpm start
  ```

## 📡 API Endpoints

The API is structured around the following resources. All endpoints are prefixed with `/api`.

### Health Check

- `GET /api/health` - Check server status and timestamp.

### 🏦 Accounts

Manage user financial accounts (e.g., Cash, Bank, Wallet).

- `GET /api/accounts` - List all accounts.
- `GET /api/accounts/:id` - Get details of a specific account.
- `POST /api/accounts` - Create a new account.
- `PUT /api/accounts/:id` - Update an account.
- `DELETE /api/accounts/:id` - Delete an account.
- `GET /api/accounts/summary/all` - Get a summary of all balances.

### 🏷️ Categories

Manage transaction categories (e.g., Food, Transport, Salary).

- `GET /api/categories` - List all categories.
- `POST /api/categories` - Create a new category.
- `DELETE /api/categories/:id` - Delete a category.
- `POST /api/categories/seed` - Seed default categories.

### 💸 Transactions

Track income and expenses.

- `GET /api/transactions` - List transactions (supports filtering).
- `POST /api/transactions` - Add a new transaction.
- `PUT /api/transactions/:id` - Update a transaction.
- `DELETE /api/transactions/:id` - Delete a transaction.

### 🔁 Transfers

Manage fund transfers between accounts.

- `GET /api/transfers` - List all transfers.
- `POST /api/transfers` - Create a new transfer Record.

### 📊 Analytics

Get insights into financial habits.

- `GET /api/analytics` - Get spending/income analysis and trends.

## 🔒 Security & Validation

- **CORS**: Configured to allow requests only from the specified `FRONTEND_URL` in production.
- **Input Validation**: All incoming requests are validated using **Zod** schemas to ensure data integrity.
- **Error Handling**: Centralized error handling middleware ensures consistent JSON error responses.

---

Developed for GUVI's Career Carnival Hackathon 2026.
