CREATE TABLE stores (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX stores_name_key ON stores (lower(name));

-- What one ingredient costs at one store. The store in use is the `store_id` setting.
CREATE TABLE ingredient_prices (
    ingredient_id    integer NOT NULL REFERENCES ingredients ON DELETE CASCADE,
    store_id         integer NOT NULL REFERENCES stores ON DELETE CASCADE,
    price            double precision,
    price_per_amount double precision,
    price_per_unit   text,
    price_per_base   double precision, -- derived: per g, ml or each
    unavailable      boolean,
    updated_at       timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ingredient_id, store_id)
);

-- Everything priced so far came from Pasadena.
INSERT INTO stores (name) VALUES ('Pasadena');
INSERT INTO settings (key, value) SELECT 'store_id', to_jsonb(id) FROM stores
    ON CONFLICT (key) DO UPDATE SET value = excluded.value;
INSERT INTO ingredient_prices
    (ingredient_id, store_id, price, price_per_amount, price_per_unit, price_per_base)
    SELECT i.id, s.id, i.price, i.price_per_amount, i.price_per_unit, i.price_per_base
    FROM ingredients i, stores s
    WHERE i.price IS NOT NULL;

ALTER TABLE ingredients
    DROP COLUMN price,
    DROP COLUMN price_per_amount,
    DROP COLUMN price_per_unit,
    DROP COLUMN price_per_base,
    -- Liquids are shown in ml rather than grams when reading in metric.
    ADD COLUMN is_liquid boolean;
UPDATE ingredients SET is_liquid = true WHERE seed_key IN
    ('whole-milk', 'heavy-cream', 'olive-oil', 'canola-oil', 'honey', 'soy-sauce');
