# Database

PostgreSQL 16, running in Docker. No install needed apart from Docker Desktop.

## Start it
```bash
docker compose up -d
```
The first time it starts, it runs `01-schema.sql` (creates tables) and `02-seed.sql` (adds 5 sample claims).

## Connect
```
DATABASE_URL=postgres://claims:claims@localhost:5433/claims
```
Put this in your backend's `.env` file (never commit `.env`).

Open a SQL prompt: `docker compose exec db psql -U claims`

## Reset to fresh sample data
Deletes everything and runs the schema and seed again:
```bash
docker compose down -v && docker compose up -d
```

## Tables

### `claims`
| Column | Type | Notes |
|---|---|---|
| id | serial | primary key |
| claimant_name, claimant_email, description | text | from the client's form |
| status | text | `Submitted` → `AI Drafted` → `Approved` / `Rejected` |
| category, urgency | text | set by the AI (urgency: `High` / `Medium` / `Low`) |
| draft_reply, ai_reason | text | the AI's draft and why it chose that category/urgency |
| final_reply, reviewed_by | text | set when the claims officer approves/rejects |
| created_at, updated_at | timestamptz | |

### `claim_logs`
One row for every action on a claim (the audit log).
| Column | Type | Notes |
|---|---|---|
| id | serial | primary key |
| claim_id | int | → claims.id |
| action | text | e.g. `Claim submitted`, `AI drafted reply`, `Approved with edits`, `Rejected` |
| from_status, to_status | text | status before and after |
| actor | text | claimant name, `AI`, or officer name |
| details | text | e.g. reject reason |
| created_at | timestamptz | |

## Sample data
| id | Claimant | Status | Note |
|---|---|---|---|
| 1 | Ali Rahman | Submitted | car accident, just arrived |
| 2 | Mei Lin Tan | Submitted | flooded house, **stuck for 3 days** |
| 3 | Raj Kumar | AI Drafted | waiting for officer approval |
| 4 | Siti Aminah | Approved | approved with edits |
| 5 | John Smith | Rejected | not covered |
