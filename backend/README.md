# ReUseHub API

Backend API for ReUseHub accounts. It supports individual and organization
registration, session-based login, and a private reviewer workflow for
approving or rejecting organization verification requests.

- Node.js + Express 5
- MongoDB Atlas + Mongoose
- `bcryptjs` password hashing
- HTTP-only cookie sessions signed with JWT
- CommonJS modules throughout

## What is implemented

- Individual registration with server-side role assignment.
- Organization registration (`multipart/form-data`) that stores the
  registration certificate privately inside MongoDB.
- Login for both account types with rate limiting and generic error messages.
- Organization verification workflow: new organizations are always `pending`.
- Pending and rejected organizations can sign in, but organization-only
  features are blocked until an organization is verified.
- Private command line tool for reviewers (`npm run verify:org`).
- `GET /api/auth/me` for restoring a session after a page refresh.
- No admin account, no donation/listing features, no public approval API.

## Project structure

```
backend/
├── config/
│   ├── auth.js                 # JWT signing, cookie options
│   ├── cors.js                 # Allowed frontend origins
│   └── db.js                   # MongoDB connection helpers
├── controllers/
│   └── authController.js       # Register, login, me, logout, org status
├── middleware/
│   ├── authMiddleware.js       # authenticate, requireOrganization, requireVerifiedOrganization
│   ├── csrfMiddleware.js       # Origin/Referer check for cookie auth
│   ├── errorMiddleware.js      # ApiError, 404 and error handler
│   ├── rateLimiters.js         # API, auth, and login rate limits
│   ├── uploadMiddleware.js     # Certificate upload validation (multer memory storage)
│   └── validationMiddleware.js # Request validation and normalization
├── models/
│   ├── Organization.js
│   └── User.js
├── routes/
│   └── authRoutes.js
├── scripts/
│   └── verifyOrganization.js  # Private reviewer CLI
├── services/
│   └── verificationService.js # Serialization and status transitions
├── tests/
│   ├── auth.test.js            # Integration tests (need MONGODB_URI_TEST)
│   └── validation.test.js      # Unit tests (no database)
├── app.js                      # Express app (imported by tests)
├── server.js                   # Entry point: connects to MongoDB, then listens
├── .env.example
└── .gitignore
```

## Prerequisites

- Node.js 20 or newer (developed against Node 24).
- A MongoDB Atlas cluster (or any MongoDB replica set).
- The ReUseHub frontend from this repository (Vite, port `5173`).

> MongoDB transactions are required to create an organization account and its
> organization profile atomically. Atlas clusters support transactions. A
> standalone local `mongod` does **not**, so the organization registration
> endpoint will fail there.

## 1. Install dependencies

```bash
cd backend
npm install
```

## 2. Create the environment file

Create `backend/.env` by copying the example file:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Fill in `MONGODB_URI` and `JWT_SECRET` as described below.

### Environment variables

| Variable       | Required | Example                          | Purpose                                            |
| -------------- | -------- | -------------------------------- | -------------------------------------------------- |
| `MONGODB_URI`  | Yes      | `mongodb+srv://.../reusehub`     | MongoDB Atlas connection string (database `reusehub`) |
| `PORT`         | No       | `5000`                           | API port. Defaults to `5000`                        |
| `JWT_SECRET`   | Yes      | 128 hex characters               | Secret used to sign session tokens (32+ characters) |
| `JWT_EXPIRES_IN` | No     | `1d`                             | Session lifetime (`ms`, `s`, `m`, `h`, `d`)         |
| `FRONTEND_URL` | No       | `http://localhost:5173`          | Allowed CORS origin(s). Comma-separate multiple origins |
| `NODE_ENV`     | No       | `development`                    | `production` enables `Secure` cookies and HSTS-style defaults |

Optional extras:

| Variable              | Default            | Purpose                                         |
| --------------------- | ------------------ | ----------------------------------------------- |
| `COOKIE_SAME_SITE`    | `lax`              | `lax`, `strict`, or `none` (none requires HTTPS) |
| `AUTH_COOKIE_NAME`    | `reusehub_token`   | Session cookie name                             |
| `MONGODB_URI_TEST`    | (unset)            | Throwaway test database for integration tests   |

### Get the MongoDB Atlas connection string

1. Sign in at <https://cloud.mongodb.com> and create a free cluster if needed.
2. Create a database user under **Database Access** (use a strong password).
3. Under **Network Access**, add your current IP address.
4. Click **Connect** on the cluster, choose **Drivers** / **Connect your
   application**, and select **Node.js**.
5. Copy the connection string. It looks like:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`
6. Insert the database name `reusehub` before the `?`:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/reusehub?retryWrites=true&w=majority`
7. Paste that value after `MONGODB_URI=` in `backend/.env`.

If your password contains characters such as `@`, `:`, `/`, or `?`, URL-encode
them (for example `@` becomes `%40`).

### Generate a JWT secret

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Paste the output after `JWT_SECRET=` in `backend/.env`. Never reuse this value
in the frontend or commit it to Git.

`backend/.env` is listed in `backend/.gitignore` and must never be committed.

## 3. Run the project (two terminals)

Terminal 1 — API:

```bash
cd backend
npm run dev
```

Expected output:

```
MongoDB connected.
ReUseHub API listening on http://localhost:5000
Health check: http://localhost:5000/api/health
```

The server waits for the database connection before it starts listening. If
`MONGODB_URI` or `JWT_SECRET` is missing, or the database is unreachable, it
exits with a clear error instead of serving requests.

Terminal 2 — frontend:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. For the frontend API configuration, create
`frontend/.env` with:

```
VITE_API_URL=http://localhost:5000/api
```

Restart the Vite dev server after changing `VITE_API_URL`.

Production start (inside `backend`):

```bash
npm start
```

## API reference

Base URL: `http://localhost:5000/api`

All responses are JSON with a `success` boolean. Validation failures return
`400` with a `errors` object keyed by field name.

### Public routes

| Method | Path                             | Body / form                                    | Result |
| ------ | -------------------------------- | ---------------------------------------------- | ------ |
| GET    | `/health`                        | –                                              | `200` when MongoDB is connected, `503` otherwise |
| POST   | `/auth/register/individual`      | `fullName`, `email`, `phone`, `street`, `city`, `state`, `pinCode`, `password`, `confirmPassword` | `201` and the safe user object |
| POST   | `/auth/register/organization`    | `multipart/form-data`: `organizationName`, `email`, `phone`, `address`, `registrationNumber`, optional `contactPerson`, `password`, `confirmPassword`, `certificate` file | `201` with `organization.verificationStatus = "pending"` |
| POST   | `/auth/login`                    | `email`, `password`                            | `200`, sets `reusehub_token` HTTP-only cookie |

### Protected routes

Send the session cookie (the frontend does this automatically with
`credentials: "include"`).

| Method | Path                          | Who               | Result |
| ------ | ----------------------------- | ----------------- | ------ |
| GET    | `/auth/me`                    | Any signed-in user | Current user; for organizations also `organization`, `verificationStatus`, `restricted`, `message` |
| POST   | `/auth/logout`                | Any signed-in user | Clears the session cookie |
| GET    | `/auth/organization/status`   | Organization only  | Fresh verification status read from MongoDB |

Privileged fields (`role`, `accountStatus`, `verificationStatus`,
`passwordHash`, `reviewedAt`, `rejectionReason`, `userId`, `isAdmin`,
`permissions`) are rejected with `400`. The server never accepts a client
supplied role or account status.

Passwords must be at least 8 characters, fit within bcrypt's 72 UTF-8 byte limit,
and match `confirmPassword`. Emails are
lowercased and trimmed; duplicates return `409`.

### Organization login rules

| Verification status | Login | `restricted` | Message |
| ------------------- | ----- | ------------ | ------- |
| `pending`  | Allowed | `true`  | `Your organization is currently awaiting verification.` |
| `rejected` | Allowed | `true`  | `Your organization registration was rejected.` plus the stored reason |
| `verified` | Allowed | `false` | `Signed in successfully.` |

Organization-only features must use the reusable
`requireVerifiedOrganization` middleware. It re-reads the verification status
from MongoDB on every request, so a stale token can never grant access.

### Registration certificates

- Accepted types: PDF, PNG, JPG, JPEG.
- Maximum size: 5 MB.
- The extension, declared MIME type, and file signature (magic bytes) must all
  agree.
- Files are held in memory only during validation, then stored as a private
  `Buffer` in MongoDB (`select: false`). They are never served by a public URL
  and never included in API responses.

## Reviewer CLI

Organization verification happens only through a private command line tool.
There is no admin HTTP route and no admin UI.

```bash
cd backend
npm run verify:org
```

Menu:

```
1. View pending organizations
2. View organization details
3. Export / inspect registration certificate
4. Approve an organization
5. Reject an organization
6. View verified organizations
7. View rejected organizations
8. Exit
```

Notes:

- Selections are made by number.
- Pending organizations are listed with numbered indexes for the current
  session.
- Approve and reject only work while an organization is `pending`. The update
  is conditional, so an application cannot be decided twice.
- Rejection requires a reason (up to 500 characters) that is stored and shown
  to the organization at login.
- Exported certificates go to a temporary directory; the path is printed so you
  can open it locally. Remove the file when you are done.
- Password hashes are never displayed.

## Tests

```bash
cd backend
npm test
```

- `tests/validation.test.js` runs without any database and covers validation,
  privileged field rejection, certificate signatures, and expiry handling.
- `tests/auth.test.js` is skipped unless `MONGODB_URI_TEST` points at a
  throwaway deployment. Tests always use `reusehub_test` and the API and CLI use
  `reusehub`. The suite refuses to run if the test URI matches the production
  `MONGODB_URI`.

Run the integration tests:

```bash
# PowerShell
$env:MONGODB_URI_TEST="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/reusehub_test?retryWrites=true&w=majority"
npm test
```

The integration tests require a replica set (Atlas) for the organization
transaction test; that single test is skipped automatically on deployments
without transaction support.

## Security notes

- Passwords are hashed with bcrypt (cost 12) and hashes are never returned.
- Session tokens are signed JWTs delivered only as HTTP-only cookies. The
  frontend never stores tokens or passwords in `localStorage`.
- Cookies use `SameSite=Lax` (configurable), `Secure` in production, and expire
  with the JWT.
- Mutating requests are protected by an Origin/Referer allowlist derived from
  `FRONTEND_URL` (CSRF defense in depth).
- CORS is restricted to `FRONTEND_URL` and credentials are enabled.
- Helmet sets security headers; JSON and form bodies are limited to 100 kB.
- Rate limits: 300 API requests / 15 min, 30 auth writes / 15 min, 10 logins /
  15 min per IP.
- Mongoose query filters are sanitized against NoSQL operator injection, and
  all request input is validated and normalized.
- Unique indexes on `email`, `userId`, and `registrationNumber` plus
  duplicate-key handling prevent race-condition duplicates.
- Unknown emails and wrong passwords return the same
  `Invalid email or password.` message and take comparable time.
- Production error responses hide stack traces; no secrets are logged.
- Organization restrictions are enforced on the server, never only in the UI.

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `MONGODB_URI is not configured` | Add your Atlas string to `backend/.env` and restart. |
| `JWT_SECRET is not configured` / too short | Generate a new 64-byte hex secret (see above). |
| `Unable to connect to MongoDB` | Check the database user, password encoding, and Network Access IP allowlist. |
| Organization registration fails with a transaction error | Use Atlas or another replica set; standalone MongoDB cannot run transactions. |
| Browser requests blocked by CORS or CSRF | Make sure `FRONTEND_URL` matches the exact frontend origin (including port) and that the frontend sends `credentials: "include"`. |
| Login succeeds but `/auth/me` returns `401` | The frontend must send cookies (`credentials: "include"`) and the cookie must not be blocked by `Secure`/`SameSite` settings. |
