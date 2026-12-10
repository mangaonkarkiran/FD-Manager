# FD Manager

A mobile-first fixed deposit tracker built with Angular 18. The frontend uses
the FastAPI service and PostgreSQL for account and deposit data.

## Run locally

```powershell
npm install
npm start
```

Open `http://localhost:4200/`. Register with a full name, username, recovery
email, and password. Verify the email link before signing in. The backend must
be running and configured with SMTP to send verification and password-reset
messages.

## Source structure

```text
src/app/
  core/
    auth/          Session token handling, API interceptor, and route guard
    services/      Shared browser storage
  features/
    auth/
      sign-in/             Registration and login
      verify-email/        Email verification
      password-recovery/   Password reset request and confirmation
    dashboard/
    deposits/
      add/        Add-deposit screen
      detail/     Deposit detail screen
      list/       Deposit list screen
      deposit.model.ts
      deposits.service.ts
    maturity/
    reports/
    settings/
      overview/
  shared/
    icons/        SVG symbol library shared by screens
  app.component.* Root application shell and navigation
  app.routes.ts   Lazy-loaded route definitions
```

Keep deposit domain logic and state inside the deposits feature, shared browser
storage in `core`, route-specific screens in their feature folders, and
reusable presentational UI in `shared`.

## Screens

- Overview: `/dashboard`
- My deposits: `/deposits`
- Deposit details: `/deposits/:id`
- Maturity calendar: `/maturity`
- Add deposit: `/deposits/new`
- Sign in or register: `/auth`
- Verify email: `/verify-email`
- Request password reset: `/forgot-password`
- Reset password: `/reset-password`
- Profile & settings: `/settings`

Deposit data is loaded from the backend API. Theme and reminder preferences
remain in browser storage. Existing locally saved deposits are not removed; if
the signed-in account has no server deposits, the app offers an explicit import
of saved non-demo deposits.

Backend setup, SMTP configuration, PostgreSQL migrations, and API routes are
documented in [../Backend/README.md](../Backend/README.md).

## Build and tests

```powershell
npm run build
npm test -- --watch=false
```
