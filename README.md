# DungHub

[![CI](https://github.com/Benz2222/DungHub/actions/workflows/ci.yml/badge.svg)](https://github.com/Benz2222/DungHub/actions/workflows/ci.yml)

A web app for students looking for a first backend job. It keeps a 12-week learning roadmap, job applications, a study schedule and spending in one place, with optional AI help. The interface is in Vietnamese.

**[Open the app](https://dunghub-demo.onrender.com)** and create an account. Every account has its own data. The free server sleeps when idle, so the first visit can take about a minute.

![Today page](docs/images/today.png)

| Job application | Wallet |
|---|---|
| ![Job application](docs/images/job-detail.png) | ![Wallet](docs/images/wallet.png) |

<details>
<summary>More screenshots: application board, dark mode, mobile</summary>

![Application board](docs/images/jobs.png)
![Dark mode](docs/images/dark.png)
![Mobile](docs/images/mobile.png)

</details>

The screenshots show made-up data.

## Features

- **Accounts**: sign up and keep your own data, with email confirmation and password reset by six-digit code when a mail account is configured.
- **Today**: what to do next, upcoming events, missed reminders, commits this week and LeetCode streak.
- **Roadmap**: phases, tasks, progress and certificates, ready to use when you sign up.
- **Jobs**: application board with status history, CV versions, CV-to-JD scoring, a question bank and mock interviews.
- **Schedule**: classes, exams, deadlines and interviews, with email reminders one or two days ahead.
- **Wallet**: quick entry such as `cơm tấm 35k` or `1tr2`, budgets, charts and receipt reading.

AI is optional. With it turned off, everything except CV-to-JD scoring, mock interviews and receipt reading still works.

## Architecture

A modular monolith: one ASP.NET Core application and one PostgreSQL database.

```mermaid
flowchart LR
  Web["React + TypeScript"] --> Api["DungHub.Api<br/>controllers, sign-in, jobs"]
  Api --> Business["DungHub.Business<br/>entities, rules, interfaces"]
  Data["DungHub.Data<br/>EF Core, Gemini, Ollama, GitHub, SMTP"] --> Business
  Api --> Data
  Data --> Db[("PostgreSQL 17")]
```

Arrows between projects are compile-time references. `Business` does not know about `Data`, so tests can replace AI, email and GitHub with fakes.

- **Data isolation**: a global query filter limits every query to the signed-in user.
- **Sign-in**: HttpOnly, SameSite cookie with CSRF tokens, lockout and rate limiting. Anyone can sign up, change their password and delete their account with all its data.
- **Reminders**: Hangfire jobs stored in PostgreSQL. A reminder is claimed before it is sent, so overlapping jobs do not send it twice.
- **AI output is untrusted**: responses must match a JSON schema and are validated. Email addresses and phone numbers are masked before text is sent.

**Stack**: .NET 10, ASP.NET Core, EF Core 10, PostgreSQL 17, Hangfire, React 19, TypeScript, Vite, TanStack Query, xUnit v3, Testcontainers, Vitest, Docker.

## Run with Docker

```powershell
Copy-Item .env.example .env   # then set DB_PASSWORD to any long random value
docker compose --profile app up -d --build
```

Open http://localhost:8080 and create an account.

## Develop

You need the .NET 10 SDK, Node.js 24 and Docker.

```powershell
.\scripts\setup-dev.ps1 -OwnerEmail you@example.com   # creates .env and .NET user-secrets
docker compose up -d                                  # PostgreSQL on port 5434
dotnet run --project backend/src/DungHub.Api          # API on port 5080, applies migrations
```

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev   # http://localhost:5180
```

The setup script prints the command that shows your generated password. Background jobs are visible at http://localhost:5180/hangfire after you sign in.

### Optional services

Set these with `dotnet user-secrets set "<key>" "<value>" --project backend/src/DungHub.Api`, then restart the API.

| Service | Keys |
|---|---|
| Gemini | `Ai:Provider` = `Gemini`, `Ai:Gemini:ApiKey` |
| Ollama | `Ai:Provider` = `Ollama`, `Ai:Ollama:Model` |
| Gmail: reminders, email confirmation, password reset | `Email:Username`, `Email:Password` (an app password) |
| GitHub commits | No setup: each user enters a GitHub name under "Tài khoản". `GitHub:Token` is optional and raises the request limit |

Names, addresses and schools are not masked. Check the provider's data terms before using a real CV.

### Tests

```powershell
dotnet test --solution backend/DungHub.slnx   # needs Docker for PostgreSQL
cd frontend; npm run lint; npm test; npm run build
```

## Documentation

The detailed documents are in Vietnamese: [plan](docs/plan.md), [architecture](docs/architecture.md), [database](docs/database.md), [UI design](docs/ui-design.md), [decisions](docs/decisions.md), [deployment](docs/deploy.md).
