BEGIN;

CREATE SCHEMA IF NOT EXISTS registry;
CREATE SCHEMA IF NOT EXISTS raw;
CREATE SCHEMA IF NOT EXISTS clinical;
CREATE SCHEMA IF NOT EXISTS quality;
CREATE SCHEMA IF NOT EXISTS ml;

COMMENT ON SCHEMA registry IS
'Research institutions, data sources and provenance';

COMMENT ON SCHEMA raw IS
'Original imported research data';

COMMENT ON SCHEMA clinical IS
'Standardized ophthalmic clinical data';

COMMENT ON SCHEMA quality IS
'Data validation, integrity and review';

COMMENT ON SCHEMA ml IS
'Machine learning experiments and predictions';

COMMIT;
