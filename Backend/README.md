# FD Manager API

FastAPI REST API for fixed deposits. PostgreSQL stores account and deposit
records. Users sign in with a unique username and password.

## Prerequisites

- Python 3.12 or newer
- PostgreSQL 18 and pgAdmin 4
- Node.js and npm for the Angular frontend

## Create the database

In pgAdmin, connect to your local PostgreSQL server. Under **Login/Group Roles**,
create a login role named `fd_manager_app` and set a password. Under
**Databases**, create `fd_manager` and set `fd_manager_app` as its owner. Use
that role and password in the database URL rather than using the `postgres`
superuser for the application.

## Configure and run the backend (PowerShell)

Local development uses `Backend/.env.development`. It is ignored by Git and
stays on your machine. Create it if needed, then add the settings below:

```powershell
Set-Location 'C:\Users\0YIN\Kiran\Project\FD Manager\Backend'
if (-not (Test-Path .env.development)) {
  New-Item -ItemType File .env.development | Out-Null
}
notepad .env.development
```

Edit `.env.development`:

- Set `DATABASE_URL` to the application database URL. URL-encode special
  characters in its password.
- Generate a signing key using
  `py -c "import secrets; print(secrets.token_urlsafe(48))"` and set it as
  `AUTH_TOKEN_SECRET`. Do not use the example placeholder in production.
- Set `CORS_ORIGINS` to the comma-separated frontend origins allowed to call
  the API.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\uvicorn.exe app.main:app --reload
```

The backend defaults to `APP_ENV=development` and loads `.env.development`.
For production, create or edit a separate `.env.production` directly with the
production database URL, frontend origin, and a unique signing secret, then
set `APP_ENV=production` in the hosting environment before running migrations
or starting the API.
`.env.development` and `.env.production` are ignored by Git. In hosted
deployments, prefer the provider's secret/environment-variable manager instead
of storing production secrets in a file.

To run locally with `.env.production` from VS Code, select **FastAPI (local
production settings)** in Run and Debug and start it. It listens only on
`127.0.0.1:8002`; requests that write data will affect the production database.
Keep `.env.production` local and never commit its secrets.

The API listens at `http://localhost:8000`. Interactive API documentation is
available at `http://localhost:8000/docs`; liveness check:
`http://localhost:8000/health`.

## Run the frontend

In a second PowerShell window:

```powershell
Set-Location Frontend
npm install
npm start
```

Open `http://localhost:4200` and create an account with full name, username,
email, and password. You can sign in immediately; no email service is required.
Usernames are case-insensitive. Passwords must be 8–128 characters.

## Authentication and account data

- Passwords are stored as Argon2 hashes and never returned by the API.
- API sessions use signed bearer tokens. Tokens expire after
  `AUTH_TOKEN_MINUTES`.
- Email verification and self-service password recovery are not available.
  Users must remember their password; contact the database administrator if it
  needs to be changed.
- Existing records owned by Firebase UIDs are not automatically attached to
  newly registered username accounts. They remain in the database under their
  existing owner IDs; handle any required transfer separately before removing
  the old records.

## Deposit API

All deposit routes require a valid account bearer token:

- `GET /api/v1/deposits`
- `POST /api/v1/deposits`
- `POST /api/v1/deposits/import` (only when the account has no existing deposits)
- `GET /api/v1/deposits/{id}`
- `PUT /api/v1/deposits/{id}`
- `DELETE /api/v1/deposits/{id}`

Account routes are under `/api/v1/auth`: register and login.

Deposits saved by earlier versions remain in browser storage. When the API
account is empty, the app offers an explicit import for locally saved
non-demo deposits. The local browser copy is not deleted. If the account
already has server deposits, import is blocked to prevent overwriting or
duplicating account data.

Only masked account numbers should be stored. Do not enter full bank account
numbers into the tracker.

## Tests

From `Backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

The backend tests use an isolated in-memory SQLite database and do not require
live PostgreSQL.
