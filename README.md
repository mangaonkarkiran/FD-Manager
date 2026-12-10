# FD Manager

FD Manager is a fixed-deposit tracker with an Angular frontend, FastAPI API,
PostgreSQL storage, and username/password accounts with email verification.

## Run locally

1. Follow [Backend/README.md](./Backend/README.md) to create the PostgreSQL
   database, configure SMTP and the signing key, run migrations, and start the
   API.
2. In a separate terminal, run the Angular frontend:

   ```powershell
   Set-Location Frontend
   npm install
   npm start
   ```

3. Open `http://localhost:4200`.

Create an account in the app and verify its email before signing in. The API
scopes deposit data to the signed-in account. Keep SMTP credentials, the API
signing key, and `Backend/.env` local; never commit them. Existing Firebase-owned
deposit rows are not automatically transferred to new accounts.