CREATE TABLE IF NOT EXISTS claims (
  id             SERIAL PRIMARY KEY,
  claimant_name  TEXT NOT NULL,
  claimant_email TEXT NOT NULL,
  description    TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'Submitted',
  category       TEXT,
  urgency        TEXT,
  draft_reply    TEXT,
  ai_reason      TEXT,
  final_reply    TEXT,
  reviewed_by    TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS claim_logs (
  id          SERIAL PRIMARY KEY,
  claim_id    INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  action      TEXT NOT NULL,
  from_status TEXT,
  to_status   TEXT,
  actor       TEXT NOT NULL,
  details     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
