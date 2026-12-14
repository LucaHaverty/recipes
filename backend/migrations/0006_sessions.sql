-- Devices that are logged in, when the app asks for a password. Holds no usable secrets: only a
-- hash of what each device was given.
CREATE TABLE sessions (
    token_hash text PRIMARY KEY,
    expires_at timestamptz NOT NULL
);
