# Raees Khan Khyber Shinwari Tikka — Admin Dashboard

This is the administrative control panel for **Raees Khan Khyber Shinwari Tikka**. It provides the restaurant owner and staff with tools to manage daily operations, including incoming orders, menu categories, dishes, modifiers, and deals.

## Features
- **Secure Authentication:** Cookie-based JWT authentication with protected routes.
- **Order Management:** View incoming orders and update delivery status.
- **Menu Management:** Configure categories, products, variants, and modifier groups (extras/sauces).
- **Combos & Promotions:** Manage deals and promotional discounts.
- **Responsive Studio UI:** Desktop sidebar with collapsible mobile drawer.

## Setup & Running Locally
```bash
# Navigate to the admin directory
cd admin

# Install dependencies
npm install

# Start development server
npm run dev
```

The admin portal runs on `http://localhost:5174` (or next available Vite port) and connects to the backend API at `http://localhost:9000/api`.
