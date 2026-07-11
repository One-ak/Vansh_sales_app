# Vansh Sales

Production-oriented full-stack sales tracking app for internal field operations: employee login, role-based access, punch in/out, visit lifecycle, distributor history, odometer distance, foreground GPS tracking, Android camera capture, Leaflet/OpenStreetMap views, TA/DA approvals, analytics, Cloudinary uploads, and Excel export.

## Tech Stack

- Frontend: React, hooks, Tailwind CSS, Axios, React Router, Leaflet + OpenStreetMap tiles
- Backend: Node.js, Express, MongoDB, Mongoose
- Android: Capacitor, Android WebView shell, native Camera, Geolocation, Preferences, Filesystem, and Network plugins
- Auth: JWT with admin-created users only
- Uploads: Cloudinary via memory-stream uploads
- Export: XLSX generation from filtered visit data

## Project Structure

```text
backend/
  src/
    config/        MongoDB and Cloudinary config
    controllers/   Request handlers
    middleware/    JWT auth, upload, error handling
    models/        Mongoose models
    routes/        Express route modules
    services/      Access scope, distance, geofence helpers
    utils/         Seed, request helpers, errors
frontend/
  android/      Capacitor-generated Android app
  src/
    components/    Layout, map, forms, badges, stats
    context/       Auth provider
    hooks/         Geolocation, location tracker, online state
    pages/         Dashboard, workflow, admin, history, TA/DA
    services/      Axios API and offline queue
    styles/        Tailwind entry
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure backend:

```bash
cp backend/.env.example backend/.env
```

Set `MONGODB_URI`, `JWT_SECRET`, and Cloudinary credentials. Cloudinary is optional for local smoke tests; uploads will be accepted and marked as skipped when credentials are not configured.

3. Configure frontend:

```bash
cp frontend/.env.example frontend/.env
```

4. Seed the first admin:

```bash
npm run seed
```

Defaults are `ADMIN001` / `Admin@12345` unless overridden in `backend/.env`.

5. Run the app:

```bash
npm run dev
```

- API: `http://localhost:5001`
- Frontend: `http://localhost:5173`

If local MongoDB is not installed, use the dev-only memory database runner for browser testing:

```bash
npm run dev:memory --workspace backend
npm run dev:frontend
```

The memory runner seeds demo credentials and sample route/visit data each time it starts:

- Admin: `ADMIN001` / `Admin@12345`
- Salesman: `SM001` / `Sales@12345`

## Android App

The Android app is configured as:

- App name: `Vansh Sales`
- Package ID: `com.vanshgroup.sales`
- Distribution target: internal APK
- Location mode: foreground tracking only

Prerequisites:

- Android Studio with Android SDK installed
- `ANDROID_HOME` or `ANDROID_SDK_ROOT` set to the SDK path
- `adb` available on `PATH`
- Java 21. On macOS, the build script will use Android Studio's bundled JBR at `/Applications/Android Studio.app/Contents/jbr/Contents/Home` when `JAVA_HOME` is not already set.

Useful commands:

```bash
npm run android:sync
npm run android:open
npm run android:build
```

Local API targets:

- Browser dev: `VITE_API_URL=http://localhost:5001/api`
- Android emulator: `VITE_API_URL=http://10.0.2.2:5001/api`
- Physical device: set `VITE_API_URL` to a reachable LAN, staging, or production HTTPS API URL

For emulator builds, copy or load `frontend/.env.android.emulator` before building. For production builds, create a real `.env.production` from `frontend/.env.production.example`.

## Role Access

- Salesman: own trips, visits, pings, distributors assigned to them, and own TA/DA
- Team Leader: records scoped to their team
- AGM: all team data
- Admin: full system access and user creation

## Core Workflows

- Punch in: time, GPS, start meter, meter image
- Visit start: distributor/vendor, purpose, notes, GPS, meter, meter image, selfie, 100m geofence check
- Visit during: products, order proof, payment proof, payment details
- Visit end: ending GPS, meter, final notes, status, time spent, distance
- Live tracking: Android/web sends foreground GPS pings every `VITE_LOCATION_POLL_SECONDS` seconds while a trip is active
- Distributor management: contact, address, GPS, assignments, visit/order/payment history
- TA/DA: distance, allowance, expense lines, approval workflow
- Export: filtered `.xlsx` including location, distance, orders, payments, and image links

## Updated Business Rules

- One active trip can contain many visits: `Start Trip -> Add Visit -> Add Another Visit -> End Trip`.
- Salesman records include `allowancePerKm`, managed from the Admin panel.
- Punch-out calculates `end meter - start meter`, multiplies by `allowancePerKm`, adds food/travel/other expense lines, and creates a `pending_approval` TA/DA claim.
- Admins can approve or reject pending TA/DA claims from the Admin panel.
- Mobile forms auto-save drafts through the platform storage adapter; Android uses Capacitor Preferences and web uses localStorage.
- Failed JSON requests are queued for retry when the app comes back online. Native photo captures remain attached to the active form until submitted.

## API Overview

- `POST /api/auth/login`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/analytics`
- `POST /api/trips/punch-in`
- `PATCH /api/trips/:id/punch-out`
- `POST /api/visits/start`
- `PATCH /api/visits/:id/progress`
- `PATCH /api/visits/:id/end`
- `POST /api/locations`
- `GET /api/locations/live`
- `GET /api/locations/route`
- `GET /api/export/visits.xlsx`

## Production Notes

- Use HTTPS for production API traffic so geolocation, uploads, and Android network policy remain reliable.
- Store `JWT_SECRET` and Cloudinary credentials in a secret manager.
- Put the API behind a reverse proxy with request size limits aligned with `multer`.
- Consider a background worker for high-volume image optimization and location analytics.
- Add MongoDB TTL/index policies if raw location retention must be limited.
- For mobile offline use, the app persists form drafts and queues JSON location pings through the platform storage adapter; file uploads are kept in form state until submitted.
