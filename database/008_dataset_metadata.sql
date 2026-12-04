BEGIN;

UPDATE registry.data_sources
SET
    license = 'CC BY 4.0',
    doi = '10.17632/k34rvfw3dg.2',
    citation = 'Yoo, TaeKeun (2021). Machine learning predicting myopic regression after corneal refractive surgery using preoperative data and fundus photography. Mendeley Data, V2. doi:10.17632/k34rvfw3dg.2',
    description = 'Anonymized sample clinical measurements and fundus photography released as a reproduction of the original refractive surgery study. Clinical and imaging datasets are not linked.'
WHERE
    source_url = 'https://data.mendeley.com/datasets/k34rvfw3dg/2'
    AND dataset_version = '2';

COMMIT;
