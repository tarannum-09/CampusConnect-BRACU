# CampusConnect

CampusConnect is a CSE471 Group 6 web application with one React client, one Express backend, and one MongoDB database.

> **Central Branch:** **`merged_project`** is the primary central branch containing all four sections combined in the layer-based backend structure. Legacy branches remain untouched unless a specific branch needs changes.

## Sections

| Section | Code | Slug | Owner | Overview doc |
|---|---|---|---|---|
| **Khabar Dabar** (canteen pre-order & takeaway) | `kd` | `khabar-dabar` | Tarannuma Talukder | [`docs/khabar-dabar/overview.md`](docs/khabar-dabar/overview.md) |
| **Study Section** (academic help, escrow & consultations) | `st` | `study` | Talha Ali | [`docs/study/STUDY_GUIDE.md`](docs/study/STUDY_GUIDE.md) |
| **Mates & Mobility** (transport, restaurant, roommate & housemate matching) | `mm` | `mates-mobility` | Mehedi Hasan Jibon | [`docs/mates-mobility/overview.md`](docs/mates-mobility/overview.md) |
| **Business Section** (student shops, orders, analytics & reviews) | `bz` | `business` | Shah Ma Saiyara Srija | [`docs/business/overview.md`](docs/business/overview.md) |

See [`docs/module.md`](docs/module.md) for current progress, routes, collections, and **"Where to change"** tables across all four sections.

## Project layout (`merged_project`)

```text
CampusConnect-BRACU/
├── README.md                          This file
├── .gitignore                         Ignores node_modules/, .env, dist/, *.local.md
├── docs/
│   ├── instruction.md                 Shared team rules & architecture contract
│   ├── module.md                      Shared progress board (update every session)
│   ├── khabar-dabar/                  Khabar Dabar overview (archived Dec 4 snapshot)
│   ├── study/                         Study guide, feature analysis, bug log & Postman collection
│   ├── mates-mobility/                Mates & Mobility overview & Postman collection
│   └── business/                      Business overview & Postman collection
├── backend/                           One app-wide Express server (layer-based structure)
│   ├── package.json                   Single backend package.json ("type": "module")
│   ├── .env.example                   All backend env variables (placeholder values only)
│   ├── server.js                      Connects MongoDB, seeds defaults, mounts /api/<slug>
│   ├── config/
│   │   ├── db.js                      Shared MongoDB connection
│   │   └── <slug>/                    Section constants & gateway settings
│   ├── controllers/
│   │   ├── auth.controller.js         Shared admin login & approval
│   │   ├── student-auth.controller.js Shared email-code student login/registration
│   │   ├── demo-auth.controller.js    Shared rate-limited demo student login
│   │   └── <slug>/                    Section controllers
│   ├── middleware/
│   │   ├── auth.middleware.js         Shared requireLogin / requireRole JWT guards
│   │   └── index.js                   CORS, admin checks, asyncHandler, errorHandler
│   ├── models/
│   │   ├── user.model.js              Shared User model (users collection)
│   │   ├── auth-code.model.js         Shared email OTP code model
│   │   └── <slug>/                    Section Mongoose models (<Code>*, <code_>*)
│   ├── routes/
│   │   ├── auth.routes.js             Shared /api/auth/* routes
│   │   └── <slug>/
│   │       ├── index.js               Section router entry mounted at /api/<slug>
│   │       └── *.routes.js            Section sub-routes
│   ├── utils/
│   │   ├── auth-token.js, email.js, gmail.js, password.js
│   │   └── study/                     Study helper utilities
│   ├── seeds/
│   │   ├── demo-users.seed.js         Shared demo student accounts seed
│   │   └── <slug>/seed.js             Section demo data seeds (plus BZ seed helpers)
│   ├── tests/<slug>/                  Section unit tests (node --test)
│   └── scripts/<slug>/                Section one-off maintenance / seed scripts
└── client/                            One app-wide React 19 + Vite + Tailwind v4 app
    ├── package.json                   Includes chart.js & react-chartjs-2 (for Business analytics)
    ├── .env.example                   Optional client variables (e.g. VITE_GOOGLE_MAPS_API_KEY)
    └── src/
        ├── App.jsx                    Mounts shared pages & all four sections
        ├── shared/                    AuthPage, Dashboard, CampusNavigation, CampusAdmin, authApi
        └── sections/<slug>/           Section UI (index.jsx, api.js, components/)
```

**Important:** Put app-wide backend files directly inside `backend/<layer>/`, and section-specific backend files inside `backend/<layer>/<slug>/`. **Do not create `backend/shared/` or `backend/sections/`.** Client-wide code lives in `client/src/shared/`.

## Requirements

- Node.js (v20+) and npm
- MongoDB (local or Atlas)
- Configured `backend/.env` copied from `backend/.env.example`

## Run locally (Windows PowerShell)

### 1. Configure and start the backend

```powershell
Set-Location .\backend
npm install
Copy-Item .env.example .env
```

Run `Copy-Item` only once — never overwrite an existing `backend/.env`. Edit `backend/.env` and set at least `MONGO_URI` and a long random `JWT_SECRET` (default port is `1798`).

```powershell
npm run dev
```

Wait for `MongoDB connected (...)` and `Server running on port 1798`.

### 2. Start the client

In a second terminal:

```powershell
Set-Location .\client
npm install
npm run dev
```

Open `http://localhost:5173`. In local dev, Vite proxies `/api` requests to `http://localhost:1798` (override with `VITE_API_TARGET` if needed).

### 3. Optional admin dev server

```powershell
Set-Location .\client
npm run dev:admin
```

Runs at `http://localhost:5174`.

## Configuration and secrets

- Keep real credentials strictly inside your private `backend/.env` (and optional `client/.env`); never commit them.
- `backend/.env.example` documents every variable group with fake placeholders:
  - **Core:** `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`
  - **CampusConnect admin:** `CC_ADMIN_EMAIL`, `CC_ADMIN_PASSWORD`, `CC_ADMIN_RESET_PASSWORD`
  - **SMTP email codes:** `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
  - **Demo login:** `DEMO_LOGIN_ENABLED`, `DEMO_USER_1_*`, `DEMO_USER_2_*`, optional `DEMO_USER_3_*`
  - **Khabar Dabar:** `SEED_KD`, `KD_SSLCOMMERZ_STORE_ID`, `KD_SSLCOMMERZ_STORE_PASSWORD`, `KD_PUBLIC_API_URL`
  - **Study Section:** `SEED_ST`, `ST_SSLCOMMERZ_*`, `ST_SSLC_LIVE`, `ST_PUBLIC_API_URL`, `ST_COMMISSION_PERCENT`, `ST_AUTO_CONFIRM_HOURS`, `ST_GOOGLE_*`, `ST_SMS_*`, `ST_REMINDER_HOURS`
  - **Mates & Mobility:** `SEED_MM` (client optional: `VITE_GOOGLE_MAPS_API_KEY`)
  - **Business Section:** `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_USER`
- Business demo data script (run from `backend/`):
  ```powershell
  node scripts/business/seed-demo.js your-login-email@g.bracu.ac.bd
  ```

## Tests and production builds

Run all backend unit tests from `backend/`:

```powershell
node --test tests/khabar-dabar/*.test.js tests/mates-mobility/*.test.js tests/study/*.test.js
```

Build the client from `client/`:

```powershell
npm run build
npm run build:admin
```

## GitHub collaboration (`merged_project` workflow)

1. Clone the repository and start from the latest **`merged_project`** branch.
2. Create a task branch named `<code>/<type>-<short-name>` (e.g., `kd/feat-meal-hours`).
3. Stage only your `<layer>/<slug>/` backend folders, `client/src/sections/<slug>/`, `docs/<slug>/`, `docs/module.md`, and any approved shared files — never run `git add .` blindly.
4. Commit using `<code>: <what changed>` (or `shared: <what changed>` for approved shared edits).
5. Push your branch and open a Pull Request into **`merged_project`**. Leave legacy branches untouched unless a specific branch needs changes. Never force-push `merged_project`.

Never commit `.env`, passwords, tokens, `node_modules/`, or `*.local.md` private notes. Read [`docs/instruction.md`](docs/instruction.md) before contributing, and update [`docs/module.md`](docs/module.md) every session that changes code.
