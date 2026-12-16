# FitPulse

**A fitness tracker where users log workouts and exercises, track their progress over time, and search and sort their training history.**

Web Development 2 (VR 113153) group project.

| Team member | Main part |
|---|---|
| Aleksei Ponomarev | Workout model (full CRUD), workout search / sort / pagination, progress page, User model, login and roles |
| Dias Zhaksygali | Exercise model (full CRUD), photo upload, catalog search / filters, wger API import, REST API, seed |

Repository: https://github.com/foreverkai3/fitpulse

---

## Features

- **Exercise catalog** — create, view, edit and delete exercises with muscle group, type, difficulty, description and a photo.
- **Workout log** — create, view, edit and delete workouts with date, duration, mood, notes and any number of exercise rows (sets × reps × weight). Total volume is calculated automatically.
- **Search, filter, sort, paginate** — done by MongoDB queries (`find`, `sort`, `skip`, `limit`):
  - exercises: text search (name, description), filter by muscle group and type, sort by name or date, 9 per page;
  - workouts: text search (title, notes), filter by mood, sort by date, duration, volume or title, 10 per page.
- **Progress page** — personal record per exercise and totals, calculated with a MongoDB aggregation pipeline (`$unwind`, `$group`, `$lookup`).
- **Validation** — Mongoose rules (required, min/max, enum, match, unique, minlength/maxlength, custom validators). Invalid input re-renders the form with messages and keeps the entered values.
- **Errors** — custom 404 page, central error-handling middleware, invalid ids give 404 instead of a crash, the database being down gives a 503 page.
- **Delete confirmation** — a separate confirmation page before every delete. An exercise that is used in workouts cannot be deleted.
- **Responsive design** — works on phone screens (menu button, tables turn into cards).

### Optional extensions (bonus)

| Extension | Where |
|---|---|
| Registration and login with bcrypt + sessions, protected routes, roles `user` / `admin` | `models/User.js`, `controllers/authController.js`, `middleware/auth.js` |
| Public API via Axios — import exercises from [wger](https://wger.de/api/v2/) with error handling | `controllers/importController.js`, page `/exercises/import` |
| REST API (JSON) | `routes/api.js`, `controllers/apiController.js` |
| Image upload with multer (type + 2 MB size check) | `middleware/upload.js` |

Roles: a **user** sees only their own workouts and can change only exercises they added. An **admin** sees all workouts and can change any exercise.

### REST API

| Method | URL | Description |
|---|---|---|
| GET | `/api/exercises?q=&muscle=&page=&limit=` | List of exercises (paginated, max 50 per page) |
| GET | `/api/exercises/:id` | One exercise |
| GET | `/api/workouts` | Workouts of the logged-in user (401 if not logged in) |
| GET | `/api/stats` | Number of exercises and workouts, exercises per muscle group |

---

## Technologies

Node.js · Express 5 · EJS + express-ejs-layouts · MongoDB · Mongoose 8 · express-session + connect-mongo · bcryptjs · multer · Axios · method-override · dotenv · plain CSS and JavaScript (no framework).

## Setup

Requirements: Node.js 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
# open .env and set MONGODB_URI and SESSION_SECRET
node seed.js
npm start                 # or: npm run dev  (restarts on changes)
```

Open http://localhost:3000

### .env variables

| Variable | Example | Meaning |
|---|---|---|
| `PORT` | `3000` | Port of the web server |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/fitpulse` | MongoDB connection string |
| `SESSION_SECRET` | any long random text | Signs the session cookie |
| `WGER_API_URL` | `https://wger.de/api/v2` | Public exercise API |

### Test logins (created by `node seed.js`)

| Role | Email | Password |
|---|---|---|
| admin | admin@fitpulse.kz | admin123 |
| user | dana@fitpulse.kz | dana1234 |
| user | arman@fitpulse.kz | arman1234 |

`seed.js` deletes old data and creates 3 users, 20 exercises and 18 workouts (41 documents). All people and data are invented.

---

## Project structure (MVC)

```
fitpulse/
├── app.js                  # Express setup, middleware, routes, error handlers
├── config/db.js            # Mongoose connection
├── models/                 # User, Exercise, Workout (+ embedded Entry)
├── controllers/            # home, auth, exercise, workout (+ progress), import (wger), api
├── routes/                 # index, exercises, workouts, api — no database code
├── middleware/             # auth (login, roles), upload (multer), errorHandler (404 + central)
├── utils/helpers.js        # error formatting, regex escaping, pagination links
├── views/
│   ├── layouts/main.ejs
│   ├── partials/           # header, footer, flash, pagination, fieldError
│   └── pages/              # home, exercises/*, workouts/*, auth/*, progress, 404, error
├── public/                 # css, js, img, uploads
├── docs/                   # database diagram (.drawio + .png), screenshots
├── seed.js
├── .env.example
├── README.md
└── AI_LOG.md
```

Pages (15 views): home, exercise list, exercise details, exercise form (new/edit), exercise delete confirmation, wger import, workout list, workout details, workout form (new/edit), workout delete confirmation, progress, login, register, 404, error.

## Database diagram

![Database diagram](docs/database-diagram.png)

Editable source: `docs/database-diagram.drawio` (open in draw.io / diagrams.net).

- `exercises.createdBy` → `users._id` (many exercises : 1 user)
- `workouts.user` → `users._id` (many workouts : 1 user)
- `workouts.entries[]` — embedded sub-documents; `entries.exercise` → `exercises._id`
- All references are read with `populate()`.

## Screenshots

| | |
|---|---|
| Home ![](docs/screenshots/home.png) | Exercise catalog ![](docs/screenshots/exercises.png) |
| Exercise details ![](docs/screenshots/exercise-details.png) | Workout list ![](docs/screenshots/workouts.png) |
| Workout details ![](docs/screenshots/workout-details.png) | Log a workout ![](docs/screenshots/workout-new.png) |
| Validation errors ![](docs/screenshots/validation.png) | Delete confirmation ![](docs/screenshots/delete-confirm.png) |
| Progress ![](docs/screenshots/progress.png) | 404 page ![](docs/screenshots/404.png) |
| Phone: workouts ![](docs/screenshots/mobile-workouts.png) | Phone: menu ![](docs/screenshots/mobile-menu.png) |

## Work split

| Part | Aleksei Ponomarev | Dias Zhaksygali |
|---|---|---|
| Models | Workout (+ Entry), User | Exercise |
| CRUD + views | workouts/* , auth/* , progress | exercises/* , import |
| Search / sort / pagination | workout list | exercise list |
| Extensions | login, sessions, roles | multer upload, wger API, REST API |
| Shared | layout, partials, CSS, error handling, README, diagram, AI log | same |

## Sources

- Express, EJS, Mongoose, multer, Axios and express-session official documentation.
- Exercise data for the import page: [wger Workout Manager API](https://wger.de/api/v2/) (open source, no key needed).

---

## AI declaration

**Tools used:** Claude (Anthropic).

**Share of code that started as AI output:** about 95% of the code was first generated by Claude and then reviewed, tested and changed by us. Details of prompts, problems found and fixes are in `AI_LOG.md`.

**Written or changed mainly by hand:** project idea and choice of features; MongoDB Atlas setup and `.env` configuration; Git repository, commits and moving uploaded files into the right folders; manual testing of every page (login, CRUD, search, sorting, pagination, validation, upload, Progress, wger import, API, roles); review of the generated code and the fixes described in `AI_LOG.md`.

**Known issues (found during review, see AI_LOG Entry 12 and 14):** the image type is checked by MIME type only; imported wger descriptions may contain HTML entities such as `&amp;`; exercise names are unique case-sensitively.

We tested every feature ourselves, and both of us understand the code in this repository and can explain it without AI.

| Name | Signature | Date |
|---|---|---|
| Aleksei Ponomarev | Aleksei Ponomarev | 17.12.2026 |
| Dias Zhaksygali | Dias Zhaksygali | 17.12.2026 |
