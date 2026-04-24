# 🚀 SME Logistics Hub

A full-stack, production-ready PERN (PostgreSQL, Express, React, Node.js) platform that connects local Small & Medium Businesses with professional delivery partners. Built for a hackathon demo, it features AI-powered demand intelligence, a bitmask-based smart dispatch engine, real-time order tracking, and a role-based multi-tenant architecture.

---

## ✨ Key Features

### Multi-Role Platform
- **👤 Customers** — Browse storefronts, add to cart, place orders, and track deliveries in real-time on a live map.
- **🏪 Business Owners** — Manage stores & products, assign a preferred delivery partner, view AI demand insights & inventory suggestions.
- **🚴 Delivery Partners** — View assigned deliveries, mark orders as out-for-delivery or delivered, broadcast live GPS location.
- **🛡️ Admins** — Platform-wide financial overview, earnings & commission tracking.

### Smart Dispatch Engine (Bitmasking)
The core of the logistics system uses **bitwise operations** to instantly match delivery partners to orders.

- Each delivery partner stores an integer `attributesMask` encoding their capabilities (e.g., `IS_ACTIVE | HAS_CAR | REGION_NORTH`).
- Each order stores a `requirementsMask`.
- The engine filters thousands of partners in **O(1) per check** using a single `&` operation.
- Orders are geographically clustered into batches, then routed using a **TSP (Travelling Salesman Problem) nearest-neighbor solver** to minimize delivery distance and carbon emissions.

### AI-Powered Features (Google Gemini)
- **Demand Insights** — AI analyzes order history and predicts high-demand products & peak time slots.
- **Inventory Suggestions** — Recommends stock actions (Increase/Maintain/Decrease) per product.
- **AI Chat Assistant** — Business owners can ask natural language questions about their store performance.

### Real-Time Tracking (Socket.IO)
- Delivery partners broadcast their GPS location every 2 seconds.
- Customers see live pin movement on a Leaflet + OpenStreetMap map.

### Financial Ledger
- Every order automatically creates a ledger transaction.
- **10% Platform Commission** is deducted, with remaining split into Business Earnings and Delivery Fees.
- Admin sees platform-wide totals; Business Owners and Delivery Partners see their own payouts.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS v3, React Router v6 |
| **Backend** | Node.js, Express 5, TypeScript |
| **Database** | PostgreSQL (via Supabase), Prisma ORM |
| **Real-time** | Socket.IO |
| **AI** | Google Gemini API (`@google/genai`) |
| **Maps** | Leaflet, OpenStreetMap, OSRM Routing API |
| **Auth** | JWT (JSON Web Tokens) + bcryptjs |
| **Validation** | Zod |

---

## 📁 Project Structure

```
google_solution/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database models & enums
│   │   └── seed.ts             # Demo data seeder
│   └── src/
│       ├── config/             # DB connection (Prisma Client)
│       ├── controllers/        # Request handlers
│       ├── middleware/         # Auth, Role, Error, Validation
│       ├── routes/             # API route definitions
│       ├── services/           # Business logic
│       │   ├── deliveryEngine.ts  # Bitmask dispatch + TSP solver
│       │   ├── routing.service.ts # Nearest-neighbor TSP algorithm
│       │   ├── ai.service.ts      # Gemini AI integration
│       │   └── finance.service.ts # Ledger & earnings logic
│       └── server.ts           # Express app & Socket.IO setup
└── frontend/
    └── src/
        ├── components/         # Reusable UI (ProtectedRoute, DeliveryRoute map)
        ├── contexts/           # AuthContext, CartContext, SocketContext
        └── pages/              # Role-specific dashboard pages
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js v20.x
- A [Supabase](https://supabase.com) account (free tier works)
- A [Google AI Studio](https://aistudio.google.com) API key for Gemini

### 1. Clone & Install
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment Variables
Create a `backend/.env` file with the following:
```env
# Get both URLs from Supabase Dashboard → Settings → Database
# "Transaction" pooler URL (port 6543) for the app
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"

# "Session" direct URL (port 5432) for Prisma migrations
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

PORT=5000
JWT_SECRET="your_strong_jwt_secret_here"

# Get from https://aistudio.google.com/
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 3. Set Up the Database
```bash
cd backend

# Push the schema to Supabase
npx prisma db push

# Seed with demo users, stores, products, and orders
npx prisma db seed
```

### 4. Run the Application
Open **two terminal windows**:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# → Server running on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# → App running on http://localhost:5173
```

---

## 🧪 Demo Accounts

After seeding, you can log in with any of these pre-built accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.com` | `password123` |
| Business Owner | `business@demo.com` | `password123` |
| Delivery Partner | `delivery@demo.com` | `password123` |
| Customer | `customer1@demo.com` | `password123` |

---

## 🔌 API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login and receive JWT |
| `GET` | `/api/stores` | List all stores (public) |
| `POST` | `/api/orders` | Place a new order |
| `GET` | `/api/deliveries/my-deliveries` | Delivery partner's active deliveries |
| `PUT` | `/api/deliveries/:id/status` | Update delivery status |
| `GET` | `/api/finance/earnings` | Get earnings summary (role-aware) |
| `GET` | `/api/ai/demand-insights/:storeId` | AI-generated store insights |
| `GET` | `/api/users/partners` | List all delivery partners |

---

## ⚙️ Architecture Highlights

### Bitmask Dispatch Engine
```
Partner attributesMask:  0b00000111  (IS_ACTIVE | IS_AVAILABLE | HAS_CAR)
Order requirementsMask:  0b00000100  (REQUIRES_CAR)

Check: (0b00000111 & 0b00000100) === 0b00000100  ✅ ELIGIBLE
```

### Automatic Delivery Assignment
When a Business Owner sets a **Preferred Delivery Partner** for their store, every new customer order is **instantly** auto-assigned to that partner with status `ACCEPTED` — no manual dispatch needed.

### Role-Based Access Control
All protected routes use a two-layer middleware:
1. `authenticate` — Verifies the JWT and attaches `req.user`
2. `authorizeRoles(...roles)` — Checks the user's role against the allowed list

---

## 📄 License

MIT
