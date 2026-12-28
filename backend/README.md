# Raees Khan Khyber Shinwari Tikka — Backend API Service

This is the RESTful API server for **Raees Khan Khyber Shinwari Tikka**, powering the customer-facing ordering platform (`/frontend`), the QR dining table app (`/qr-code`), and the restaurant admin management portal (`/admin`).

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Security & Authentication:** JWT (`jsonwebtoken`), `cookie-parser`, CORS configuration
- **Validation:** Zod

## API Endpoints
- `GET /` & `GET /health` — Service health check
- `POST /api/auth/login` — Admin authentication & HTTP-only JWT issuance
- `GET /api/auth/verify` — Session token verification
- `POST /api/auth/logout` — Session revocation & cookie clearance

## Setup & Running Locally
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start development server
npm run dev
```

The server listens on `http://localhost:9000`.
