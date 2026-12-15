<div align="center">

<img src="docs/assets/banner.svg" alt="Claims Express banner" width="100%" />

**Report a car incident, then track your claim step by step. Claims officers work through a queue with the most urgent claims at the top.**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat-square&logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)

</div>

---

## Features

**Customers**
- Report an incident: what happened, when, where, and a description, with photos or documents attached
- Follow the claim's status on a timeline, with its full history
- Answer an officer's request for more information inside the app

**Claims officers**
- See every claim in one queue, with the most urgent at the top
- Take a claim on so it's assigned to you
- Request more information, or approve or reject the claim. Each of these needs a reason

## Claim status flow

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Submitted
    Submitted --> InReview : Officer takes it on
    InReview --> InfoRequested : Officer asks for info
    InfoRequested --> InReview : Customer replies
    InReview --> Approved : Approve (with reason)
    InReview --> Rejected : Reject (with reason)
    InReview : In Review
    InfoRequested : Info Requested
```

The app blocks any other change: for example, a claim can't go from Submitted straight to Approved. Every status change is saved in the claim's history.

## Getting started

You need **Node.js 22.9 or later** and **Docker Desktop**.

### Frontend only (quickest)

The frontend has a built-in mock backend, so you can try the whole app without a database.

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** and sign in with one of the demo accounts below. The password for every account is `password`.

| Username | Role |
|---|---|
| `sam` | Customer |
| `officer1` | Claims officer |
| `officer2` | Claims officer |

To watch a claim move on both sides, sign in as the customer in one browser window and as an officer in a private window.

### Backend and database

```bash
docker compose up -d          # starts PostgreSQL on port 5433 with sample data
cd backend
cp .env.example .env          # first time only
npm install
npm run dev                   # API at http://localhost:8000
```

> The frontend does not call the backend yet; it still uses its mock. The officer endpoints are still being built.

## Project structure

```
frontend/   Next.js web app        → see frontend/README.md
backend/    Fastify REST API        → see backend/README.md (endpoints and errors)
database/   PostgreSQL schema and sample data → see database/README.md
```

## Running the tests

```bash
cd frontend && npm test       # frontend unit and component tests
cd backend  && npm test       # API tests (no database needed)
```

## Contributing

Work on your own branch and never push to `main`. Before pushing, run `git pull origin main` and fix any conflicts. Each push runs lint, tests and a build, and merges into `main` only if they all pass.
