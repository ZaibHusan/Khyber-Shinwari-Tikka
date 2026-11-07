# 🍽️ Khyber Shinwari Tikka - Full-Stack Web Application

> **Project Architecture, Status, & Developer/AI Handover Guide**  
> *Last Updated: October 30, 2026*  
> *Document Purpose:* This file is the single source of truth for developers and AI agents working on this project. It outlines the project's background, current implementation status, directory architecture, and future development roadmap.

---

## 📌 1. Project Overview

**Khyber Shinwari Tikka** is a modern food ordering and digital menu web application designed to provide customers with an interactive, responsive, and seamless food ordering experience. 

### Key Highlights:
- **Customer Experience:** Browse food categories, view dish details, customize items via modals, add items to a persistent cart, and place orders.
- **Local Payment Support:** Tailored for localized payment options (including EasyPaisa and Cash on Delivery).
- **Scalable Architecture:** Clean separation of concerns between `frontend` (React 19 + Vite) and `backend` (REST API service).

---

## 💻 2. Technology Stack

### Frontend
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **React** | `^19.3.1` | UI Component library |
| **Vite** | `^8.3.4` | Next-generation build tool & dev server |
| **React Router DOM** | `^7.18.4` | Client-side routing & page navigation |
| **Redux Toolkit & React-Redux** | `^2.13.0` / `^9.3.0` | Global state management (Cart, Auth, Orders) |
| **Motion (Framer Motion)** | `^14.6.0` | UI animations & smooth micro-interactions |
| **Lucide React** | `^1.61.0` | Modern, lightweight UI icon library |
| **Axios** | `^1.20.0` | HTTP client for backend REST API communication |
| **Vanilla CSS** | Standard | Component-level modular stylesheets |

### Backend *(Planned / Staged)*
- **Runtime:** Node.js
- **Framework:** Express.js (or NestJS)
- **Database:** MongoDB (via Mongoose) or PostgreSQL (via Prisma)
- **Authentication:** JWT (JSON Web Tokens) with secure cookie / bearer token support

---

## 📁 3. Complete Folder Structure & File Map

```text
khyber-shinwari-tikka/
│
├── README.md                      # Primary documentation & AI guide (This file)
│
├── backend/                       # Backend API server directory (Pending initialization)
│
└── frontend/                      # Frontend client application (React 19 + Vite)
    ├── index.html                 # Main HTML root template
    ├── package.json               # NPM packages, scripts, and project metadata
    ├── package-lock.json          # Dependency lockfile
    ├── vite.config.js             # Vite configuration with React plugin
    ├── eslint.config.js           # ESLint configuration
    ├── .gitignore                 # Version control exclusions
    │
    ├── public/                    # Static public assets served directly
    │   └── images/                # Application brand assets & icons
    │       ├── banner.jfif        # Promotional hero banner
    │       ├── cart.png           # Cart visual icon
    │       ├── easypisa.svg       # EasyPaisa payment gateway badge
    │       ├── logo.png           # Restaurant brand logo
    │       └── khyber-shinwari-watermark.png # Brand watermark image
    │
    └── src/                       # Application source code
        ├── main.jsx               # Entry point: React 19 root mounting & BrowserRouter
        ├── App.jsx                # Root component rendering Approutes
        ├── index.css              # Global styles, variables, typography, resets
        │
        ├── api/                   # API integration layer
        │   └── axiosInstance.js   # Pre-configured Axios instance (BaseURL, interceptors)
        │
        ├── assets/                # Bundled media & static mock data
        │   ├── hero.png           # Hero illustration/graphic
        │   ├── menuData.js        # Static/mock menu data for offline UI testing
        │   ├── react.svg          # Default React asset
        │   └── vite.svg           # Default Vite asset
        │
        ├── components/            # Reusable UI components
        │   ├── CategoryBar/       # Category selection strip (e.g., Karahi, BBQ, Drinks)
        │   │   ├── CategoryBar.jsx
        │   │   └── CategoryBar.css
        │   ├── FoodCard/          # Menu item presentation card
        │   │   ├── FoodCard.jsx
        │   │   └── FoodCard.css
        │   ├── Hero/              # Prominent landing section & welcome banner
        │   │   ├── Hero.jsx
        │   │   └── Hero.css
        │   ├── Navbar/            # Top navigation bar with branding & navigation links
        │   │   ├── Navbar.jsx
        │   │   └── Navbar.css
        │   ├── Otherpar/          # Auxiliary UI section / promotional banners
        │   │   ├── Otherpar.jsx
        │   │   └── Otherpar.css
        │   ├── ProductModal/      # Popup modal for item customization & order quantity
        │   │   └── ProductModal.jsx
        │   └── StickyCartBar/     # Floating bottom/fixed cart summary bar
        │       ├── StickyCartBar.jsx
        │       └── StickyCartBar.css
        │
        ├── hooks/                 # Custom reusable React hooks (cart, auth, window size)
        ├── layouts/               # Page layout wrappers (e.g., MainLayout with Navbar/Footer)
        ├── pages/                 # Full route views
        │   └── Home/              # Landing page integrating Hero, Categories, & Food Cards
        │       ├── Home.jsx
        │       └── Home.css
        │
        ├── redux/                 # Redux Toolkit slices (cartSlice, menuSlice, userSlice)
        ├── routes/                # Client-side routing configurations
        │   └── Approutes.jsx      # Route definitions (Home `/`, Checkout, Order Tracking)
        ├── store/                 # Redux store configuration (`store.js`)
        └── utils/                 # Utility helpers (price formatting, validation, storage)
```

---

## 📍 4. Current State ("What Happened Right Now")

1. **Frontend Foundation Completed:**
   - Bootstrapped modern React 19 with Vite.
   - Setup React Router DOM v7 handling the root route (`/` -> `Home`).
   - Clean, modular component architecture created under `src/components/`.

2. **Core UI Components Built:**
   - **Navbar:** Header navigation with restaurant branding.
   - **Hero:** Visual introduction with restaurant banner imagery.
   - **CategoryBar:** Tabbed / scrollable category filter (e.g., Starters, Main Course, Fast Food, Beverages).
   - **FoodCard:** Grid/flex cards showcasing item images, titles, descriptions, prices, and "Add to Cart" triggers.
   - **ProductModal:** Pop-up modal view to inspect food items, select quantities/options, and confirm selection.
   - **StickyCartBar:** Persistent sticky cart widget showing current order total and item count.

3. **Assets & Media Prepared:**
   - Logos, banners, payment badges (`easypisa.svg`), and cart graphics configured under `public/images/`.

4. **Scaffolding Ready for Business Logic:**
   - Folder structures established for Redux (`src/redux/`, `src/store/`), custom hooks (`src/hooks/`), utility helpers (`src/utils/`), and API connectors (`src/api/`).
   - Backend folder initialized at the root level, ready for server implementation.

---

## 🚀 5. Future Development Roadmap ("What Will Happen in the Future")

### Phase 1: State Management & Cart Functionality
- [ ] Connect Redux store to React root using `<Provider store={store}>` in `main.jsx`.
- [ ] Build `cartSlice.js` with actions: `addToCart`, `removeFromCart`, `updateQuantity`, and `clearCart`.
- [ ] Bind `StickyCartBar` and `ProductModal` directly to Redux cart state.
- [ ] Implement cart persistence using `localStorage`.

### Phase 2: Dynamic Menu & Mock Data
- [ ] Populate `src/assets/menuData.js` with structured menu categories, item IDs, titles, prices, descriptions, and image paths.
- [ ] Connect `CategoryBar` filtering to display filtered dishes in `FoodCard` listings.

### Phase 3: Checkout & Order Placement UI
- [ ] Create a dedicated Checkout page / modal (`/checkout`).
- [ ] Implement customer details form: Name, Phone Number, Delivery Address, Special Delivery Notes.
- [ ] Implement payment method selector:
  - EasyPaisa (Direct transfer / wallet prompt)
  - Cash on Delivery (COD)
- [ ] Form validation and error handling using clean feedback states.

### Phase 4: Backend API Development (`/backend`)
- [ ] Initialize Node.js environment (`npm init -y`) with Express.
- [ ] Configure environment variables (`.env` for port, DB connection strings, JWT secret).
- [ ] Build RESTful endpoints:
  - `GET /api/menu`: Fetch categories and food items.
  - `POST /api/orders`: Submit new customer orders.
  - `GET /api/orders/:id`: Real-time order status tracking.
- [ ] Setup database (MongoDB with Mongoose schemas for `User`, `MenuItem`, and `Order`).

### Phase 5: Admin Panel & Order Management
- [ ] Build Admin dashboard route for restaurant staff.
- [ ] Order management board: View incoming orders, accept/reject, mark as "Preparing", "Out for Delivery", or "Completed".
- [ ] Menu CRUD: Add new dishes, toggle availability (In Stock / Out of Stock), adjust prices.

### Phase 6: Production & Deployment
- [ ] Frontend build optimization (`npm run build`).
- [ ] Deploy frontend to Vercel / Netlify.
- [ ] Deploy backend to Render / Railway / VPS with SSL and CORS configured.

---

## 🛠️ 6. How to Run the Project Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) (v9.0.0 or higher)

### Running the Frontend
1. Open a terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open the browser at the local URL displayed (typically `http://localhost:5173/`).

---

## 🤖 7. Instructions for Incoming AI Agents & Developers

When picking up development on this project, please adhere to these guidelines:
1. **Directory Integrity:** Respect the established component hierarchy. Place reusable components in `src/components/<ComponentName>/` with accompanying `<ComponentName>.css`.
2. **State Management:** Avoid prop-drilling complex order states; use Redux Toolkit under `src/redux/`.
3. **Responsive Design:** Ensure all UI elements (Navbar, CategoryBar, FoodCard, StickyCartBar) are strictly mobile-friendly, as over 80% of food orders originate from mobile browsers.
4. **Documentation Updates:** When you introduce major features, new routes, backend schemas, or architectural shifts, update this `README.md` file immediately to keep the team and future AI collaborators synchronized.
