BEGIN;

CREATE TABLE clinical.patients (
    patient_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES
        registry.data_sources(source_id),
    external_patient_id TEXT NOT NULL,
    sex TEXT CHECK (
        sex IN ('male', 'female', 'other', 'unknown')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_id, external_patient_id)
);

CREATE TABLE clinical.eyes (
    eye_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES
        clinical.patients(patient_id),
    laterality TEXT NOT NULL CHECK (
        laterality IN ('right', 'left')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (patient_id, laterality)
);

CREATE TABLE clinical.procedures (
    procedure_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    eye_id UUID NOT NULL REFERENCES
        clinical.eyes(eye_id),
    raw_record_id UUID REFERENCES
        raw.records(record_id),
    procedure_type TEXT NOT NULL,
    procedure_date DATE,
    age_at_procedure NUMERIC(5,2)
        CHECK (age_at_procedure BETWEEN 0 AND 120),
    ablation_depth_um NUMERIC
        CHECK (ablation_depth_um >= 0),
    optical_zone_mm NUMERIC
        CHECK (optical_zone_mm > 0),
    target_refraction_d NUMERIC,
    device_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE clinical.examinations (
    examination_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    eye_id UUID NOT NULL REFERENCES
        clinical.eyes(eye_id),
    procedure_id UUID REFERENCES
        clinical.procedures(procedure_id),
    raw_record_id UUID REFERENCES
        raw.records(record_id),
    examination_date DATE,
    examination_type TEXT NOT NULL CHECK (
        examination_type IN (
            'preoperative',
            'postoperative',
            'routine',
            'other'
        )
    ),
    followup_days NUMERIC
        CHECK (followup_days >= 0),
    followup_label TEXT,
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
    axial_length_mm NUMERIC
        CHECK (axial_length_mm > 0),
    k1_d NUMERIC CHECK (k1_d > 0),
    k2_d NUMERIC CHECK (k2_d > 0),
    ucva_logmar NUMERIC,
    bcva_logmar NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE clinical.imaging_assets (
    image_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES
        registry.data_sources(source_id),
    eye_id UUID REFERENCES clinical.eyes(eye_id),
    examination_id UUID REFERENCES
        clinical.examinations(examination_id),
    image_type TEXT,
    storage_path TEXT NOT NULL,
    file_checksum TEXT NOT NULL,
    width_px INTEGER CHECK (width_px > 0),
    height_px INTEGER CHECK (height_px > 0),
    acquisition_date DATE,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_id, storage_path)
);

CREATE INDEX idx_procedures_eye
    ON clinical.procedures(eye_id);

CREATE INDEX idx_examinations_eye
    ON clinical.examinations(eye_id);

CREATE INDEX idx_examinations_procedure
    ON clinical.examinations(procedure_id);

CREATE INDEX idx_imaging_eye
    ON clinical.imaging_assets(eye_id);

CREATE INDEX idx_imaging_checksum
    ON clinical.imaging_assets(file_checksum);

COMMIT;
