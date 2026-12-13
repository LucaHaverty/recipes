CREATE TABLE ingredients (
    id                  integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name                text,
    aliases             jsonb,
    category            text,
    notes               text,
    density_g_per_ml    double precision,
    each_weight_g       double precision,
    default_unit_system text CHECK (default_unit_system IN ('metric', 'imperial', 'auto')),
    default_unit        text,
    price               double precision,
    price_per_amount    double precision,
    price_per_unit      text,
    price_per_base      double precision, -- derived: per g, ml or each
    verified            boolean,
    verified_at         timestamptz,
    source              text CHECK (source IN ('seed', 'user')),
    seed_key            text UNIQUE,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Unique when set, ignoring case.
CREATE UNIQUE INDEX ingredients_name_key ON ingredients (lower(name));

-- Seeds already offered, so a deleted or renamed one never comes back.
CREATE TABLE seeded_ingredients (
    seed_key text PRIMARY KEY
);
