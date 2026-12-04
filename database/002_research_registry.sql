BEGIN;

CREATE TABLE registry.institutions (
    institution_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    institution_type TEXT,
    country TEXT,
    website TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE registry.data_sources (
    source_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    institution_id UUID REFERENCES
        registry.institutions(institution_id),
    name TEXT NOT NULL,
    description TEXT,
    source_url TEXT,
    doi TEXT,
    dataset_version TEXT,
    license TEXT,
    citation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE registry.import_batches (
    batch_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES
        registry.data_sources(source_id),
    filename TEXT NOT NULL,
    file_checksum TEXT NOT NULL,
    record_count INTEGER CHECK (record_count >= 0),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'imported',
            'validated',
            'failed'
        )),
    imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT,
    UNIQUE (source_id, file_checksum)
);

CREATE TABLE raw.records (
    record_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),
    batch_id UUID NOT NULL REFERENCES
        registry.import_batches(batch_id),
    row_number INTEGER NOT NULL CHECK (row_number > 0),
    original_data JSONB NOT NULL
        CHECK (jsonb_typeof(original_data) = 'object'),
    record_checksum TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (batch_id, row_number)
);

CREATE INDEX idx_data_sources_institution
    ON registry.data_sources(institution_id);

CREATE INDEX idx_import_batches_source
    ON registry.import_batches(source_id);

CREATE INDEX idx_raw_records_checksum
    ON raw.records(record_checksum);

COMMIT;
