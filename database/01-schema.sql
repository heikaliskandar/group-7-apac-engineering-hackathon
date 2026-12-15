-- Claims Express database. Matches the API contract in the root README.

-- crypt() / gen_salt() for hashing demo passwords
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Customers and claims officers. Customer personal details live here so the
-- claim form can be filled in automatically.
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  username       TEXT NOT NULL UNIQUE,
  role           TEXT NOT NULL CHECK (role IN ('CUSTOMER', 'OFFICER')),
  full_name      TEXT NOT NULL,
  email          TEXT NOT NULL,
  password_hash  TEXT,          -- bcrypt hash via pgcrypto; NULL = cannot sign in
  phone          TEXT,
  address        TEXT,
  -- Customer only
  policy_number  TEXT,
  vehicle_plate  TEXT,
  vehicle_model  TEXT,
  -- Notifications: everything up to this moment counts as read (NULL = never read)
  notifications_read_at TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS claims (
  id                  SERIAL PRIMARY KEY,
  customer_id         INTEGER NOT NULL REFERENCES users(id),

  -- Personal details as submitted on the form (pre-filled from users, editable).
  -- Copied onto the claim so the claim keeps what was sent even if the profile changes later.
  contact_name        TEXT NOT NULL,
  contact_email       TEXT NOT NULL,
  contact_phone       TEXT,
  policy_number       TEXT,
  vehicle_plate       TEXT,

  -- The incident: what, when, where
  incident_type       TEXT NOT NULL,
  incident_date       TIMESTAMPTZ NOT NULL,
  location            TEXT NOT NULL,
  description         TEXT NOT NULL,

  status              TEXT NOT NULL DEFAULT 'SUBMITTED'
                      CHECK (status IN ('SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED', 'APPROVED', 'REJECTED', 'WITHDRAWN')),
  -- Priority questions the customer answers on the form
  anyone_injured      BOOLEAN NOT NULL,                      -- Was anyone injured?
  car_drivable        BOOLEAN NOT NULL,                      -- Can your car still be driven?
  damage_severity     TEXT NOT NULL
                      CHECK (damage_severity IN ('MINOR', 'MODERATE', 'MAJOR')),  -- How bad is the damage?

  -- Worked out by the database from the 3 answers, so the rule lives in one place.
  -- HIGH if anyone is injured, OR the car can't be driven, OR the damage is major. Otherwise LOW.
  priority            TEXT GENERATED ALWAYS AS (
                        CASE WHEN anyone_injured OR NOT car_drivable OR damage_severity = 'MAJOR'
                             THEN 'HIGH' ELSE 'LOW' END
                      ) STORED,
  ai_summary          TEXT,
  ai_summary_source   TEXT CHECK (ai_summary_source IN ('AI', 'FALLBACK')),  -- written by Claude, or the rule-based fallback
  assigned_officer_id INTEGER REFERENCES users(id),

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS claims_customer_idx ON claims (customer_id);
-- Officer queue: HIGH first, then oldest first
CREATE INDEX IF NOT EXISTS claims_queue_idx    ON claims (status, priority, created_at);

CREATE TABLE IF NOT EXISTS claim_photos (
  id          SERIAL PRIMARY KEY,
  claim_id    INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only audit log: one row for every status change.
CREATE TABLE IF NOT EXISTS status_history (
  id          SERIAL PRIMARY KEY,
  claim_id    INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status   TEXT NOT NULL,
  actor_id    INTEGER NOT NULL REFERENCES users(id),
  actor_role  TEXT NOT NULL CHECK (actor_role IN ('CUSTOMER', 'OFFICER')),
  reason      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS status_history_claim_idx ON status_history (claim_id, created_at);

-- Single notifications the customer opened. A notification is read if it is on or before
-- users.notifications_read_at ("Mark all read") OR it has a row here (opened on its own).
CREATE TABLE IF NOT EXISTS notification_reads (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  history_id  INTEGER NOT NULL REFERENCES status_history(id) ON DELETE CASCADE,
  read_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, history_id)
);

-- Customer answers to "Can you send us more information?"
CREATE TABLE IF NOT EXISTS claim_replies (
  id          SERIAL PRIMARY KEY,
  claim_id    INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  author_id   INTEGER NOT NULL REFERENCES users(id),
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Customer edits to a claim (only allowed while SUBMITTED). Shown in the tracker.
CREATE TABLE IF NOT EXISTS claim_edits (
  id             SERIAL PRIMARY KEY,
  claim_id       INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  author_id      INTEGER NOT NULL REFERENCES users(id),
  changed_fields TEXT[] NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sign-in sessions. Only a SHA-256 hash of the token is stored, never the token itself.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
