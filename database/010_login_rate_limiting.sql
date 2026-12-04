BEGIN;

CREATE TABLE IF NOT EXISTS identity.login_rate_limits (
    scope TEXT NOT NULL,
    subject_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (scope, subject_hash),

    CHECK (scope IN ('account', 'ip')),
    CHECK (attempts >= 0)
);

CREATE INDEX IF NOT EXISTS idx_login_rate_limits_window
    ON identity.login_rate_limits(window_started_at);

COMMIT;
