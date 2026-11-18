# SubTrack – Smart Subscription Management System

MERN web application developed for *Project: Software Engineering (CSEMCSPSE01)*.

## Architecture
Layered, as documented in the Phase 1 report: Presentation (React) → API (routes/controllers) → Business logic (services) → Data (Mongoose models).

```
server/src
  routes/        HTTP routes + input validation
  controllers/   request/response handling
  services/      business logic (auth, subscriptions, summary)
  models/        Mongoose schemas (User, Subscription)
  middleware/    JWT auth, validation, error handling
client/src       React (Vite) front end
```

## Implemented (v0.4)
| Requirement | Feature |
|---|---|
| FR-01, FR-02 | Registration and login (bcrypt + JWT) |
| FR-03 | Logout that invalidates the token server-side |
| FR-04 | Password reset by e-mailed link (valid 24 h, single use) |
| FR-05–FR-08 | Subscription add / edit / delete and dashboard |
| FR-09, FR-15 | Categories; search and filter by status and category |
| FR-10, FR-11 | Per-subscription reminder lead time; reminder e-mails (Nodemailer) |
| FR-12, FR-13 | Monthly budget; notifications at 90 % and 100 % |
| FR-14 | Charts (Chart.js): spend by category, top subscriptions |
| (extra) | Account settings: name, display currency (all ~160 ISO currencies), budget, password change |
| (extra) | Changing the currency converts all prices and the budget at the current exchange rate (Exchange Rate API, needs internet) |
| (extra) | Show/Hide button on every password field; after registering you are asked to log in ("Account created successfully") |
| (extra) | Sidebar interface: Overview, Subscriptions, Analytics, Notifications, Account settings |
| NFR-03, NFR-08 | Password hashing, per-user data isolation, validation |
| NFR-09 | Index on `userId`, seed script for 100 users × 10 subscriptions |
| NFR-10 | Docker Compose (MongoDB + API) |

Not implemented: FR-16 CSV export (Won't Have), cloud deployment (planned for the Finalization phase).

E-mail: without `SMTP_*` settings in `server/.env`, e-mails are printed in the API console instead of sent. This is enough to demonstrate FR-04, FR-11 and FR-13.

## API overview
`POST /api/auth/{register,login,logout,forgot-password,reset-password,change-password}` · `GET|PUT /api/auth/me`
`GET|POST /api/subscriptions` · `GET|PUT|DELETE /api/subscriptions/:id` · `GET /api/subscriptions/{summary,analytics}`
`GET|PUT /api/budget` · `GET /api/notifications` · `POST /api/notifications/check` · `PUT /api/notifications/:id/read`

## Run locally
Requirements: Node.js 20+, and either Docker or a free MongoDB Atlas cluster.

```bash
# 1. Database (option A: Docker)
docker compose up -d mongo
# option B: create an Atlas cluster and put its connection string in server/.env

# 2. API
cd server
cp .env.example .env        # then set JWT_SECRET
npm install
npm run seed                # optional demo data: demo@subtrack.test / Password123!
npm run dev

# 3. Client (new terminal)
cd client
npm install
npm run dev                 # opens http://subtrack.localhost:5173
```

On macOS, port 5000 is used by AirPlay Receiver, so the API uses port 5001.

## Tests
```bash
cd server && npm test       # uses an in-memory MongoDB, no setup needed
```

## Load data for NFR-09
`npm run seed -- --users 100 --per-user 10`
