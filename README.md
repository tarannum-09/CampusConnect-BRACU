# CampusConnect

CampusConnect is a CSE471 Group 6 web application with one React client, one Express backend, and one MongoDB database. It is organized into four student-owned sections:

- **Khabar Dabar (`kd`)** — browse canteen meals, pre-order, pay, and collect at a pickup pillar.
- **Study Section (`st`)** — academic help and consultation.
- **Mates & Mobility (`mm`)** — transport, restaurant, roommate, and housemate matching.
- **Business Section (`bz`)** — student business listings and services.

See [`docs/module.md`](docs/module.md) for each section's current progress and routes. The application uses section-specific URLs and database collections; for example, Khabar Dabar uses `/api/khabar-dabar` and `kd_` collections.

## Project layout

```text
backend/                         One app-wide Express server (layer-based structure)
  config/                        db.js + <slug>/ section configs
  controllers/                   app-wide auth controllers + <slug>/ section controllers
  models/                        user/auth-code models + <slug>/ section models
  middleware/                    app-wide auth and error middleware
  routes/                        auth.routes.js + <slug>/ (index.js + *.routes.js)
  utils/                         app-wide helpers + optional <slug>/ helpers
  seeds/                         demo-users.seed.js + <slug>/ seed data
  tests/<slug>/                  section unit tests
  scripts/<slug>/                optional section maintenance/seed scripts
client/
  src/shared/                    Client-wide screens and helpers
  src/sections/<slug>/           One folder for each section's client
docs/
  instruction.md                 Team rules
  module.md                      Shared feature progress board
  <slug>/                        Committed section documents
```

**Important:** the backend root layer folders (`config/`, `controllers/`, `models/`, `routes/`, `middleware/`, `utils/`, `seeds/`) are shared by the whole application. Put app-wide backend files directly inside those folders, and put section-specific backend code in `<layer>/<slug>/` subfolders. **Do not create `backend/shared/` or `backend/sections/`.** The client-wide shared folder is `client/src/shared/`.

## Requirements

- Node.js and npm
- MongoDB (local or Atlas)
- A copy of the backend environment example, configured for your own machine

## Run locally (Windows PowerShell)

### 1. Configure and start the backend

In the first terminal:

```powershell
Set-Location .\backend
npm install
Copy-Item .env.example .env
```

Run `Copy-Item` only once. If `backend\.env` already exists, do not overwrite it. Edit that private file and set at least `MONGO_URI` and a long random `JWT_SECRET`. The example uses port `1798` and the database name `campusconnect`.

Start the backend:

```powershell
npm run dev
```

Keep this terminal open. The server should connect to MongoDB and report that it is listening on port `1798`.

### 2. Start the student client

In a second terminal:

```powershell
Set-Location .\client
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). During local development, the client proxies `/api` requests to `http://localhost:1798`. If your backend uses a different port, set `VITE_API_TARGET` for the Vite process.

### 3. Start the admin client (optional)

In another terminal:

```powershell
Set-Location .\client
npm run dev:admin
```

This normally runs at `http://localhost:5174`.

## Configuration and secrets

- Keep real credentials only in your own `backend/.env`; never commit it or send it to teammates.
- `backend/.env.example` contains placeholders and is safe to commit. Replace example values locally.
- Student email codes need working SMTP settings. SSLCOMMERZ payments need active sandbox credentials and a publicly reachable HTTPS backend callback URL.
- For deployment, configure environment variables in the hosting provider: backend `CLIENT_ORIGIN`, `KD_PUBLIC_API_URL`, and required service credentials; client `VITE_API_URL` should point to the deployed backend.
- `.gitignore` excludes `.env` files, `*.local.md`, dependencies, and generated build output. Never force-add secrets.

## Tests and production builds

Run backend tests from `backend/`:

```powershell
node --test
```

Build the student and admin clients from `client/`:

```powershell
npm run build
npm run build:admin
```

## GitHub collaboration

The team uses **one shared CampusConnect repository**. Invite members through the repository's **Settings → Collaborators** page (or add the team in the organization's repository settings).

1. Clone the team repository and start from the latest **`merged_project`** branch (the central primary branch for CampusConnect).
2. Create a branch named `<code>/<type>-<short-name>`, such as `kd/feat-meal-hours`.
3. Stage only your section folders and specifically approved shared files. Review `git status` before committing; do not use `git add .` blindly.
4. Commit with `<code>: <what changed>`, such as `kd: add meal hours`.
5. Push your branch and open a Pull Request into **`merged_project`**. `merged_project` is the central protected branch; do not push directly or force-push it without team approval, and leave legacy branches untouched unless a specific branch needs changes. Each PR needs one review.

Never commit `.env`, passwords, tokens, or `*.local.md` private notes. Read [`docs/instruction.md`](docs/instruction.md) before contributing, and update your own section of `docs/module.md` when work changes.
