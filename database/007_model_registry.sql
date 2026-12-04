BEGIN;

CREATE TABLE ml.experiments (
    experiment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    experiment_code TEXT NOT NULL,
    dataset_name TEXT NOT NULL,
    validation_run_id UUID NOT NULL
        REFERENCES quality.validation_runs(run_id),
    mapping_version TEXT NOT NULL,
    observation_count INTEGER NOT NULL
        CHECK (observation_count > 0),
    target_description TEXT,
    random_state INTEGER,
    cv_folds INTEGER CHECK (cv_folds >= 2),
    cv_repeats INTEGER CHECK (cv_repeats >= 1),
    patient_independence_verified BOOLEAN NOT NULL DEFAULT FALSE,
    clinical_use BOOLEAN NOT NULL DEFAULT FALSE
        CHECK (clinical_use = FALSE),
    software_versions JSONB NOT NULL DEFAULT '{}',
    report_filename TEXT NOT NULL,
    report_checksum TEXT NOT NULL UNIQUE,
    original_report JSONB NOT NULL
        CHECK (jsonb_typeof(original_report) = 'object'),
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ml.model_runs (
    model_run_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    experiment_id UUID NOT NULL
        REFERENCES ml.experiments(experiment_id),
    algorithm TEXT NOT NULL,
    feature_set TEXT NOT NULL DEFAULT 'default',
    features JSONB NOT NULL DEFAULT '[]'
        CHECK (jsonb_typeof(features) = 'array'),
    hyperparameters JSONB NOT NULL DEFAULT '{}',
    device TEXT,
    status TEXT NOT NULL DEFAULT 'completed'
        CHECK (status IN (
            'pending', 'running', 'completed', 'failed'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (experiment_id, algorithm, feature_set)
);

CREATE TABLE ml.metrics (
    metric_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_run_id UUID NOT NULL
        REFERENCES ml.model_runs(model_run_id),
    metric_name TEXT NOT NULL,
    metric_value DOUBLE PRECISION NOT NULL,
    unit TEXT,
    aggregation TEXT NOT NULL DEFAULT 'mean',
    UNIQUE (model_run_id, metric_name, aggregation)
);

CREATE TABLE ml.fold_results (
    fold_result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_run_id UUID NOT NULL
        REFERENCES ml.model_runs(model_run_id),
    fold_number INTEGER NOT NULL CHECK (fold_number > 0),
    mae DOUBLE PRECISION CHECK (mae >= 0),
    rmse DOUBLE PRECISION CHECK (rmse >= 0),
    r2 DOUBLE PRECISION,
    elapsed_seconds DOUBLE PRECISION
        CHECK (elapsed_seconds >= 0),
    original_result JSONB NOT NULL DEFAULT '{}',
    UNIQUE (model_run_id, fold_number)
);

CREATE TABLE ml.model_artifacts (
    artifact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_run_id UUID NOT NULL
        REFERENCES ml.model_runs(model_run_id),
    artifact_name TEXT NOT NULL,
    artifact_version TEXT NOT NULL,
    artifact_format TEXT NOT NULL,
    storage_uri TEXT NOT NULL,
    file_checksum TEXT NOT NULL,
    file_size_bytes BIGINT CHECK (file_size_bytes >= 0),
    license_name TEXT,
    status TEXT NOT NULL DEFAULT 'experimental'
        CHECK (status IN (
            'experimental', 'under_review', 'archived'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (model_run_id, artifact_name, artifact_version)
);

CREATE INDEX idx_ml_experiments_validation
    ON ml.experiments(validation_run_id);

CREATE INDEX idx_ml_experiments_code
    ON ml.experiments(experiment_code);

CREATE INDEX idx_ml_model_runs_algorithm
    ON ml.model_runs(algorithm);

CREATE INDEX idx_ml_metrics_name
    ON ml.metrics(metric_name);

CREATE INDEX idx_ml_artifacts_model
    ON ml.model_artifacts(model_run_id);

COMMENT ON TABLE ml.experiments IS
    'Scientific experiments with dataset provenance and original reports.';

COMMENT ON TABLE ml.model_runs IS
    'Individual algorithm and feature configurations.';

COMMENT ON TABLE ml.metrics IS
    'Aggregate scientific evaluation metrics.';

COMMENT ON TABLE ml.fold_results IS
    'Individual cross-validation fold results when available.';

COMMENT ON TABLE ml.model_artifacts IS
    'Versioned experimental model artifacts and checksums.';

COMMIT;
