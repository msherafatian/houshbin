<div align="center">

# HOUSHBIN | هوش‌بین

### Where vision meets intelligence.

**An open-source platform for ophthalmic data integration,
predictive intelligence and collaborative biomedical research.**

[![Live Platform](https://img.shields.io/badge/Platform-Live-00897B)](https://houshbin.cellbyte.info)
[![Release](https://img.shields.io/badge/Release-v0.3.0-blue)](https://github.com/msherafatian/houshbin/releases)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue)](LICENSE)
![Status](https://img.shields.io/badge/Status-Experimental-orange)

[![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?logo=pytorch&logoColor=white)](https://pytorch.org/)

**[Explore the live platform](https://houshbin.cellbyte.info)**

</div>

---

## Overview

HOUSHBIN is a biomedical AI research platform designed to
integrate ophthalmic data, assess scientific data integrity,
investigate clinical outcomes and support reproducible
machine learning research.

The initial scientific application investigates long-term
refractive outcomes following laser vision correction.

The platform brings together biomedical research,
data engineering, machine learning, full-stack software
development and cloud infrastructure within a unified
research environment.

## Platform at a glance

| Scientific infrastructure | Current scale |
|---|---:|
| Original clinical records | 165 |
| Original clinical variables | 24 |
| Standardized research observations | 55 |
| Standardized measurements | 165 |
| Documented data integrity issues | 461 |
| Registered experiments | 3 |
| AI model configurations | 13 |
| Configured cross-validation fits | 650 |
| Stored individual fold results | 450 |


## Platform preview

### Research overview

[![HOUSHBIN Research Overview](docs/screenshots/overview.png)](https://houshbin.cellbyte.info)

*Integrated research analytics, data integrity,
ophthalmic outcomes and experimental AI.*

<details>
<summary><b>Explore the platform modules</b></summary>

### Data integrity laboratory

![Data Integrity](docs/screenshots/data-integrity.png)

### Artificial intelligence laboratory

![AI Laboratory](docs/screenshots/ai-laboratory.png)

### Refractive outcomes

![Clinical Outcomes](docs/screenshots/clinical-outcomes.png)

### Scientific experiments

![Scientific Experiments](docs/screenshots/experiments.png)

### Research datasets

![Research Datasets](docs/screenshots/datasets.png)

</details>

## Platform capabilities

| Module | Functionality |
|---|---|
| Research dashboard | Scientific data exploration and visualization |
| Dataset catalogue | Dataset metadata, provenance and research context |
| Data integrity | Automated validation and quality assessment |
| Clinical outcomes | Exploratory ophthalmic outcome analysis |
| AI laboratory | Model benchmarking and experimental predictions |
| Experiment registry | Versioned experiments and evaluation metrics |
| Contribution portal | Administrator-restricted synthetic CSV validation |
| Identity and security | Authentication and role-based access control |
| Cloud infrastructure | Production deployment and persistent database |

## System architecture

```mermaid
flowchart TD
    A[Ophthalmic Research Data] --> B[Data Ingestion]
    B --> C[Raw Data Preservation]
    C --> D[Data Integrity Engine]
    D --> E[Standardized Research Data]
    D --> Q[Quarantined Records]
    E --> F[Machine Learning Engine]
    F --> G[Model and Experiment Registry]
    E --> H[PostgreSQL Database]
    G --> H
    H --> I[FastAPI Backend]
    I --> J[React Web Platform]
    K[Authentication and Authorization] --> I
    J --> L[Researchers and Public Visitors]
```

### Cloud deployment

```mermaid
flowchart LR
    A[Web Browser] --> B[Custom Domain and HTTPS]
    B --> C[Vercel]
    C --> D[React Frontend]
    C --> E[FastAPI Backend]
    E --> F[Neon PostgreSQL]
    E --> G[Experimental AI Model]
    H[GitHub Repository] --> I[Deployment Preparation]
    I --> C
```

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Recharts |
| Backend | Python, FastAPI, Pydantic |
| Database | PostgreSQL, Psycopg, SQLAlchemy |
| Data engineering | Pandas, NumPy, Pandera |
| Machine learning | Scikit-learn, TabPFN |
| Deep learning environment | PyTorch, Apple Metal MPS |
| Authentication | Argon2, server-side sessions |
| Testing | Pytest, Playwright |
| Containerization | Docker, Docker Compose |
| Cloud hosting | Vercel, Neon |
| Version control | Git, GitHub |

## Scientific data integrity

HOUSHBIN preserves original source records and separates
raw data from standardized research observations.

The initial dataset revealed substantial quality issues,
including duplicate records, inconsistent spherical
equivalent measurements and suspected column misalignment.

| Data quality metric | Count |
|---|---:|
| Imported records | 165 |
| Exact duplicate rows beyond first occurrence | 51 |
| Flagged records | 55 |
| Quarantined records | 110 |
| Standardized research observations | 55 |
| Recorded data integrity issues | 461 |

The initial modeling cohort consists of 55 flagged SMILE
observations. These observations are suitable only for
exploratory research, not clinical validation.

### Data source

Mendeley Data, version 2.

DOI: [10.17632/k34rvfw3dg.2](https://doi.org/10.17632/k34rvfw3dg.2)

Original dataset files are not distributed in this repository.

## Artificial intelligence research

### Research objective

Predict postoperative spherical equivalent approximately
four years after SMILE using preoperative clinical
measurements.

### Model evaluation

Models were evaluated using five-fold cross-validation
with ten repeats.

| Algorithm | MAE (D) | RMSE (D) | Mean fold R² |
|---|---:|---:|---:|
| Ridge regression | 0.5262 | 0.6341 | -0.1139 |
| Random Forest | 0.5306 | 0.6477 | -0.1531 |
| Gradient Boosting | 0.5371 | 0.6644 | -0.2413 |
| Dummy baseline | 0.5411 | 0.6531 | -0.1465 |
| TabPFN | 0.5549 | 0.6563 | -0.1721 |

### Feature sensitivity analysis

| Feature configuration | Algorithm | MAE (D) | RMSE (D) | Mean fold R² |
|---|---|---:|---:|---:|
| Full | Ridge | 0.5227 | 0.6327 | -0.1085 |
| Reported SE | TabPFN | 0.5245 | 0.6438 | -0.1244 |
| Reduced | Ridge | 0.5367 | 0.6588 | -0.1848 |
| Reduced | TabPFN | 0.5428 | 0.6561 | -0.1607 |
| Calculated SE | TabPFN | 0.5430 | 0.6575 | -0.1692 |
| Calculated SE | Ridge | 0.5443 | 0.6689 | -0.2218 |
| Reported SE | Ridge | 0.5450 | 0.6689 | -0.2230 |
| Full | TabPFN | 0.5517 | 0.6546 | -0.1659 |

### Interpretation

The lowest exploratory mean absolute error was 0.5227 D.

However, all mean cross-validation R² values were negative.
The experiments do not establish reliable predictive
performance or clinical utility.

Patient-level independence could not be verified.
Repeated cross-validation does not replace independent
external validation.

HOUSHBIN reports unfavorable results as part of its
commitment to scientific transparency.

## Repository structure

```text
HOUSHBIN/
├── api/             FastAPI backend and authentication
├── database/        PostgreSQL schemas and migrations
├── deployment/      Docker and cloud configuration
├── docs/            Technical documentation
├── frontend/        React and TypeScript application
├── models/          Scientific experiment reports
├── pipelines/       Data processing and AI experiments
├── scripts/         Operational and deployment utilities
├── tests/           Backend tests
├── LICENSE
├── NOTICE
├── THIRD_PARTY.md
└── README.md
```

## Reproducibility

Clone the repository:

```bash
git clone https://github.com/msherafatian/houshbin.git
cd houshbin
```

The project uses version-pinned Python dependencies,
frontend dependency manifests and PostgreSQL migrations.

A complete installation requires database initialization,
authorized acquisition of the source dataset, model
artifact generation or restoration, and environment
configuration.

The repository intentionally excludes credentials,
database backups, raw datasets and trained model artifacts.

See [Cloud Deployment](docs/CLOUD_DEPLOYMENT.md) for
deployment architecture and operational requirements.

## Development roadmap

### Implemented

- PostgreSQL research database
- Scientific data ingestion and standardization
- Automated data integrity assessment
- Machine learning benchmarking
- Tabular foundation model experiments
- Feature sensitivity analysis
- Model and experiment registry
- FastAPI backend
- React research dashboards
- Authentication and role-based authorization
- Experimental prediction laboratory
- Synthetic data validation
- Automated testing infrastructure
- Docker deployment
- Cloud database and hosting
- Custom domain and HTTPS

### Future research

- Expanded ophthalmic dataset integration
- Public synthetic AI demonstrations
- Advanced model explainability
- Uncertainty quantification
- Ophthalmic image analysis
- Multimodal learning using appropriately linked data
- Independent scientific validation
- Research collaboration workflows

## Research governance

HOUSHBIN prioritizes:

- Scientific transparency
- Data provenance
- Reproducible research
- Responsible artificial intelligence
- Privacy and security
- Transparent reporting of model limitations

Real patient data submissions are not authorized.

## Scientific limitations

- Small initial modeling cohort
- Unverified patient-level independence
- Inconsistent source measurements
- Missing clinically relevant predictors
- No independent external validation
- No clinically validated prediction intervals
- No demonstrated reliable clinical predictive performance

## Author

**Masih Sherafatian, PhD**

Biomedical Research | Bioinformatics | Artificial Intelligence

[GitHub](https://github.com/msherafatian) |
[LinkedIn](https://www.linkedin.com/in/masihsherafatian/)

## License

Original HOUSHBIN source code is licensed under the
[Apache License 2.0](LICENSE).

External datasets, pretrained models and software
dependencies retain their respective licensing terms.

See [Third-Party Resources](THIRD_PARTY.md).

## Disclaimer

HOUSHBIN is an experimental research platform.
It is not a clinically validated medical device and must
not be used for diagnosis, treatment or surgical
decision-making.

---

<div align="center">

**HOUSHBIN | هوش‌بین**

Open science. Transparent AI. Responsible innovation.

</div>
