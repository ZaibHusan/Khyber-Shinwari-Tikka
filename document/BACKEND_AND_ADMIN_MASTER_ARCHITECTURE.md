# Khyber Shinwari Tikka — Backend & Admin Master Architecture Plan

> **Document Type:** Master System Blueprint & Implementation Roadmap  
> **Platform:** Khyber Shinwari Tikka (Restaurant Ordering & Admin Management System)  
> **Author & Project Lead:** Zaib  
> **Target Database:** MongoDB (via Mongoose)  
> **Core Architecture:** Express 5 Layered MVC (Router → Middleware → Validator → Controller → Service → Model)  
> **Design Philosophy:** *"Engineering is the art of transforming complex real-world workflows into clean, simple, error-free systems."*

---

## 1. System Vision & Architecture Philosophy

The Khyber Shinwari Tikka backend is designed to be **lightweight, strictly typed with Zod, secure by default, and operationally bulletproof**.

```
[ Customer Web Client ]       [ Restaurant Admin Dashboard ]
         │                                   │
         ▼                                   ▼
┌─────────────────────────────────────────────────────────────┐
│                 Express 5 API Gateway                       │
│    (CORS, Helmet, Rate Limiter, Cookie Parser, Json)        │
└──────────────────────────────┬──────────────────────────────┘
                               │
                ┌──────────────┴──────────────┐
                ▼                             ▼
       [ Public Routes ]             [ Admin Routes ]
                │                             │
                │                   ┌─────────┴─────────┐
                │                   ▼                   ▼
                │           [ authenticateAdmin ] [ Role Check ]
                │                   │                   │
                └──────────────┬────┴───────────────────┘
                               │
                               ▼
                    [ Zod Validator Middleware ]
                               │
                               ▼
                    [ Express Controllers ]
                               │
                               ▼
                    [ Service Layer (Logic) ]
                               │
                               ▼
                    [ Mongoose ODM Models ]
                               │
                               ▼
                     [ MongoDB Database ]
```

### Core Architecture Rules:
1. **Never Trust the Client for Money:** Prices sent from the frontend are strictly treated as display-only. The backend re-queries MongoDB, calculates item variants, extras, add-ons, and delivery fees, and writes an **immutable price snapshot** to the order.
2. **Layered Separation of Concerns:**
   - **Routes:** Declare URLs and attach middleware chains. No business logic.
   - **Middlewares:** Authentication tokens, CORS, error interceptors, Zod payload validators.
   - **Validators:** Zod schemas enforcing strict input sanitization.
   - **Controllers:** Handle HTTP `req` and `res`, invoke services, return standardized JSON.
   - **Services:** Pure business logic and database interactions.
   - **Models:** Mongoose schemas, indexes, and document methods.
3. **Standardized API Response Envelope:**
   ```json
   // Success Response
   {
     "success": true,
     "message": "Action completed successfully",
     "data": { ... }
   }

   // Error Response
   {
     "success": false,
     "message": "Validation failed / Unauthorized / Not found",
     "errors": { "field": ["Specific error description"] }
   }
   ```

---

## 2. Directory Structure (`/backend`)

```text
backend/
├── config/
│   ├── db.js                     # MongoDB connection via Mongoose
│   └── constants.js              # Order statuses, meat types, payment modes
│
├── controllers/
│   ├── auth.controllers.js       # Admin authentication & session
│   ├── category.controllers.js   # Category CRUD
│   ├── product.controllers.js    # Product & variants CRUD
│   ├── addon.controllers.js      # Drinks & Add-ons catalogue CRUD
│   ├── deal.controllers.js       # Deals & combos CRUD
│   ├── order.controllers.js      # Order submission, tracking, status updates
│   ├── print.controllers.js      # KOT & parcel delivery label generation
│   ├── setting.controllers.js    # Store timings, delivery charges, profile
│   └── dashboard.controllers.js  # Today stats, sales analytics, top dishes
│
├── middlewears/
│   ├── auth.middlewears.js       # Verify JWT httpOnly cookie
│   ├── validator.middlewear.js   # Zod request validation wrapper
│   └── error.middlewear.js       # Centralized global async error handler
│
├── models/
│   ├── Category.model.js         # Menu categories
│   ├── Product.model.js          # Dishes with embedded variants & extras
│   ├── DrinkAddon.model.js       # Reusable drinks, breads, and sides
│   ├── Deal.model.js             # Family deals and promotional bundles
│   ├── Order.model.js            # Immutable orders with locked-in snapshots
│   └── Setting.model.js          # Store configuration (hours, fees, contact)
│
├── routes/
│   ├── auth.routers.js           # /api/auth
│   ├── category.routers.js       # /api/categories
│   ├── product.routers.js        # /api/products
│   ├── addon.routers.js          # /api/drinks-addons
│   ├── deal.routers.js           # /api/deals
│   ├── order.routers.js          # /api/orders
│   ├── print.routers.js          # /api/print
│   ├── setting.routers.js        # /api/settings
│   └── dashboard.routers.js      # /api/dashboard
│
├── services/
│   ├── auth.services.js
│   ├── order.services.js         # Order calculation & pricing engine
│   └── print.services.js         # Thermal slip & label HTML generator
│
├── utils/
│   ├── apiResponse.js            # Helper functions for success/error responses
│   └── orderNumberGenerator.js   # Generate formatted IDs e.g., KST-2611-1048
│
├── validators/
│   ├── auth.validators.js
│   ├── category.validators.js
│   ├── product.validators.js
│   ├── addon.validators.js
│   ├── deal.validators.js
│   └── order.validators.js
│
├── .env
├── index.js                      # Express app bootstrap
└── package.json
```

---

## 3. Complete API Inventory (32 Endpoints in 8 Categories)

### Category 1: Authentication & Admin Session (4 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Verify credentials, issue secure `token` in httpOnly cookie |
| `GET` | `/api/auth/verify` | Admin | Validate cookie session on dashboard reload |
| `POST` | `/api/auth/logout` | Admin | Clear authentication cookie |
| `PUT` | `/api/auth/change-password` | Admin | Update administrative password |

### Category 2: Menu Categories (5 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | List active categories sorted by `displayOrder` |
| `GET` | `/api/categories/admin` | Admin | List all categories (active & inactive) with dish counts |
| `POST` | `/api/categories` | Admin | Create new category (Name, image, priority order) |
| `PUT` | `/api/categories/:id` | Admin | Update category details or toggle status |
| `DELETE`| `/api/categories/:id` | Admin | Delete category (safety check if linked to products) |

### Category 3: Menu Items & Dishes (5 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Public | List products (with optional `?category=` filter) |
| `GET` | `/api/products/:id` | Public | Get single product with full variants & extras |
| `POST` | `/api/products` | Admin | Create product with variants, extras & suggested drinks |
| `PUT` | `/api/products/:id` | Admin | Update product details, prices, or availability |
| `DELETE`| `/api/products/:id` | Admin | Remove product from menu |

### Category 4: Drinks & Add-ons Catalogue (5 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/drinks-addons` | Public | List available beverages, breads, and side sauces |
| `GET` | `/api/drinks-addons/:id`| Public | Single item detail |
| `POST` | `/api/drinks-addons` | Admin | Create reusable drink or add-on item |
| `PUT` | `/api/drinks-addons/:id`| Admin | Update item price, size, or availability |
| `DELETE`| `/api/drinks-addons/:id`| Admin | Delete item from drinks catalogue |

### Category 5: Deals & Promotional Bundles (4 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/deals` | Public | List published active deals |
| `POST` | `/api/deals` | Admin | Create bundle with included items and bundle price |
| `PUT` | `/api/deals/:id` | Admin | Edit deal details, validity dates, or status |
| `DELETE`| `/api/deals/:id` | Admin | Remove deal bundle |

### Category 6: Order Lifecycle & Customer Checkout (6 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Public | Submit customer order (validates catalog prices & saves snapshot) |
| `GET` | `/api/orders/track/:orderNumber` | Public | Live tracking for customer by Order Number |
| `GET` | `/api/orders` | Admin | List orders with status filter, search & pagination |
| `GET` | `/api/orders/:id` | Admin | Retrieve complete order details & snapshot breakdown |
| `PATCH`| `/api/orders/:id/status` | Admin | Advance order status (`Confirmed`, `Preparing`, `Ready`, etc.) |
| `PATCH`| `/api/orders/:id/payment`| Admin | Verify EasyPaisa payment / mark COD collected |

### Category 7: Receipts & Label Printing (2 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/print/kot/:orderId` | Admin | Render 80mm thermal Kitchen Order Ticket (KOT) |
| `GET` | `/api/print/label/:orderId` | Admin | Render thermal sticker label for parcel bag with customer info |

### Category 8: Store Settings & Dashboard Analytics (3 Endpoints)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/settings` | Public | Store opening hours, delivery charges, WhatsApp number |
| `PUT` | `/api/settings` | Admin | Update restaurant settings, schedules, and delivery fees |
| `GET` | `/api/dashboard/stats` | Admin | Today sales, orders volume, pending count, top dishes |

---

## 4. Complete Mongoose Database Schemas

### 1. Category Schema (`Category.model.js`)
```javascript
import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    displayOrder: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

categorySchema.index({ displayOrder: 1 });
export default mongoose.model('Category', categorySchema);
```

### 2. Product Schema (`Product.model.js`)
*Note: Variants and Extras are embedded directly inside the product document. This prevents relational joins and ensures lightning-fast queries.*

```javascript
import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g., "Half KG", "1 KG", "Full Plate"
  portion: { type: String, default: '' }, // e.g., "500g (Serves 1-2)"
  price: { type: Number, required: true, min: 0 }
});

const extraSchema = new mongoose.Schema({
  name: { type: String, required: true }, // e.g., "Extra Bone Marrow", "Desi Ghee"
  price: { type: Number, required: true, min: 0 },
  isOptional: { type: Boolean, default: true }
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    meatType: {
      type: String,
      enum: ['mutton', 'chicken', 'beef', 'desi_chicken', 'vegetarian'],
      default: 'mutton'
    },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
    variants: [variantSchema],
    extras: [extraSchema],
    suggestedDrinks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'DrinkAddon'
      }
    ]
  },
  { timestamps: true }
);

productSchema.index({ category: 1, isAvailable: 1 });
export default mongoose.model('Product', productSchema);
```

### 3. Drinks & Add-ons Schema (`DrinkAddon.model.js`)
```javascript
import mongoose from 'mongoose';

const drinkAddonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['traditional_beverage', 'soft_drink', 'mocktail_juice', 'hot_beverage', 'tandoori_bread', 'sauces_sides'],
      required: true
    },
    size: { type: String, default: '' }, // e.g., "500ml", "1.5L", "Large Glass"
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    description: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('DrinkAddon', drinkAddonSchema);
```

### 4. Deal / Bundle Schema (`Deal.model.js`)
```javascript
import mongoose from 'mongoose';

const dealItemSchema = new mongoose.Schema({
  itemName: { type: String, required: true },
  quantity: { type: String, required: true } // e.g., "1 KG", "4 Pieces"
});

const dealSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    badge: { type: String, default: 'Special Offer' },
    bundlePrice: { type: Number, required: true, min: 0 },
    originalValue: { type: Number, default: 0 },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    includedItems: [dealItemSchema],
    optionalChoices: { type: String, default: '' },
    startDate: { type: String, default: 'Always Active' },
    endDate: { type: String, default: 'Ongoing' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Deal', dealSchema);
```

### 5. Order Schema with Locked Price Snapshots (`Order.model.js`)
*This is the core commerce schema. It completely decouples past orders from future menu price modifications.*

```javascript
import mongoose from 'mongoose';

const orderItemSnapshotSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  variantName: { type: String, required: true },
  variantPrice: { type: Number, required: true },
  extras: [
    {
      name: { type: String },
      price: { type: Number }
    }
  ],
  drinks: [
    {
      name: { type: String },
      price: { type: Number }
    }
  ],
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  lineTotal: { type: Number, required: true }
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // e.g., "KST-2611-1048"
    customer: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, default: '' },
      deliveryAddress: { type: String, required: true },
      specialNotes: { type: String, default: '' }
    },
    fulfillmentType: {
      type: String,
      enum: ['delivery', 'takeaway', 'dine_in'],
      default: 'delivery'
    },
    items: [orderItemSnapshotSchema],
    pricing: {
      itemsSubtotal: { type: Number, required: true },
      deliveryFee: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
      grandTotal: { type: Number, required: true }
    },
    payment: {
      method: { type: String, enum: ['cod', 'easypisa', 'counter'], default: 'cod' },
      status: { type: String, enum: ['pending', 'verified', 'paid', 'cancelled'], default: 'pending' },
      transactionId: { type: String, default: '' } // For EasyPaisa TRX ID
    },
    orderStatus: {
      type: String,
      enum: ['new', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'],
      default: 'new'
    },
    rider: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      assignedAt: { type: Date }
    },
    statusHistory: [
      {
        status: { type: String },
        timestamp: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

orderSchema.index({ orderNumber: 1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
export default mongoose.model('Order', orderSchema);
```

### 6. Settings Schema (`Setting.model.js`)
```javascript
import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    restaurantName: { type: String, default: 'Khyber Shinwari Tikka' },
    tagline: { type: String, default: 'Authentic Shinwari & Traditional Charcoal Grill' },
    phone: { type: String, default: '051-2299881' },
    whatsappNumber: { type: String, default: '0300-5542190' },
    email: { type: String, default: 'info@khybershinwari.com' },
    address: { type: String, default: 'Ring Road, Peshawar' },
    operatingHours: [
      {
        day: { type: String },
        open: { type: String, default: '12:00 PM' },
        close: { type: String, default: '02:00 AM' },
        isOpen: { type: Boolean, default: true }
      }
    ],
    delivery: {
      isEnabled: { type: Boolean, default: true },
      deliveryCharge: { type: Number, default: 150 },
      freeDeliveryThreshold: { type: Number, default: 3500 },
      minOrderAmount: { type: Number, default: 1000 },
      estimatedTime: { type: String, default: '35 - 50 mins' }
    },
    ordering: {
      currency: { type: String, default: 'PKR (Rs.)' },
      taxPercentage: { type: Number, default: 0 },
      soundAlertEnabled: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

export default mongoose.model('Setting', settingSchema);
```

---

## 5. Zod Request Validation Architecture

All incoming POST/PUT payloads are validated before reaching controller logic using a clean, reusable middleware:

```javascript
// middlewears/validator.middlewear.js
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: result.error.flatten().fieldErrors
    });
  }
  req.body = result.data;
  next();
};
```

### Example Zod Validator for Customer Checkout:
```javascript
// validators/order.validators.js
import { z } from 'zod';

export const createOrderSchema = z.object({
  customer: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    phone: z.string().regex(/^03\d{9}$/, 'Enter a valid 11-digit Pakistani phone number (e.g., 03001234567)'),
    deliveryAddress: z.string().min(5, 'Address is required for delivery'),
    specialNotes: z.string().optional()
  }),
  fulfillmentType: z.enum(['delivery', 'takeaway', 'dine_in']),
  items: z.array(
    z.object({
      productId: z.string().min(1, 'Product ID is required'),
      variantName: z.string().min(1, 'Variant selection is required'),
      selectedExtras: z.array(z.string()).optional(),
      selectedDrinks: z.array(z.string()).optional(),
      quantity: z.number().int().min(1)
    })
  ).min(1, 'Order must contain at least 1 item'),
  paymentMethod: z.enum(['cod', 'easypisa', 'counter']),
  easypisaTxnId: z.string().optional()
});
```

---

## 6. End-to-End Operational Workflows

### A. Order Submission & Pricing Calculation
```
Customer Clicks "Place Order"
      │
      ▼
Backend receives: Items [{ productId, variantName, extraNames, quantity }]
      │
      ├─► Queries Product documents from MongoDB
      ├─► Validates that each product isAvailable === true
      ├─► Finds exact variant price matching variantName
      ├─► Sums extras matching extraNames
      ├─► Sums drink add-ons
      ├─► Calculates: ItemTotal = (VariantPrice + Extras + Drinks) * Quantity
      ├─► Adds delivery fee (checks if Subtotal >= freeDeliveryThreshold)
      │
      ▼
Locks entire calculation into snapshot array
      │
      ▼
Saves Order to MongoDB with orderNumber (e.g., KST-2611-1048)
      │
      ▼
Emits alert sound to Admin Dashboard & returns tracking URL to Customer
```

---

### B. EasyPaisa & COD Payment Verification Flow
1. **Cash on Delivery (COD):**
   - Default status: `payment.status: 'pending'`, `orderStatus: 'new'`.
   - Money is collected by the delivery rider upon handing over food.
   - Admin marks `payment.status: 'paid'` when the rider remits cash at the counter.
2. **EasyPaisa Integration (Simple & Reliable):**
   - Customer checkout shows the restaurant's EasyPaisa Account Title and Mobile Number.
   - Customer sends money via their EasyPaisa App and enters the 11-digit Transaction ID (TRX ID).
   - Order is submitted with `payment.method: 'easypisa'`, `payment.transactionId: 'TRX-12345678'`, `payment.status: 'pending'`.
   - Admin order details drawer highlights **"Verify EasyPaisa"** with the TRX ID.
   - Admin verifies on their merchant phone and clicks **"Confirm Payment"**.

---

### C. Kitchen Ticket (KOT) & Delivery Label Printing Architecture

Printing operates via lightweight, printable HTML templates optimized for standard **80mm and 58mm thermal receipt printers** (like Xprinter, Rongta, EPSON POS):

```
Admin clicks "Print KOT" or "Print Delivery Label"
      │
      ▼
Browser opens lightweight printable route: `/api/print/kot/:orderId`
      │
      ▼
CSS @media print forces 80mm width, monospaced font, 0 margins
      │
      ▼
Thermal printer prints instantly (No heavy PDF libraries required)
```

#### 1. Kitchen Order Ticket (KOT) Structure:
```text
================================================
           KHYBER SHINWARI TIKKA
               KITCHEN TICKET
================================================
Order ID: #KST-2611-1048
Time: 08:42 PM | Type: DELIVERY
------------------------------------------------
QTY   ITEM & PORTION              SPECIAL NOTES
------------------------------------------------
1x    Shinwari Mutton Karahi
      - Portion: 1 KG
      - Extras: Bone Marrow (Nalli)
      - Cooking: MILD SPICY

4x    Roghani Naan

1x    Mint Lassi
------------------------------------------------
Special Kitchen Note:
"Please pack gravy in separate spill-proof bag."
================================================
```

#### 2. Parcel Delivery Sticker Label Structure:
```text
================================================
           KHYBER SHINWARI TIKKA
       DELIVERY PARCEL ATTACHMENT
================================================
Order: #KST-2611-1048
Customer: Usman Tariq
Phone: 0300-5542190

Address:
House 42, Street 7, Sector F-11/2, Islamabad
------------------------------------------------
Items Count: 6 Items
Payment Method: CASH ON DELIVERY (COD)
------------------------------------------------
COLLECT CASH: Rs. 4,150
================================================
     Track order: khybershinwari.com/track
================================================
```

---

### D. Delivery Rider Management
1. **Order Ready:** Kitchen completes food preparation; admin sets status to `Ready`.
2. **Rider Assignment:** Admin enters or selects the rider's name & phone (e.g., `Arsalan - 0312-5551234`).
3. **Dispatch:** Admin clicks **"Out for Delivery"**.
4. **Live Customer Tracking:** Customer visits `/track/KST-2611-1048` and sees:
   - Current stage: *"Your food is on the way with rider Arsalan (0312-5551234)"*.
   - Estimated arrival time based on store settings.
5. **Completion:** Rider delivers food, collects cash, and admin clicks **"Mark Delivered"**.

---

## 7. Admin Dashboard Architectural Simplification

To keep the admin system straightforward for a non-technical restaurant manager:
1. **One-Click Order Statuses:** Instead of deep nested menus, the orders view features quick status-advancement buttons:
   - `[ New ]` → Click **"Accept & Cook"** → Becomes `[ Preparing ]`.
   - `[ Preparing ]` → Click **"Ready for Rider"** → Becomes `[ Ready ]`.
   - `[ Ready ]` → Click **"Dispatch"** → Becomes `[ Out for Delivery ]`.
   - `[ Out for Delivery ]` → Click **"Complete"** → Done.
2. **Unified Product Modal:** All pricing variants (Half KG, 1 KG) and extras belong directly inside the single product form. No separate complex screens.
3. **Clear Sound Chimes:** The dashboard plays an audible bell when a new order arrives, ensuring no missed orders during peak dinner rushes.

---

## 8. Summary Checklist Before Coding

- [ ] Connect MongoDB in `config/db.js` using Mongoose.
- [ ] Create Mongoose schemas (`Category`, `Product`, `DrinkAddon`, `Deal`, `Order`, `Setting`).
- [ ] Set up the 32 REST endpoints matching the 8 categories.
- [ ] Apply Zod validation middleware to all POST/PUT routes.
- [ ] Implement thermal KOT & Label printing route.
- [ ] Connect admin frontend to live backend APIs via Axios.
