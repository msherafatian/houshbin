BEGIN;

SELECT format(
    'CREATE ROLE houshbin_app LOGIN PASSWORD %L',
    :'app_password'
)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'houshbin_app'
)
\gexec

ALTER ROLE houshbin_app
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS;

GRANT CONNECT ON DATABASE houshbin
    TO houshbin_app;

GRANT USAGE ON SCHEMA
    registry, raw, clinical, quality, research, ml, identity
    TO houshbin_app;

GRANT SELECT ON ALL TABLES IN SCHEMA
    registry, raw, quality, research, ml
    TO houshbin_app;

GRANT SELECT ON
    identity.users,
    identity.user_roles,
    identity.sessions,
    identity.login_rate_limits
    TO houshbin_app;

GRANT UPDATE (last_login_at)
    ON identity.users TO houshbin_app;

GRANT INSERT ON identity.sessions
    TO houshbin_app;

GRANT UPDATE (revoked_at)
    ON identity.sessions TO houshbin_app;

GRANT INSERT ON identity.audit_events
    TO houshbin_app;

GRANT INSERT, UPDATE
    ON identity.login_rate_limits
    TO houshbin_app;

COMMIT;
