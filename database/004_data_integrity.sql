BEGIN;

CREATE TABLE quality.validation_rules (
    rule_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    rule_code TEXT NOT NULL,
    rule_name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (
        severity IN ('info', 'warning', 'error', 'critical')
    ),
    rule_version INTEGER NOT NULL DEFAULT 1
        CHECK (rule_version > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (rule_code, rule_version)
);

CREATE TABLE quality.validation_runs (
    run_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES
        registry.import_batches(batch_id),
    engine_version TEXT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'running'
        CHECK (status IN (
            'running', 'completed', 'failed'
        )),
    summary JSONB NOT NULL DEFAULT '{}'::JSONB,
    UNIQUE (run_id, batch_id),
    CHECK (
        completed_at IS NULL
        OR completed_at >= started_at
    )
);

ALTER TABLE raw.records
    ADD CONSTRAINT uq_raw_record_batch
    UNIQUE (record_id, batch_id);

CREATE TABLE quality.issues (
    issue_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL,
    batch_id UUID NOT NULL,
    record_id UUID NOT NULL,
    rule_id UUID NOT NULL REFERENCES
        quality.validation_rules(rule_id),
    field_name TEXT,
    observed_value JSONB,
    expected_value JSONB,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    FOREIGN KEY (run_id, batch_id)
        REFERENCES quality.validation_runs(run_id, batch_id),
    FOREIGN KEY (record_id, batch_id)
        REFERENCES raw.records(record_id, batch_id)
);

CREATE TABLE quality.record_assessments (
    assessment_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL,
    batch_id UUID NOT NULL,
    record_id UUID NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN (
            'accepted',
            'flagged',
            'quarantined'
        )
    ),
    rationale TEXT NOT NULL,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    FOREIGN KEY (run_id, batch_id)
        REFERENCES quality.validation_runs(run_id, batch_id),
    FOREIGN KEY (record_id, batch_id)
        REFERENCES raw.records(record_id, batch_id),
    UNIQUE (run_id, record_id)
);

CREATE INDEX idx_quality_runs_batch
    ON quality.validation_runs(batch_id);

CREATE INDEX idx_quality_issues_record
    ON quality.issues(record_id);

CREATE INDEX idx_quality_issues_run
    ON quality.issues(run_id);

CREATE INDEX idx_quality_assessments_status
    ON quality.record_assessments(run_id, status);

COMMIT;
