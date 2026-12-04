# Security Policy

## Overview

HOUSHBIN is committed to responsible software development,
research integrity, data protection and security.

The platform is experimental and is not authorized
for clinical decision-making or real patient data submissions.

## Supported versions

Security maintenance focuses on the latest project release.

| Version | Status |
|---------|--------|
| 0.3.x | Current experimental release |
| 0.2.x | Archived |
| 0.1.x | Archived |

## Reporting a vulnerability

Please report suspected security vulnerabilities privately
through GitHub's private vulnerability reporting feature,
when enabled.

Do not disclose security vulnerabilities through public
GitHub issues or pull requests.

Reports should include:

- A description of the vulnerability
- Affected components and versions
- Steps to reproduce the issue safely
- Potential security impact
- Suggested mitigation, if available

Do not include credentials, confidential information
or identifiable patient data.

## Security scope

Security concerns include:

- Authentication vulnerabilities
- Unauthorized access
- Session management weaknesses
- Database security
- API security
- Injection vulnerabilities
- Sensitive information exposure
- Unauthorized model access
- Data integrity violations
- Dependency vulnerabilities
- Deployment misconfiguration

## Responsible disclosure

Security researchers are encouraged to:

- Avoid accessing information without authorization.
- Avoid modifying or deleting production data.
- Avoid disrupting platform availability.
- Use synthetic data when demonstrating vulnerabilities.
- Allow reasonable time for investigation and remediation.

Security testing should be performed against local
development environments whenever possible.

## Implemented security controls

The current architecture includes:

- Argon2 password hashing
- Server-side authentication sessions
- HTTP-only session cookies
- Role-based access controls
- Login rate limiting
- Request origin validation
- Restricted database permissions
- TLS-encrypted cloud database connections
- HTTPS production deployment
- Model artifact checksum verification
- Input validation
- Authentication audit logging

These controls do not constitute independent security
certification or guarantee the absence of vulnerabilities.

## Data protection

The public research platform does not authorize
real patient data submissions.

Credentials, confidential records, database backups
and restricted model artifacts must not be committed
to the public repository.

## Model integrity

Experimental model artifacts must have documented
provenance, version information and integrity checks.

Model updates require explicit review.

Experimental performance must not be interpreted as
clinical validation.

## Security limitations

HOUSHBIN remains under active development.

Independent penetration testing, formal security
certification and clinical regulatory assessment
have not been completed.
