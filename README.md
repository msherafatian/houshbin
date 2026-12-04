# HOUSHBIN | هوش‌بین

**Where vision meets intelligence.**

An ophthalmic data integration, predictive intelligence and collaborative biomedical research platform.

## Overview

HOUSHBIN is a research-oriented biomedical AI platform designed to integrate ophthalmic datasets, evaluate data integrity, investigate clinical outcomes and support reproducible machine learning research.

The initial research application investigates long-term refractive outcomes following laser vision correction.

## Core objectives

- Standardized ophthalmic data integration
- Automated scientific data integrity assessment
- Transparent and reproducible AI experiments
- Clinical outcome modeling
- Interactive research analytics
- Collaborative scientific development
- Responsible model versioning and validation

## System architecture

```mermaid
flowchart TD
    A[Research Datasets] --> B[Data Ingestion]
    B --> C[PostgreSQL Database]
    C --> D[Data Integrity Engine]
    D --> E[Research Standardization]
    E --> F[Machine Learning Engine]
    F --> G[Model Registry - Planned]
    C --> H[FastAPI Backend - Planned]
    G --> H
    H --> I[React Web Platform - Planned]
```

## Technology stack

| Component | Technology |
|---|---|
| Database | PostgreSQL |
| Data engineering | Python, Pandas, NumPy |
| Data validation | Python |
| Database connectivity | SQLAlchemy, Psycopg |
| Conventional ML | Scikit-learn |
| Foundation models | TabPFN |
| Deep learning | PyTorch |
| Hardware acceleration | Apple Metal MPS |
| Backend - planned | FastAPI |
| Frontend - planned | React, TypeScript |
| Version control | Git, GitHub |

## Initial research dataset

Source: https://data.mendeley.com/datasets/k34rvfw3dg/2

| Metric | Count |
|---|---:|
| Imported records | 165 |
| Original variables | 24 |
| Exact duplicate rows beyond first occurrence | 51 |
| Flagged records | 55 |
| Quarantined records | 110 |
| Standardized research observations | 55 |
| Standardized measurements | 165 |
| Recorded data integrity issues | 461 |

Original records are preserved without modification.
Questionable records are flagged or quarantined.

## Initial AI benchmark

The initial experiments investigate postoperative spherical equivalent approximately four years after SMILE.

| Algorithm | MAE (D) | RMSE (D) | R2 |
|---|---:|---:|---:|
| Ridge | 0.5262 | 0.6341 | -0.1139 |
| Random Forest | 0.5306 | 0.6477 | -0.1531 |
| Gradient Boosting | 0.5371 | 0.6644 | -0.2413 |
| Dummy | 0.5411 | 0.6531 | -0.1465 |
| TabPFN | 0.5549 | 0.6563 | -0.1721 |

Evaluation: five-fold cross-validation with ten repeats.

## Feature sensitivity analysis

| Feature configuration | Algorithm | MAE | RMSE | R2 |
|---|---|---:|---:|---:|
| Full | Ridge | 0.5227 | 0.6327 | -0.1085 |
| Reported SE | TabPFN | 0.5245 | 0.6438 | -0.1244 |
| Reduced | Ridge | 0.5367 | 0.6588 | -0.1848 |
| Reduced | TabPFN | 0.5428 | 0.6561 | -0.1607 |
| Calculated SE | TabPFN | 0.5430 | 0.6575 | -0.1692 |
| Calculated SE | Ridge | 0.5443 | 0.6689 | -0.2218 |
| Reported SE | Ridge | 0.5450 | 0.6689 | -0.2230 |
| Full | TabPFN | 0.5517 | 0.6546 | -0.1659 |

The lowest experimental MAE was 0.5227 D.
All mean cross-validation R2 values remained negative.

## Scientific limitations

- Limited sample size
- Unverified patient-level independence
- Preoperative measurement inconsistencies
- Suspected column misalignment in LASEK records
- Missing clinically relevant predictors
- No independent external validation
- No demonstrated reliable clinical predictive performance

The current results are exploratory and must not be used for clinical decision-making.

## Project structure

```text
HOUSHBIN/
├── api/
├── data/
├── database/
├── docs/
├── frontend/
├── models/
├── notebooks/
├── pipelines/
├── tests/
├── requirements.txt
├── requirements-ai.txt
└── README.md
```

## Development status

- [x] Database architecture
- [x] Data ingestion
- [x] Data integrity engine
- [x] Research standardization
- [x] Conventional machine learning
- [x] Foundation model integration
- [x] Feature sensitivity analysis
- [x] Git and GitHub integration
- [ ] Model registry
- [ ] Backend API
- [ ] Interactive web application
- [ ] Data contribution portal
- [ ] Authentication and security
- [ ] Automated testing and deployment

## Research governance

HOUSHBIN is being developed with an emphasis on scientific transparency, data provenance, reproducibility, privacy and responsible artificial intelligence.

Clinical data, credentials and restricted model artifacts must not be committed to the source code repository.

## Author

Masih Sherafatian, PhD

Biomedical Research | Bioinformatics | Artificial Intelligence

## License

To be determined before public release.

Third-party dataset and foundation model licensing must be reviewed before public deployment.

## Disclaimer

HOUSHBIN is an experimental research platform. It is not a clinically validated medical device and must not be used for diagnosis or treatment decisions.
