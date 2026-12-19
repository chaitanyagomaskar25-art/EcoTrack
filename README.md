<div align="center">

# 🌿 EcoTrack

### Verifiable Carbon Footprint & Sustainability Management Platform

A full-stack **MERN** platform combining **deterministic emission calculations**, **interactive analytics**, **what-if reduction simulations**, **habit-building challenges**, **activity-backed goals**, and an **always-on 3D AI Eco Assistant** — built with a modern, responsive dark-forest glass UI.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=flat-square&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_/_Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Zod](https://img.shields.io/badge/Validation-Zod-3E67B1?style=flat-square)
![License](https://img.shields.io/badge/Status-Active_Development-059669?style=flat-square)

[Features](#-key-features) · [Architecture](#-system-architecture) · [Quick Start](#-local-development-setup) · [Demo Accounts](#-quick-fill-demo-accounts) · [API Reference](#-rest-api-reference) · [Deployment](#-deployment-guide)

</div>

---

## ✨ Why EcoTrack Stands Out

Most carbon trackers rely on black-box numbers or let LLMs guess emission math. **EcoTrack separates calculation integrity from AI guidance:**

- **Deterministic Server-Side Math:** Every CO₂e figure is computed on the backend from stored, versioned `EmissionFactor` records (`emissionsKgCO2e = quantity × factor`) — never by an LLM.
- **Explicit Auditability:** Each logged activity saves an immutable `factorSnapshot` (source name, URL, year, version, boundaries, and methodology note).
- **Safe, Anonymized AI Coaching:** The AI Eco Coach and floating assistant receive only anonymized category totals (never PII), cannot mutate database records, warn on off-topic prompts, and gracefully fall back to deterministic rule-based coaching when no LLM key is configured.
- **Production-Grade Security:** `HttpOnly` JWT cookies (no `localStorage` tokens), CSRF header verification, server-side token revocation on logout, Helmet headers, CORS origin allowlist, rate limiting, and strict Zod request validation.
- **Mobile-First Responsive UX:** Dark-forest glassmorphism, bottom quick-nav bar on mobile, slide-over chat history drawer, bottom-sheet modals, full-bleed animated forest imagery on mobile auth screens, and a custom 3D floating AI assistant.

---

## 🚀 Key Features

| Feature | Route | Description |
| --- | --- | --- |
| **Landing Experience** | `/` | Modern hero showcase, value propositions, and direct onboarding into EcoTrack. |
| **Authentication & Quick Fill** | `/login`, `/register` | Split-screen animated forest layout on desktop, full-bleed forest image on mobile, password visibility toggle, strength meter, and 1-click **Quick Fill** demo roles (Individual, Household, Business). |
| **Analytics Dashboard** | `/app/dashboard` | Real-time KPI totals, category coverage transparency (`"No data"` instead of fake zeros), daily/monthly trend charts, category breakdown via Recharts, recent logs, and goal snapshot. |
| **Carbon Calculator** | `/app/calculator` | Instant deterministic CO₂e calculations across transportation, electricity, fuel, and waste using active regional emission factors. |
| **Activity Tracker** | `/app/activities` | Full CRUD logbook with filtering, pagination, automatic server-side recalculation on edits, and snapshot provenance. |
| **Waste Management** | `/app/waste` | Tracks waste by both `wasteStream` (`wet`, `dry`, `recyclable`, `food`) and `treatmentMethod` (`landfill`, `recycling`, `composting`, `incineration`). |
| **Carbon Simulator** | `/app/simulator` | Side-by-side **what-if** modeling (e.g., car → rail, grid → renewable tariff, diesel generator → solar) with savable comparison scenarios. |
| **AI Eco Coach** | `/app/coach` | Multi-thread sustainability chatbot with MongoDB-persisted conversations, rename/delete controls, suggested prompts, personalized recommendations, off-topic warnings, and a mobile **History** slide-over drawer. |
| **Always-On Eco Assistant** | All `/app/*` pages | Bottom-right floating widget featuring a custom 3D eco mascot avatar, animated halo ring, persistent chat sessions, quick prompts, and link to the full Coach workspace. |
| **Sustainability Goals** | `/app/goals` | Activity-backed reduction goals (percentage or `kgCO₂e`) comparing baseline vs. target date ranges. |
| **Green Challenges** | `/app/challenges` | Preset and custom challenges with self-reported check-ins, progress bars, points, and one-time completion badges. |
| **Profile & Settings** | `/app/settings` | Interactive glass hero with cursor-tracking emerald spotlight, SVG profile-completion ring around the avatar, copy-email action, tabbed **Profile & Region / Security & Session** views, and a responsive **Edit Profile** modal (bottom sheet on mobile) with dirty-state detection. |

---

## 🏗 System Architecture

```mermaid
flowchart LR
    User["User Browser / Mobile"] --> Client["React 19 + Vite + Tailwind v4<br/>(Axios + Credentials + X-CSRF-Token)"]
    Client --> API["Express 4 REST API<br/>Helmet · CORS · Rate Limit · Zod"]
    API --> Auth["Auth Middleware<br/>HttpOnly JWT + CSRF + RevokedToken"]
    Auth --> Services["Domain Services<br/>Calculation · Factor Lookup · Simulator<br/>Goal Progress · AI Coach"]
    Services --> DB[("MongoDB Atlas<br/>Mongoose 8 ODM")]
    Services -. "Optional (anonymized totals only)" .-> LLM["External LLM API<br/>(Rule-based fallback if unset)"]
```

---

## 📂 Repository Structure

```text
EcoTrack/
├── client/                              # React 19 + Vite 6 + Tailwind CSS v4
│   ├── public/images/
│   │   ├── hero-forest-aerial.jpg       # Full-bleed animated forest backdrop
│   │   └── eco-assistant-avatar.jpg     # Custom 3D AI Eco Assistant mascot
│   ├── vercel.json                      # SPA rewrite rules for Vercel
│   ├── package.json
│   └── src/
│       ├── App.jsx                      # Lazy-loaded routes & layout shell
│       ├── index.css                    # Tailwind theme, animations & scrollbar
│       ├── context/
│       │   └── AuthContext.jsx          # HttpOnly cookie session state
│       ├── lib/
│       │   └── api.js                   # Axios instance with CSRF interceptor
│       ├── components/
│       │   ├── auth/RoleQuickFill.jsx   # 1-click demo role selector
│       │   ├── charts/EmissionsCharts.jsx
│       │   ├── layout/
│       │   │   ├── AppShell.jsx         # Sidebar, mobile nav & floating assistant
│       │   │   ├── AuthSplitLayout.jsx  # Desktop wave split / mobile full-image
│       │   │   └── ProtectedRoute.jsx
│       │   └── ui/
│       │       ├── FloatingEcoAssistant.jsx  # Always-on bottom-right AI widget
│       │       ├── Badge.jsx, Button.jsx, Card.jsx, ConfirmDialog.jsx
│       │       ├── BrandLogo.jsx, EmptyState.jsx, ForestBackground.jsx
│       │       ├── LoadingSpinner.jsx, PageHeader.jsx, StatCard.jsx
│       └── pages/
│           ├── LandingPage.jsx
│           ├── auth/ (LoginPage, RegisterPage)
│           └── app/  (Dashboard, Calculator, Activities, Waste, Simulator,
│                      Coach, Goals, Challenges, Settings)
├── server/                              # Node.js + Express 4 + Mongoose 8 + Zod
│   ├── package.json
│   ├── tests/                           # Vitest + Supertest integration suites
│   └── src/
│       ├── server.js                    # Entry point & DB bootstrap
│       ├── app.js                       # Express middleware & route mounting
│       ├── config/                      # env.js, db.js
│       ├── data/demoEmissionFactors.js  # Labelled DEMO emission factor dataset
│       ├── middleware/                  # auth.js, rateLimiters.js, errorHandler.js
│       ├── models/                      # User, RevokedToken, EmissionFactor,
│       │                                # Activity, Scenario, Goal, Challenge,
│       │                                # UserChallenge, CoachChat
│       ├── routes/                      # Express route modules (10 groups)
│       ├── controllers/                 # Domain request handlers
│       ├── services/                    # calculationService, factorLookupService,
│       │                                # simulatorService, goalProgressService,
│       │                                # aiCoachService
│       ├── validators/                  # Zod input & query schemas
│       ├── utils/                       # cookies.js, AppError.js
│       └── scripts/
│           ├── seedFactors.js           # Idempotent factor seeding (35 factors)
│           └── seedDemoUser.js          # Seeds all 3 Quick Fill demo accounts
├── render.yaml                          # Render Web Service blueprint
└── README.md
```

---

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router 7, Tailwind CSS v4, Recharts 2, Lucide React, Axios, React Hot Toast |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, Zod 3, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `dotenv` |
| **Database** | MongoDB / MongoDB Atlas |
| **AI Layer** | Server-side OpenAI-compatible chat completions endpoint with deterministic rule-based fallback |
| **Testing & Tooling** | Vitest, Supertest, Nodemon |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## 📐 Carbon Methodology & Data Integrity

1. **Deterministic Calculation Engine**
   All emissions are calculated on the backend:
   ```text
   emissionsKgCO2e = activityQuantity × applicableEmissionFactor
   ```
   Factors are matched by `(category, activityType, treatmentMethod, inputUnit, region)` with automatic fallback to `GLOBAL` when a regional factor is unavailable.

2. **Explicit DEMO Dataset Transparency**
   Seeded factors in `server/src/data/demoEmissionFactors.js` cover **35 records** across transportation, electricity (regional variants: `GLOBAL`, `US`, `UK`, `IN`), fuel (`lpg`, `petrol`, `diesel`, `natural_gas`), and waste pathways, all explicitly flagged `isDemo: true`. Replace with verified national/regulatory factors (**DEFRA/DESNZ**, **US EPA eGRID**, **CEA**, **IPCC EFDB**) prior to formal compliance reporting.

3. **No Double Counting on Waste**
   Waste logs require both a `wasteStream` (`wet`, `dry`, `recyclable`, `food`) and a `treatmentMethod` (`landfill`, `recycling`, `composting`, `incineration`). Recycling factors capture direct processing emissions only—avoided virgin production credits are excluded.

4. **Honest Analytics Coverage**
   Categories with no logged records appear as `"No data"` rather than misleadingly displaying `0 kg CO₂e`.

5. **AI Safety Boundary**
   The AI Coach receives anonymized category totals only—never email, name, or secrets—treats user prompts as untrusted text, flags off-topic questions with warning states, and never alters database calculations.

---

## 🔒 Security Architecture

- **HttpOnly Cookie Auth:** JWT tokens are issued inside `HttpOnly` cookies, eliminating token exposure to `localStorage`/XSS.
- **CSRF Protection:** State-changing requests (`POST`, `PATCH`, `DELETE`) require matching `X-CSRF-Token` verified server-side.
- **Logout Token Revocation:** Token `jti` values are persisted in `RevokedToken` so logged-out tokens cannot be replayed.
- **Password Hashing:** `bcryptjs` with **12 salt rounds**.
- **Defense-in-Depth:** `helmet` security headers, strict CORS allowlist (with local dev origin support), `express-rate-limit` on API and auth/AI routes, `trust proxy` enabled for Render, and **Zod** validation on every request body/query.

---

## ⚡ Quick Fill Demo Accounts

Both `/login` and `/register` include 1-click **Quick Fill** presets. After running `npm run seed:demo`, every demo role comes pre-populated with realistic activities, goals, simulator scenarios, challenges, and AI chat threads:

| Role | Display Name | Email | Password | Pre-Seeded Data |
| --- | --- | --- | --- | --- |
| **Individual** | Alex Rivera | `individual@ecotrack.app` | `DemoEcoTrack123!` | 11 activities, 2 goals, 2 scenarios, 2 challenges, 1 chat |
| **Household** | Maya Patel | `household@ecotrack.app` | `DemoEcoTrack123!` | 12 activities, 2 goals, 2 scenarios, 2 challenges, 1 chat |
| **Business** | GreenLeaf Studio | `business@ecotrack.app` | `DemoEcoTrack123!` | 12 activities, 2 goals, 2 scenarios, 2 challenges, 1 chat |

---

## 🛠 Local Development Setup

### Prerequisites
- **Node.js** 18+ and **npm**
- **MongoDB** (local instance or free **MongoDB Atlas** cluster)

### 1. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

**`server/.env`** *(copy from `server/.env.example`)*
```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/ecotrack?retryWrites=true&w=majority
JWT_SECRET=<strong-random-64-char-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5174

# Optional LLM integration (uses deterministic fallback when omitted)
AI_API_KEY=
AI_PROVIDER_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-4o-mini
```

**`client/.env`** *(copy from `client/.env.example`)*
```env
VITE_API_URL=http://localhost:5001/api
```
*(Match the port in `CLIENT_URL` and `VITE_API_URL` to your local Vite/Express ports.)*

### 3. Seed Emission Factors & Demo Accounts
```bash
# Required: upsert the 35 DEMO emission factors
npm run seed:factors --prefix server

# Optional (recommended): seed all 3 Quick Fill demo accounts with rich data
npm run seed:demo --prefix server
```

### 4. Start Development Servers
Run in two separate terminals:
```bash
# Terminal 1 — Backend API
npm run dev --prefix server

# Terminal 2 — Frontend Client
npm run dev --prefix client
```

### 5. Verify Health & Run Tests
```bash
# Backend integration tests (Vitest + Supertest)
npm test --prefix server

# Production frontend build check
npm run build --prefix client
```

---

## 🔌 REST API Reference

| Group | Method & Endpoint | Auth | Description |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Service & MongoDB connection status |
| **Auth** | `POST /api/auth/register` | Public | Register account, set `HttpOnly` JWT & CSRF cookies |
| **Auth** | `POST /api/auth/login` | Public | Rate-limited login, issue cookies |
| **Auth** | `POST /api/auth/logout` | CSRF | Revoke token `jti` & clear cookies |
| **Auth** | `GET /api/auth/me` | Cookie | Fetch authenticated user profile |
| **Users** | `PATCH /api/users/profile` | Cookie + CSRF | Update `name`, `accountType`, and `location` |
| **Carbon** | `GET /api/carbon/factors` | Cookie | List active emission factors |
| **Carbon** | `POST /api/carbon/calculate` | Cookie + CSRF | Deterministic CO₂e calculation preview |
| **Activities** | `GET /api/activities` | Cookie | List, filter & paginate logged activities |
| **Activities** | `POST /api/activities` | Cookie + CSRF | Create activity & compute emissions |
| **Activities** | `GET /api/activities/:id` | Cookie | Fetch owned activity with factor snapshot |
| **Activities** | `PATCH /api/activities/:id` | Cookie + CSRF | Update activity & recalculate emissions |
| **Activities** | `DELETE /api/activities/:id` | Cookie + CSRF | Delete owned activity |
| **Analytics** | `GET /api/analytics/summary` | Cookie | Totals, coverage, recent logs & goal summary |
| **Analytics** | `GET /api/analytics/trends` | Cookie | Daily or monthly emissions time series |
| **Analytics** | `GET /api/analytics/categories` | Cookie | Category totals & percentage shares |
| **Simulator** | `POST /api/simulator/calculate` | Cookie + CSRF | Baseline vs. simulated comparison |
| **Simulator** | `POST /api/simulator/scenarios` | Cookie + CSRF | Save simulation scenario |
| **Simulator** | `GET /api/simulator/scenarios` | Cookie | List saved scenarios |
| **Simulator** | `DELETE /api/simulator/scenarios/:id` | Cookie + CSRF | Delete owned scenario |
| **AI Coach** | `POST /api/ai/recommendations` | Cookie + CSRF | Personalized tips (LLM or rule-based fallback) |
| **AI Coach** | `GET /api/ai/chats` | Cookie | List saved chat threads |
| **AI Coach** | `POST /api/ai/chats` | Cookie + CSRF | Create a new chat thread |
| **AI Coach** | `GET /api/ai/chats/:id` | Cookie | Load thread message history |
| **AI Coach** | `PATCH /api/ai/chats/:id` | Cookie + CSRF | Rename chat thread |
| **AI Coach** | `DELETE /api/ai/chats/:id` | Cookie + CSRF | Delete chat thread |
| **AI Coach** | `POST /api/ai/chat` | Cookie + CSRF | Send message & persist assistant reply |
| **Goals** | `GET /api/goals` | Cookie | List goals with activity-backed progress |
| **Goals** | `POST /api/goals` | Cookie + CSRF | Create reduction goal |
| **Goals** | `PATCH /api/goals/:id` | Cookie + CSRF | Update owned goal |
| **Goals** | `DELETE /api/goals/:id` | Cookie + CSRF | Delete owned goal |
| **Challenges** | `GET /api/challenges` | Cookie | List preset & custom challenges + stats |
| **Challenges** | `POST /api/challenges` | Cookie + CSRF | Create custom challenge |
| **Challenges** | `POST /api/challenges/:id/join` | Cookie + CSRF | Join challenge |
| **Challenges** | `POST /api/challenges/:id/progress` | Cookie + CSRF | Log check-in & award completion badge once |

---

## ☁️ Deployment Guide

### 1. MongoDB Atlas
1. Create a free **M0** cluster and a database user.
2. Allow network access (Render outbound IPs or `0.0.0.0/0` with strong credentials).
3. Seed emission factors (and optionally demo accounts) once:
   ```bash
   npm run seed:factors --prefix server
   npm run seed:demo --prefix server
   ```

### 2. Backend on Render (`server/`)
1. Deploy using [`render.yaml`](render.yaml) (Root Directory: `server`, Build: `npm install`, Start: `npm start`, Health Check: `/api/health`).
2. Set environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `AI_API_KEY` *(optional)*, `AI_PROVIDER_URL`, `AI_MODEL`

### 3. Frontend on Vercel (`client/`)
1. Import the repository with **Root Directory** set to `client` (Framework: **Vite**, Build: `npm run build`, Output: `dist`).
2. [`client/vercel.json`](client/vercel.json) automatically handles SPA route rewrites.
3. Add environment variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Redeploy so the API base URL is compiled into the production bundle.

---

<div align="center">

Built for transparent, actionable climate tracking · **EcoTrack**

</div>
