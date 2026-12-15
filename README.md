<div align="center">

<img src="docs/assets/banner.svg" alt="Claims Express banner" width="100%" />

<br />

**A web app where customers report car incidents and track their claim like a parcel, and claims officers work through an urgency-sorted queue.**

<br />

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Backend](https://img.shields.io/badge/Backend-TBD-lightgrey?style=for-the-badge)

![Status](https://img.shields.io/badge/status-in%20development-orange?style=flat-square)
![Hackathon](https://img.shields.io/badge/APAC%20Hack--a--thon-Problem%20A-blue?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-via%20branch%20%2B%20review-brightgreen?style=flat-square)

[Problem](#-the-problem) ·
[Features](#-features) ·
[Tech Stack](#-tech-stack) ·
[Architecture](#-architecture) ·
[Getting Started](#-getting-started) ·
[API Contract](#-api-contract-draft) ·
[Team Workflow](#-team-workflow)

</div>

---

## 📌 The Problem

Sam's car is hit in a car park. Sam phones the insurer, is told *"we'll email you"*, and then hears nothing for a week. At the insurer, claims officers work from a **shared inbox and a spreadsheet**, so nobody can see which claims are urgent or stuck.

**Claims Express** fixes both sides:

| Pain today | What Claims Express does |
|---|---|
| The customer has no visibility after reporting | A **parcel-tracker style** status page with full history |
| "We'll email you" requests for more info get lost | An **in-app reply** whenever an officer requests information |
| Officers can't tell what's urgent | A **queue sorted by urgency**, with ownership ("take it on") |
| Status changes aren't traceable | **Every transition is recorded** in an audit history |
| Claims can be closed incorrectly | A **state machine** blocks impossible status jumps |

---

## ✨ Features

### Customer (Sam)
- [ ] Report an incident: **what, when, where, description**, plus optional photo upload
- [ ] Track claim status and history on a timeline
- [ ] Reply to "Can you send us more information?"

### Claims officer
- [ ] Incoming claims list, **most urgent at the top**
- [ ] Open a claim, read it, and **assign it to yourself**
- [ ] **Request more info**, **approve** or **reject**, always with a reason

### Must-have rules
- [ ] Status flow enforced, with impossible jumps blocked (for example `Submitted → Approved`)
- [ ] Both customer and officer views work end to end
- [ ] Every status change is persisted and visible in the claim's history

### Bonus
- [ ] AI suggests a priority and a short summary from the description
- [ ] Dashboard: open claims, claims waiting over 3 days, workload per officer
- [ ] Notifications when a claim's status changes

---

## 🔄 Claim Status Flow

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Submitted : Customer reports incident
    Submitted --> InReview : Officer takes it on
    InReview --> InfoRequested : Officer requests info
    InfoRequested --> InReview : Customer replies
    InReview --> Approved : Officer approves (reason)
    InReview --> Rejected : Officer rejects (reason)
    Approved --> [*]
    Rejected --> [*]

    InReview : In Review
    InfoRequested : Info Requested
```

| From \ To | Submitted | In Review | Info Requested | Approved | Rejected |
|---|:-:|:-:|:-:|:-:|:-:|
| **Submitted** | – | ✅ | ❌ | ❌ | ❌ |
| **In Review** | ❌ | – | ✅ | ✅ | ✅ |
| **Info Requested** | ❌ | ✅ | – | ❌ | ❌ |
| **Approved** | ❌ | ❌ | ❌ | – | ❌ |
| **Rejected** | ❌ | ❌ | ❌ | ❌ | – |

> The backend is the **source of truth** for this table. The frontend only hides invalid actions as a UX convenience. QA tests every ✅ and every ❌ cell.

---

## 🧰 Tech Stack

### Frontend (decided)

| Layer | Choice | Why this over the alternatives |
|---|---|---|
| Framework | **Next.js (App Router)** | File-based routing maps directly to our pages (`/claims/[id]`, `/officer`). Server components keep the claims list fast. Route handlers allow API mocking before the backend is ready. Chosen over **Vite + React Router**, which needs manual routing and SSR setup, and **CRA**, which is deprecated. |
| UI library | **React** | The largest ecosystem and the team's strongest skill. The design system (colour tokens, sign-in layout, dark mode) is ported from our earlier take-home assessment, which was built in Angular, so we keep a proven look without rebuilding the design. Chosen over **Vue** and **Angular**. |
| Language | **TypeScript** | Typing the `ClaimStatus` union and the API contract catches invalid status transitions and payload mismatches at compile time, which directly supports the must-have rules. Chosen over plain **JavaScript**. |
| Styling | **Tailwind CSS** | Fast to build consistent, responsive UI with no context switching. Status colours (badges, timeline) are easy to keep consistent. Chosen over **CSS Modules** (slower to build) and **CSS-in-JS** (runtime cost, friction with server components). |
| Forms and validation | **React Hook Form + Zod** | The incident form and the "reason" modals need validation. A Zod schema can be shared with the API types. Chosen over hand-rolled `useState` forms. |
| Server state | **TanStack Query** *(planned, added with the first API call)* | Caching, refetch on focus, and optimistic updates for officer actions, so the tracker page stays fresh without manual plumbing. Chosen over ad-hoc `useEffect` fetching. |
| Theming | **next-themes** | Light and dark mode with no flash of the wrong theme on load, in a few lines. Chosen over a hand-written theme script. |
| Icons | **lucide-react** | Tree-shaken SVG icons, so only the icons we use are shipped. Chosen over an icon font, which downloads the whole set. |

### Backend (to be decided)

> 🚧 The backend team will finalise this. Criteria we agreed to use:
> - Enforces the status state machine server-side
> - Persists an append-only **status history** (audit log)
> - Exposes a REST API matching the [API contract](#-api-contract-draft)
> - Supports file upload for incident photos
> - Fast to set up within the hackathon timebox

### Testing and quality

| Area | Tooling |
|---|---|
| Linting and formatting | ESLint + Prettier |
| Unit and component tests | **Vitest + React Testing Library** (frontend). Fast, and it shares the TypeScript setup |
| End-to-end tests | To be confirmed by QA (for example Playwright) |
| CI | GitHub Actions (PR Conflict Check is already in place) |

---

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend · Next.js + React"]
        C1["Customer views<br/>/claims/new<br/>/claims/[id]"]
        C2["Officer views<br/>/officer<br/>/officer/claims/[id]<br/>/officer/dashboard"]
    end

    subgraph Server["Backend · TBD"]
        API["REST API"]
        SM["Status state machine"]
        AI["AI priority / summary (bonus)"]
    end

    DB[("Database<br/>claims + status_history")]
    FS[("File storage<br/>photos")]

    C1 -- HTTPS / JSON --> API
    C2 -- HTTPS / JSON --> API
    API --> SM --> DB
    API --> FS
    API -.-> AI
```

### Frontend routes

| Route | Audience | Purpose |
|---|---|---|
| `/` | All | Sign in as a customer or a claims officer *(demo accounts for now)* |
| `/claims/new` | Customer | Report an incident |
| `/claims/[id]` | Customer | Tracker timeline, plus a reply box when info is requested |
| `/officer` | Officer | Claims queue, sorted by urgency |
| `/officer/claims/[id]` | Officer | Claim detail, take it on, request info, approve or reject |
| `/officer/dashboard` | Officer | *(Bonus)* Metrics and workload |

---

## 📁 Project Structure

> `frontend/` is in place. `backend/` and `tests/` are planned.

```
.
├── frontend/                 # Next.js app (owner: frontend). See frontend/README.md
│   ├── app/                  # Routes: one folder per URL (page.tsx, layout.tsx)
│   ├── components/
│   │   ├── ui/               # Generic building blocks: Button, Input, FormField
│   │   ├── home/             # Components used only by the homepage
│   │   ├── brand/  theme/  layout/
│   ├── hooks/                # Reusable React hooks
│   ├── lib/                  # Non-UI code: config, auth, (soon) API client and types
│   └── public/               # Static files (images)
├── backend/                  # API service (owner: backend)
├── tests/                    # E2E & integration tests (owner: QA)
├── docs/
│   └── assets/               # Banner and screenshots
└── .github/                  # PR template & CI workflows
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20 LTS or later
- **npm** (or pnpm / yarn)
- Git

### Installation

```bash
git clone <repo-url>
cd group-7-apac-engineering-hackathon

# Frontend
cd frontend
npm install
npm run dev
```

The app runs at **http://localhost:3000**.

### Environment variables

| Variable | Description | Example |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Base URL of the backend API | `http://localhost:8000` |
| `NEXT_PUBLIC_USE_MOCKS` | Use the built-in mock API while the backend is in progress | `true` |

> Not used yet: these arrive with the API client. Never commit `.env` files; only `.env.example` will be tracked.

### Scripts (frontend)

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit and component tests |
| `npm run typecheck` | Check TypeScript types |
| `npm run format` | Format all files with Prettier |

---

## 🔌 API Contract (draft)

> Agreed between frontend and backend so both sides can build in parallel. Changes need a PR that updates this section.

### Types

```ts
type ClaimStatus =
  | "SUBMITTED"
  | "IN_REVIEW"
  | "INFO_REQUESTED"
  | "APPROVED"
  | "REJECTED";

type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

interface Claim {
  id: string;
  incidentType: string;        // what
  incidentDate: string;        // when (ISO 8601)
  location: string;            // where
  description: string;
  photoUrls: string[];
  status: ClaimStatus;
  priority: Priority;
  aiSummary?: string;          // bonus
  assignedOfficerId?: string;
  createdAt: string;
  updatedAt: string;
}

interface StatusHistoryEntry {
  id: string;
  claimId: string;
  fromStatus: ClaimStatus | null;
  toStatus: ClaimStatus;
  actor: { id: string; role: "CUSTOMER" | "OFFICER" };
  reason?: string;
  createdAt: string;
}
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/claims` | Customer submits a claim (multipart for photos) |
| `GET` | `/claims/:id` | Claim detail with `history[]` |
| `GET` | `/claims?sort=urgency&status=` | Officer queue |
| `POST` | `/claims/:id/assign` | Officer takes the claim on (`SUBMITTED → IN_REVIEW`) |
| `POST` | `/claims/:id/transition` | `{ to, reason }`. Returns **409 Conflict** for an invalid transition |
| `POST` | `/claims/:id/replies` | Customer answers an info request (`INFO_REQUESTED → IN_REVIEW`) |
| `GET` | `/dashboard/stats` | *(Bonus)* Open claims, claims waiting over 3 days, workload per officer |

---

## 🧪 Testing Strategy

| Level | Focus |
|---|---|
| **Unit** | Status transition rules: every allowed and blocked cell in the matrix above |
| **API / integration** | Invalid transitions return 409. Every change writes a history row |
| **Component** | Form validation. Action buttons render only for valid next states |
| **E2E** | Sam submits a claim, an officer takes it on and requests info, Sam replies, and the officer approves. The history shows all four steps |

---

## 👥 Team

| Role | Responsibility |
|---|---|
| Frontend | Next.js app, customer and officer UI, design system |
| Backend ×2 | API, state machine, persistence, file upload, AI bonus |
| QA | Test plan, automated tests, acceptance against the must-haves |

---

## 🤝 Team Workflow

To avoid merge conflicts:

1. **Never push directly to `main`.** Each person works on their own branch.
2. Start your work:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b <your-name>        # first time only
   ```
3. Before you push, sync with main:
   ```bash
   git pull origin main               # resolve any conflicts locally
   git push origin <your-name>
   ```
4. That's it: the **Auto Merge to Main** workflow runs on every push to your branch. It checks for conflicts with `main`, runs lint/test/build for any `package.json`, then merges your branch into `main` automatically. If a check fails, nothing is merged: fix it and push again.
5. Pull `main` often. Small, frequent PRs mean fewer conflicts.
6. Split work by file or folder where possible, so two people don't edit the same lines.

### Commit convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(frontend): add claim tracker timeline
fix(backend): block SUBMITTED -> APPROVED transition
test(e2e): cover info-request round trip
docs: update API contract
```

---

<div align="center">
<sub>Built by Group 7 for the APAC Engineering Hack-a-thon · Problem A: Claims Express</sub>
</div>
