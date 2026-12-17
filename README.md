# SubTrack – Smart Subscription Management System

A web application that shows all of a person's recurring subscriptions in one place, adds up what they cost per month, warns before renewals and when a monthly budget is exceeded. It was built for the course *Project: Software Engineering (CSEMCSPSE01)* at IU International University of Applied Sciences (MERN stack: MongoDB, Express, React, Node.js). Version 1.0 is the final submission (Phase 3).

- **Live application:** https://subtrack-nikhil.onrender.com (hosted on Render's free plan; after a quiet period the first request can take up to about 50 seconds while the instance wakes up)
- **Repository:** https://github.com/Nikhil7979/SubTrack
- **Demo login:** given in the submission file `Chavan-Nikhil_10253727_CSEMCSPSE01_P3_S_Links.txt`, not in this repository.

## Features

| Area | What it does |
|---|---|
| Accounts | Registration, login, logout, password change, password reset by e-mailed link (valid 24 h, single use). Passwords are hashed with bcrypt, sessions use a JWT (2 h) that is invalidated on logout and password change. |
| Subscriptions | Add, edit, delete; categories; billing cycle (weekly to yearly); search and filter by status and category. |
| Overview | Monthly total, share of the monthly budget, renewals in the next 30 days, latest notifications. |
| Analytics | Spending by category and the most expensive subscriptions (Chart.js). |
| Notifications | Renewal reminders (lead time per subscription) and budget alerts at 90 % and 100 %. A scheduler checks at start-up and every hour. Each alert is created once and can be e-mailed. |
| Settings | Name, display currency (converts all prices and the budget), monthly budget. |

## Architecture

Layered: React client → Express routes → controllers → services → Mongoose models → MongoDB.

```
client/src      React 18 + Vite front end
server/src
  routes/       HTTP routes and input validation
  controllers/  request and response handling
  services/     business logic (auth, subscriptions, notifications, mail, currency)
  models/       Mongoose schemas (users, subscriptions, notifications)
  middleware/   JWT authentication, validation, error handling
server/tests    Jest + Supertest tests (in-memory MongoDB)
server/seed     demo and load-test data
Dockerfile      multi-stage image: builds the client, serves it from the API
docker-compose.yml   MongoDB + application
render.yaml     Render blueprint for the hosted version
```

In production one container serves both the API (`/api/...`) and the built React client.

## Run with Docker (recommended)

Requirements: Docker Desktop (or Docker Engine with the Compose plugin).

```bash
docker compose up --build
```

Open http://localhost:5001. Stop with `Ctrl+C`, then `docker compose down`. Data is kept in the Docker volume `mongo-data`; `docker compose down -v` deletes it as well.

Without mail settings, e-mails (password reset, reminders, budget alerts) are printed to the console of the `app` container instead of being sent.

## Run without Docker (development)

Requirements: Node.js 22 (20 or newer works), and MongoDB (the Compose file can provide it, or use a free MongoDB Atlas cluster).

```bash
# 1. database
docker compose up -d mongo

# 2. API on http://localhost:5001
cd server
cp .env.example .env        # set JWT_SECRET to a long random string
npm install
npm run dev

# 3. client on http://subtrack.localhost:5173 (second terminal)
cd client
npm install
npm run dev
```

On macOS, port 5000 is used by AirPlay Receiver, therefore the API uses port 5001.

## Configuration

All settings are environment variables (see `server/.env.example`). Nothing secret is stored in the repository.

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | secret for signing tokens (required in production) |
| `CLIENT_ORIGIN` | address the app is opened at; used for links in e-mails |
| `MAIL_FROM` | sender address |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | optional SMTP server |
| `BREVO_API_KEY` | optional e-mail over the Brevo HTTPS API (used on the hosted version, because Render's free plan blocks SMTP ports) |
| `REMINDER_INTERVAL_MINUTES` | minutes between scheduler runs (default 60) |

## Tests

```bash
cd server
npm test
```

The command uses an in-memory MongoDB and needs no setup. Version 1.0 has 61 tests in 6 suites (authentication, subscriptions, notifications, utilities, mail, static serving).

## Test data and load test

```bash
cd server
npm run seed                                  # one demo user with 10 subscriptions
npm run seed -- --users 100 --per-user 10     # load-test data
npm run seed -- --clean                       # remove the load-test users again
```

Run the seed script only against a database you can afford to change.

## Deployment

`render.yaml` describes the Render web service. Render builds the `Dockerfile` from the `develop` branch and uses `/api/health` as health check. The database is MongoDB Atlas (free M0); its connection string, the mail API key and the other variables are entered in the Render dashboard. UptimeRobot calls `/api/health` every five minutes.

## API overview

`POST /api/auth/{register,login,logout,forgot-password,reset-password,change-password}`, `GET|PUT /api/auth/me`
`GET|POST /api/subscriptions`, `GET|PUT|DELETE /api/subscriptions/:id`, `GET /api/subscriptions/{summary,analytics}`
`GET|PUT /api/budget`, `GET /api/notifications`, `POST /api/notifications/check`, `PUT /api/notifications/:id/read`
`GET /api/health`

## Known limitations

The final report (Section 8.4) lists 14 items of technical debt. The main ones: the CSV export is not implemented, there are no automated front-end tests, the free hosting is slow on the first request after idle time, there is no rate limit on login, and e-mails are sent through Brevo without an own domain.
