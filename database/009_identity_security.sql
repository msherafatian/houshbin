BEGIN;

CREATE SCHEMA IF NOT EXISTS identity;

CREATE TABLE identity.users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    email TEXT NOT NULL UNIQUE,

    display_name TEXT NOT NULL,

    password_hash TEXT NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    email_verified BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    last_login_at TIMESTAMPTZ,

    CHECK (email = LOWER(TRIM(email))),

    CHECK (LENGTH(display_name) BETWEEN 1 AND 150)
);

CREATE TABLE identity.roles (
    role_code TEXT PRIMARY KEY,

    role_name TEXT NOT NULL,

    description TEXT
);

CREATE TABLE identity.user_roles (
    user_id UUID NOT NULL
        REFERENCES identity.users(user_id)
        ON DELETE CASCADE,

    role_code TEXT NOT NULL
        REFERENCES identity.roles(role_code),

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, role_code)
);

CREATE TABLE identity.institution_memberships (
    membership_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES identity.users(user_id)
        ON DELETE CASCADE,

    institution_id UUID NOT NULL
        REFERENCES registry.institutions(institution_id),

    membership_status TEXT NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, institution_id),

    CHECK (
        membership_status IN (
            'pending',
            'active',
            'suspended',
            'revoked'
        )
    )
);

CREATE TABLE identity.sessions (
    session_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES identity.users(user_id)
        ON DELETE CASCADE,

    token_hash TEXT NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    revoked_at TIMESTAMPTZ,

    CHECK (expires_at > created_at)
);

CREATE TABLE identity.dataset_permissions (
    permission_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES identity.users(user_id)
        ON DELETE CASCADE,

    source_id UUID NOT NULL
        REFERENCES registry.data_sources(source_id),

    permission_code TEXT NOT NULL,

    granted_by UUID
        REFERENCES identity.users(user_id),

    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ,

    revoked_at TIMESTAMPTZ,

    CHECK (
        permission_code IN (
            'read',
            'contribute',
            'review',
            'train'
        )
    ),

    CHECK (
        expires_at IS NULL
        OR expires_at > granted_at
    )
);

CREATE TABLE identity.audit_events (
    event_id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    actor_user_id UUID
        REFERENCES identity.users(user_id)
        ON DELETE SET NULL,

    event_type TEXT NOT NULL,

    resource_type TEXT,

    resource_id TEXT,

    outcome TEXT NOT NULL,

    details JSONB NOT NULL DEFAULT '{}'::JSONB,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        outcome IN (
            'success',
            'failure',
            'denied'
        )
    ),

    CHECK (jsonb_typeof(details) = 'object')
);

CREATE INDEX idx_identity_sessions_user
    ON identity.sessions(user_id);

CREATE INDEX idx_identity_sessions_expiry
    ON identity.sessions(expires_at);

CREATE INDEX idx_identity_memberships_institution
    ON identity.institution_memberships(institution_id);

CREATE INDEX idx_identity_permissions_user
    ON identity.dataset_permissions(user_id);

CREATE INDEX idx_identity_permissions_source
    ON identity.dataset_permissions(source_id);

CREATE INDEX idx_identity_audit_created
    ON identity.audit_events(created_at);

CREATE UNIQUE INDEX idx_identity_active_permission
    ON identity.dataset_permissions(
        user_id,
        source_id,
        permission_code
    )
    WHERE revoked_at IS NULL;

INSERT INTO identity.roles (
    role_code,
    role_name,
    description
)
VALUES
(
    'researcher',
    'Researcher',
    'Participates in authorized scientific research.'
),
(
    'clinician',
    'Clinician',
    'Contributes authorized ophthalmic research data.'
),
(
    'reviewer',
    'Scientific reviewer',
    'Reviews authorized research contributions.'
),
(
    'admin',
    'Administrator',
    'Manages platform accounts and permissions.'
);

COMMENT ON SCHEMA identity IS
    'User identity, access permissions, sessions and audit events.';

COMMENT ON COLUMN identity.users.password_hash IS
    'Argon2id password hash. Never store plaintext passwords.';

COMMENT ON COLUMN identity.sessions.token_hash IS
    'SHA-256 hash of a cryptographically random session token.';

COMMENT ON TABLE identity.audit_events IS
    'Security event records. Must not contain passwords, session tokens or patient data.';

COMMIT;
