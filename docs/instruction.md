# CampusConnect: Rules for AI Assistants and Members

**Audience:** any AI coding assistant (Claude, ChatGPT, Copilot, Cursor, or any MCP-connected agent) working for **any** member of CSE471 Group 6, and the members themselves.
**Location:** `docs/instruction.md` (central branch: `merged_project`). Everyone pulls from `merged_project`. Nobody edits this file alone: a change needs all four members to agree.

> **Goal:** four people build four sections of **one** app. The code of each section stays **separate**, and every line is **simple enough for a student to explain and change live** during the modification test. If a rule here conflicts with a "clever" idea, the rule wins.

---

## 0. Words used in this project (read this first)

| Word | Meaning | Examples |
|---|---|---|
| **Section** | One member's part of CampusConnect. There are four. Each has a folder, a URL prefix, and a database prefix. | Khabar Dabar, Study Section, Mates & Mobility, Business Section |
| **Module 1 / 2 / 3** | The three feature stages from *Assignment 01: Functional Requirements*. **Every** member has features in each Module. | Module 1 = first feature set of every section |
| **Feature** | One numbered item inside a Module (for example "Module 2, feature 3"). | |
| **Shared** | Code used by all sections (login, dashboard, database connection). Owned by the whole team. | |

So "Khabar Dabar, Module 2" means: the Module 2 features of the Khabar Dabar section. **Never use "module" to mean a section.**

---

## 1. What an AI assistant must do every session

**At the start**
1. Read this file and `module.md`.
2. Find out which **section** the member owns (table in section 3). If unclear, **ask**. Never guess.
3. If the member has a private notes file (`*.local.md`), read it too. It adds detail for their section but **never overrides this file**.

**While working**
4. Edit the owner's section folder and app-wide backend folders only when the task needs them. Never touch another section's folder.
5. Write code the way section 7 says: plain, small, commented.
6. After each change, explain it in plain words along the path **screen -> API call -> route -> controller -> model -> collection**. The member must be able to repeat it in front of an instructor.

**Before finishing**
7. Update `module.md` (section 10): feature checkboxes, routes, collections, new variables, new packages, and one changelog line.
8. If you added an environment variable, add it to `backend/.env.example` (or `client/.env.example`) with a fake value.
9. Give the member a commit message in the format `<code>: <what changed>` and remind them to run and test the feature.

**Ask first (never silently do):** add an npm package; rename or delete a public route; change shared login behavior; change a model that another section reads; rename a collection.

---

## 2. The six rules

1. **One repository, one backend server, one client app, one MongoDB database.** No separate projects, no second database.
2. **One section = one set of section-named folders (`<slug>/`) in each backend layer and one folder on the client.** Nothing of the section lives anywhere else.
3. **Sections never import from each other.** App-wide backend code lives in categorized folders directly under `backend/`; never create `backend/shared/`. Client-wide code lives in `client/src/shared/`.
4. **Everything a section creates carries its code:** URL prefix, collection names, model names, environment variables, branch names, commit messages.
5. **Login is built once in the app-wide backend.** Put it in the appropriate root `controllers/`, `routes/`, `models/`, `middleware/`, and `utils/` folders. Sections use that login and never build their own, read passwords, or talk to Google directly.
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

## 4. Folder structure

```text
campusconnect/
├── README.md                 how to run everything
├── .gitignore                must contain: node_modules/  .env  dist/  *.local.md
├── docs/
│   ├── instruction.md        this file (shared rules)
│   ├── module.md             shared progress board (update every session)
│   └── <slug>/               each member's committed documents: overview, Postman collection, screenshots
├── backend/
│   ├── package.json          ONE package.json for the whole backend ("type": "module")
│   ├── .env.example          every variable, fake values only
│   ├── server.js             connects the database, mounts each section with ONE line
│   ├── config/
│   │   ├── db.js             the one MongoDB connection
│   │   └── <slug>/           section constants & config (lists, allowed values, payment settings)
│   ├── controllers/
│   │   ├── auth.controller.js          app-wide auth controllers (and student-auth, demo-auth)
│   │   └── <slug>/           section request handling + validation
│   ├── middleware/           app-wide authentication and request middleware
│   ├── models/
│   │   ├── user.model.js     app-wide user model (plus auth-code.model.js)
│   │   └── <slug>/           section database schemas
│   ├── routes/
│   │   ├── auth.routes.js    app-wide authentication routes
│   │   └── <slug>/
│   │       ├── index.js      collects this section's routes (default-exports one Express Router)
│   │       └── *.routes.js   URL -> controller (no logic)
│   ├── utils/
│   │   ├── email.js          app-wide helpers (auth-token, password, gmail, email)
│   │   └── <slug>/           optional section-specific helpers
│   ├── seeds/
│   │   ├── demo-users.seed.js app-wide demo account seed
│   │   └── <slug>/seed.js    optional section demo data
│   ├── tests/<slug>/         section unit tests (*.test.js)
│   └── scripts/<slug>/       optional one-off section maintenance/seed scripts
└── client/
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx           one route line per section
        ├── shared/           header, footer, login state, API helper, CampusAdmin
        └── sections/
            └── <slug>/       e.g. khabar-dabar/
                ├── index.jsx     the section's page routes
                ├── api.js        calls to /api/<slug>/...
                ├── components/   screens and small pieces
                └── assets/       images
```

Each member **owns** their `<slug>/` subfolder inside each backend layer (`backend/config/<slug>/`, `backend/controllers/<slug>/`, `backend/models/<slug>/`, `backend/routes/<slug>/`, `backend/seeds/<slug>/`, plus optional `utils/<slug>/`, `tests/<slug>/`, `scripts/<slug>/`) and `client/src/sections/<slug>/`. Files directly under each `backend/<layer>/` directory are app-wide; files under `client/src/shared/` are shared client code.

> **Do not create `backend/shared/` or `backend/sections/`.** The `backend/` root layer folders (`config/`, `controllers/`, `models/`, `routes/`, `middleware/`, `utils/`, `seeds/`) hold app-wide files directly at the top level and each section's files inside `<layer>/<slug>/` subfolders. The `shared/` folder is for client-wide code at `client/src/shared/` only.

---

## 5. How a section plugs in (the contract)

### Backend
`backend/routes/<slug>/index.js` default-exports **one Express Router**. `server.js` mounts it with one line:

```js
app.use("/api/khabar-dabar", khabarDabarRouter);
```

URLs are always `/api/<slug>/<things>` (lowercase, plural nouns: `/foods`, `/orders`).

### Frontend
`client/src/sections/<slug>/index.jsx` default-exports **one React component** that renders the section's pages. `App.jsx` mounts it with one line:

```jsx
<Route path="/khabar-dabar/*" element={<KhabarDabar />} />
```

Inside the section, use **relative** links so the section can move without edits.

### What app-wide code gives every section
| Need | Backend | Client |
|---|---|---|
| Must be logged in | `backend/middleware/auth.middleware.js` (`requireLogin`) | `<RequireLogin>` |
| Must be admin | `backend/middleware/auth.middleware.js` (`requireRole`) | `<RequireRole role="admin">` |
| Who is the user? | `backend/models/user.model.js`; `req.user` = `{ id, name, studentId, email, role, tag }` | `useAuth()` returns `{ user, logout }` |
| Call the API (adds the login token) | n/a | `apiFetch("/api/<slug>/...")` |
| Database connection | already connected in `server.js` | n/a |

Backend section files import common code from the parent layer folder (for example `../../middleware/auth.middleware.js` or `../../models/user.model.js`), and sibling layers via `../../<layer>/<slug>/...`. Client sections may import common client code from `@/shared/...`. Do not copy app-wide login or user code into a section.

### Roles (from Assignment 01)
- **user:** a verified, registered person. `tag` says `student` or `faculty`. Every user can use all four sections. There is no anonymous visitor access.
- **admin:** manages their own section's data (for example Khabar Dabar's menu and orders). Check both `req.user.role === "admin" && req.user.section === "<slug>"` or `req.user.role === "campus_admin"`.
- **campus_admin:** CampusConnect-wide administrator who approves section admins/businesses and views cross-section summaries and Mates safety moderation.

A user never sees admin screens and an admin never sees user-only screens. The role comes from the login, never from a button.

### Sign-in
Students sign in with their BRAC University Google account (`@g.bracu.ac.bd`). Registration collects name, student ID (8 digits, for example `22201798`), and the Google email. Google handles the password and 2-step verification; sections never see them.

---

## 6. Database rules

- **One database** (`campusconnect`). The connection string is `MONGO_URI` in each person's own `.env`.
- **Prefix collections with your code and name them explicitly:**

```js
export const KdFood = mongoose.model("KdFood", foodSchema, "kd_foods");
```

- **Prefix model names too** (`KdFood`, `StTopic`, `MmPost`, `BzListing`). Two sections both defining `Order` would crash the server.
- **Never read or write another section's collections.** For user data use the app-wide `User` model.
- Seed scripts run only if the section's own flag is `true` (for example `SEED_KD=true`) **and** the collection is empty. A seed never deletes data.
- Never drop a collection or the database.

---

## 7. Code style: simple on purpose

The member must be able to read any file and explain it. Write for a beginner.

**Language and tools**
- Plain JavaScript (ES modules). **No TypeScript.** No classes, decorators, generics, or metaprogramming.
- React with `useState` and `useEffect` only. No state libraries, no `useReducer`, no custom context (login state is the only shared context).
- Tailwind classes for styling. No CSS-in-JS.

**Structure**
- Backend flow is always **route -> controller -> model**. No "services", "repositories", or extra layers.
- One idea per file. A file over about 150 lines gets split.
- One function = one job, about 30 lines at most. The name says the job: `addFood`, `getOrders`, `placeOrder`.
- One React component per file. File name = component name (`AdminOrders.jsx`).
- Mark each backend feature block with matching comments: `// ===== FEATURE: <name> - START =====` and `// ===== FEATURE: <name> - END =====`. Keep each pair around one feature's related code.

**Readability**
- Start every file with a short plain-English comment: what it does and who uses it.
- Put a comment above each function: what it does, not how.
- Prefer plain `if` statements over clever one-liners. No nested ternaries. Use clear names (`pickupTime`, not `pt`).
- Validate input with plain `if` checks and clear messages. Do not add a validation library.
- Do not add a package for something a few lines can do. If one is truly needed, ask first and record it in `module.md`.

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

- Shared: `PORT`, `MONGO_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `CLIENT_ORIGIN`. Owned by the shared owner.
- Section variables start with the section code: `KD_...`, `ST_...`, `MM_...`, `BZ_...`. Seed flags: `SEED_KD`, `SEED_ST`, `SEED_MM`, `SEED_BZ`.
- Client variables start with `VITE_`.
- Every variable appears in `.env.example` with a fake value, in the same change that starts using it.

---

## 9. Git rules

```bash
git checkout merged_project && git pull        # start from the latest central branch
git checkout -b kd/feat-pickup-token           # one branch per task
git add backend/config/khabar-dabar backend/controllers/khabar-dabar backend/models/khabar-dabar backend/routes/khabar-dabar backend/seeds/khabar-dabar client/src/sections/khabar-dabar docs/module.md
# Add each approved app-wide path explicitly when the task changes shared backend code.
git commit -m "kd: add pickup token"
git pull --rebase origin merged_project        # bring in teammates' work
git push -u origin kd/feat-pickup-token        # then open a Pull Request into merged_project
```

- **`merged_project`** is the central primary branch for CampusConnect; changes arrive through a Pull Request with one review. Legacy branches (including old `main` and earlier section branches) remain untouched unless a specific branch needs changes.
- Branch: `<code>/<type>-<short-name>` (types: `feat`, `fix`, `docs`, `refactor`). Commit: `<code>: <what changed>`. Shared changes use `shared:`.
- **Add only your own folders and specifically approved app-wide files**. Never `git add .` blindly.
- Conflicts may happen in app-wide backend files and other shared files (`server.js`, `backend/controllers/`, `backend/models/`, `backend/routes/`, `backend/middleware/`, `backend/utils/`, `backend/seeds/`, `App.jsx`, `docs/module.md`, `backend/.env.example`). Keep **both** sides' lines, run the app, continue. Never delete a teammate's line to make a conflict go away. Never force-push `merged_project`.
- Tag each Module submission: `git tag module1-submission && git push --tags`.

**Pull Request checklist (paste into every PR)**
```text
- [ ] Only my section folders changed (or I explained the shared change)
- [ ] URLs start with /api/<slug>; collections and models use my code prefix
- [ ] No .env, secrets, or node_modules committed
- [ ] New variables are in .env.example
- [ ] module.md is updated (feature checkboxes, routes, changelog)
- [ ] I ran backend and client and tested the changed feature
- [ ] I can explain the change from screen to database
```

---

## 10. `module.md`: the progress board

`module.md` is the single place where everyone sees what is built, **per section and per Module (1, 2, 3)**.

- **Every session that changes anything updates it.** No exceptions.
- Edit **only your own section's block** (and a shared line only if you changed shared code with approval). Never delete or rewrite another member's text.
- Features are copied from *Assignment 01*. Tick `[x]` only when the feature works end to end and you tested it. If you cut a feature, mark `[-]` and write why.
- Changelog lines go at the top of the section's changelog (newest first): `YYYY-MM-DD | who | what changed`.
- Each section block must contain: owner, feature checklists for Module 1, 2 and 3, routes, collections, pages, environment variables, packages added, a **"Where to change"** table (feature -> exact files), and known issues.

The **"Where to change"** table saves the member in the live modification test: when asked "add a field to food", they open it and know the exact files.

---

## 11. Merging an existing standalone project into this structure

1. Do not copy the old project folder in. Create your `<slug>/` subfolders inside each backend layer (`config/`, `controllers/`, `models/`, `routes/`, `seeds/`, optional `utils/`, `tests/`, `scripts/`) and `client/src/sections/<slug>/`, then move files into them.
2. Rename URLs to include the slug (`/api/foods` -> `/api/khabar-dabar/foods`) and update the client's API calls.
3. Rename models and collections with the code prefix (`Food` -> `KdFood` / `kd_foods`).
4. Delete your own `package.json`, `.env`, and database connection file. Use the shared ones; ask before adding packages.
5. Replace any login code of your own with the shared login.
6. Run everything, test every endpoint and screen, update `module.md`, open the PR.
7. After the merge, pull `merged_project` and run it again to check the other sections still work.

---

## 12. Live modification test readiness

During the test, the instructor asks for a small change in the member's section while watching. Every section must allow:

- Finding a feature in under 30 seconds using the **"Where to change"** table.
- Starting from a clean clone: `npm install`, copy `.env.example` to `.env`, `npm run dev`.
- Showing their own history: `git log --oneline --grep "<code>:"`.
- Making a typical change safely on a branch: add a field (model, validation, form, display), add a validation rule, add a filter.

An AI assistant helping before the test should **practise these three changes with the member**, explaining each one, and never apply a change the member cannot explain.

---

## 13. Definition of done (per section, per Module)

- Every feature of that Module that is in scope works against MongoDB Atlas and the data survives a server restart.
- Validation and clear error messages are in place.
- Screens work on phone, tablet, and desktop.
- Postman collection and screenshots are saved in `docs/<slug>/postman/`, and the section's project overview is in `docs/<slug>/`.
- `module.md` is up to date and the work is merged to `merged_project` through a reviewed PR.

---

## 14. If a rule blocks you

Stop and ask the member. If a rule here needs to change, all four members must agree first. Do not work around it.
