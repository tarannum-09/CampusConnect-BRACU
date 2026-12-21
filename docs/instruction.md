# CampusConnect: Rules for AI Assistants and Members

**Audience:** any AI coding assistant (Claude, ChatGPT, Copilot, Cursor, or any MCP-connected agent) working for **any** member of CSE471 Group 6, and the members themselves.
**Location:** `docs/instruction.md` (central branch: **`merged_project`**). Everyone pulls from `merged_project`. Nobody edits this file alone: a change needs all four members to agree.

> **Goal:** four people build four sections of **one** app. Each section stays **separate**, and every line is **simple enough for a student to explain and change live** during the modification test. If a rule here conflicts with a "clever" idea, the rule wins.

---

## 0. Words used in this project (read this first)

| Word | Meaning | Examples |
|---|---|---|
| **Section** | One member's part of CampusConnect. There are four. Each has `<slug>/` subfolders across the backend layers, a client folder, a URL prefix, and a database prefix. | Khabar Dabar, Study Section, Mates & Mobility, Business Section |
| **Module 1 / 2 / 3** | The three feature stages from *Assignment 01: Functional Requirements*. **Every** member has features in each Module. | Module 1 = first feature set of every section |
| **Feature** | One numbered item inside a Module (for example "Module 2, feature 3"). | |
| **Shared** | Code used by all sections (login, dashboard, navbar, CampusAdmin, database connection). Owned by the whole team. | |

So "Khabar Dabar, Module 2" means: the Module 2 features of the Khabar Dabar section. **Never use "module" to mean a section.**

---

## 1. What an AI assistant must do every session

**At the start**
1. Read `docs/instruction.md` and `docs/module.md`.
2. Find out which **section** the member owns (table in section 3). If unclear, **ask**. Never guess.
3. If the member has a private notes file (`*.local.md`), read it too. It adds detail for their section but **never overrides this file**.

**While working**
4. Edit only the owner's `<layer>/<slug>/` backend folders, `client/src/sections/<slug>/`, `docs/<slug>/`, and app-wide shared files when the task requires them. Never touch another section's folders.
5. Write code the way section 7 says: plain, small, commented.
6. After each change, explain it in plain words along the path **screen -> API call -> route -> controller -> model -> collection**. The member must be able to repeat it in front of an instructor.

**Before finishing**
7. Update `docs/module.md` (section 10): feature checkboxes, routes, collections, new variables, new packages, and one changelog line.
8. If you added an environment variable, add it to `backend/.env.example` (or `client/.env.example`) with a fake value.
9. Give the member a commit message in the format `<code>: <what changed>` and remind them to run tests and check the feature live.

**Ask first (never silently do):** add an npm package; rename or delete a public route; change shared login behavior; change a model that another section reads; rename a collection.

---

## 2. The six rules

1. **One repository, one backend server, one client app, one MongoDB database.** No separate projects, no second database.
2. **One section = `<slug>/` subfolders inside each backend layer + one folder under `client/src/sections/<slug>/`.** Nothing of the section lives anywhere else.
3. **Sections never import from each other.** App-wide backend code lives directly inside `backend/{config,controllers,middleware,models,routes,utils,seeds}/`; never create `backend/shared/` or `backend/sections/`. Client-wide code lives in `client/src/shared/`.
4. **Everything a section creates carries its code:** URL prefix, collection names, model names, environment variables, branch names, commit messages.
5. **Login is built once in the app-wide backend.** Put it in the root `controllers/`, `routes/`, `models/`, `middleware/`, and `utils/` folders. Sections use that login and never build their own or read passwords directly.
6. **No secrets in Git.** `.env` files and `*.local.md` files are never committed.

---

## 3. The four sections

| Section | Owner | Code | Slug (folder and URL name) |
|---|---|---|---|
| Khabar Dabar (canteen pre-order and takeaway) | Tarannuma Talukder | `kd` | `khabar-dabar` |
| Study Section | Talha Ali | `st` | `study` |
| Mates & Mobility | Mehedi Hasan Jibon | `mm` | `mates-mobility` |
| Business Section | Shah Ma Saiyara Srija | `bz` | `business` |

Use the code and slug exactly as written.

---

## 4. Folder structure (`merged_project`)

```text
CampusConnect-BRACU/
├── README.md                          how to run everything
├── .gitignore                         must contain: node_modules/  .env  dist/  *.local.md
├── docs/
│   ├── instruction.md                 this file (shared rules)
│   ├── module.md                      shared progress board (update every session)
│   └── <slug>/                        committed docs: overview.md, Postman collection, screenshots
├── backend/
│   ├── package.json                   ONE package.json for the whole backend ("type": "module")
│   ├── .env.example                   every variable, fake values only
│   ├── server.js                      connects MongoDB, mounts each section with ONE line
│   ├── config/
│   │   ├── db.js                      the one MongoDB connection
│   │   └── <slug>/                    section constants & gateway settings
│   ├── controllers/
│   │   ├── auth.controller.js         app-wide admin login & approvals
│   │   ├── student-auth.controller.js app-wide email-code student registration & login
│   │   ├── demo-auth.controller.js    app-wide rate-limited demo student login
│   │   └── <slug>/                    section request handling + validation
│   ├── middleware/
│   │   ├── auth.middleware.js         requireLogin, requireRole
│   │   └── index.js                   cors, requireAdmin, requireKhabarDabarAdmin, asyncHandler, errorHandler
│   ├── models/
│   │   ├── user.model.js              app-wide User model (users)
│   │   ├── auth-code.model.js         app-wide email OTP model (auth_codes)
│   │   └── <slug>/                    section database schemas
│   ├── routes/
│   │   ├── auth.routes.js             app-wide /api/auth/* routes
│   │   └── <slug>/
│   │       ├── index.js               default-exports ONE Express Router for the section
│   │       └── *.routes.js            URL -> controller (no logic)
│   ├── utils/
│   │   ├── auth-token.js, email.js, gmail.js, password.js
│   │   └── <slug>/                    optional section-specific helpers
│   ├── seeds/
│   │   ├── demo-users.seed.js         app-wide demo student account seed
│   │   └── <slug>/seed.js             optional section demo data
│   ├── tests/<slug>/                  section unit tests (*.test.js)
│   └── scripts/<slug>/                optional one-off section maintenance/seed scripts
└── client/
    ├── package.json                   single client package.json
    ├── .env.example                   optional VITE_* variables (placeholders only)
    └── src/
        ├── main.jsx
        ├── App.jsx                    checks pathname and mounts shared pages + sections
        ├── shared/                    AuthPage, Dashboard, CampusNavigation, CampusAdmin, CampusAdminSales, CampusModeration, authApi
        └── sections/<slug>/           index.jsx, api.js, components/, assets/
```

Each member **owns** their `<slug>/` subfolder inside each backend layer (`config/`, `controllers/`, `models/`, `routes/`, `seeds/`, plus optional `utils/`, `tests/`, `scripts/`) and `client/src/sections/<slug>/`. Files directly inside `backend/<layer>/` and `client/src/shared/` are shared team code.

> **Do not create `backend/shared/` or `backend/sections/`.** The `backend/` root layer folders hold app-wide files directly at the top level and each section's files inside `<layer>/<slug>/`. The `shared/` folder is for client-wide code at `client/src/shared/` only.

---

## 5. How a section plugs in (the contract)

### Backend
`backend/routes/<slug>/index.js` default-exports **one Express Router**. `backend/server.js` mounts it with one line:

```js
app.use("/api/khabar-dabar", khabarDabarRouter);
```

URLs are always `/api/<slug>/<things>` (lowercase, plural nouns: `/foods`, `/orders`).

### Frontend
`client/src/sections/<slug>/index.jsx` default-exports **one React component** that renders the section's screens. `client/src/App.jsx` mounts it by checking `window.location.pathname` (e.g., `/khabar-dabar`, `/study`, `/mates-mobility`, `/business`) and rendering `<CampusNavigation path={path} />` above the section component.

Inside each section, use hash routes (`#/...`), query params (`?tab=...`), or local state so sections do not conflict with top-level routes.

### What app-wide code gives every section
| Need | Backend | Client |
|---|---|---|
| Must be logged in | `backend/middleware/auth.middleware.js` (`requireLogin`) | `App.jsx` redirects to `/login` when `getAuth().token` is missing |
| Must be admin | `requireRole("campus_admin")` or section-scoped check (`role === "admin" && section === "<slug>"`) | `getAuth().user` role/section check (e.g., `isAdmin` prop in `App.jsx`) |
| Who is the user? | `backend/models/user.model.js`; `req.user` = `{ id, name, studentId, email, role, section, tag }` | `getAuth()` / `saveAuth()` / `clearAuth()` from `client/src/shared/authApi.js` (stored in `sessionStorage`) |
| Call the API | n/a | Section's own `client/src/sections/<slug>/api.js` sending `Authorization: Bearer <token>` (shared screens use `authApi` in `client/src/shared/authApi.js`) |
| Database connection | Already connected in `backend/server.js` via `backend/config/db.js` | n/a |

Backend section files import common code from parent layer folders (for example `../../middleware/auth.middleware.js` or `../../models/user.model.js`) and sibling section layers via `../../<layer>/<slug>/...`. Do not copy app-wide login or user code into a section.

### Roles
- **user:** a verified, registered person (`tag`: `student` or `faculty`). Every user can use all four sections. There is no anonymous visitor access.
- **admin:** manages their **own** section's data. Always check `req.user.role === "campus_admin" || (req.user.role === "admin" && req.user.section === "<slug>")`.
- **campus_admin:** CampusConnect-wide administrator who approves pending section admins and businesses, views cross-section summaries, and moderates Mates safety reports.

A user never sees admin screens and an admin only manages their own section. The role always comes from the verified login token, never from a client button.

### Sign-in
- **Students:** register/log in with a one-time emailed verification code (`POST /api/auth/request-code` and `POST /api/auth/verify-code`, sent via SMTP), or use seeded demo student accounts when `DEMO_LOGIN_ENABLED=true` (`POST /api/auth/demo-login`, rate-limited).
- **Section admins:** separate email/password registration (`POST /api/auth/register/admin`), approved once by `campus_admin`, then normal login (`POST /api/auth/login`).
- **Session isolation:** tokens are stored in `sessionStorage` (`campusconnect-auth`) so student and admin tabs can stay signed in separately.

---

## 6. Database rules

- **One database** (`MONGO_URI` in each person's own `backend/.env`).
- **Prefix collections and model names with your section code:**

```js
export const KdFood = mongoose.model("KdFood", foodSchema, "kd_foods");
```

- Examples: `KdFood`/`kd_foods`, `StTopic`/`st_topics`, `MmPost`/`mm_posts`, `BzBusiness`/`bz_businesses`. Two sections defining the same model name would crash the server.
- **Never read or write another section's collections.** For user data use the app-wide `User` model (`users`).
- Seed scripts run only if the section's flag is `true` (e.g., `SEED_KD=true`, `SEED_ST=true`, `SEED_MM=true`) **and** target data is empty. Seeds never delete data.
- Never drop a collection or the database.

---

## 7. Code style: simple on purpose

The member must be able to read any file and explain it. Write for a beginner.

**Language and tools**
- Plain JavaScript (ES modules). **No TypeScript.** No classes, decorators, generics, or metaprogramming.
- React with `useState` and `useEffect` only. No state libraries, no `useReducer`, no custom context.
- Tailwind classes for styling. No CSS-in-JS.

**Structure**
- Backend flow is always **route -> controller -> model**. No "services", "repositories", or extra layers.
- One idea per file. A file over about 150 lines gets split.
- One function = one job, about 30 lines at most. The name says the job: `addFood`, `getOrders`, `placeOrder`.
- One React component per file. File name = component name (`AdminOrders.jsx`).
- Mark backend feature blocks with matching comments where used: `// ===== FEATURE: <name> - START =====` and `// ===== FEATURE: <name> - END =====`.

**Readability**
- Start every file with a short plain-English comment: what it does and who uses it.
- Put a comment above each function: what it does, not how.
- Prefer plain `if` statements over clever one-liners. No nested ternaries. Use clear names (`pickupTime`, not `pt`).
- Validate input with plain `if` checks and clear messages. Do not add a validation library.
- Do not add a package for something a few lines can do. If one is truly needed, ask first and record it in `docs/module.md`.

**API conventions**
- Methods: `GET` read, `POST` create, `PUT` full update, `PATCH` small update, `DELETE` remove.
- Errors always look like `{ "message": "..." }`. Status codes: `200` ok, `201` created, `400` bad input, `401` not logged in, `403` wrong role, `404` not found, `500` server error.
- Never trust the client: check every input on the server.

**Safety**
- No passwords, tokens, keys, or connection strings in code.
- Remove `console.log` debugging and dead code before finishing.
- Never use `eval`, never build database queries from raw user text, never log personal data.

---

## 8. Environment variables

- Shared: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `CC_ADMIN_*`, `EMAIL_*`, `DEMO_*`.
- Section variables start with the section code: `KD_...`, `ST_...`, `MM_...`, `GMAIL_...` (Business Gmail API). Seed flags: `SEED_KD`, `SEED_ST`, `SEED_MM`.
- Client variables start with `VITE_`.
- Every variable appears in `.env.example` with a fake value, in the same change that starts using it.

---

## 9. Git rules (`merged_project`)

```bash
git checkout merged_project && git pull        # start from the latest central branch
git checkout -b kd/feat-pickup-token           # one branch per task
git add backend/config/khabar-dabar backend/controllers/khabar-dabar backend/models/khabar-dabar backend/routes/khabar-dabar backend/seeds/khabar-dabar client/src/sections/khabar-dabar docs/module.md
# Add each approved app-wide path explicitly when the task changes shared code.
git commit -m "kd: add pickup token"
git pull --rebase origin merged_project        # bring in teammates' work
git push -u origin kd/feat-pickup-token        # then open a Pull Request into merged_project
```

- **`merged_project`** is the central primary branch for CampusConnect; changes arrive through a Pull Request with one review. Legacy branches (including old `main` and earlier section branches) remain untouched unless a specific branch needs changes.
- Branch: `<code>/<type>-<short-name>` (types: `feat`, `fix`, `docs`, `refactor`). Commit: `<code>: <what changed>`. Shared changes use `shared:`.
- **Add only your own folders and specifically approved app-wide files.** Never `git add .` blindly.
- Conflicts may happen in shared files (`backend/server.js`, `backend/controllers/`, `backend/models/`, `backend/routes/`, `backend/middleware/`, `backend/utils/`, `backend/seeds/`, `client/src/App.jsx`, `client/src/shared/*`, `docs/module.md`, `backend/.env.example`). Keep **both** sides' lines, run the app, continue. Never delete a teammate's line to make a conflict go away. Never force-push `merged_project`.
- Tag each Module submission: `git tag module1-submission && git push --tags`.

**Pull Request checklist (paste into every PR)**
```text
- [ ] Only my section folders changed (or I explained the shared change)
- [ ] URLs start with /api/<slug>; collections and models use my code prefix
- [ ] No .env, secrets, or node_modules committed
- [ ] New variables are in .env.example
- [ ] docs/module.md is updated (feature checkboxes, routes, changelog)
- [ ] I ran backend tests and client build and tested the changed feature
- [ ] I can explain the change from screen to database
```

---

## 10. `docs/module.md`: the progress board

`docs/module.md` is the single place where everyone sees what is built, **per section and per Module (1, 2, 3)**.

- **Every session that changes anything updates it.** No exceptions.
- Edit **only your own section's block** (and a shared line only if you changed shared code with approval). Never delete or rewrite another member's text.
- Features are copied from *Assignment 01*. Tick `[x]` only when the feature works end to end and you tested it. If you cut a feature, mark `[-]` and write why.
- Changelog lines go at the top of the section's changelog (newest first): `YYYY-MM-DD | who | what changed`.
- Each section block must contain: owner, feature checklists for Module 1, 2 and 3, routes, collections, pages, environment variables, packages added, a **"Where to change"** table (feature -> exact files), and known issues.

---

## 11. Merging an existing standalone project into this structure

1. Do not copy the old project folder in. Create your `<slug>/` subfolders inside each backend layer (`config/`, `controllers/`, `models/`, `routes/`, `seeds/`, optional `utils/`, `tests/`, `scripts/`) and `client/src/sections/<slug>/`, then move files into them.
2. Rename URLs to include the slug (`/api/foods` -> `/api/khabar-dabar/foods`) and update the client's API calls.
3. Rename models and collections with the code prefix (`Food` -> `KdFood` / `kd_foods`).
4. Delete your own `package.json`, `.env`, and database connection file. Use the shared ones; ask before adding packages.
5. Replace any login code of your own with the shared login.
6. Run everything, test every endpoint and screen, update `docs/module.md`, open the PR into `merged_project`.
7. After the merge, pull `merged_project` and run it again to check the other sections still work.

---

## 12. Live modification test readiness

During the test, the instructor asks for a small change in the member's section while watching. Every section must allow:

- Finding a feature in under 30 seconds using the **"Where to change"** table in `docs/module.md`.
- Starting from a clean clone: `npm install`, copy `.env.example` to `.env`, `npm run dev`.
- Showing their own history: `git log --oneline --grep "<code>:"`.
- Making a typical change safely on a branch: add a field (model, validation, form, display), add a validation rule, add a filter.

---

## 13. Definition of done (per section, per Module)

- Every feature of that Module that is in scope works against MongoDB Atlas and survives a server restart.
- Validation and clear error messages are in place.
- Screens work on phone, tablet, and desktop.
- Postman collection and screenshots are saved in `docs/<slug>/postman/`, and the section's project overview is in `docs/<slug>/overview.md`.
- `docs/module.md` is up to date and the work is merged to `merged_project` through a reviewed PR.

---

## 14. If a rule blocks you

Stop and ask the member. If a rule here needs to change, all four members must agree first. Do not work around it.
