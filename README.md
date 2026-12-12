# SCAMSHIELD – Fraud Intelligence Platform

**Team NEXORA · COMP229 Web Application Development · Centennial College**

SCAMSHIELD is a community website where people report scams, check suspicious messages or links, and learn from reports shared by others. Moderators review reports and mark them as verified or rejected.

- **Live site:** _add the Vercel link here_
- **API:** _add the Render link here_

## Roles

| Role | Can do |
|---|---|
| Guest | View verified reports, sign up, sign in |
| User | Everything a guest can, plus: scam checker, submit reports, edit/delete own reports, comment, My reports, My Profile |
| Moderator | Everything a user can, plus: see all reports, verify/reject reports, view indicators and the moderation dashboard |
| Admin | Everything a moderator can, plus: add/delete indicators, manage users and roles, edit/delete any report |

The backend checks the role on every request, so hidden pages are also blocked in the API.

## Features

| Area | What it does |
|---|---|
| Home | Public landing page with the site name, logo and a searchable list of verified reports. Signed-in users also see My reports with status. Admins and moderators see the moderation dashboard |
| Sign Up / Sign In | Account creation and login with JWT. The navbar shows Account (My Profile) and Sign out when logged in |
| My Profile | View and edit your profile, change your password, delete your account |
| Reports (full CRUD) | Create a report, view its details, edit it, delete it. Only the owner or an admin can edit or delete |
| Scam Checker | Paste a message or URL and get a risk score based on known threat indicators |
| Community | Browse and search reports and add comments |
| Moderation | Admins and moderators verify or reject pending reports |
| Indicators | Admins and moderators view the detection database. Admins can add and delete indicators |
| Users | Admins manage user accounts |

## Tech stack

- **Frontend:** React 19, React Router, Vite (`client/`)
- **Backend:** Node.js, Express 5, Mongoose (repository root)
- **Database:** MongoDB Atlas
- **Auth:** JSON Web Tokens with roles (user, moderator, admin)
- **Testing:** Vitest (unit), Node test runner (API), Cypress (end-to-end)
- **Hosting:** Render (API), Vercel (frontend), GitHub Actions (CI)

## Project structure

```
SCAMSHIELD/
├── server.js            Express app and server start
├── config/              MongoDB connection
├── models/              Mongoose models (User, Report, Comment, Indicator, RevokedToken)
├── controllers/         Logic for each API route
├── routes/              Express routes
├── middleware/          Sign-in and role checks
├── seed/, scripts/      Sample data scripts
├── test/                API integration tests
├── postman/             Postman collection
└── client/              React frontend
    ├── src/             Pages and components
    ├── test/            Unit tests (SignIn, SignUp)
    └── cypress/e2e/     End-to-end tests
```

## Run it locally

You need Node.js 22.12 or newer and a MongoDB database (local or Atlas).

1. **Backend**, in the project root:
   ```
   npm install
   cp .env.example .env
   ```
   Fill in `.env`:
   ```
   MONGODB_URI=your MongoDB connection string
   JWT_SECRET=a long random string
   PORT=5050
   HOST=127.0.0.1
   ```
   You can make a JWT secret with:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

   Then start the API:
   ```
   npm start
   ```

2. **Frontend**, in a second terminal:
   ```
   cd client
   npm install
   npm run dev
   ```
   Open http://127.0.0.1:5173. Vite sends `/api` and `/auth` requests to the backend.

3. **Optional sample data:**
   ```
   node seed/seedIndicators.js
   node scripts/seedReports.js
   ```

**Never commit `.env`.** Only `.env.example` belongs in Git.

## Tests

| Test | Command |
|---|---|
| Unit tests (SignIn / SignUp) | `cd client && npm test` |
| API integration tests (needs local MongoDB) | `npm test` |
| Cypress E2E, with a window | `cd client && npm run cy:open` |
| Cypress E2E, headless with video | `cd client && npm run cy:run` |
| Cypress against the live site | `cd client && CYPRESS_BASE_URL=https://your-site.vercel.app npm run cy:run` |

Cypress saves videos in `client/cypress/videos/` and screenshots of failures in `client/cypress/screenshots/`.

## Deployment

- **Backend on Render:** Web Service, root directory empty, build command `npm install`, start command `npm start`. Environment variables: `MONGODB_URI` (Atlas), `JWT_SECRET`. Do not set `HOST`.
- **Database on MongoDB Atlas:** under Network Access, allow `0.0.0.0/0` so Render can connect.
- **Frontend on Vercel:** root directory `client`, framework Vite. Environment variable `VITE_API_BASE_URL` = the Render API URL (no slash at the end). `client/vercel.json` makes page refreshes work on routes like `/reports/123`.

## CI/CD

- **CI:** `.github/workflows/ci.yml` runs the API tests (with a MongoDB service), the frontend unit tests and the frontend build on every push and pull request to `main`.
- **CD:** Render and Vercel watch the `main` branch. When a pull request is merged into `main`, both redeploy on their own.

## API overview

| Method | Path | Access |
|---|---|---|
| POST | `/auth/users` | Public (sign up) |
| POST | `/auth/signin` | Public |
| POST | `/auth/signout` | Signed in |
| GET / PATCH / DELETE | `/api/users/me` | Signed in |
| GET | `/api/users` | Admin |
| PATCH / DELETE | `/api/users/:id/role`, `/api/users/:id` | Admin |
| GET | `/api/reports` | Public: verified only. Staff: all (`status` filter). `mine=true`: your own reports (`q`, `type`, `page`) |
| GET | `/api/reports/:id` | Verified: public. Pending/rejected: owner or staff |
| POST | `/api/reports` | Signed in |
| PUT / DELETE | `/api/reports/:id` | Owner or admin |
| GET / POST | `/api/reports/:id/comments` | Public / signed in |
| PUT / DELETE | `/api/reports/comments/:commentId` | Comment owner or admin |
| GET | `/api/moderation/reports` | Admin or moderator |
| PATCH | `/api/moderation/reports/:id/status` | Admin or moderator |
| GET | `/api/indicators` | Admin or moderator |
| POST | `/api/indicators` | Admin |
| PUT / DELETE | `/api/indicators/:id` | Admin |
| POST | `/api/verify` | Public |

## Team NEXORA

| Member | Role |
|---|---|
| Jazeel Macareena Peter Jerald Valan Arasu | _role_ |
| Wenbo | Authentication, user management, video |
| Naqshband Musafer | _role_ |
| Juan Jose Castellanos Jimenez | _role_ |
