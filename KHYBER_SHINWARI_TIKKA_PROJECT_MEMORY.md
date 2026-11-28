# Khyber Shinwari Tikka Master Project Memory

> **Document Type:** Master Project Memory & AI Agent Synchronization Reference  
> **Target Platform:** Khyber Shinwari Tikka Web Application  
> **Status:** Active / In Development  
> **Last Synchronized:** 2026-11-11  
> **Maintained By:** Project Owner (Zaib) & AI Agent Team

---

## 1. Project Identity and Overview

| Property | Value |
| :--- | :--- |
| **Project Name** | Khyber Shinwari Tikka Full-Stack Web Platform |
| **Brand / Trading Name** | Khyber Shinwari Tikka |
| **Project Code / Slug** | `khyber-shinwari-tikka` |
| **Platform Type** | Digital Restaurant Ordering & Management System |
| **Current Version** | `v0.3.0` |
| **Architecture** | Monorepo / Multi-tier (`frontend`, `admin`, `backend`) |
| **Production URL** | Not Deployed |
| **Staging URL** | Not Deployed |

### Overview Description
Khyber Shinwari Tikka is an end-to-end digital food ordering and restaurant management platform tailored for authentic Pakistani barbecue and culinary offerings. It comprises a customer-facing interactive ordering web app (`/frontend`), an administrative dashboard for order tracking and menu management (`/admin`), and a centralized Node.js/Express REST API service (`/backend`).

---

## 2. Project Mission and Objectives

### Core Mission
Provide restaurant guests with a responsive, frictionless digital ordering experience while empowering the restaurant owner with real-time control over menus, variants, extras, and live orders.

### Strategic Objectives
- [x] **Objective 1:** Establish a 3-tier repository architecture (`frontend`, `admin`, `backend`).
- [x] **Objective 2:** Build comprehensive interactive UI presentation pages for the Admin Dashboard (`/home`, `/orders`, `/categories`, `/products`, `/drinks-addons`, `/deals`, `/settings`) adhering to the White & Chili Red design system for the client review meeting.
- [x] **Objective 3:** Formulate and document the complete A-to-Z Backend & Admin Architecture Master Plan (32 REST APIs, MongoDB Mongoose schemas, Zod validation, order snapshot engine, thermal KOT and delivery sticker printing, EasyPaisa/COD flows).
- [ ] **Objective 4:** Implement backend database models, Zod validators, and Express routes.
- [ ] **Objective 5:** Wire Admin and Customer frontend to live backend APIs.

---

## 3. Project Owner and Authority

| Role | Name / Identifier | Scope of Authority |
| :--- | :--- | :--- |
| **Project Owner / Lead** | **Zaib** | Final sign-off, architecture approvals, code changes |
| **AI Assistants** | Gemini, ChatGPT, DeepSeek | Advisory, paired engineering, and synchronized development |

---

## 4. Approved Technology Stack

| Tier | Technology / Library | Version | Status |
| :--- | :--- | :--- | :--- |
| **Customer Frontend** | React + Vite + Redux Toolkit + Framer Motion | React 19.3 / Vite 8.3 | Approved & Verified |
| **Admin Dashboard** | React + Vite + Redux Toolkit + Lucide React | React 19.2 / Vite 8.3 | Approved & Verified |
| **Backend Runtime** | Node.js (ES Modules) + Express | Express 5.2 | Approved & Verified |
| **Authentication** | JWT via secure HTTP-only cookies | `jsonwebtoken` 9.0 | Approved & Verified |

---

## 5. Current Repository Layout

```text
khyber-shinwari-tikka/
├── frontend/                     # Customer-facing food ordering web app
│   ├── public/images/            # Logos, banners, payment badges
│   └── src/                      # Pages (Home), Components (Menu, Tray, Cart)
├── admin/                        # Restaurant Owner & Staff Dashboard
│   ├── public/images/            # Synchronized brand assets
│   └── src/
│       ├── components/sidebar/   # Desktop & mobile responsive sidebar
│       ├── layouts/              # Dashboard layout wrapper
│       ├── routes/               # AppRoutes (/home, /orders, /categories, /products, /drinks-addons, /deals, /settings)
│       └── pages/                # All 7 functional modules + login
└── backend/                      # REST API Server
    ├── routes/                   # Auth routes & business controllers
    ├── controllers/              # Request handlers
    └── services/                 # Auth verification & business logic
```

---

## 6. Project Change Log

| Version | Date | Author / Agent | Changes Summary | Approved By |
| :--- | :--- | :--- | :--- | :--- |
| `v0.1.0` | 2026-10-30 | Zaib | Initial frontend food ordering prototype created. | Zaib |
| `v0.2.0` | 2026-11-10 | Zaib & AI | Integrated & customized `backend` and `admin` modules for Khyber Shinwari Tikka; synchronized branding, assets, titles, navigation routes, and environment parameters. | Zaib |
| `v0.3.0` | 2026-11-11 | Zaib & AI | Populated all 7 Admin UI pages with interactive, realistic demonstration content (White & Chili Red design system, Manrope typography, zero CSS variables) ready for the restaurant owner presentation. | Zaib |
| `v0.4.0` | 2026-11-12 | Zaib & AI | Designed and documented the complete A-to-Z Backend & Admin Master Architecture Plan (32 REST APIs, MongoDB schemas, Zod validation, order snapshot engine, EasyPaisa/COD flow, thermal KOT & parcel sticker label printing). | Zaib |

---

## 7. Shared Memory and Synchronization Rules

1. All AI agents must read this memory file before proposing architecture or modifying core code.
2. Zaib is the sole authority for project scope, feature sign-offs, and decisions.
3. Keep frontend, admin, and backend synchronized on branding, data contracts, and environment variables.
