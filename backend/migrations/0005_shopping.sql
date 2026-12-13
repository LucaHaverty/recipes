-- One row per thing added. The list combines rows for the same ingredient when it is read.
CREATE TABLE shopping_items (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ingredient_id integer REFERENCES ingredients ON DELETE CASCADE,
    name          text,             -- when there is no ingredient
    recipe_title  text,             -- why it is on the list
    qty_min       double precision, -- canonical: g, ml or items
    qty_max       double precision,
    entered_unit  text,
    checked       boolean,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON shopping_items (ingredient_id);
