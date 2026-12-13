CREATE TABLE recipes (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title            text,
    description      text,
    notes            text,
    source           text,
    rating           integer CHECK (rating BETWEEN 1 AND 5),
    is_favorite      boolean,
    servings         double precision,
    servings_unit    text,
    yield_qty        double precision, -- canonical: g, ml or items
    yield_kind       text CHECK (yield_kind IN ('weight', 'volume', 'count')),
    yield_unit       text,             -- as entered
    density_g_per_ml double precision,
    active_minutes   integer,
    passive_minutes  integer,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE recipe_lines (
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipe_id        integer REFERENCES recipes ON DELETE CASCADE,
    -- Deleting what a line points at turns the line into text first. See db::lines::keep_as_text.
    ingredient_id    integer REFERENCES ingredients,
    sub_recipe_id    integer REFERENCES recipes,
    free_text        text,
    group_label      text,
    sort_order       integer,
    prep_note        text,
    optional         boolean,
    qty_mode         text CHECK (qty_mode IN ('exact', 'range', 'to_taste', 'pinch', 'unspecified')),
    qty_min          double precision, -- canonical: g, ml or items
    qty_max          double precision,
    entered_unit     text,             -- a known unit, or a counted word such as 'clove'
    display_override text,
    CHECK (num_nonnulls(ingredient_id, sub_recipe_id) <= 1)
);
CREATE INDEX ON recipe_lines (recipe_id);
CREATE INDEX ON recipe_lines (ingredient_id);
CREATE INDEX ON recipe_lines (sub_recipe_id);

CREATE TABLE steps (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipe_id     integer REFERENCES recipes ON DELETE CASCADE,
    sort_order    integer,
    text          text,
    timer_minutes double precision,
    is_passive    boolean
);
CREATE INDEX ON steps (recipe_id);

CREATE TABLE tags (
    id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  text UNIQUE CHECK (name = lower(name)),
    color text
);
CREATE TABLE recipe_tags (
    recipe_id integer NOT NULL REFERENCES recipes ON DELETE CASCADE,
    tag_id    integer NOT NULL REFERENCES tags ON DELETE CASCADE,
    PRIMARY KEY (recipe_id, tag_id)
);

CREATE TABLE images (
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Empty between uploading a photo and saving the recipe.
    recipe_id  integer REFERENCES recipes ON DELETE CASCADE,
    file_path  text,
    thumb_path text,
    caption    text,
    sort_order integer, -- the first is the cover
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON images (recipe_id);
