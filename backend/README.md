# Backend: Claims Express API

Node.js 22 + Fastify 5 + PostgreSQL. Plain JavaScript (ES modules), no build step.

## Run it
```bash
docker compose up -d          # from the repo root: starts Postgres (see database/README.md)
cd backend
cp .env.example .env          # first time only
npm install
npm run dev                   # http://localhost:8000, restarts when you save
```

## Tests
```bash
npm test          # unit + API tests, no database needed (this is what CI runs)
npm run test:db   # also runs the full customer + officer flows against your local Postgres (one file at a time)
```

## Signing in (sessions)
Demo accounts: `sam`, `alex` (customers), `officer1`, `officer2` (officers). They all use the password **`password`**.

| Method | Path | What it does |
|---|---|---|
| POST | `/auth/login` | `{ username, password }`. Returns `{ token, expiresAt, user: { id, username, role, fullName } }` |
| GET | `/auth/session` | Who is signed in, and when the session expires. Any role. Use it after a page reload |
| POST | `/auth/logout` | Ends the session: the token stops working immediately. Always returns 204 |

Send the token on every other request:
```
Authorization: Bearer <token>
```
- A session lasts **8 hours** (`SESSION_HOURS` in `.env`). After that, requests return **401** "Your session has expired. Please sign in again."
- Passwords are stored as **bcrypt hashes** (Postgres `pgcrypto`). Tokens are random, and the database stores only a **SHA-256 hash** of each one, so a leaked database can't be used to sign in.
- A wrong username and a wrong password give the same 401 message, so usernames can't be guessed.
- **401** means not signed in, or the session is invalid or expired. **403** means signed in with the wrong role, for example an officer calling a customer endpoint.

**Developer shortcut:** set `ALLOW_USERNAME_HEADER=true` in your `.env` to send `X-Username: sam` instead of signing in, which is handy with curl or Postman. It's **off by default**. Never turn it on for the demo.

## Endpoints

### Customer (claimant): `src/routes/customer.js`
| Method | Path | What it does |
|---|---|---|
| GET | `/me` | Signed-in user's personal details, **used to pre-fill the claim form** (officers get theirs too) |
| GET | `/me/claims` | Their own claims, newest first |
| POST | `/claims` | Submit a claim. Returns 201 with the claim, including its `priority` |
| PATCH | `/claims/:id` | **Edit** the claim: send only the fields to change (same rules as submit). **Only while `SUBMITTED`**, otherwise 409. The priority is recalculated, the AI summary is rewritten, and the edit appears in the tracker |
| DELETE | `/claims/:id` | **Withdraw** the claim, with an optional `{ reason }`. Allowed **any time before the decision** (`SUBMITTED`, `IN_REVIEW`, `INFO_REQUESTED`). An `APPROVED`, `REJECTED` or already `WITHDRAWN` claim returns 409. The claim is **kept** with status `WITHDRAWN` and its full history (audit trail), so this returns 200 with the claim, not 204 |
| POST | `/claims/:id/replies` | `{ message }`. Answers an info request: `INFO_REQUESTED → IN_REVIEW`. Returns 409 if the claim isn't waiting for info |
| POST | `/claims/:id/photos` | Upload photos as `multipart/form-data`, field name `photos`. Returns 201 with the claim and its `photoUrls[]` |
| GET | `/uploads/<file>` | Download an uploaded photo (the URLs in `photoUrls`) |
| GET | `/claims/:id/tracking` | **Parcel-tracker view** of the customer's own claim (see below) |

**Tracking response** (`GET /claims/3/tracking`, shortened):
```json
{
  "status": "INFO_REQUESTED",
  "actionRequired": true,
  "now": {
    "title": "We need more information from you",
    "description": "Please reply to the officer's question below so we can continue.",
    "question": "Please upload a close-up photo of the crack..."
  },
  "steps": [
    { "key": "SUBMITTED", "label": "Submitted",       "state": "done",     "at": "..." },
    { "key": "IN_REVIEW", "label": "Waiting for you", "state": "current",  "at": "..." },
    { "key": "DECISION",  "label": "Decision",        "state": "upcoming", "at": null }
  ],
  "timeline": [
    { "at": "...", "type": "STATUS", "title": "More information requested", "description": "Please upload...", "actorName": "Officer Lee" },
    { "at": "...", "type": "STATUS", "title": "Officer assigned", "description": "Officer Lee is now reviewing your claim." },
    { "at": "...", "type": "PHOTOS", "title": "You added a photo", "description": "" },
    { "at": "...", "type": "STATUS", "title": "Claim submitted",  "description": "We received your claim." }
  ]
}
```
- **`steps`** is the 3-step progress bar. `state` is `done`, `current` or `upcoming`, and `at` is the first time the step was reached.
- **`now`** says, in plain English, what's happening and what comes next. `question` is the officer's exact request when `actionRequired` is true.
- **`timeline`** lists every event, newest first: status changes, the customer's replies (`REPLY`) and photo uploads (`PHOTOS`).
- The wording lives in `src/tracking.js`. Change the text there.

### Notifications (customers and officers)
| Method | Path | What it does |
|---|---|---|
| GET | `/me/notifications?limit=20` | Customers: what officers did on my claims. Officers: what customers did on claims assigned to me or not taken yet. Newest first, plus `unreadCount` for the bell badge. `limit` can be 1–50 |
| POST | `/me/notifications/read` | Optional `{ upTo }`. Marks everything up to that time as read (send the newest item's `at`). Without a body, marks everything up to now. Returns the new `unreadCount` |
| POST | `/me/notifications/:id/read` | Marks one notification as read (when the customer opens it). Returns the new `unreadCount`. 404 if it isn't one of my notifications |

```json
{
  "unreadCount": 2,
  "items": [
    {
      "id": "5", "claimId": "3", "claimTitle": "Windscreen damage",
      "status": "INFO_REQUESTED", "title": "More information requested",
      "message": "Please upload a close-up photo of the crack...",
      "actionRequired": true, "at": "2026-12-12T02:40:00.000Z", "read": false
    }
  ]
}
```
- Notifications are built from `status_history`, so there's no separate table to keep in sync. Nobody is notified about their own actions.
- **Customers** get officer actions on their claims: officer assigned, more information requested, approved, not approved.
- **Officers** get customer actions: `New claim` (`New high-priority claim` for HIGH), `Customer replied` (the message is the customer's answer) and `Claim withdrawn` (with the reason). They go to the claim's assigned officer, or to **every** officer while nobody has taken it. For officers, `status` is the claim's current status.
- `actionRequired` (customers): true while that info request is still open. (Officers): a new claim nobody has taken yet, or a reply still waiting for the officer's next step.
- The read mark only moves forward and never goes past now. A notification that arrives while the bell is open stays unread.
- **Frontend:** poll `GET /me/notifications` about every 30 seconds. Real-time push is out of scope.
- Seed data: Sam has **2 unread** (officer actions on claim 3); each officer has **1 unread** (Sam's new claim 1).

**Photo rules:**
- Up to **5 photos** per upload, each at most **5 MB**. A bigger file returns **413**.
- Only real JPG, PNG and WebP images are accepted. The type is checked from the file's bytes, not its name, so a renamed file returns **400**.
- Files are saved under a random name in `backend/uploads/`, which git ignores.
- Photos can be added while a claim is open, including when an officer asks for more info. A claim that is `APPROVED`, `REJECTED` or `WITHDRAWN` returns **409**.
- If one file in an upload is bad, none of them are saved.

```bash
curl -X POST localhost:8000/claims/3/photos -H "Authorization: Bearer $TOKEN" -F photos=@crack.jpg
```

`POST /claims` body:
```json
{
  "incidentType": "Car park collision",
  "incidentDate": "2026-12-15T09:30:00Z",
  "location": "Level 2, Mid Valley car park",
  "description": "Another car reversed into my rear bumper.",
  "anyoneInjured": false,
  "carDrivable": true,
  "damageSeverity": "MINOR",

  "contactName": "Sam Tan",
  "contactEmail": "sam@example.com",
  "contactPhone": "+60 12-345 6789",
  "policyNumber": "POL-2026-00123",
  "vehiclePlate": "WXY 1234"
}
```
- The `contact*`, `policyNumber` and `vehiclePlate` fields are **optional**. If they're left out, the API uses the customer's profile.
- `damageSeverity` must be `MINOR`, `MODERATE` or `MAJOR`.
- `incidentDate` can't be in the future.
- `priority` is worked out by the database: **HIGH** if someone was injured, the car can't be driven, or the damage is major. Otherwise **LOW**.

### Shared: `src/routes/claim-detail.js`
| Method | Path | What it does |
|---|---|---|
| GET | `/claims/:id` | Claim with `photoUrls[]`, `history[]` and `replies[]`. A customer only sees their own claims (404 otherwise); an officer sees any claim |

### Officer: `src/routes/officer.js`
Sign in as an officer (`officer1` or `officer2`) and send the session token. Customers get 403.

| Method | Path | What it does |
|---|---|---|
| GET | `/claims?sort=urgency&status=` | The queue: HIGH priority first, then oldest first. `status` is optional. **`WITHDRAWN` claims are hidden** unless you ask for `?status=WITHDRAWN` |
| GET | `/claims/:id` | The full claim with `history[]` (shared endpoint, above) |
| POST | `/claims/:id/assign` | `SUBMITTED → IN_REVIEW`, and assigns the calling officer |
| POST | `/claims/:id/transition` | `{ "to": "INFO_REQUESTED" \| "APPROVED" \| "REJECTED", "reason": "..." }`. The reason is required. **Only the assigned officer** can do this (403 otherwise) |
| GET | `/users` | Everyone in the system, for the officers' users page |
| GET | `/me` | Also works for officers: their own details (shared with the customer endpoint) |

- Impossible moves return 409. `IN_REVIEW` can only be set by assign or by the customer's reply.
- **Officers can't choose `WITHDRAWN`** (400). Only the customer can withdraw, from `SUBMITTED`, `IN_REVIEW` or `INFO_REQUESTED`. The history shows who withdrew it and why.
- The status update and its history row are saved in one transaction.

## AI summary (bonus)
When a customer submits a claim, Claude writes a 1-2 sentence summary for the officer, saved in `aiSummary`. The code is in `src/ai-summary.js`.

- **Background:** the customer gets the `201` straight away, and the summary appears on the claim a few seconds later.
- **Model:** `claude-opus-5-5` at `effort: low`. Server-side refusal fallback is on, so a declined request is retried on a suitable model.
- **Never breaks the app:** with no API key, an error, a timeout or a refusal, it uses a rule-based summary built from the structured answers. `aiSummarySource` says which one was used (`AI` or `FALLBACK`), and the reason is logged.
- **Safe:** the customer's text is sent inside `<claim>` tags, and Claude is told never to follow instructions in it.
- **The AI only summarises:** priority comes from the 3-question rule in the database, and approval is always made by an officer.

Turn it on by setting `ANTHROPIC_API_KEY` in `backend/.env`, then restart the API. The tests use a fake Claude client, so they never call the real API.

## Errors
Every error is JSON: `{ "error": "message" }`.

| Status | Meaning |
|---|---|
| 400 | Bad input |
| 401 | No or unknown user |
| 403 | Wrong role |
| 404 | Not found, or not your claim |
| 409 | Status change not allowed |
