# OTA Fleet Manager

This is a minimal TypeScript Express web service for managing OTA images, fleets, devices, and users.

Quick start (local):

1. Copy `.env` vars or set envs. Example:

```
MONGO_URI=mongodb://localhost:27017/otadb
SESSION_SECRET=secret
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

2. Install and run server (also builds frontend):

```bash
npm install
cd client && npm install
cd ..
npm run dev  # runs TypeScript server; frontend proxied in dev
```

Alternatively build production frontend before starting:

```bash
cd client && npm install && npm run build
cd ..
npm run dev
```

Additional utility scripts:

- `npm run create-indexes` — run index creation for `Fleet` and `Device` (uses ts-node-dev). Safe to run multiple times.
- `npm run ci` — helper to install client deps, build frontend and run tests locally.

CI:

A GitHub Actions workflow is included at `.github/workflows/ci.yml` which installs dependencies, builds the client, and runs tests.

3. Or with Docker Compose:

```bash
docker compose up --build
```

Default admin account: `admin` / `admin`.

#### Frontend

UI has been rewritten in React. Browse the SPA at `http://localhost:3000/` once you have logged in. Login page at `/login`.

Tabs allow switching between Images, Fleets and (for admins) an Admin dashboard showing all users and customers.

API highlights:

- `GET /` serves single-page frontend (requires login)
- `GET /login.html` login/registration UI (supports Google SSO)
- `POST /auth/register` register local user
- `POST /auth/login` login local
- `GET /auth/google` Google SSO
- `GET /auth/status` current session info
- `POST /api/images` upload image (multipart `file`)
- `PUT /api/images/:id/properties` update properties
- `DELETE /api/images/:id` remove an image
- `POST /api/fleets/:fleetId/devices` register device
- `DELETE /api/fleets/:fleetId` delete fleet (and its devices)
- `POST /api/fleets/:fleetId/flash` flash devices to image
