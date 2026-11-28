# 🍽️ Khyber Shinwari Tikka - Full-Stack Web Platform

> **Project Architecture, Status, & Developer/AI Handover Guide**  
> *Last Updated: November 10, 2026*  
> *Document Purpose:* Single source of truth for the Khyber Shinwari Tikka repository across the client application, management dashboard, and API service.

---

## 📌 1. Project Overview

**Khyber Shinwari Tikka** is a digital restaurant ordering and management platform designed to deliver an interactive food ordering experience for customers and a real-time management dashboard for the restaurant owner.

### Key Highlights:
- **Customer Frontend (`/frontend`):** Interactive menu browsing, search, dynamic categories, flying add-to-tray feedback, and slide-out cart drawer.
- **Admin Dashboard (`/admin`):** Secure dashboard for the restaurant owner to track orders, manage menu categories, food items, variants, modifiers, and deals.
- **Backend API (`/backend`):** Centralized Node.js/Express service handling authentication, orders, menu data, and business logic.
- **Localized Experience:** Tailored for Pakistani cuisine, currency (PKR / Rs.), and local payment options (EasyPaisa and Cash on Delivery).

---

## 💻 2. Technology Stack

### Customer Frontend (`/frontend`)
- **React 19** + **Vite 8**
- **React Router DOM v7**
- **Redux Toolkit & React-Redux**
- **Motion (Framer Motion)** + **Lucide React**
- **Modular CSS**

### Admin Dashboard (`/admin`)
- **React 19** + **Vite 8**
- **React Router DOM v7**
- **Redux Toolkit** (Auth State)
- **Lucide React**
- **Cookie-based Session Auth**

### Backend API (`/backend`)
- **Node.js** (ES Modules)
- **Express 5**
- **JWT (`jsonwebtoken`) & Cookie-Parser**
- **CORS & Environment Configuration**

---

## 📁 3. Complete Folder Structure

```text
khyber-shinwari-tikka/
├── frontend/                      # Customer ordering web app (Port: 5173)
│   ├── public/images/             # Brand logos, banners, food assets
│   └── src/
│       ├── components/            # Navbar, StickyCartBar, Otherpar, FoodCard, etc.
│       ├── pages/Home/            # Landing page
│       └── routes/Approutes.jsx   # Client routing
│
├── admin/                         # Restaurant management dashboard (Port: 5174)
│   ├── public/images/             # Brand logo & banner assets
│   └── src/
│       ├── components/sidebar/    # Sidebar navigation (Orders, Products, Modifiers, Deals)
│       ├── pages/login/           # Restaurant admin login
│       ├── layouts/               # Dashboard layout wrapper
│       └── routes/AppRoutes.jsx   # Admin route definitions
│
└── backend/                       # REST API service (Port: 9000)
    ├── controllers/               # Request handlers
    ├── middlewears/               # Auth verification & middleware
    ├── routes/                    # API route definitions (/api/auth)
    ├── services/                  # Business logic services
    └── index.js                   # Express application entry point
```

---

## 🛠️ 4. How to Run the Project Locally

### Running the Customer Frontend
```bash
cd frontend
npm install
npm run dev
# Accessible at http://localhost:5173
```

### Running the Admin Dashboard
```bash
cd admin
npm install
npm run dev
# Accessible at http://localhost:5174
```

### Running the Backend Server
```bash
cd backend
npm install
npm run dev
# Runs on http://localhost:9000
```
