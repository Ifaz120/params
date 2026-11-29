# Params

**Classes, tasks, shifts and money in one private workspace.**

Params is a full-stack web app for students and early-career people who are juggling a course load, part-time work and a tight budget at the same time. It brings a weekly study routine, a task list, a calendar, work shifts and an income and expense ledger into one place, and connects them so that information entered once shows up wherever it is needed.

**Live demo:** https://params-web.vercel.app

> The backend runs on a free Render instance that sleeps when it is not in use. The first request after a period of inactivity can take about 50 seconds while the server wakes up. After that, it responds normally.

---

## The problem

A typical student with a part-time job keeps their week in several disconnected places:

- **The class timetable** is a PDF or a photo on their phone. When a lecture is cancelled or moved for one day, the timetable doesn't change, so they have to remember the exception themselves.
- **Assignments and deadlines** live in a notes app or a paper planner, separate from the timetable, so it is hard to see which course is getting crowded.
- **Work shifts** arrive in a group chat or a rota app. Working out what a week of shifts will actually pay means multiplying hours by the hourly rate by hand.
- **Money** is tracked in a spreadsheet, if at all. Hourly jobs often pay late (weekly, fortnightly, or "at the end of the month"), so it is easy to lose track of which shifts have been paid and how much the employer still owes.
- **The calendar** only holds what was typed into it. Shifts, deadlines and classes all have to be copied in by hand, or they never appear.

Each tool works on its own. The trouble is that nothing connects them, so answering "what do I have on Thursday, and can I afford this?" means checking four apps.

## The solution

Params replaces those separate tools with six connected areas: **Home, Study, Tasks, Balance, Calendar and Work**.

- **A routine that handles exceptions.** In Study you set up your weekly routine once (academic and personal). If a single day is different, you add an override for that date only, and the rest of the week stays the same.
- **Tasks linked to courses.** A task can be attached to a course and given a due date and priority. If you delete a course, its tasks and routine entries are kept and simply unlinked.
- **Shifts that turn into income.** In Work, a shift records the date, the hours and the hourly rate. When you mark it as completed you say whether you have been paid. If you have, its earnings are added to Balance as an income transaction. If not, it goes on an **Owed to you** list until you mark it as paid, and you can record one payment that covers several shifts.
- **One calendar built from everything.** The Calendar shows your own events together with work shifts, task due dates and routine entries (including that day's overrides), without any copying.
- **A home page for today.** Home shows what is next, today's schedule, your current balance and shortcuts for adding a task, shift, event or transaction.

## Key features

**Study**
- Courses with optional code, credits, instructor and description
- Separate weekly routines for academic and personal time
- Overrides for one date that replace that day's routine entries

**Tasks**
- Tasks with category (academic, personal, project, other), optional course, due date and priority
- Filter by status (to do, overdue, done), category and priority, and search by title

**Balance**
- Income and expense transactions with categories and notes
- Total income, total expenses and the overall balance
- Browse by week, month or all time, with a breakdown by category
- An "Owed to you" list of completed shifts that have not been paid yet

**Work**
- Scheduled and completed shifts with duration and hourly rate
- Complete a shift as paid or owed. Pay several owed shifts at once, or reopen a shift (its earnings are removed from Balance)

**Calendar**
- Month grid and agenda views
- Your own events (all-day or timed, with categories) shown alongside shifts, task due dates and routine entries

**Account**
- Sign in with Google
- Profile with country, currency and timezone (the currency is only used to label amounts; nothing is converted)
- Welcome step for new accounts, and a short guided tour for each page that can be replayed
- Light, dark and system themes
- Download all your data as a JSON file
- Sign out of every device at once
- Permanently delete your account and all its data (you confirm by typing your email address)

## Tech stack

**Client** (`client/`)
- Next.js 16 (App Router) and React 19, written in TypeScript
- Tailwind CSS 4 and daisyUI 5
- Radix UI Dialog, Motion (animation), Lucide icons
- Sonner (toast notifications) and Driver.js (product tours)

**Server** (`server/`)
- Node.js and Express 5 (JavaScript, CommonJS)
- MongoDB with Mongoose 9
- Zod for request validation
- `google-auth-library` for verifying Google sign-in, `jsonwebtoken` for sessions
- Helmet, CORS, `cookie-parser`, `express-rate-limit`, Morgan
- Tests: Node's built-in test runner, Supertest and `mongodb-memory-server`

**Hosting:** client on Vercel, server on Render, database on MongoDB Atlas (all on free tiers).

## Project structure

```
params/
├── client/                    Next.js front end
│   ├── app/
│   │   ├── (auth)/            Login and register pages
│   │   ├── (onboarding)/      Welcome step for new accounts
│   │   ├── (dashboard)/       home, study, tasks, balance, calendar, work, settings, help
│   │   ├── context/           Auth and theme providers
│   │   ├── privacy/, terms/   Legal pages
│   │   └── layout.tsx         Root layout
│   ├── components/            Shared UI (dialogs, forms, navigation, settings, tours)
│   ├── hooks/                 Formatting and product tour hooks
│   ├── lib/                   API client, formatting, date periods, tour content
│   ├── public/                Static assets
│   └── next.config.ts         Includes the optional /api proxy
│
└── server/                    Express API
    ├── src/
    │   ├── config/            Database, cookie, environment and proxy settings
    │   ├── controllers/       Request handlers for each area
    │   ├── middleware/        Auth check, rate limiters, error handlers
    │   ├── models/            Mongoose schemas
    │   ├── routes/            Route definitions, mounted under /api
    │   ├── validation/        Zod schemas
    │   ├── app.js             Builds the Express app (no DB connection, so tests can import it)
    │   └── server.js          Loads .env, checks it, connects to MongoDB, starts listening
    ├── tests/                 API tests against an in-memory MongoDB
    └── .env.example
```

### API overview

All routes are under `/api`. Everything except `/api/health` and the sign-in routes requires a signed-in session.

| Route | Purpose |
|---|---|
| `GET /api/health` | Health check |
| `/api/auth` | Google sign-in, sign out, current user |
| `/api/study` | Courses, weekly routines, date overrides, the effective schedule for a date |
| `/api/assignments` | Tasks |
| `/api/transactions` | Transactions and the balance summary |
| `/api/work-shifts` | Shifts: create, complete, pay, reopen, delete |
| `/api/calendar-events` | The user's own calendar events |
| `/api/calendar` | Combined calendar for a date range |
| `/api/account` | Profile, tours, sign out everywhere, data export, account deletion |

## Running locally

### Prerequisites

- **Node.js 20 or newer**
- **pnpm** for the client (`npm install -g pnpm`); the server uses npm
- **A MongoDB database that supports transactions.** Completing and paying shifts, deleting courses and deleting accounts use MongoDB transactions, which need a replica set. A free MongoDB Atlas cluster works. A plain standalone local `mongod` does not.
- **A Google OAuth client ID** of type "Web application", created in Google Cloud Console. Add `http://localhost:3000` to its authorised JavaScript origins.

### 1. Clone the repository

```bash
git clone <repository-url>
cd params
```

### 2. Set up the server

```bash
cd server
npm install
cp .env.example .env
```

Fill in `.env` (see [Environment variables](#environment-variables)), then start the API:

```bash
npm run dev      # restarts automatically when files change
# or
npm start
```

The API listens on `http://localhost:5000`. Open `http://localhost:5000/api/health` to check that it is running.

The server checks its required variables at startup and stops with a clear message if any are missing.

### 3. Set up the client

In a second terminal:

```bash
cd client
pnpm install
```

Create a file called `.env.local` in `client/` with the client variables listed below, then start the development server:

```bash
pnpm dev
```

Open `http://localhost:3000`.

Other client scripts: `pnpm build`, `pnpm start` and `pnpm lint`.

### 4. Run the tests

```bash
cd server
npm test
```

The tests start their own in-memory MongoDB replica set, so they don't need a database connection or a `.env` file, and they never touch a real database.

## Environment variables

Never commit `.env` or `.env.local` files. Both are ignored by git.

### Server (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign session tokens. Use a long random string (32+ characters) |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID, used to verify Google sign-in tokens |
| `CLIENT_URL` | In production | The deployed client's address, allowed by CORS (`http://localhost:3000` is always allowed) |
| `PORT` | No | Port to listen on. Defaults to `5000` |
| `TRUST_PROXY_HOPS` | No | Production only: how many proxies sit in front of the server (1 to 3, default 1). Needed so rate limiting sees each visitor's real IP address |
| `PASSWORD_AUTH_ENABLED` | No | Leave unset. Email and password sign-in stays off (see Design decisions) |

To generate a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Client (`client/.env.local`)

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | In development | The API's address including `/api`, for example `http://localhost:5000/api`. Leave unset in production so requests go through the `/api` proxy |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes | The same Google OAuth client ID the server uses |
| `API_ORIGIN` | In production | The server's address without `/api` (for example `https://your-server.onrender.com`). When set, Next.js forwards `/api/*` requests to it. Read at build time |

## Design decisions

- **Google sign-in only, with sessions in an httpOnly cookie.** The server verifies the Google ID token, then issues a 7-day JWT stored in an httpOnly cookie that page scripts cannot read. Each token carries a version number stored on the user, so "sign out everywhere" invalidates every session at once. Email and password routes exist, but they are switched off until email verification and password reset are in place, so nobody can register an account with someone else's email address.
- **Same-site API through a proxy.** In production the browser only talks to the Vercel site. Next.js rewrites `/api/*` to the Render server, so the session cookie is first-party and isn't blocked by browsers that refuse third-party cookies, such as Safari on iPhone.
- **Strict per-user data isolation.** The user ID always comes from the verified session, never from the request body or URL, and every query is scoped to it. Every model that holds user data is registered in a single list, which data export and account deletion both use. A test fails if a new model is added without being registered there.
- **MongoDB transactions where several records must change together.** Completing, paying or reopening a shift creates or removes its income transaction in the same database transaction as the shift itself, so the shift list and the balance can't disagree. Deleting a course or an account is handled the same way.
- **Layered request protection.** Helmet sets security headers, CORS only allows the known client, and API responses are sent with `Cache-Control: no-store`. A general rate limit (300 requests per 15 minutes per IP) protects the whole API, and a stricter limit allows only 10 failed sign-in attempts per 15 minutes. Input for study, tasks, transactions, shifts and profile changes is validated with Zod schemas, and unexpected errors return a generic message instead of a stack trace.

## Screenshots

_Screenshots coming soon._
