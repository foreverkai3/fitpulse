# AI log — FitPulse

Course rule (AI-2): both members use AI and both appear in this log; at least 10 meaningful entries, at least 3 of them showing AI output that was wrong, insecure or poor and how we fixed it. Entries are added while we work, not at the end.


---

### Entry 1 — 2026-12-13 — Aleksei
- **Tool:** Claude
- **Goal:** Choose a project topic that is not taken and can reach full marks.
- **Prompt:** "Help me choose a project topic that is not difficult but gets maximum points; here are the topics already taken" (+ the requirements PDF and a screenshot of the registration sheet).
- **Output used:** Topic idea "FitPulse" (fitness tracker) with 3 models: User, Exercise, Workout.
- **Problems found:** "Fitness tracker" is one of the example topics in the PDF, so another team could register it too.
- **Changes made:** Picked our own name (FitPulse) and registered right away; checked the sheet again before registering.
- **What I learned:** Requirements decide the data model: 3 models, 2 linked with `ref` + `populate()`.

### Entry 2 — 2026-12-13 — Aleksei
- **Tool:** Claude
- **Goal:** Generate the whole project skeleton by the requirements (MVC, EJS, Mongoose, CRUD, search/sort/pagination, validation, bonus features).
- **Prompt:** "FitPulse is our project, now do everything by the assignment to get maximum points" (with the requirements PDF in the chat).
- **Output used:** `app.js`, `config/db.js`, `models/`, `controllers/`, `routes/`, `middleware/`, `views/`, `public/`, `seed.js` (commits f2fa8ca, db543cd, 29e2eef, 1dc766b)
- **Problems found:** Checked the structure against the rubric: routes contain no queries, controllers call models, views only loop/condition.
- **Changes made:** — (see the fixes below)
- **What I learned:** How a request goes route → middleware → controller → model → `res.render()` → EJS view with the shared layout.

### Entry 3 — 2026-12-13 — Aleksei — ❌ AI output was wrong
- **Tool:** Claude
- **Goal:** Install the project dependencies.
- **Prompt:** (part of entry 2) "install express, ejs, mongoose, dotenv, …"
- **Output used:** `package.json` (commit f2fa8ca)
- **Problems found:** `npm i` without versions installed the newest major versions (ejs 7, dotenv 18, connect-mongo 6, mongoose 9). The code was written for the APIs of the older, documented versions, and `require('ejs/package.json')` failed because ejs 7 changed its exports.
- **Changes made:** Pinned well-known major versions: express 5, mongoose 8, ejs 3, connect-mongo 5, dotenv 16, bcryptjs 2, multer 2. Re-ran all tests.
- **What I learned:** Always pin major versions in `package.json`; a breaking release can change the API.

### Entry 4 — 2026-12-13 — Aleksei — ❌ AI output was wrong
- **Tool:** Claude
- **Goal:** Registration and login with sessions.
- **Prompt:** "Write register and login controllers with bcrypt and express-session; regenerate the session after login."
- **Output used:** `controllers/authController.js` (commit 29e2eef)
- **Problems found:** Inside the `req.session.regenerate((err) => { if (err) throw err; ... })` callback, `throw` does not reach Express's error handler (it is not inside the async function anymore), so a session error would crash the server.
- **Changes made:** Added `next` to the controller and used `if (err) return next(err);` in the callbacks.
- **What I learned:** Express 5 catches errors from async handlers, but not errors thrown inside callbacks — those must go to `next(err)`.

### Entry 5 — 2026-12-13 — Aleksei — ⚠️ poor output
- **Tool:** Claude
- **Goal:** Show Mongoose validation errors next to the form fields.
- **Prompt:** "Convert Mongoose ValidationError, CastError and duplicate key error 11000 into { field: message } for the forms."
- **Output used:** `utils/helpers.js → formatMongooseErrors()` (commit f2fa8ca)
- **Problems found:** Tested with `durationMin = "abc"` → the message was "duration min must be a number" (the field name was just split from camelCase — ugly for users).
- **Changes made:** Added a `FIELD_LABELS` map → "Duration must be a number". Tested with letters in number fields.
- **What I learned:** A duplicate `unique` value is NOT a ValidationError — it is a MongoDB error with `code 11000` and must be handled separately.

### Entry 6 — 2026-12-13 — Aleksei — ⚠️ poor output
- **Tool:** Claude
- **Goal:** Show a message when the uploaded photo is too big or not an image.
- **Prompt:** "Wrap multer so that upload errors re-render the exercise form with a message instead of the error page."
- **Output used:** `middleware/upload.js`, `controllers/exerciseController.js` (commit 8ba8f10)
- **Problems found:** The first version in the controller threw a fake error with an `uploadOnly` flag to jump into `catch` — hard to read and to explain.
- **Changes made:** Refactored: a `renderForm()` helper, and an early `return` when `req.uploadError` is set. Tested with a `.txt` file → "Only JPG, PNG, WEBP or GIF images are allowed", other values kept.
- **What I learned:** multer runs before the controller; its errors arrive in the middleware callback.

### Entry 7 — 2026-12-13 — Aleksei — ❌ AI output was wrong
- **Tool:** Claude
- **Goal:** Seed data that shows progress (older workouts lighter than newer ones).
- **Prompt:** "Write seed.js with 3 users, 20 exercises and 18 workouts over the last 6 weeks; weights should grow over time."
- **Output used:** `seed.js` (commit 8ba8f10)
- **Problems found:** The formula `1 + Math.floor((17 - i) / 6) * -0.05` made the **newest** workouts the lightest — the opposite of progress.
- **Changes made:** `1 - Math.floor(i / 6) * 0.05` (bigger `i` = older = lighter). Checked on the workout list sorted by date.
- **What I learned:** Check generated data visually, not only that the script runs.

### Entry 8 — 2026-12-13 — Aleksei — ⚠️ poor output
- **Tool:** Claude
- **Goal:** Highlight invalid fields in the workout form.
- **Prompt:** "Add CSS: fields with errors get a red border."
- **Output used:** `public/css/style.css` (commit db543cd)
- **Problems found:** Screenshot test: with the error "Add at least one exercise", ALL inputs inside the exercises fieldset turned red, because the selector `.has-error input` also matched the nested rows. Also `main { padding-top }` was overwritten by `.container { padding: 0 20px }`, so headings touched the header.
- **Changes made:** Scoped the selector to `.field.has-error input` and `.entry-row.has-error input`; added `main.container { padding-top: 32px }`. Rounded volume numbers (`3,595.5 kg` → `3,596 kg`).
- **What I learned:** CSS specificity and shorthand `padding` overriding a longhand rule.

### Entry 9 — 2026-12-13 — Aleksei
- **Tool:** Claude
- **Goal:** Test the app without manual clicking.
- **Prompt:** "Test every flow: CRUD, search, sort, pagination, validation, upload, 404, roles, API."
- **Output used:** A temporary test script (not part of the project) that sent 56 HTTP requests to the running app.
- **Problems found:** Two test cases were wrong, not the app (the test expected "Leg day" for Dana, but in the seed all leg days belong to Arman).
- **Changes made:** Fixed the test expectations; all 56 checks pass. Still to do: run the app with a real MongoDB on our laptop (the progress page uses an aggregation pipeline that was not tested against a real database). Update 2026-12-16: tested with MongoDB Atlas — all pages including Progress and the wger import work.
- **What I learned:** A failing test can be a wrong test — read both sides.

### Entry 10 — 2026-12-16 — Aleksei
- **Tool:** Claude
- **Goal:** Connect the app to MongoDB Atlas and push the project to GitHub with commits from both members.
- **Prompt:** "How do I run the project locally and connect MongoDB?" / "Seeding failed: connect ECONNREFUSED 127.0.0.1:27017" / "Dias uploaded files into a separate folder, how do I fix it?"
- **Output used:** Atlas setup steps, `.env` content, git commands (commit 774fefc)
- **Problems found:** 1) I put the Atlas connection string with the password into `.env.example` instead of `.env` — the app still connected to localhost, and the password would have been pushed to GitHub. 2) Dias uploaded the whole project into a separate `Dias_fitpulse` folder, so the app could not find his files.
- **Changes made:** Moved the real values to `.env` (ignored by Git) and restored the template in `.env.example`. Moved Dias's files to the correct folders with `git mv` and removed the duplicate folder.
- **What I learned:** `.env` holds secrets and is never committed; `.env.example` is only a template. The GitHub login in the browser and the Git login in the terminal are separate.

### Entry 11 — 2026-12-16 — Dias
- **Tool:** Claude
- **Goal:** Understand how creating an exercise works before the defense.
- **Prompt:** "Explain how `create` in `exerciseController.js` works"
- **Output used:** Step-by-step explanation of `controllers/exerciseController.js → create` and the route `POST /exercises` (requireLogin → uploadImage → create).
- **Problems found:** None in this function. Checked that `pickFields()` ignores `createdBy`/`source` from the form, so a user cannot fake the author.
- **Changes made:** — (explanation only)
- **What I learned:** Middleware order in the route; Mongoose validates on `create()`; a duplicate `unique` name is error code 11000, not a ValidationError; redirect after POST (Post/Redirect/Get) prevents double submission.

### Entry 12 — 2026-12-16 — Dias — ⚠️ weak point found
- **Tool:** Claude
- **Goal:** Understand how photo upload is checked.
- **Prompt:** "How does multer in `upload.js` check the photo?"
- **Output used:** Explanation of `middleware/upload.js` (diskStorage, safe file names with `Date.now()`, 2 MB limit, `fileFilter`, wrapper that turns MulterError into `req.uploadError`).
- **Problems found:** The file type is checked only by `file.mimetype`, which is sent by the browser and can be faked (e.g. a renamed non-image file).
- **Changes made:** None — left as a known limitation. A real fix would check the file's bytes (e.g. the `file-type` package).
- **What I learned:** Client data (including MIME type) cannot be trusted; how multer errors reach the form instead of the error page.

### Entry 13 — 2026-12-16 — Dias
- **Tool:** Claude
- **Goal:** Check how the wger import handles an unavailable API.
- **Prompt:** "What does `importController.js` do if wger does not respond?"
- **Output used:** Explanation of the Axios timeout (8 s), `try/catch` around the request, `apiError` message and the "Try again" button in `import.ejs`.
- **Problems found:** None.
- **Changes made:** —
- **What I learned:** Always set a timeout and catch errors when calling an external API, and show the user a friendly message.

### Entry 14 — 2026-12-16 — Dias — ❌ AI output was wrong
- **Tool:** Claude
- **Goal:** Review my whole part (Exercise model, exercise/import/api controllers, routes, upload, views, seed) for mistakes.
- **Prompt:** "Re-check my whole generated part of the code — did you make it correctly?"
- **Output used:** Code review + test requests against the running app.
- **Problems found:**
  1. **Bug (reproduced):** `/exercises?q=a&q=b` makes `req.query.q` an array → `q.trim is not a function` → error page 500 (`exerciseController.js`, `index`).
  2. `stripHtml()` in `importController.js` removes tags but leaves HTML entities (`&amp;`, `&#39;`, `&quot;`) in imported descriptions.
  3. `unique` on `Exercise.name` is case-sensitive — "Squat" and "squat" can both be saved.
  4. Imported exercises always get difficulty `intermediate`, although wger does not provide it.
- **Changes made:** Not fixed yet — documented as known issues.
- **What I learned:** AI-generated code can work in normal tests and still break on unusual input; query parameters can be arrays, so they must be type-checked.
