BEGIN;

CREATE SCHEMA research;

COMMENT ON SCHEMA research IS
'Standardized research observations without inferred patient identities';

CREATE TABLE research.observations (
    observation_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    raw_record_id UUID NOT NULL REFERENCES
        raw.records(record_id),
    mapping_version TEXT NOT NULL,
    procedure_type TEXT,
    age_years NUMERIC
        CHECK (age_years BETWEEN 0 AND 120),
    sex TEXT CHECK (
        sex IN ('male', 'female', 'other', 'unknown')
    ),
    laterality TEXT CHECK (
        laterality IN ('right', 'left', 'unknown')
    ),
    ablation_depth_um NUMERIC
        CHECK (ablation_depth_um >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (raw_record_id, mapping_version)
);

CREATE TABLE research.measurements (
    measurement_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    observation_id UUID NOT NULL REFERENCES
        research.observations(observation_id),
    timepoint TEXT NOT NULL,
    followup_days NUMERIC
        CHECK (followup_days >= 0),
    sphere_d NUMERIC,
    cylinder_d NUMERIC,
    axis_deg NUMERIC
        CHECK (axis_deg BETWEEN 0 AND 180),
    reported_se_d NUMERIC,
    calculated_se_d NUMERIC GENERATED ALWAYS AS (
        sphere_d + cylinder_d / 2.0
    ) STORED,
    iop_mmhg NUMERIC CHECK (iop_mmhg >= 0),
    cct_um NUMERIC CHECK (cct_um > 0),
    acd_mm NUMERIC CHECK (acd_mm > 0),
    k1_d NUMERIC CHECK (k1_d > 0),
    k2_d NUMERIC CHECK (k2_d > 0),
    axial_length_mm NUMERIC
        CHECK (axial_length_mm > 0),
    ucva_logmar NUMERIC,
    bcva_logmar NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (observation_id, timepoint)
);

CREATE INDEX idx_research_procedure
    ON research.observations(procedure_type);

CREATE INDEX idx_research_timepoint
    ON research.measurements(timepoint);

COMMIT;
