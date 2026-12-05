# BloomSpace Backend

Express API for BloomSpace flower identification and user accounts.

## Requirements

- Node.js 20 or newer (for running without Docker)
- Docker Desktop with Docker Compose (recommended for local setup), or PostgreSQL 14+
- A Pl@ntNet developer account and private API key (only needed for AI flower identification)

## Quick start with Docker (recommended)

This repository includes a Docker Compose setup that starts the API and PostgreSQL together. It also creates the initial database table automatically on the first database start.

1. From the repository root, copy `.env.example` to `.env`.
2. Replace `POSTGRES_PASSWORD` with a strong private password.
3. Replace `JWT_SECRET` with a random secret of at least 32 characters.
4. Open a terminal in the repository root and run:

```bash
docker compose up --build -d
```

5. Check the API:

```text
http://localhost:4000/api/health
http://localhost:4000/api/ready
```

The health endpoint confirms that the API process is running. The ready endpoint confirms that PostgreSQL is reachable. To view logs, run `docker compose logs -f api`. To stop the services, run `docker compose down`.

PostgreSQL data is stored in a named Docker volume and remains when containers stop. Do not use `docker compose down -v` unless you intentionally want to delete the local database volume.

## Run without Docker

1. Install Node.js 20+ and PostgreSQL 14+.
2. Create a database named `bloomspace`.
3. Copy `.env.example` in this folder to `.env`.
4. Set `DATABASE_URL` and a private `JWT_SECRET` in `backend/.env`.
5. Run the SQL in `schema.sql` against the database:

```bash
psql "$DATABASE_URL" -f schema.sql
```

6. From the `backend` folder, install and start the API:

```bash
npm install
npm run dev
```

The local health endpoint is `http://localhost:4000/api/health`.

## Deploy the API

The `backend/Dockerfile` can be used by a Docker-compatible hosting provider.

- Set the service's Dockerfile/build context to `backend/Dockerfile` / `backend`.
- Create a managed PostgreSQL database with persistent storage.
- Set the service environment variables: `NODE_ENV=production`, `DATABASE_URL`, `DATABASE_SSL` (true only when required by your database provider), `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, and `PLANTNET_API_KEY` (for AI identification).
- Run the SQL in `backend/schema.sql` once against the hosted database.
- Configure the host to expose the port supplied in `PORT` (the app defaults to 4000).
- After deployment, check `https://YOUR_API_DOMAIN/api/health` and `https://YOUR_API_DOMAIN/api/ready`.

Use the private/internal PostgreSQL connection URL when the hosting provider offers one. Never put database credentials or API secrets in the mobile app or GitHub.

## Cloud deployment with Render + Neon

This project includes a root-level `render.yaml` Blueprint for deploying the Dockerized API to Render. It expects PostgreSQL to be hosted separately on Neon, so the database does not depend on Render's time-limited free Postgres offering.

1. Create a PostgreSQL project in Neon: https://neon.tech/
2. In the Neon SQL Editor, open and run the contents of `backend/schema.sql` once.
3. In Neon, select **Connect**, enable connection pooling, and copy the PostgreSQL connection string. Keep the full URL, including its SSL query parameters, private.
4. Open Render: https://render.com/ and choose **New → Blueprint**.
5. Connect the GitHub repository `nilsha-munasinghe/BloomSpace` and select the `main` branch. Render reads the root `render.yaml`.
6. During Blueprint setup, provide the Neon connection string for `DATABASE_URL`. Render generates a `JWT_SECRET` automatically.
7. Create the service and wait for the first deployment to finish.
8. Open the service URL and check `/api/health` and `/api/ready`. The ready endpoint should return `{"status":"ready","database":"connected"}`.
9. Copy the public Render service URL into `mobile/.env` as `EXPO_PUBLIC_API_URL`, then restart Expo.

The Blueprint uses Render's Free web-service plan for initial testing. Free web services can sleep after inactivity and may take time to wake. They are intended for testing/hobby use, not production. Neon connection strings require SSL; keep the SSL options included in the URL. If you later move to a paid hosting plan or another database provider, review the current provider pricing and connection settings first.

For AI flower identification, add `PLANTNET_API_KEY` manually in the Render service's Environment settings after deployment. Do not put this key in `render.yaml`, GitHub, or the mobile app. If the Pl@ntNet key is not configured, login and database features can still work; only AI identification remains unavailable.

## Authentication API

All routes are prefixed with `/api/auth`.

### Register

`POST /api/auth/register`

JSON body:

```json
{
  "fullName": "Your Name",
  "email": "you@example.com",
  "password": "at-least-8-characters"
}
```

Returns a public user profile and a signed JWT access token. Passwords are hashed with bcrypt before storage.

### Login

`POST /api/auth/login`

JSON body:

```json
{
  "email": "you@example.com",
  "password": "your-password"
}
```

Returns the public user profile and a JWT access token.

### Current user

`GET /api/auth/me`

Send the token in the header:

```text
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The API never returns password hashes. Login and registration are rate limited.

## Mobile app connection

The mobile app reads `EXPO_PUBLIC_API_URL` from `mobile/.env`.

- Local web testing: `http://localhost:4000`
- Physical phone on the same Wi-Fi: use your computer's LAN IP, for example `http://192.168.1.10:4000`.
- Deployed backend: use the public HTTPS API URL.

Copy `mobile/.env.example` to `mobile/.env` and replace the example URL. Restart Expo after changing environment variables. Never use `localhost` as the API host on a physical phone.

The app uses SecureStore for native token storage and AsyncStorage for web fallback. Login and registration require the API and PostgreSQL database to be running.

## Identify a flower

Send a multipart/form-data request to `POST /api/identify` with one image field named `image`. JPG and PNG images up to 10 MB are accepted.

The endpoint forwards the photo to Pl@ntNet and returns ranked species predictions and confidence scores. Add the private `PLANTNET_API_KEY` to the backend environment.

## Security and current limitations

- Keep `.env`, database passwords, JWT secrets and the Pl@ntNet API key private. They must never be committed.
- Email verification, password reset, refresh tokens and social sign-in are not implemented yet.
- Database hosting and production deployment still require a hosting provider and its private environment settings.
- Pl@ntNet may return several possible species; confidence is not a guarantee.
