# Database

PostgreSQL 16, running in Docker. You only need Docker Desktop. The schema follows the **API contract** in the root README.

## Start it
```bash
docker compose up -d
```
The first time it starts, it runs `01-schema.sql` (creates tables) and `02-seed.sql` (adds sample users and claims).

## Connect
```
DATABASE_URL=postgres://claims:claims@localhost:5433/claims
```
Put this in your backend's `.env` file (never commit `.env`).

Open a SQL prompt: `docker compose exec db psql -U claims`

## Reset to fresh sample data
Run this after pulling a schema change. It deletes everything and runs the schema and seed again:
```bash
docker compose down -v && docker compose up -d
```

## Tables

### `users`
Customers and claims officers. **Customer personal details are stored here, so the claim form can fill them in automatically.**

| Column | Notes |
|---|---|
| id, username | `username` matches the demo accounts (`sam`, `officer1`) |
| role | `CUSTOMER` or `OFFICER` |
| full_name, email, phone, address | personal details |
| password_hash | bcrypt hash (pgcrypto). Every demo account uses the password `password` |
| notifications_read_at | when the customer last opened their notifications |
| policy_number, vehicle_plate, vehicle_model | customers only |

### `claims`
| Column | Notes |
|---|---|
| id | |
| customer_id | → `users.id`, the customer who submitted it |
| contact_name, contact_email, contact_phone, policy_number, vehicle_plate | personal details **as submitted**. Pre-filled from `users`; the customer can edit them. Copied onto the claim so it keeps what was sent |
| incident_type, incident_date, location, description | the incident: what, when, where |
| anyone_injured | boolean. *Was anyone injured?* |
| car_drivable | boolean. *Can your car still be driven?* |
| damage_severity | `MINOR` · `MODERATE` · `MAJOR`. *How bad is the damage?* |
| priority | `HIGH` or `LOW`. **Set automatically by the database. Don't insert or update it.** See [Priority rule](#priority-rule) |
| status | `SUBMITTED` · `IN_REVIEW` · `INFO_REQUESTED` · `APPROVED` · `REJECTED` · `WITHDRAWN` (the customer withdrew it before a decision) |
| ai_summary | bonus: 1-2 sentence summary for the officer, written in the background after submit |
| ai_summary_source | `AI` (written by Claude) or `FALLBACK` (rule-based, when Claude isn't available) |
| assigned_officer_id | → `users.id`, set when an officer takes the claim on |
| created_at, updated_at | |

### Priority rule
The customer answers 3 questions on the claim form. The priority is **HIGH** if any one of these is true:

| Question | Answer that makes it HIGH |
|---|---|
| Was anyone injured? | Yes |
| Can your car still be driven? | No |
| How bad is the damage? | Major |

Otherwise it is **LOW**. `priority` is a generated column, so the rule lives only in `01-schema.sql`. Postgres rejects any attempt to set the priority directly.

Officer queue order: HIGH first, then oldest first.
```sql
SELECT * FROM claims
WHERE status IN ('SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED')
ORDER BY priority = 'HIGH' DESC, created_at;
```

### `claim_photos`
`claim_id`, `url`. One row per uploaded photo.

### `status_history`
Append-only audit log, one row for **every** status change.

| Column | Notes |
|---|---|
| claim_id | → `claims.id` |
| from_status, to_status | `from_status` is NULL for the first `SUBMITTED` row |
| actor_id, actor_role | who made the change |
| reason | required by the contract for approve, reject and request info |

### `notification_reads`
Single notifications a customer opened: `user_id`, `history_id` (→ `status_history.id`), `read_at`. A notification counts as read if it is on or before `users.notifications_read_at` ("Mark all read") **or** has a row here.

### `claim_edits`
One row per customer edit (only allowed while `SUBMITTED`): `claim_id`, `author_id`, `changed_fields` (column names). Shown in the tracker.

### `sessions`
Sign-in sessions: `token_hash` (SHA-256 of the token; the token itself is never stored), `user_id`, `expires_at`.

### `claim_replies`
The customer's answers to "Can you send us more information?": `claim_id`, `author_id`, `message`.

## Sample data

**Users:** `sam` (customer, Sam Tan), `alex` (customer, Alex Kumar), `officer1` (Officer Lee), `officer2` (Officer Wong).

| Claim | Customer | Status | Priority | Answers (injured / drivable / damage) | Why it's useful |
|---|---|---|---|---|---|
| 1 | sam | SUBMITTED | LOW | no / yes / minor | new claim, 30 minutes old |
| 2 | alex | SUBMITTED | HIGH | no / **no** / **major** | **stuck**: 4 days and nobody has taken it on |
| 3 | sam | INFO_REQUESTED | LOW | no / yes / moderate | tests Sam's reply box |
| 4 | sam | APPROVED | HIGH | no / **no** / **major** | full history timeline |
| 5 | alex | REJECTED | LOW | no / yes / minor | rejected with a reason |
| 6 | alex | IN_REVIEW | HIGH | **yes** / yes / minor | assigned to officer2 |
