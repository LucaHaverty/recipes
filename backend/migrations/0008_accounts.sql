-- Without any, everyone who can reach the app can do everything.
CREATE TABLE accounts (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      text NOT NULL,
    password_hash text NOT NULL,
    admin         boolean NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX accounts_username_key ON accounts (lower(username));

DELETE FROM sessions;
ALTER TABLE sessions ADD COLUMN account_id integer NOT NULL REFERENCES accounts ON DELETE CASCADE;

-- Who may change it, besides admins. Nobody else when it is empty.
ALTER TABLE recipes ADD COLUMN created_by integer REFERENCES accounts ON DELETE SET NULL;
ALTER TABLE ingredients ADD COLUMN created_by integer REFERENCES accounts ON DELETE SET NULL;
-- Whose list it is on.
ALTER TABLE shopping_items ADD COLUMN account_id integer REFERENCES accounts ON DELETE CASCADE;
