# HOUSHBIN — Cloud Deployment

## Production

- Website: https://houshbin.cellbyte.info
- Hosting: Vercel
- Database: Neon PostgreSQL 18
- DNS management: Bluehost
- Repository: https://github.com/msherafatian/houshbin
- Intended release: v0.3.0

## Architecture

React / TypeScript
    -> FastAPI
    -> Neon PostgreSQL
    -> Experimental machine learning engine

## Deployment preparation

From the repository root:

    ./scripts/prepare_vercel.sh

The script builds the frontend and packages the backend,
model artifact and Vercel configuration.

## Production deployment

    cd .deploy-vercel
    vercel --prod

## Required environment variables

- HOUSHBIN_DATABASE_URL
- HOUSHBIN_PUBLIC_ORIGIN=https://houshbin.cellbyte.info
- HOUSHBIN_ENV=production

Database credentials must never be committed to Git.

## Security architecture

- Restricted database application role
- TLS-verified database connections
- Argon2 password hashing
- Secure HTTP-only session cookies
- Role-based authorization
- Request origin validation
- Login rate limiting
- Authentication audit events
- Administrator-only experimental predictions
- Administrator-only synthetic CSV validation

## Backup and recovery

Production backups are stored locally outside the repository:

    ~/Backups/HOUSHBIN/neon/production/

Backups contain sensitive authentication records.

Restore backups into an isolated database before relying
on them for disaster recovery.

Database permissions must be restored separately.

## Model artifact

Required artifact:

    models/artifacts/smile_ridge_preoperative_1.0.0.joblib

The artifact is excluded from Git and must be restored
from a trusted copy or regenerated and registered.

Its checksum must match the database model registry.

## Scientific limitations

- Research use only.
- No clinical decision-making.
- Initial model trained on 55 SMILE observations.
- Patient-level independence has not been established.
- Negative cross-validation R-squared.
- No clinically validated prediction intervals.
- Real patient submissions are not authorized.

## Outstanding operational requirements

- Comprehensive security testing
- Confirmed production backup restoration
- Encrypted off-device backups
- Dependency vulnerability monitoring
- Clinical data governance
- Independent model validation
- Review of hosting and software licensing terms
