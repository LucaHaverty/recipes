--
-- PostgreSQL database dump
--

\restrict A3XUer8XsFS3aCf71IFrpxgcVMJLxWahhn5zrCqAHv3SWFucUq6BY6bZ5ha9UqZ

-- Dumped from database version 19.0 (Debian 19.0-2.pgdg13+1)
-- Dumped by pg_dump version 19.0 (Debian 19.0-2.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _sqlx_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._sqlx_migrations (
    version bigint NOT NULL,
    description text NOT NULL,
    installed_on timestamp with time zone DEFAULT now() NOT NULL,
    success boolean NOT NULL,
    checksum bytea NOT NULL,
    execution_time bigint NOT NULL
);


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts (
    id integer NOT NULL,
    username text NOT NULL,
    password_hash text NOT NULL,
    admin boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: accounts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.accounts ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.accounts_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.images (
    id integer NOT NULL,
    recipe_id integer,
    file_path text,
    thumb_path text,
    caption text,
    sort_order integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: images_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.images ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.images_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: ingredient_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ingredient_prices (
    ingredient_id integer NOT NULL,
    store_id integer NOT NULL,
    price double precision,
    price_per_amount double precision,
    price_per_unit text,
    price_per_base double precision,
    unavailable boolean,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ingredients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ingredients (
    id integer NOT NULL,
    name text,
    aliases jsonb,
    category text,
    notes text,
    density_g_per_ml double precision,
    each_weight_g double precision,
    default_unit_system text,
    default_unit text,
    verified boolean,
    verified_at timestamp with time zone,
    source text,
    seed_key text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_liquid boolean,
    staple boolean,
    created_by integer,
    CONSTRAINT ingredients_default_unit_system_check CHECK ((default_unit_system = ANY (ARRAY['metric'::text, 'imperial'::text, 'auto'::text]))),
    CONSTRAINT ingredients_source_check CHECK ((source = ANY (ARRAY['seed'::text, 'user'::text])))
);


--
-- Name: ingredients_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ingredients ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ingredients_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: recipe_lines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recipe_lines (
    id integer NOT NULL,
    recipe_id integer,
    ingredient_id integer,
    sub_recipe_id integer,
    free_text text,
    group_label text,
    sort_order integer,
    prep_note text,
    optional boolean,
    qty_mode text,
    qty_min double precision,
    qty_max double precision,
    entered_unit text,
    display_override text,
    CONSTRAINT recipe_lines_check CHECK ((num_nonnulls(ingredient_id, sub_recipe_id) <= 1)),
    CONSTRAINT recipe_lines_qty_mode_check CHECK ((qty_mode = ANY (ARRAY['exact'::text, 'range'::text, 'to_taste'::text, 'pinch'::text, 'unspecified'::text])))
);


--
-- Name: recipe_lines_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.recipe_lines ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.recipe_lines_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: recipe_tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recipe_tags (
    recipe_id integer NOT NULL,
    tag_id integer NOT NULL
);


--
-- Name: recipes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recipes (
    id integer NOT NULL,
    title text,
    description text,
    notes text,
    source text,
    rating integer,
    is_favorite boolean,
    servings double precision,
    servings_unit text,
    yield_qty double precision,
    yield_kind text,
    yield_unit text,
    density_g_per_ml double precision,
    active_minutes integer,
    passive_minutes integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by integer,
    CONSTRAINT recipes_rating_check CHECK (((rating >= 1) AND (rating <= 5))),
    CONSTRAINT recipes_yield_kind_check CHECK ((yield_kind = ANY (ARRAY['weight'::text, 'volume'::text, 'count'::text])))
);


--
-- Name: recipes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.recipes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.recipes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: seeded_ingredients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.seeded_ingredients (
    seed_key text NOT NULL
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    account_id integer NOT NULL
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    key text NOT NULL,
    value jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopping_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopping_items (
    id integer NOT NULL,
    ingredient_id integer,
    name text,
    recipe_title text,
    qty_min double precision,
    qty_max double precision,
    entered_unit text,
    checked boolean,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    account_id integer
);


--
-- Name: shopping_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.shopping_items ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.shopping_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: steps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.steps (
    id integer NOT NULL,
    recipe_id integer,
    sort_order integer,
    text text,
    timer_minutes double precision,
    is_passive boolean
);


--
-- Name: steps_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.steps ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.steps_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: stores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stores (
    id integer NOT NULL,
    name text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: stores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.stores ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.stores_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tags (
    id integer NOT NULL,
    name text,
    color text,
    CONSTRAINT tags_name_check CHECK ((name = lower(name)))
);


--
-- Name: tags_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tags ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.tags_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: _sqlx_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._sqlx_migrations (version, description, installed_on, success, checksum, execution_time) FROM stdin;
1	settings	2026-12-13 21:58:51.93955+00	t	\\x0cab8a7258ab63370fad437c7a0c55fda73a7cc0c28f7dc6e025549e0abdfe605bb9a138164982044061ec2493782cfc	32247587
2	ingredients	2026-12-13 22:46:17.202283+00	t	\\x38d2f1c8c29931065e0f3e479379af2436da41497346c323c95affdb2b6fff4283760e6a15a6a6d21a55302aa90a8061	400540434
3	stores	2026-12-13 23:10:18.91548+00	t	\\x1a53fe890214e86a1e038348b241f6667c2d5ea8f4af27293faddf9308a271a52b06cdfafd3696e48d6cb78599b5055f	134794878
4	recipes	2026-12-13 23:44:33.895028+00	t	\\x1be83cb041cac2a5f89711c8eabb3ed29fcdade0af627a8c01159591c7df12a55ad19acbea170b13d956b60ec2416e4b	239434972
5	shopping	2026-12-13 23:58:03.943298+00	t	\\x39ef758ad19d02c40dd4eaa8c84b698080b25d3f4793f0b36282efccce564a63666ea68cd1b137ba5f2a97f3f9f36009	53043525
6	sessions	2026-12-14 00:43:23.470848+00	t	\\x16fb4053b79fd99e08eec96fe7d9df9f16c5438ffed6d7a1b7c1b953a6547f646528ead02e5a996feddafababc3371c9	131926846
7	staples	2026-12-14 03:57:22.163852+00	t	\\xc8c4500de6c2e1a23772594ba792b77d4a3881cb081d9295f75288ed60853b0e4ad98f46bfb241c591a6370ee2061cbf	53475235
8	accounts	2026-12-14 04:17:39.757474+00	t	\\x81ddc4379e2e341d7f94ae3fa18afbc63722cf7a61e3000160c0a72b476d0cdf0a4825e7a16a864f3aa2bdc1ee5ccdc3	214141732
\.


--
-- Data for Name: accounts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts (id, username, password_hash, admin, created_at) FROM stdin;
\.


--
-- Data for Name: images; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.images (id, recipe_id, file_path, thumb_path, caption, sort_order, created_at) FROM stdin;
1	\N	1797207544752989991.jpg	1797207544752989991-small.jpg	\N	\N	2026-12-14 00:19:04.837344+00
2	\N	1797207545542076513.jpg	1797207545542076513-small.jpg	\N	\N	2026-12-14 00:19:05.591191+00
4	5	1797225674022770766.jpg	1797225674022770766-small.jpg	\N	0	2026-12-14 05:21:14.766461+00
5	54	1797225777626927530.jpg	1797225777626927530-small.jpg	\N	0	2026-12-14 05:22:57.964007+00
\.


--
-- Data for Name: ingredient_prices; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ingredient_prices (ingredient_id, store_id, price, price_per_amount, price_per_unit, price_per_base, unavailable, updated_at) FROM stdin;
36	1	\N	\N	\N	\N	f	2026-12-14 05:00:49.367453+00
40	1	\N	\N	\N	\N	\N	2026-12-14 05:17:21.224011+00
41	1	\N	\N	\N	\N	\N	2026-12-14 05:17:23.309005+00
42	1	\N	\N	\N	\N	\N	2026-12-14 05:17:25.357636+00
43	1	\N	\N	\N	\N	\N	2026-12-14 05:17:27.414438+00
44	1	\N	\N	\N	\N	\N	2026-12-14 05:17:29.447106+00
45	1	\N	\N	\N	\N	\N	2026-12-14 05:17:31.475662+00
46	1	\N	\N	\N	\N	\N	2026-12-14 05:17:33.546403+00
47	1	\N	\N	\N	\N	\N	2026-12-14 05:17:35.596847+00
48	1	\N	\N	\N	\N	\N	2026-12-14 05:17:37.636112+00
49	1	\N	\N	\N	\N	\N	2026-12-14 05:17:39.68242+00
50	1	\N	\N	\N	\N	\N	2026-12-14 05:17:41.721432+00
51	1	\N	\N	\N	\N	\N	2026-12-14 05:17:43.741548+00
52	1	\N	\N	\N	\N	\N	2026-12-14 05:17:45.780875+00
53	1	\N	\N	\N	\N	\N	2026-12-14 05:17:47.815672+00
54	1	\N	\N	\N	\N	\N	2026-12-14 05:17:49.86389+00
55	1	\N	\N	\N	\N	\N	2026-12-14 05:17:51.923183+00
56	1	\N	\N	\N	\N	\N	2026-12-14 05:17:53.959758+00
57	1	\N	\N	\N	\N	\N	2026-12-14 05:17:55.996943+00
58	1	\N	\N	\N	\N	\N	2026-12-14 05:17:58.05223+00
59	1	\N	\N	\N	\N	\N	2026-12-14 05:18:00.087804+00
60	1	\N	\N	\N	\N	\N	2026-12-14 05:18:02.126509+00
61	1	\N	\N	\N	\N	\N	2026-12-14 05:18:04.162178+00
62	1	\N	\N	\N	\N	\N	2026-12-14 05:18:06.190215+00
63	1	\N	\N	\N	\N	\N	2026-12-14 05:18:08.222849+00
64	1	\N	\N	\N	\N	\N	2026-12-14 05:18:10.260368+00
65	1	\N	\N	\N	\N	\N	2026-12-14 05:18:12.309244+00
66	1	\N	\N	\N	\N	\N	2026-12-14 05:18:14.338581+00
67	1	\N	\N	\N	\N	\N	2026-12-14 05:18:16.393481+00
68	1	\N	\N	\N	\N	\N	2026-12-14 05:18:18.436531+00
69	1	\N	\N	\N	\N	\N	2026-12-14 05:18:20.478644+00
70	1	\N	\N	\N	\N	\N	2026-12-14 05:18:22.515596+00
71	1	\N	\N	\N	\N	\N	2026-12-14 05:18:24.543602+00
72	1	\N	\N	\N	\N	\N	2026-12-14 05:18:26.576856+00
73	1	\N	\N	\N	\N	\N	2026-12-14 05:18:28.609418+00
74	1	\N	\N	\N	\N	\N	2026-12-14 05:18:30.642169+00
75	1	\N	\N	\N	\N	\N	2026-12-14 05:18:32.707377+00
76	1	\N	\N	\N	\N	\N	2026-12-14 05:18:34.73495+00
77	1	\N	\N	\N	\N	\N	2026-12-14 05:18:36.785982+00
78	1	\N	\N	\N	\N	\N	2026-12-14 05:18:38.838613+00
79	1	\N	\N	\N	\N	\N	2026-12-14 05:18:40.896687+00
80	1	\N	\N	\N	\N	\N	2026-12-14 05:18:42.940959+00
81	1	\N	\N	\N	\N	\N	2026-12-14 05:18:44.979494+00
82	1	\N	\N	\N	\N	\N	2026-12-14 05:18:47.016307+00
83	1	\N	\N	\N	\N	\N	2026-12-14 05:18:49.069394+00
84	1	\N	\N	\N	\N	\N	2026-12-14 05:18:51.10656+00
85	1	\N	\N	\N	\N	\N	2026-12-14 05:18:53.141989+00
86	1	\N	\N	\N	\N	\N	2026-12-14 05:18:55.173664+00
87	1	\N	\N	\N	\N	\N	2026-12-14 05:18:57.225885+00
88	1	\N	\N	\N	\N	\N	2026-12-14 05:18:59.26216+00
89	1	\N	\N	\N	\N	\N	2026-12-14 05:19:01.300114+00
90	1	\N	\N	\N	\N	\N	2026-12-14 05:19:03.357184+00
91	1	\N	\N	\N	\N	\N	2026-12-14 05:19:05.379024+00
92	1	\N	\N	\N	\N	\N	2026-12-14 05:19:07.416436+00
93	1	\N	\N	\N	\N	\N	2026-12-14 05:19:09.459423+00
94	1	\N	\N	\N	\N	\N	2026-12-14 05:19:11.500456+00
95	1	\N	\N	\N	\N	\N	2026-12-14 05:19:13.539084+00
96	1	\N	\N	\N	\N	\N	2026-12-14 05:19:15.575348+00
97	1	\N	\N	\N	\N	\N	2026-12-14 05:19:17.60223+00
98	1	\N	\N	\N	\N	\N	2026-12-14 05:19:19.643186+00
99	1	\N	\N	\N	\N	\N	2026-12-14 05:19:21.67023+00
100	1	\N	\N	\N	\N	\N	2026-12-14 05:19:23.699822+00
101	1	\N	\N	\N	\N	\N	2026-12-14 05:19:25.725411+00
102	1	\N	\N	\N	\N	\N	2026-12-14 05:19:27.759329+00
103	1	\N	\N	\N	\N	\N	2026-12-14 05:19:29.809165+00
104	1	\N	\N	\N	\N	\N	2026-12-14 05:19:31.850699+00
105	1	\N	\N	\N	\N	\N	2026-12-14 05:19:33.877183+00
106	1	\N	\N	\N	\N	\N	2026-12-14 05:19:35.916916+00
107	1	\N	\N	\N	\N	\N	2026-12-14 05:19:37.941257+00
108	1	\N	\N	\N	\N	\N	2026-12-14 05:19:39.983162+00
109	1	\N	\N	\N	\N	\N	2026-12-14 05:19:42.029905+00
110	1	\N	\N	\N	\N	\N	2026-12-14 05:19:44.062917+00
111	1	\N	\N	\N	\N	\N	2026-12-14 05:19:46.088427+00
112	1	\N	\N	\N	\N	\N	2026-12-14 05:19:48.111258+00
113	1	\N	\N	\N	\N	\N	2026-12-14 05:19:50.151675+00
114	1	\N	\N	\N	\N	\N	2026-12-14 05:19:52.189821+00
115	1	\N	\N	\N	\N	\N	2026-12-14 05:19:54.216745+00
116	1	\N	\N	\N	\N	\N	2026-12-14 05:19:56.252293+00
117	1	\N	\N	\N	\N	\N	2026-12-14 05:19:58.292312+00
118	1	\N	\N	\N	\N	\N	2026-12-14 05:20:00.323346+00
119	1	\N	\N	\N	\N	\N	2026-12-14 05:20:02.365931+00
120	1	\N	\N	\N	\N	\N	2026-12-14 05:20:04.399526+00
121	1	\N	\N	\N	\N	\N	2026-12-14 05:20:06.45311+00
122	1	\N	\N	\N	\N	\N	2026-12-14 05:20:08.484587+00
123	1	\N	\N	\N	\N	\N	2026-12-14 05:20:10.52167+00
124	1	\N	\N	\N	\N	\N	2026-12-14 05:20:12.563719+00
125	1	\N	\N	\N	\N	\N	2026-12-14 05:20:14.599612+00
126	1	\N	\N	\N	\N	\N	2026-12-14 05:20:16.625006+00
127	1	\N	\N	\N	\N	\N	2026-12-14 05:20:18.66192+00
128	1	\N	\N	\N	\N	\N	2026-12-14 05:20:20.707544+00
129	1	\N	\N	\N	\N	\N	2026-12-14 05:20:22.746124+00
130	1	\N	\N	\N	\N	\N	2026-12-14 05:20:24.79269+00
131	1	\N	\N	\N	\N	\N	2026-12-14 05:20:26.836399+00
132	1	\N	\N	\N	\N	\N	2026-12-14 05:20:28.860676+00
133	1	\N	\N	\N	\N	\N	2026-12-14 05:20:30.915825+00
134	1	\N	\N	\N	\N	\N	2026-12-14 05:20:32.951421+00
135	1	\N	\N	\N	\N	\N	2026-12-14 05:20:34.980696+00
136	1	\N	\N	\N	\N	\N	2026-12-14 05:20:37.010852+00
137	1	\N	\N	\N	\N	\N	2026-12-14 05:20:39.047978+00
138	1	\N	\N	\N	\N	\N	2026-12-14 05:20:41.077628+00
139	1	\N	\N	\N	\N	\N	2026-12-14 05:20:43.109422+00
140	1	\N	\N	\N	\N	\N	2026-12-14 05:20:45.15347+00
141	1	\N	\N	\N	\N	\N	2026-12-14 05:20:47.197584+00
142	1	\N	\N	\N	\N	\N	2026-12-14 05:20:49.23315+00
143	1	\N	\N	\N	\N	\N	2026-12-14 05:20:51.272105+00
144	1	\N	\N	\N	\N	\N	2026-12-14 05:20:53.315709+00
145	1	\N	\N	\N	\N	\N	2026-12-14 05:20:55.360052+00
146	1	\N	\N	\N	\N	\N	2026-12-14 05:20:57.401902+00
147	1	\N	\N	\N	\N	\N	2026-12-14 05:20:59.437093+00
148	1	\N	\N	\N	\N	\N	2026-12-14 05:21:01.459391+00
149	1	\N	\N	\N	\N	\N	2026-12-14 05:21:03.490163+00
150	1	\N	\N	\N	\N	\N	2026-12-14 05:21:05.523331+00
151	1	\N	\N	\N	\N	\N	2026-12-14 05:21:07.564925+00
\.


--
-- Data for Name: ingredients; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ingredients (id, name, aliases, category, notes, density_g_per_ml, each_weight_g, default_unit_system, default_unit, verified, verified_at, source, seed_key, created_at, updated_at, is_liquid, staple, created_by) FROM stdin;
5	Brown sugar	["light brown sugar", "dark brown sugar"]	Baking	1 cup, packed, is 213 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.8875	\N	\N	\N	t	2026-12-14 03:19:30.331476+00	seed	brown-sugar	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
1	All-purpose flour	["plain flour", "AP flour"]	Baking	1 cup is 120 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.5	\N	auto	\N	t	2026-12-14 03:19:28.629824+00	seed	all-purpose-flour	2026-12-13 22:46:17.633758+00	2026-12-13 22:56:24.365907+00	\N	\N	\N
18	Butter	[]	Dairy and eggs	1 cup is 227 g, 1 stick is 113 g (USDA SR Legacy, FDC 173410).	0.9595	113	\N	\N	t	2026-12-14 03:19:30.699226+00	seed	butter	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
3	Whole wheat flour	["wholemeal flour"]	Baking	1 cup is 113 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4708	\N	\N	\N	t	2026-12-14 03:19:54.640286+00	seed	whole-wheat-flour	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
16	Mozzarella	[]	Dairy and eggs	1 cup, grated, is 113 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4708	\N	\N	\N	t	2026-12-14 03:19:47.078143+00	seed	mozzarella	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
32	Potato	["potatoes"]	Produce	1 medium is 213 g, ½ cup diced is 75 g (USDA SR Legacy, FDC 170026).	0.634	213	\N	\N	t	2026-12-14 03:19:50.432566+00	seed	potato	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
10	Cocoa powder	["cocoa"]	Baking	½ cup, unsweetened, is 42 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.35	\N	\N	\N	t	2026-12-14 03:19:39.302177+00	seed	cocoa-powder	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
7	Baking powder	[]	Baking	1 tsp is 4 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.8	\N	\N	\N	t	2026-12-14 03:19:29.311417+00	seed	baking-powder	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
8	Baking soda	["bicarbonate of soda"]	Baking	½ tsp is 3 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	1.2	\N	\N	\N	t	2026-12-14 03:19:29.559259+00	seed	baking-soda	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
2	Bread flour	["strong flour"]	Baking	1 cup is 120 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.5	\N	\N	\N	t	2026-12-14 03:19:30.083927+00	seed	bread-flour	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
23	Canola oil	["neutral oil", "vegetable oil"]	Pantry	1 cup is 218 g (USDA SR Legacy, FDC 172336).	0.9214	\N	\N	\N	t	2026-12-14 03:19:32.648609+00	seed	canola-oil	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
30	Carrot	["carrots"]	Produce	1 medium is 61 g, 1 cup chopped is 128 g (USDA SR Legacy, FDC 170393).	0.541	61	\N	\N	t	2026-12-14 03:19:33.353831+00	seed	carrot	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
13	Chocolate chips	[]	Baking	1 cup is 170 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.7083	\N	\N	\N	t	2026-12-14 03:19:34.364892+00	seed	chocolate-chips	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
11	Cornstarch	["corn flour"]	Baking	¼ cup is 28 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4667	\N	\N	\N	t	2026-12-14 03:19:39.691253+00	seed	cornstarch	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
21	Egg	["eggs", "large egg"]	Dairy and eggs	1 large egg is 50 g, 1 cup is 243 g (USDA SR Legacy, FDC 171287).	1.0271	50	\N	\N	t	2026-12-14 03:19:40.567629+00	seed	egg	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
28	Garlic	["garlic clove"]	Produce	1 clove is 3 g, 1 cup is 136 g (USDA SR Legacy, FDC 169230).	0.5748	3	\N	\N	t	2026-12-14 03:19:41.611359+00	seed	garlic	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
4	Granulated sugar	["sugar", "white sugar"]	Baking	1 cup is 198 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.825	\N	\N	\N	t	2026-12-14 03:19:42.149654+00	seed	granulated-sugar	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
20	Heavy cream	["heavy whipping cream", "double cream"]	Dairy and eggs	1 cup is 238 g (USDA SR Legacy, FDC 170859).	1.006	\N	\N	\N	t	2026-12-14 03:19:42.682787+00	seed	heavy-cream	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
9	Instant yeast	["yeast"]	Baking	1 tbsp is 9 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.6	\N	\N	\N	t	2026-12-14 03:19:43.088609+00	seed	instant-yeast	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
14	Kosher salt	["salt"]	Spices	1 tbsp of Diamond Crystal is 8 g (King Arthur Baking ingredient weight chart), with a 240 ml cup. Morton's is twice as dense, at 16 g.	0.5333	\N	\N	\N	t	2026-12-14 03:19:43.403503+00	seed	kosher-salt	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
29	Lemon	["lemons"]	Produce	1 fruit without peel is 84 g (USDA SR Legacy, FDC 167746).	\N	84	\N	\N	t	2026-12-14 03:19:46.756043+00	seed	lemon	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
81	Fresh rosemary	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:44.979494+00	user	\N	2026-12-14 05:18:44.979494+00	2026-12-14 05:18:44.979494+00	\N	\N	\N
27	Onion	["onions", "yellow onion"]	Produce	1 medium is 110 g, 1 cup chopped is 160 g (USDA SR Legacy, FDC 170000).	0.6763	110	\N	\N	t	2026-12-14 03:19:47.326862+00	seed	onion	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
22	Olive oil	["extra virgin olive oil"]	Pantry	1 cup is 216 g (USDA SR Legacy, FDC 171413).	0.913	\N	\N	\N	t	2026-12-14 03:19:47.776481+00	seed	olive-oil	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
15	Parmesan	["parmigiano reggiano"]	Dairy and eggs	½ cup, grated, is 50 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4167	\N	\N	\N	t	2026-12-14 03:19:48.115009+00	seed	parmesan	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
6	Powdered sugar	["confectioners' sugar", "icing sugar"]	Baking	1 cup, unsifted, is 113 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4708	\N	\N	\N	t	2026-12-14 03:19:51.137064+00	seed	powdered-sugar	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
12	Rolled oats	["oats", "old-fashioned oats"]	Pantry	1 cup is 113 g (King Arthur Baking ingredient weight chart), with a 240 ml cup.	0.4708	\N	\N	\N	t	2026-12-14 03:19:51.653777+00	seed	rolled-oats	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
17	Table salt	[]	Spices	1 cup is 292 g (USDA SR Legacy, FDC 173468).	1.2342	\N	\N	\N	t	2026-12-14 03:19:52.471797+00	seed	table-salt	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
31	Tomato	["tomatoes"]	Produce	1 medium is 123 g, 1 cup chopped is 180 g (USDA SR Legacy, FDC 170457).	0.7608	123	\N	\N	t	2026-12-14 03:19:52.928924+00	seed	tomato	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
26	White rice	["rice", "long-grain rice"]	Pantry	1 cup of raw long-grain is 185 g (USDA SR Legacy, FDC 168877).	0.782	\N	\N	\N	t	2026-12-14 03:19:53.762225+00	seed	white-rice	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	\N	\N	\N
19	Whole milk	["milk"]	Dairy and eggs	1 cup is 244 g (USDA SR Legacy, FDC 171265).	1.0313	\N	\N	\N	t	2026-12-14 03:19:54.227608+00	seed	whole-milk	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
104	Lemon zest	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:19:31.850699+00	user	\N	2026-12-14 05:19:31.850699+00	2026-12-14 05:19:31.850699+00	\N	\N	\N
105	Lime	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:19:33.877183+00	user	\N	2026-12-14 05:19:33.877183+00	2026-12-14 05:19:33.877183+00	\N	\N	\N
106	Lime juice	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:35.916916+00	user	\N	2026-12-14 05:19:35.916916+00	2026-12-14 05:19:35.916916+00	t	\N	\N
107	Maple syrup	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:37.941257+00	user	\N	2026-12-14 05:19:37.941257+00	2026-12-14 05:19:37.941257+00	t	\N	\N
108	Marshmallows	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:19:39.983162+00	user	\N	2026-12-14 05:19:39.983162+00	2026-12-14 05:19:39.983162+00	\N	\N	\N
109	Mascarpone	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:19:42.029905+00	user	\N	2026-12-14 05:19:42.029905+00	2026-12-14 05:19:42.029905+00	\N	\N	\N
110	Mayonnaise	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:44.062917+00	user	\N	2026-12-14 05:19:44.062917+00	2026-12-14 05:19:44.062917+00	\N	\N	\N
111	Milk chocolate chips	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:19:46.088427+00	user	\N	2026-12-14 05:19:46.088427+00	2026-12-14 05:19:46.088427+00	\N	\N	\N
112	Molasses	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:19:48.111258+00	user	\N	2026-12-14 05:19:48.111258+00	2026-12-14 05:19:48.111258+00	t	\N	\N
113	Nigella seeds	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:50.151675+00	user	\N	2026-12-14 05:19:50.151675+00	2026-12-14 05:19:50.151675+00	\N	\N	\N
114	Nonstick cooking spray	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:52.189821+00	user	\N	2026-12-14 05:19:52.189821+00	2026-12-14 05:19:52.189821+00	\N	\N	\N
33	stewed tomatoes	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
34	tomato paste	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
35	chopped fresh parsley	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
37	ground black pepper	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
38	finely diced onion	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
39	white wine	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 03:14:48.343388+00	\N	\N	\N
24	Honey	[]	Pantry	1 cup is 339 g (USDA SR Legacy, FDC 169640).	1.4329	\N	\N	\N	t	2026-12-14 03:19:42.930836+00	seed	honey	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
25	Soy sauce	[]	Pantry	1 cup is 255 g (USDA SR Legacy, FDC 174277).	1.0778	\N	\N	\N	t	2026-12-14 03:19:52.014637+00	seed	soy-sauce	2026-12-13 22:46:17.633758+00	2026-12-13 22:46:17.633758+00	t	\N	\N
36	dried oregano	[]	\N	\N	\N	\N	auto	\N	t	2026-12-14 03:14:48.343388+00	user	\N	2026-12-14 03:14:48.343388+00	2026-12-14 05:00:49.367453+00	f	f	\N
40	Almond extract	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:17:21.224011+00	user	\N	2026-12-14 05:17:21.224011+00	2026-12-14 05:17:21.224011+00	t	\N	\N
41	Andouille sausage	\N	Meat and fish	\N	\N	\N	\N	\N	t	2026-12-14 05:17:23.309005+00	user	\N	2026-12-14 05:17:23.309005+00	2026-12-14 05:17:23.309005+00	\N	\N	\N
42	Avocado	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:25.357636+00	user	\N	2026-12-14 05:17:25.357636+00	2026-12-14 05:17:25.357636+00	\N	\N	\N
43	Baguette	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:17:27.414438+00	user	\N	2026-12-14 05:17:27.414438+00	2026-12-14 05:17:27.414438+00	\N	\N	\N
44	Banana	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:29.447106+00	user	\N	2026-12-14 05:17:29.447106+00	2026-12-14 05:17:29.447106+00	\N	\N	\N
45	Bay leaf	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:17:31.475662+00	user	\N	2026-12-14 05:17:31.475662+00	2026-12-14 05:17:31.475662+00	\N	\N	\N
46	Bittersweet chocolate	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:17:33.546403+00	user	\N	2026-12-14 05:17:33.546403+00	2026-12-14 05:17:33.546403+00	\N	\N	\N
47	Black beans	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:17:35.596847+00	user	\N	2026-12-14 05:17:35.596847+00	2026-12-14 05:17:35.596847+00	\N	\N	\N
48	Blueberries	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:37.636112+00	user	\N	2026-12-14 05:17:37.636112+00	2026-12-14 05:17:37.636112+00	\N	\N	\N
49	Buttermilk	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:17:39.68242+00	user	\N	2026-12-14 05:17:39.68242+00	2026-12-14 05:17:39.68242+00	t	\N	\N
50	Cabbage	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:41.721432+00	user	\N	2026-12-14 05:17:41.721432+00	2026-12-14 05:17:41.721432+00	\N	\N	\N
51	Cajun seasoning	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:17:43.741548+00	user	\N	2026-12-14 05:17:43.741548+00	2026-12-14 05:17:43.741548+00	\N	\N	\N
52	Cake flour	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:17:45.780875+00	user	\N	2026-12-14 05:17:45.780875+00	2026-12-14 05:17:45.780875+00	\N	\N	\N
53	Canned tomatoes	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:17:47.815672+00	user	\N	2026-12-14 05:17:47.815672+00	2026-12-14 05:17:47.815672+00	\N	\N	\N
54	Celery	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:49.86389+00	user	\N	2026-12-14 05:17:49.86389+00	2026-12-14 05:17:49.86389+00	\N	\N	\N
55	Celery seed	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:17:51.923183+00	user	\N	2026-12-14 05:17:51.923183+00	2026-12-14 05:17:51.923183+00	\N	\N	\N
56	Cherries	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:53.959758+00	user	\N	2026-12-14 05:17:53.959758+00	2026-12-14 05:17:53.959758+00	\N	\N	\N
57	Cherry tomatoes	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:17:55.996943+00	user	\N	2026-12-14 05:17:55.996943+00	2026-12-14 05:17:55.996943+00	\N	\N	\N
58	Chicken breast	\N	Meat and fish	\N	\N	\N	\N	\N	t	2026-12-14 05:17:58.05223+00	user	\N	2026-12-14 05:17:58.05223+00	2026-12-14 05:17:58.05223+00	\N	\N	\N
59	Chicken broth	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:00.087804+00	user	\N	2026-12-14 05:18:00.087804+00	2026-12-14 05:18:00.087804+00	t	\N	\N
60	Chili crisp	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:02.126509+00	user	\N	2026-12-14 05:18:02.126509+00	2026-12-14 05:18:02.126509+00	\N	\N	\N
61	Chili powder	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:04.162178+00	user	\N	2026-12-14 05:18:04.162178+00	2026-12-14 05:18:04.162178+00	\N	\N	\N
62	Chives	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:06.190215+00	user	\N	2026-12-14 05:18:06.190215+00	2026-12-14 05:18:06.190215+00	\N	\N	\N
63	Cilantro	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:08.222849+00	user	\N	2026-12-14 05:18:08.222849+00	2026-12-14 05:18:08.222849+00	\N	\N	\N
64	Cinnamon stick	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:10.260368+00	user	\N	2026-12-14 05:18:10.260368+00	2026-12-14 05:18:10.260368+00	\N	\N	\N
65	Coconut oil	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:12.309244+00	user	\N	2026-12-14 05:18:12.309244+00	2026-12-14 05:18:12.309244+00	\N	\N	\N
66	Cranberries	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:14.338581+00	user	\N	2026-12-14 05:18:14.338581+00	2026-12-14 05:18:14.338581+00	\N	\N	\N
67	Crushed tomatoes	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:16.393481+00	user	\N	2026-12-14 05:18:16.393481+00	2026-12-14 05:18:16.393481+00	\N	\N	\N
68	Demerara sugar	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:18:18.436531+00	user	\N	2026-12-14 05:18:18.436531+00	2026-12-14 05:18:18.436531+00	\N	\N	\N
69	Dijon mustard	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:20.478644+00	user	\N	2026-12-14 05:18:20.478644+00	2026-12-14 05:18:20.478644+00	\N	\N	\N
70	Dried fruit	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:22.515596+00	user	\N	2026-12-14 05:18:22.515596+00	2026-12-14 05:18:22.515596+00	\N	\N	\N
71	Dried herbs	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:24.543602+00	user	\N	2026-12-14 05:18:24.543602+00	2026-12-14 05:18:24.543602+00	\N	\N	\N
72	Espresso powder	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:18:26.576856+00	user	\N	2026-12-14 05:18:26.576856+00	2026-12-14 05:18:26.576856+00	\N	\N	\N
73	Fajita seasoning	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:28.609418+00	user	\N	2026-12-14 05:18:28.609418+00	2026-12-14 05:18:28.609418+00	\N	\N	\N
74	Feta	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:18:30.642169+00	user	\N	2026-12-14 05:18:30.642169+00	2026-12-14 05:18:30.642169+00	\N	\N	\N
75	Filé powder	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:32.707377+00	user	\N	2026-12-14 05:18:32.707377+00	2026-12-14 05:18:32.707377+00	\N	\N	\N
76	Fish sauce	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:34.73495+00	user	\N	2026-12-14 05:18:34.73495+00	2026-12-14 05:18:34.73495+00	t	\N	\N
77	Flaky sea salt	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:36.785982+00	user	\N	2026-12-14 05:18:36.785982+00	2026-12-14 05:18:36.785982+00	\N	\N	\N
78	Fresh basil	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:38.838613+00	user	\N	2026-12-14 05:18:38.838613+00	2026-12-14 05:18:38.838613+00	\N	\N	\N
79	Fresh ginger	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:40.896687+00	user	\N	2026-12-14 05:18:40.896687+00	2026-12-14 05:18:40.896687+00	\N	\N	\N
80	Fresh oregano	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:42.940959+00	user	\N	2026-12-14 05:18:42.940959+00	2026-12-14 05:18:42.940959+00	\N	\N	\N
82	Fresh thyme	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:18:47.016307+00	user	\N	2026-12-14 05:18:47.016307+00	2026-12-14 05:18:47.016307+00	\N	\N	\N
83	Garam masala	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:49.069394+00	user	\N	2026-12-14 05:18:49.069394+00	2026-12-14 05:18:49.069394+00	\N	\N	\N
84	Garbanzo beans	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:18:51.10656+00	user	\N	2026-12-14 05:18:51.10656+00	2026-12-14 05:18:51.10656+00	\N	\N	\N
85	Garlic butter	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:18:53.141989+00	user	\N	2026-12-14 05:18:53.141989+00	2026-12-14 05:18:53.141989+00	\N	\N	\N
86	Garlic powder	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:18:55.173664+00	user	\N	2026-12-14 05:18:55.173664+00	2026-12-14 05:18:55.173664+00	\N	\N	\N
87	Ghee	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:18:57.225885+00	user	\N	2026-12-14 05:18:57.225885+00	2026-12-14 05:18:57.225885+00	\N	\N	\N
88	Greek yogurt	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:18:59.26216+00	user	\N	2026-12-14 05:18:59.26216+00	2026-12-14 05:18:59.26216+00	\N	\N	\N
89	Green bell pepper	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:19:01.300114+00	user	\N	2026-12-14 05:19:01.300114+00	2026-12-14 05:19:01.300114+00	\N	\N	\N
90	Green chili	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:19:03.357184+00	user	\N	2026-12-14 05:19:03.357184+00	2026-12-14 05:19:03.357184+00	\N	\N	\N
91	Ground allspice	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:05.379024+00	user	\N	2026-12-14 05:19:05.379024+00	2026-12-14 05:19:05.379024+00	\N	\N	\N
92	Ground beef	\N	Meat and fish	\N	\N	\N	\N	\N	t	2026-12-14 05:19:07.416436+00	user	\N	2026-12-14 05:19:07.416436+00	2026-12-14 05:19:07.416436+00	\N	\N	\N
93	Ground cinnamon	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:09.459423+00	user	\N	2026-12-14 05:19:09.459423+00	2026-12-14 05:19:09.459423+00	\N	\N	\N
94	Ground cloves	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:11.500456+00	user	\N	2026-12-14 05:19:11.500456+00	2026-12-14 05:19:11.500456+00	\N	\N	\N
95	Ground cumin	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:13.539084+00	user	\N	2026-12-14 05:19:13.539084+00	2026-12-14 05:19:13.539084+00	\N	\N	\N
96	Ground ginger	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:15.575348+00	user	\N	2026-12-14 05:19:15.575348+00	2026-12-14 05:19:15.575348+00	\N	\N	\N
97	Habanero pepper	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:19:17.60223+00	user	\N	2026-12-14 05:19:17.60223+00	2026-12-14 05:19:17.60223+00	\N	\N	\N
98	Ham bone	\N	Meat and fish	\N	\N	\N	\N	\N	t	2026-12-14 05:19:19.643186+00	user	\N	2026-12-14 05:19:19.643186+00	2026-12-14 05:19:19.643186+00	\N	\N	\N
99	Hot pepper sauce	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:21.67023+00	user	\N	2026-12-14 05:19:21.67023+00	2026-12-14 05:19:21.67023+00	t	\N	\N
100	Italian seasoning	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:23.699822+00	user	\N	2026-12-14 05:19:23.699822+00	2026-12-14 05:19:23.699822+00	\N	\N	\N
101	Kashmiri red chili powder	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:25.725411+00	user	\N	2026-12-14 05:19:25.725411+00	2026-12-14 05:19:25.725411+00	\N	\N	\N
102	Kirsch	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:27.759329+00	user	\N	2026-12-14 05:19:27.759329+00	2026-12-14 05:19:27.759329+00	t	\N	\N
103	Lemon juice	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:29.809165+00	user	\N	2026-12-14 05:19:29.809165+00	2026-12-14 05:19:29.809165+00	t	\N	\N
116	Nuts and seeds	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:19:56.252293+00	user	\N	2026-12-14 05:19:56.252293+00	2026-12-14 05:19:56.252293+00	\N	\N	\N
115	Nutmeg	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:54.216745+00	user	\N	2026-12-14 05:19:54.216745+00	2026-12-14 05:19:54.216745+00	\N	\N	\N
117	Onion powder	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:19:58.292312+00	user	\N	2026-12-14 05:19:58.292312+00	2026-12-14 05:19:58.292312+00	\N	\N	\N
118	Orange	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:00.323346+00	user	\N	2026-12-14 05:20:00.323346+00	2026-12-14 05:20:00.323346+00	\N	\N	\N
119	Paprika	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:20:02.365931+00	user	\N	2026-12-14 05:20:02.365931+00	2026-12-14 05:20:02.365931+00	\N	\N	\N
120	Pasta	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:04.399526+00	user	\N	2026-12-14 05:20:04.399526+00	2026-12-14 05:20:04.399526+00	\N	\N	\N
121	Peanut butter	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:06.45311+00	user	\N	2026-12-14 05:20:06.45311+00	2026-12-14 05:20:06.45311+00	\N	\N	\N
122	Peanut oil	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:08.484587+00	user	\N	2026-12-14 05:20:08.484587+00	2026-12-14 05:20:08.484587+00	t	\N	\N
123	Pine nuts	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:10.52167+00	user	\N	2026-12-14 05:20:10.52167+00	2026-12-14 05:20:10.52167+00	\N	\N	\N
124	Pineapple	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:12.563719+00	user	\N	2026-12-14 05:20:12.563719+00	2026-12-14 05:20:12.563719+00	\N	\N	\N
125	Red bell pepper	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:14.599612+00	user	\N	2026-12-14 05:20:14.599612+00	2026-12-14 05:20:14.599612+00	\N	\N	\N
126	Red pepper flakes	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:20:16.625006+00	user	\N	2026-12-14 05:20:16.625006+00	2026-12-14 05:20:16.625006+00	\N	\N	\N
127	Red wine vinegar	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:18.66192+00	user	\N	2026-12-14 05:20:18.66192+00	2026-12-14 05:20:18.66192+00	t	\N	\N
128	Refried beans	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:20.707544+00	user	\N	2026-12-14 05:20:20.707544+00	2026-12-14 05:20:20.707544+00	\N	\N	\N
129	Roma tomato	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:22.746124+00	user	\N	2026-12-14 05:20:22.746124+00	2026-12-14 05:20:22.746124+00	\N	\N	\N
130	Safflower oil	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:24.79269+00	user	\N	2026-12-14 05:20:24.79269+00	2026-12-14 05:20:24.79269+00	t	\N	\N
131	Salmon	\N	Meat and fish	\N	\N	\N	\N	\N	t	2026-12-14 05:20:26.836399+00	user	\N	2026-12-14 05:20:26.836399+00	2026-12-14 05:20:26.836399+00	\N	\N	\N
132	Sea salt	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:20:28.860676+00	user	\N	2026-12-14 05:20:28.860676+00	2026-12-14 05:20:28.860676+00	\N	\N	\N
133	Sesame oil	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:30.915825+00	user	\N	2026-12-14 05:20:30.915825+00	2026-12-14 05:20:30.915825+00	t	\N	\N
134	Shallot	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:32.951421+00	user	\N	2026-12-14 05:20:32.951421+00	2026-12-14 05:20:32.951421+00	\N	\N	\N
135	Shredded cheese	\N	Dairy and eggs	\N	\N	\N	\N	\N	t	2026-12-14 05:20:34.980696+00	user	\N	2026-12-14 05:20:34.980696+00	2026-12-14 05:20:34.980696+00	\N	\N	\N
136	Smoked paprika	\N	Spices	\N	\N	\N	\N	\N	t	2026-12-14 05:20:37.010852+00	user	\N	2026-12-14 05:20:37.010852+00	2026-12-14 05:20:37.010852+00	\N	\N	\N
137	Split peas	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:39.047978+00	user	\N	2026-12-14 05:20:39.047978+00	2026-12-14 05:20:39.047978+00	\N	\N	\N
138	Sriracha	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:41.077628+00	user	\N	2026-12-14 05:20:41.077628+00	2026-12-14 05:20:41.077628+00	t	\N	\N
139	Sriracha mayo	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:43.109422+00	user	\N	2026-12-14 05:20:43.109422+00	2026-12-14 05:20:43.109422+00	\N	\N	\N
140	Sweet potato	\N	Produce	\N	\N	\N	\N	\N	t	2026-12-14 05:20:45.15347+00	user	\N	2026-12-14 05:20:45.15347+00	2026-12-14 05:20:45.15347+00	\N	\N	\N
141	Tahini	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:47.197584+00	user	\N	2026-12-14 05:20:47.197584+00	2026-12-14 05:20:47.197584+00	\N	\N	\N
142	Tortillas	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:49.23315+00	user	\N	2026-12-14 05:20:49.23315+00	2026-12-14 05:20:49.23315+00	\N	\N	\N
143	Vanilla extract	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:20:51.272105+00	user	\N	2026-12-14 05:20:51.272105+00	2026-12-14 05:20:51.272105+00	t	\N	\N
144	Walnuts	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:53.315709+00	user	\N	2026-12-14 05:20:53.315709+00	2026-12-14 05:20:53.315709+00	\N	\N	\N
145	Water	\N	\N	\N	\N	\N	\N	\N	t	2026-12-14 05:20:55.360052+00	user	\N	2026-12-14 05:20:55.360052+00	2026-12-14 05:20:55.360052+00	t	t	\N
146	White chocolate chips	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:20:57.401902+00	user	\N	2026-12-14 05:20:57.401902+00	2026-12-14 05:20:57.401902+00	\N	\N	\N
147	White vinegar	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:20:59.437093+00	user	\N	2026-12-14 05:20:59.437093+00	2026-12-14 05:20:59.437093+00	t	\N	\N
148	White wine vinegar	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:21:01.459391+00	user	\N	2026-12-14 05:21:01.459391+00	2026-12-14 05:21:01.459391+00	t	\N	\N
149	Whole peeled tomatoes	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:21:03.490163+00	user	\N	2026-12-14 05:21:03.490163+00	2026-12-14 05:21:03.490163+00	\N	\N	\N
150	Worcestershire sauce	\N	Pantry	\N	\N	\N	\N	\N	t	2026-12-14 05:21:05.523331+00	user	\N	2026-12-14 05:21:05.523331+00	2026-12-14 05:21:05.523331+00	t	\N	\N
151	Yellow cornmeal	\N	Baking	\N	\N	\N	\N	\N	t	2026-12-14 05:21:07.564925+00	user	\N	2026-12-14 05:21:07.564925+00	2026-12-14 05:21:07.564925+00	\N	\N	\N
\.


--
-- Data for Name: recipe_lines; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recipe_lines (id, recipe_id, ingredient_id, sub_recipe_id, free_text, group_label, sort_order, prep_note, optional, qty_mode, qty_min, qty_max, entered_unit, display_override) FROM stdin;
11	3	1	\N	\N	Muffins	0	\N	f	exact	360	\N	cup	\N
12	3	4	\N	\N	Muffins	1	white	f	exact	180	\N	cup	\N
13	3	7	\N	\N	Muffins	2	\N	f	exact	10	\N	tsp	\N
14	3	14	\N	\N	Muffins	3	\N	f	exact	2.5	\N	tsp	\N
15	3	10	\N	\N	Muffins	4	for chocolate blueberry muffins	t	exact	30	\N	tbsp	\N
16	3	23	\N	\N	Muffins	5	\N	f	exact	80	\N	cup	\N
17	3	21	\N	\N	Muffins	6	large	f	exact	1	\N	\N	\N
18	3	19	\N	\N	Muffins	7	or more as needed	f	exact	80	\N	cup	\N
19	3	48	\N	\N	Muffins	8	fresh	f	exact	240	\N	cup	\N
20	3	4	\N	\N	Crumb topping (make all of it, I cut the recipe in half already)	9	white	f	exact	60	\N	cup	\N
21	3	1	\N	\N	Crumb topping (make all of it, I cut the recipe in half already)	10	\N	f	exact	37.5	\N	tbsp	\N
22	3	18	\N	\N	Crumb topping (make all of it, I cut the recipe in half already)	11	cubed	f	exact	30	\N	tbsp	\N
23	3	93	\N	\N	Crumb topping (make all of it, I cut the recipe in half already)	12	\N	f	exact	3.75	\N	tsp	\N
24	4	1	\N	\N	\N	0	\N	f	exact	480	\N	cup	\N
25	4	8	\N	\N	\N	1	\N	f	exact	5	\N	tsp	\N
26	4	14	\N	\N	\N	2	\N	f	exact	1.25	\N	tsp	\N
27	4	5	\N	\N	\N	3	\N	f	exact	180	\N	cup	\N
28	4	18	\N	\N	\N	4	\N	f	exact	120	\N	cup	\N
29	4	21	\N	\N	\N	5	beaten	f	exact	2	\N	\N	\N
30	4	143	\N	\N	\N	6	a little	f	unspecified	\N	\N	\N	\N
31	4	44	\N	\N	\N	7	overripe, mashed	f	exact	560	\N	cup	\N
32	5	114	\N	\N	\N	0	for the pan	f	unspecified	\N	\N	\N	\N
33	5	68	\N	\N	\N	1	divided	f	exact	120	\N	cup	\N
34	5	1	\N	\N	\N	2	\N	f	exact	360	\N	cup	\N
35	5	10	\N	\N	\N	3	unsweetened	f	exact	120	\N	cup	\N
36	5	8	\N	\N	\N	4	\N	f	exact	5	\N	tsp	\N
37	5	14	\N	\N	\N	5	\N	f	exact	5	\N	tsp	\N
38	5	18	\N	\N	\N	6	unsalted, at room temperature (3/4 stick)	f	exact	90	\N	tbsp	\N
39	5	4	\N	\N	\N	7	\N	f	exact	80	\N	cup	\N
40	5	5	\N	\N	\N	8	light, lightly packed	f	exact	60	\N	cup	\N
41	5	143	\N	\N	\N	9	\N	f	exact	5	\N	tsp	\N
42	5	21	\N	\N	\N	10	large	f	exact	1	\N	\N	\N
43	5	44	\N	\N	\N	11	extremely ripe, 4 coarsely mashed and 1 sliced lengthwise	f	exact	5	\N	\N	\N
44	5	109	\N	\N	\N	12	or full-fat sour cream or full-fat yogurt (4 ounces)	f	exact	120	\N	cup	\N
45	6	1	\N	\N	\N	0	or bread flour (512 g)	f	exact	960	\N	cup	\N
46	6	14	\N	\N	\N	1	10 to 15 g	f	range	10	15	tsp	\N
47	6	9	\N	\N	\N	2	8 g	f	exact	10	\N	tsp	\N
48	6	145	\N	\N	\N	3	lukewarm, made by combining 1/2 cup boiling water with 1 1/2 cups cold water (455 g)	f	exact	480	\N	cup	\N
49	6	18	\N	\N	\N	4	for greasing	f	unspecified	\N	\N	\N	\N
50	6	22	\N	\N	\N	5	divided	f	exact	60	\N	tbsp	\N
51	6	77	\N	\N	\N	6	such as Maldon	f	unspecified	\N	\N	\N	\N
52	6	81	\N	\N	\N	7	whole leaves	t	range	5	10	tsp	\N
53	7	22	\N	\N	\N	0	to drizzle onto the pan	f	exact	30	\N	tbsp	\N
54	7	145	\N	\N	Dough	1	warm	f	exact	360	\N	cup	\N
55	7	22	\N	\N	Dough	2	\N	f	exact	45	\N	tbsp	\N
56	7	14	\N	\N	Dough	3	\N	f	exact	6.25	\N	tsp	\N
57	7	1	\N	\N	Dough	4	\N	f	exact	840	\N	cup	\N
58	7	9	\N	\N	Dough	5	or active dry yeast	f	exact	15	\N	tbsp	\N
59	7	77	\N	\N	Toppings	6	or kosher salt	f	exact	5	\N	tsp	\N
60	7	28	\N	\N	Toppings	7	minced	f	exact	2	\N	clove	\N
61	7	81	\N	\N	Toppings	8	chopped	f	exact	15	\N	tbsp	\N
62	7	80	\N	\N	Toppings	9	chopped	f	exact	15	\N	tbsp	\N
63	8	145	\N	\N	\N	0	\N	f	exact	240	\N	cup	\N
64	9	145	\N	\N	\N	0	warmed to about 110°F (43°C)	f	exact	240	\N	cup	\N
65	9	19	\N	\N	\N	1	warmed to about 110°F (43°C)	f	exact	60	\N	cup	\N
66	9	9	\N	\N	\N	2	Platinum Yeast from Red Star, 1 standard packet (7 g)	f	exact	11.25	\N	tsp	\N
67	9	4	\N	\N	\N	3	25 g	f	exact	30	\N	tbsp	\N
68	9	18	\N	\N	\N	4	unsalted, softened to room temperature (56 g)	f	exact	60	\N	tbsp	\N
69	9	14	\N	\N	\N	5	\N	f	exact	7.5	\N	tsp	\N
70	9	1	\N	\N	\N	6	or bread flour, spooned & leveled, plus more as needed (about 420–430 g)	f	exact	800	\N	cup	\N
71	10	145	\N	\N	\N	0	warm	f	exact	360	\N	cup	\N
72	10	14	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
73	10	4	\N	\N	\N	2	\N	f	exact	15	\N	tbsp	\N
74	10	9	\N	\N	\N	3	7 grams / 2.25 tsp	f	exact	1	\N	packet	\N
75	10	1	\N	\N	\N	4	\N	f	exact	1080	\N	cup	\N
76	10	22	\N	\N	\N	5	\N	f	exact	30	\N	tbsp	\N
77	10	8	\N	\N	\N	6	\N	f	exact	160	\N	cup	\N
78	10	21	\N	\N	\N	7	\N	f	exact	1	\N	\N	\N
79	11	1	\N	\N	\N	0	\N	f	exact	840	\N	cup	\N
80	11	4	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
81	11	9	\N	\N	\N	2	\N	f	exact	10	\N	tsp	\N
82	11	14	\N	\N	\N	3	\N	f	exact	5	\N	tsp	\N
83	11	145	\N	\N	\N	4	\N	f	exact	240	\N	cup	\N
84	11	18	\N	\N	\N	5	melted	f	exact	45	\N	tbsp	\N
85	12	23	\N	\N	For the cake	0	plus more for greasing the pans	f	exact	240	\N	cup	\N
86	12	10	\N	\N	For the cake	1	Dutch-process (140 g)	f	exact	360	\N	cup	\N
87	12	145	\N	\N	For the cake	2	boiling	f	exact	360	\N	cup	\N
88	12	49	\N	\N	For the cake	3	\N	f	exact	240	\N	cup	\N
89	12	21	\N	\N	For the cake	4	large	f	exact	4	\N	\N	\N
90	12	5	\N	\N	For the cake	5	dark, packed (330 g)	f	exact	360	\N	cup	\N
91	12	143	\N	\N	For the cake	6	pure	f	exact	7.5	\N	tsp	\N
92	12	1	\N	\N	For the cake	7	385 g	f	exact	720	\N	cup	\N
93	12	7	\N	\N	For the cake	8	\N	f	exact	15	\N	tbsp	\N
94	12	14	\N	\N	For the cake	9	\N	f	exact	7.5	\N	tsp	\N
95	12	8	\N	\N	For the cake	10	\N	f	exact	3.75	\N	tsp	\N
96	12	56	\N	\N	For the cherry jam	11	dark sweet, fresh or frozen, pitted (about 20 ounces/600 g)	f	exact	960	\N	cup	\N
97	12	4	\N	\N	For the cherry jam	12	100 g	f	exact	120	\N	cup	\N
98	12	11	\N	\N	For the cherry jam	13	\N	f	exact	5	\N	tsp	\N
99	12	40	\N	\N	For the cherry jam	14	\N	f	exact	1.25	\N	tsp	\N
100	12	102	\N	\N	For the cherry jam	15	\N	f	range	15	30	tbsp	\N
101	12	6	\N	\N	For the whipped cream and assembly	16	40 g	f	exact	80	\N	cup	\N
102	12	11	\N	\N	For the whipped cream and assembly	17	\N	f	exact	15	\N	tbsp	\N
103	12	20	\N	\N	For the whipped cream and assembly	18	\N	f	exact	960	\N	cup	\N
104	12	46	\N	\N	For the whipped cream and assembly	19	shaved into curls (170 g)	f	exact	170.09713875	\N	oz	\N
105	12	56	\N	\N	For the whipped cream and assembly	20	dark sweet, fresh or frozen, whole, pitted	f	exact	8	\N	\N	\N
106	13	1	\N	\N	For the cake	0	240 g	f	exact	480	\N	cup	\N
107	13	4	\N	\N	For the cake	1	400 g	f	exact	480	\N	cup	\N
108	13	10	\N	\N	For the cake	2	unsweetened (50 g)	f	exact	120	\N	cup	\N
109	13	7	\N	\N	For the cake	3	\N	f	exact	7.5	\N	tsp	\N
110	13	8	\N	\N	For the cake	4	\N	f	exact	7.5	\N	tsp	\N
111	13	14	\N	\N	For the cake	5	\N	f	exact	2.5	\N	tsp	\N
112	13	19	\N	\N	For the cake	6	240 mL	f	exact	240	\N	cup	\N
113	13	21	\N	\N	For the cake	7	large	f	exact	2	\N	\N	\N
114	13	23	\N	\N	For the cake	8	180 mL	f	exact	120	\N	cup	\N
115	13	143	\N	\N	For the cake	9	\N	f	exact	15	\N	tbsp	\N
116	13	145	\N	\N	For the cake	10	boiling (240 mL)	f	exact	240	\N	cup	\N
117	13	18	\N	\N	For the chocolate buttercream	11	unsalted, room temperature (338 g)	f	exact	360	\N	cup	\N
118	13	10	\N	\N	For the chocolate buttercream	12	unsweetened (25 g)	f	exact	60	\N	cup	\N
119	13	14	\N	\N	For the chocolate buttercream	13	\N	f	exact	1.25	\N	tsp	\N
120	13	143	\N	\N	For the chocolate buttercream	14	\N	f	exact	5	\N	tsp	\N
121	13	6	\N	\N	For the chocolate buttercream	15	680 g	f	exact	1440	\N	cup	\N
122	13	19	\N	\N	For the chocolate buttercream	16	45-60 mL	f	range	45	60	tbsp	\N
123	14	18	\N	\N	\N	0	unsalted, at room temperature, plus more to grease the pans (2 cups)	f	exact	453	\N	g	\N
124	14	4	\N	\N	\N	1	3 cups	f	exact	600	\N	g	\N
125	14	21	\N	\N	\N	2	large, at room temperature	f	exact	6	\N	\N	\N
126	14	143	\N	\N	\N	3	\N	f	exact	10	\N	tsp	\N
127	14	132	\N	\N	\N	4	fine	f	exact	5	\N	tsp	\N
128	14	52	\N	\N	\N	5	3 cups	f	exact	383	\N	g	\N
129	14	20	\N	\N	\N	6	\N	f	exact	60	\N	cup	\N
130	15	1	\N	\N	\N	0	plain; cake flour OK too (Note 1)	f	exact	480	\N	cup	\N
131	15	7	\N	\N	\N	1	check it's still active (Note 2)	f	exact	12.5	\N	tsp	\N
132	15	14	\N	\N	\N	2	cooking salt	f	exact	1.25	\N	tsp	\N
133	15	21	\N	\N	\N	3	large (50 – 55g / 2 oz each), at room temp (Note 3)	f	exact	4	\N	\N	\N
134	15	4	\N	\N	\N	4	caster / superfine; granulated/regular ok too (Note 2)	f	exact	360	\N	cup	\N
135	15	18	\N	\N	\N	5	unsalted, cut into 1.5cm / 1/2” cubes or so (1/2 cup)	f	exact	115	\N	g	\N
136	15	19	\N	\N	\N	6	full fat (Note 5)	f	exact	240	\N	cup	\N
137	15	143	\N	\N	\N	7	the best you can afford (Note 6)	f	exact	15	\N	tsp	\N
138	15	23	\N	\N	\N	8	or canola oil (Note 7)	f	exact	15	\N	tsp	\N
139	15	18	\N	\N	Vanilla buttercream	9	unsalted, softened (2 sticks)	f	exact	225	\N	g	\N
140	15	6	\N	\N	Vanilla buttercream	10	soft icing sugar, SIFTED (1 lb)	f	exact	500	\N	g	\N
141	15	143	\N	\N	Vanilla buttercream	11	\N	f	exact	15	\N	tsp	\N
142	15	19	\N	\N	Vanilla buttercream	12	to adjust thickness	f	range	30	60	tbsp	\N
143	16	1	\N	\N	\N	0	300 g	f	exact	600	\N	cup	\N
144	16	8	\N	\N	\N	1	\N	f	exact	6.25	\N	tsp	\N
145	16	132	\N	\N	\N	2	fine	f	exact	6.25	\N	tsp	\N
146	16	18	\N	\N	\N	3	at room temperature (2 sticks)	f	exact	226.796185	\N	lb	\N
147	16	143	\N	\N	\N	4	pure	f	exact	5	\N	tsp	\N
148	16	4	\N	\N	\N	5	\N	f	exact	240	\N	cup	\N
149	16	5	\N	\N	\N	6	light, packed	f	exact	240	\N	cup	\N
150	16	21	\N	\N	\N	7	large, at room temperature	f	exact	2	\N	\N	\N
151	16	13	\N	\N	\N	8	semisweet	f	exact	480	\N	cup	\N
152	16	77	\N	\N	\N	9	for sprinkling	f	unspecified	\N	\N	\N	\N
153	17	10	\N	\N	\N	0	natural unsweetened	f	exact	240	\N	cup	\N
154	17	4	\N	\N	\N	1	\N	f	exact	360	\N	cup	\N
155	17	23	\N	\N	\N	2	\N	f	exact	120	\N	cup	\N
156	17	21	\N	\N	\N	3	large	f	exact	4	\N	\N	\N
157	17	143	\N	\N	\N	4	\N	f	exact	10	\N	tsp	\N
158	17	1	\N	\N	\N	5	\N	f	exact	480	\N	cup	\N
159	17	7	\N	\N	\N	6	\N	f	exact	10	\N	tsp	\N
160	17	72	\N	\N	\N	7	\N	t	exact	5	\N	tsp	\N
161	17	14	\N	\N	\N	8	\N	f	exact	2.5	\N	tsp	\N
162	17	6	\N	\N	\N	9	\N	f	exact	240	\N	cup	\N
163	18	1	\N	\N	\N	0	280 g	f	exact	560	\N	cup	\N
164	18	10	\N	\N	\N	1	Dutch-process or unsweetened (70 g)	f	exact	180	\N	cup	\N
165	18	8	\N	\N	\N	2	\N	f	exact	5	\N	tsp	\N
166	18	132	\N	\N	\N	3	plus more for sprinkling	f	exact	2.5	\N	tsp	\N
167	18	18	\N	\N	\N	4	unsalted, at room temperature (1/2 pound, 227 g)	f	exact	240	\N	cup	\N
168	18	4	\N	\N	\N	5	200 g	f	exact	240	\N	cup	\N
169	18	5	\N	\N	\N	6	light, packed (200 g)	f	exact	240	\N	cup	\N
170	18	21	\N	\N	\N	7	large	f	exact	2	\N	\N	\N
171	18	143	\N	\N	\N	8	pure	f	exact	7.5	\N	tsp	\N
172	18	111	\N	\N	\N	9	plus more for finishing	f	exact	180	\N	cup	\N
173	18	13	\N	\N	\N	10	semisweet, plus more for finishing	f	exact	180	\N	cup	\N
174	18	146	\N	\N	\N	11	plus more for finishing	f	exact	180	\N	cup	\N
175	19	1	\N	\N	\N	0	\N	f	exact	240	\N	cup	\N
176	19	5	\N	\N	\N	1	packed	f	exact	180	\N	cup	\N
177	19	18	\N	\N	\N	2	\N	f	exact	120	\N	cup	\N
178	19	143	\N	\N	\N	3	\N	f	exact	5	\N	tsp	\N
179	19	14	\N	\N	\N	4	\N	f	exact	2.5	\N	tsp	\N
180	19	19	\N	\N	\N	5	\N	f	exact	30	\N	tbsp	\N
181	19	111	\N	\N	\N	6	\N	f	exact	120	\N	cup	\N
182	19	13	\N	\N	\N	7	mini	f	exact	120	\N	cup	\N
183	20	18	\N	\N	\N	0	softened to room temperature	f	exact	120	\N	cup	\N
184	20	5	\N	\N	\N	1	\N	f	exact	120	\N	cup	\N
185	20	4	\N	\N	\N	2	white	f	exact	120	\N	cup	\N
186	20	21	\N	\N	\N	3	\N	f	exact	1	\N	\N	\N
187	20	112	\N	\N	\N	4	\N	f	exact	120	\N	cup	\N
188	20	1	\N	\N	\N	5	\N	f	exact	480	\N	cup	\N
189	20	8	\N	\N	\N	6	\N	f	exact	10	\N	tsp	\N
190	20	14	\N	\N	\N	7	\N	f	exact	2.5	\N	tsp	\N
191	20	96	\N	\N	\N	8	\N	f	exact	10	\N	tsp	\N
192	20	93	\N	\N	\N	9	\N	f	exact	5	\N	tsp	\N
193	20	94	\N	\N	\N	10	\N	f	exact	2.5	\N	tsp	\N
194	20	4	\N	\N	\N	11	extra, for coating	f	unspecified	\N	\N	\N	\N
195	21	18	\N	\N	\N	0	unsalted, cut into pieces (2 sticks, 226 g)	f	exact	240	\N	cup	\N
196	21	4	\N	\N	\N	1	brown sugar is better (200 g)	f	exact	240	\N	cup	\N
197	21	145	\N	\N	\N	2	60 ml	f	exact	60	\N	cup	\N
198	21	14	\N	\N	\N	3	\N	f	exact	2.5	\N	tsp	\N
199	21	143	\N	\N	\N	4	\N	f	exact	5	\N	tsp	\N
200	22	145	\N	\N	Dough	0	86F/30C (2/3 cup)	f	exact	165	\N	g	\N
201	22	19	\N	\N	Dough	1	2/3 cup	f	exact	165	\N	g	\N
202	22	9	\N	\N	Dough	2	2 rounded tsp	f	exact	8	\N	g	\N
203	22	4	\N	\N	Dough	3	4 tbsp	f	exact	50	\N	g	\N
204	22	1	\N	\N	Dough	4	11.7% protein (4 1/8 cups)	f	exact	515	\N	g	\N
205	22	14	\N	\N	Dough	5	1 3/4 tsp	f	exact	10	\N	g	\N
206	22	18	\N	\N	Dough	6	softened, cubed (2 7/8 tbsp)	f	exact	40	\N	g	\N
207	22	18	\N	\N	Butter sheet	7	softened, salted, not mushy, 82% butterfat, shaped into an 8"x12" rectangle (16 tbsp)	f	exact	225	\N	g	\N
208	23	1	\N	\N	\N	0	\N	f	exact	240	\N	cup	\N
209	23	7	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
210	23	93	\N	\N	\N	2	\N	f	exact	2.5	\N	tsp	\N
211	23	14	\N	\N	\N	3	\N	f	exact	1.25	\N	tsp	\N
212	23	44	\N	\N	\N	4	ripe, mashed (about 1 1/2 large)	f	exact	180	\N	cup	\N
213	23	21	\N	\N	\N	5	large	f	exact	1	\N	\N	\N
214	23	19	\N	\N	\N	6	\N	f	exact	180	\N	cup	\N
215	23	44	\N	\N	\N	7	sliced, for serving	f	unspecified	\N	\N	\N	\N
216	23	107	\N	\N	\N	8	for serving	f	unspecified	\N	\N	\N	\N
217	24	19	\N	\N	\N	0	\N	f	exact	180	\N	cup	\N
218	24	147	\N	\N	\N	1	\N	f	exact	30	\N	tbsp	\N
219	24	1	\N	\N	\N	2	\N	f	exact	240	\N	cup	\N
220	24	4	\N	\N	\N	3	\N	f	exact	30	\N	tbsp	\N
221	24	7	\N	\N	\N	4	\N	f	exact	5	\N	tsp	\N
222	24	8	\N	\N	\N	5	\N	f	exact	2.5	\N	tsp	\N
223	24	14	\N	\N	\N	6	\N	f	exact	2.5	\N	tsp	\N
224	24	21	\N	\N	\N	7	\N	f	exact	1	\N	\N	\N
225	24	18	\N	\N	\N	8	melted	f	exact	30	\N	tbsp	\N
226	24	48	\N	\N	\N	9	fresh, or more	f	exact	240	\N	cup	\N
227	24	18	\N	\N	\N	10	more, for the pan	f	unspecified	\N	\N	\N	\N
228	25	21	\N	\N	\N	0	\N	f	unspecified	\N	\N	\N	\N
229	27	26	\N	\N	\N	0	\N	f	exact	480	\N	cup	\N
230	27	61	\N	\N	\N	1	few tbsp	f	unspecified	\N	\N	\N	\N
231	27	105	\N	\N	\N	2	\N	f	exact	1	\N	\N	\N
232	27	53	\N	\N	\N	3	\N	f	exact	2	\N	can	\N
233	27	27	\N	\N	\N	4	yellow	f	exact	1	\N	\N	\N
234	27	125	\N	\N	\N	5	\N	f	exact	2	\N	\N	\N
235	27	135	\N	\N	\N	6	\N	f	exact	1	\N	bag	\N
236	27	47	\N	\N	\N	7	\N	f	exact	2	\N	can	\N
237	28	131	\N	\N	\N	0	\N	f	unspecified	\N	\N	\N	\N
238	28	117	\N	\N	\N	1	\N	f	unspecified	\N	\N	\N	\N
239	28	86	\N	\N	\N	2	\N	f	unspecified	\N	\N	\N	\N
240	28	71	\N	\N	\N	3	of choice	f	unspecified	\N	\N	\N	\N
241	28	4	\N	\N	\N	4	\N	f	exact	2.5	\N	tsp	\N
242	28	136	\N	\N	\N	5	\N	f	unspecified	\N	\N	\N	\N
243	28	14	\N	\N	\N	6	\N	f	to_taste	\N	\N	\N	\N
244	28	37	\N	\N	\N	7	\N	f	to_taste	\N	\N	\N	\N
245	28	22	\N	\N	\N	8	\N	f	unspecified	\N	\N	\N	\N
246	28	139	\N	\N	\N	9	for serving	f	unspecified	\N	\N	\N	\N
247	28	42	\N	\N	\N	10	for serving	t	unspecified	\N	\N	\N	\N
248	29	122	\N	\N	\N	0	divided	f	exact	30	\N	tbsp	\N
249	29	51	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
250	29	41	\N	\N	\N	2	sliced into rounds	f	exact	283.49523125	\N	oz	\N
251	29	58	\N	\N	\N	3	boneless, skinless, cut into 1 inch pieces	f	exact	453.59237	\N	lb	\N
252	29	27	\N	\N	\N	4	diced	f	exact	1	\N	\N	\N
253	29	89	\N	\N	\N	5	small, diced	f	exact	1	\N	\N	\N
254	29	54	\N	\N	\N	6	diced	f	exact	2	\N	stalk	\N
255	29	28	\N	\N	\N	7	minced	f	exact	3	\N	clove	\N
256	29	67	\N	\N	\N	8	Italian, 16 ounce	f	exact	1	\N	can	\N
257	29	126	\N	\N	\N	9	\N	f	exact	2.5	\N	tsp	\N
258	29	37	\N	\N	\N	10	\N	f	exact	2.5	\N	tsp	\N
259	29	14	\N	\N	\N	11	\N	f	exact	5	\N	tsp	\N
260	29	99	\N	\N	\N	12	\N	f	exact	2.5	\N	tsp	\N
261	29	150	\N	\N	\N	13	\N	f	exact	10	\N	tsp	\N
262	29	75	\N	\N	\N	14	\N	f	exact	5	\N	tsp	\N
263	29	26	\N	\N	\N	15	uncooked	f	exact	300	\N	cup	\N
264	29	59	\N	\N	\N	16	\N	f	exact	600	\N	cup	\N
265	31	142	\N	\N	\N	0	soft, 1 pack	f	exact	20	\N	\N	\N
266	31	73	\N	\N	\N	1	\N	f	exact	1	\N	bag	\N
267	31	105	\N	\N	\N	2	\N	f	exact	1	\N	\N	\N
268	31	129	\N	\N	\N	3	\N	f	exact	3	\N	\N	\N
269	31	27	\N	\N	\N	4	white	f	exact	1	\N	\N	\N
270	31	125	\N	\N	\N	5	\N	f	exact	1	\N	\N	\N
271	31	135	\N	\N	\N	6	\N	f	exact	1	\N	bag	\N
272	31	128	\N	\N	\N	7	\N	f	exact	1	\N	can	\N
281	33	129	\N	\N	\N	0	chopped	f	exact	4	\N	\N	\N
282	33	27	\N	\N	\N	1	large, chopped	f	exact	1	\N	\N	\N
283	33	28	\N	\N	\N	2	\N	f	exact	4	\N	clove	\N
284	33	79	\N	\N	\N	3	1.5 inch	f	exact	1	\N	piece	\N
285	33	90	\N	\N	\N	4	for heat	t	exact	3	\N	\N	\N
286	33	83	\N	\N	\N	5	remember to add at the end instead of cooking the whole time to preserve flavor	f	exact	10	\N	tsp	\N
287	33	95	\N	\N	\N	6	\N	f	exact	5	\N	tsp	\N
288	33	119	\N	\N	\N	7	\N	f	exact	5	\N	tsp	\N
289	33	101	\N	\N	\N	8	or mild chili powder. I could not find this, so I added a little chili powder, and a little cayenne, and a touch more paprika	f	exact	5	\N	tsp	\N
290	33	14	\N	\N	\N	9	add more if needed	f	exact	5	\N	tsp	\N
291	33	18	\N	\N	\N	10	or oil	f	exact	30	\N	tbsp	\N
292	33	145	\N	\N	\N	11	\N	f	exact	120	\N	cup	\N
293	33	18	\N	\N	For finishing	12	\N	f	exact	30	\N	tbsp	\N
294	33	20	\N	\N	For finishing	13	or sub with coconut cream for dairy-free	f	exact	120	\N	cup	\N
295	35	57	\N	\N	\N	0	2 pints	f	exact	960	\N	cup	\N
296	35	134	\N	\N	\N	1	\N	f	exact	1	\N	\N	\N
297	35	28	\N	\N	\N	2	\N	f	exact	3	\N	clove	\N
298	35	22	\N	\N	\N	3	\N	f	exact	120	\N	cup	\N
299	35	126	\N	\N	\N	4	\N	f	pinch	\N	\N	\N	\N
300	35	74	\N	\N	\N	5	block	f	exact	226.796185	\N	oz	\N
301	35	82	\N	\N	\N	6	\N	f	exact	3	\N	sprig	\N
302	35	120	\N	\N	\N	7	\N	f	exact	453.59237	\N	lb	\N
303	35	29	\N	\N	\N	8	zest only	f	exact	1	\N	\N	\N
304	35	78	\N	\N	\N	9	small pack	f	exact	1	\N	package	\N
305	36	27	\N	\N	\N	0	large, thinly sliced	f	exact	2	\N	\N	\N
306	36	28	\N	\N	\N	1	whole	f	exact	1	\N	head	\N
307	36	60	\N	\N	\N	2	\N	f	unspecified	\N	\N	\N	\N
308	36	20	\N	\N	\N	3	or coconut milk	f	exact	360	\N	cup	\N
309	36	25	\N	\N	\N	4	\N	t	exact	15	\N	tbsp	\N
310	36	15	\N	\N	\N	5	\N	f	unspecified	\N	\N	\N	\N
311	36	29	\N	\N	\N	6	juice only	f	exact	0.5	\N	\N	\N
312	36	119	\N	\N	\N	7	\N	f	unspecified	\N	\N	\N	\N
313	36	86	\N	\N	\N	8	\N	f	unspecified	\N	\N	\N	\N
314	36	14	\N	\N	\N	9	\N	f	to_taste	\N	\N	\N	\N
315	36	37	\N	\N	\N	10	\N	f	to_taste	\N	\N	\N	\N
316	36	100	\N	\N	\N	11	\N	f	unspecified	\N	\N	\N	\N
317	36	22	\N	\N	\N	12	\N	f	exact	60	\N	tbsp	\N
318	36	120	\N	\N	\N	13	\N	f	unspecified	\N	\N	\N	\N
319	37	32	\N	\N	\N	0	Yukon Gold, roughly the same size	f	exact	1020.5828325	\N	lb	\N
320	37	1	\N	\N	\N	1	or ‘00’ flour, divided, plus more as needed	f	range	399.9999999999999	480	cup	\N
321	37	14	\N	\N	\N	2	plus more for boiling	f	exact	10	\N	tsp	\N
322	38	2	\N	\N	\N	0	or all purpose, plus more for dusting (630 g; about 4 1/2 cups)	f	exact	637.8642703125	\N	oz	\N
323	38	4	\N	\N	\N	1	15 g; about 1 1/2 tablespoons	f	exact	14.1747615625	\N	oz	\N
324	38	14	\N	\N	\N	2	10 g; about 1 tablespoon	f	exact	9.92233309375	\N	oz	\N
325	38	9	\N	\N	\N	3	such as SAF (10 g; about 2 teaspoons)	f	exact	9.92233309375	\N	oz	\N
326	38	22	\N	\N	\N	4	extra virgin (32 g; about 3 tablespoons)	f	exact	31.893213515625	\N	oz	\N
327	38	145	\N	\N	\N	5	lukewarm (420 g; about 1 3/4 cups)	f	exact	425.242846875	\N	oz	\N
328	39	23	\N	\N	\N	0	\N	f	exact	15	\N	tbsp	\N
329	39	18	\N	\N	\N	1	\N	f	exact	45	\N	tbsp	\N
330	39	18	\N	\N	\N	2	for tossing the pasta	f	exact	15	\N	tbsp	\N
331	39	27	\N	\N	\N	3	chopped	f	exact	120	\N	cup	\N
332	39	54	\N	\N	\N	4	chopped	f	exact	160	\N	cup	\N
333	39	30	\N	\N	\N	5	chopped	f	exact	160	\N	cup	\N
334	39	92	\N	\N	\N	6	chuck (or you can use 1 part pork to 2 parts beef)	f	exact	340.1942775	\N	lb	\N
335	39	14	\N	\N	\N	7	\N	f	to_taste	\N	\N	\N	\N
336	39	37	\N	\N	\N	8	ground fresh from the mill	f	to_taste	\N	\N	\N	\N
337	39	19	\N	\N	\N	9	\N	f	exact	240	\N	cup	\N
338	39	115	\N	\N	\N	10	whole, a tiny grating (about 1/8 teaspoon)	f	unspecified	\N	\N	\N	\N
339	39	39	\N	\N	\N	11	dry	f	exact	240	\N	cup	\N
340	39	53	\N	\N	\N	12	imported Italian plum, cut up, with their juice	f	exact	360	\N	cup	\N
341	39	120	\N	\N	\N	13	\N	f	range	566.9904625	680.388555	lb	\N
342	39	15	\N	\N	\N	14	freshly grated, at the table	f	unspecified	\N	\N	\N	\N
343	40	22	\N	\N	\N	0	\N	f	exact	15	\N	tbsp	\N
344	40	27	\N	\N	\N	1	yellow, chopped (1 medium)	f	exact	360	\N	cup	\N
345	40	54	\N	\N	\N	2	chopped (about 3 ribs)	f	exact	300	\N	cup	\N
346	40	28	\N	\N	\N	3	minced (1 clove)	f	exact	5	\N	tsp	\N
347	40	59	\N	\N	\N	4	unsalted	f	exact	960	\N	cup	\N
348	40	145	\N	\N	\N	5	\N	f	exact	960	\N	cup	\N
349	40	137	\N	\N	\N	6	dried, picked over and rinsed, 16 oz	f	exact	1	\N	bag	\N
350	40	45	\N	\N	\N	7	\N	f	exact	2	\N	\N	\N
351	40	82	\N	\N	\N	8	chopped, or 1/2 tsp dried	f	exact	7.5	\N	tsp	\N
352	40	14	\N	\N	\N	9	\N	f	to_taste	\N	\N	\N	\N
353	40	37	\N	\N	\N	10	freshly ground	f	to_taste	\N	\N	\N	\N
354	40	98	\N	\N	\N	11	meaty, or ham shanks	f	exact	680.388555	\N	lb	\N
355	40	30	\N	\N	\N	12	chopped	f	exact	240	\N	cup	\N
356	40	35	\N	\N	\N	13	for garnish	t	unspecified	\N	\N	\N	\N
357	42	84	\N	\N	\N	0	\N	f	exact	1	\N	can	\N
358	42	29	\N	\N	\N	1	juice of most of it	f	exact	1	\N	\N	\N
359	42	141	\N	\N	\N	2	\N	f	range	45	60	tbsp	\N
360	42	95	\N	\N	\N	3	\N	f	range	1.25	2.5	tsp	\N
361	42	14	\N	\N	\N	4	\N	f	to_taste	\N	\N	\N	\N
362	42	119	\N	\N	\N	5	for topping	f	unspecified	\N	\N	\N	\N
363	42	22	\N	\N	\N	6	\N	f	to_taste	\N	\N	\N	\N
364	42	145	\N	\N	\N	7	ice cubes or ice cold water	f	unspecified	\N	\N	\N	\N
365	43	21	\N	\N	\N	0	large	f	exact	1	\N	\N	\N
366	43	69	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
367	43	127	\N	\N	\N	2	or white wine vinegar	f	exact	15	\N	tbsp	\N
368	43	132	\N	\N	\N	3	fine, or more to taste	f	exact	1.25	\N	tsp	\N
369	43	130	\N	\N	\N	4	or vegetable oil	f	exact	240	\N	cup	\N
370	43	103	\N	\N	\N	5	fresh	t	exact	5	\N	tsp	\N
371	45	121	\N	\N	\N	0	\N	f	exact	45	\N	tbsp	\N
372	45	25	\N	\N	\N	1	\N	f	exact	15	\N	tbsp	\N
373	45	106	\N	\N	\N	2	or rice vinegar	f	exact	15	\N	tbsp	\N
374	45	24	\N	\N	\N	3	or brown sugar	f	exact	15	\N	tbsp	\N
375	45	133	\N	\N	\N	4	\N	t	exact	5	\N	tsp	\N
376	45	28	\N	\N	\N	5	small, minced	f	exact	1	\N	clove	\N
377	45	138	\N	\N	\N	6	or chili crisp	t	range	5	10	tsp	\N
378	45	145	\N	\N	\N	7	warm, to thin	f	range	30	60	tbsp	\N
379	46	123	\N	\N	\N	0	toasted	f	exact	120	\N	cup	\N
380	46	103	\N	\N	\N	1	fresh	f	exact	30	\N	tbsp	\N
381	46	28	\N	\N	\N	2	small	f	exact	1	\N	clove	\N
382	46	132	\N	\N	\N	3	\N	f	exact	1.25	\N	tsp	\N
383	46	37	\N	\N	\N	4	freshly ground	f	to_taste	\N	\N	\N	\N
384	46	78	\N	\N	\N	5	leaves	f	exact	480	\N	cup	\N
385	46	22	\N	\N	\N	6	extra-virgin, plus more for a smoother pesto	f	exact	60	\N	cup	\N
386	46	15	\N	\N	\N	7	freshly grated	t	exact	60	\N	cup	\N
387	47	97	\N	\N	\N	0	coarsely chopped	f	range	5	6	\N	\N
388	47	124	\N	\N	\N	1	chopped	f	exact	480	\N	cup	\N
389	47	63	\N	\N	\N	2	leaves, rinsed	f	exact	1	\N	handful	\N
390	47	105	\N	\N	\N	3	juice only	f	exact	1	\N	\N	\N
391	47	147	\N	\N	\N	4	\N	f	exact	240	\N	cup	\N
392	47	14	\N	\N	\N	5	\N	f	exact	2.5	\N	tsp	\N
393	48	149	\N	\N	\N	0	28-ounce, preferably imported D.O.P. San Marzano	f	exact	4	\N	can	\N
394	48	22	\N	\N	\N	1	extra-virgin, plus more for finishing	f	exact	60	\N	cup	\N
395	48	18	\N	\N	\N	2	\N	f	exact	60	\N	tbsp	\N
396	48	28	\N	\N	\N	3	minced (about 3 tablespoons)	f	exact	8	\N	clove	\N
397	48	126	\N	\N	\N	4	\N	f	exact	5	\N	tsp	\N
398	48	36	\N	\N	\N	5	\N	f	exact	15	\N	tbsp	\N
399	48	30	\N	\N	\N	6	medium, cut into large chunks	f	exact	1	\N	\N	\N
400	48	27	\N	\N	\N	7	medium, split in half	f	exact	1	\N	\N	\N
401	48	78	\N	\N	\N	8	large stem	f	exact	1	\N	sprig	\N
402	48	14	\N	\N	\N	9	\N	f	to_taste	\N	\N	\N	\N
403	48	37	\N	\N	\N	10	freshly ground	f	to_taste	\N	\N	\N	\N
404	48	76	\N	\N	\N	11	such as Red Boat	t	exact	15	\N	tbsp	\N
405	48	35	\N	\N	\N	12	minced, or basil leaves, or a mix of the two	f	exact	120	\N	cup	\N
406	49	50	\N	\N	\N	0	shredded (one small head)	f	exact	1440	\N	cup	\N
407	49	30	\N	\N	\N	1	shredded	f	exact	240	\N	cup	\N
408	49	110	\N	\N	\N	2	\N	f	exact	240	\N	cup	\N
409	49	148	\N	\N	\N	3	\N	f	exact	60	\N	cup	\N
410	49	55	\N	\N	\N	4	\N	f	exact	5	\N	tsp	\N
411	49	4	\N	\N	\N	5	\N	f	exact	30	\N	tbsp	\N
412	49	14	\N	\N	\N	6	\N	f	to_taste	\N	\N	\N	\N
413	49	37	\N	\N	\N	7	\N	f	to_taste	\N	\N	\N	\N
414	50	1	\N	\N	\N	0	\N	f	exact	240	\N	cup	\N
415	50	151	\N	\N	\N	1	\N	f	exact	240	\N	cup	\N
416	50	4	\N	\N	\N	2	\N	f	exact	80	\N	cup	\N
417	50	14	\N	\N	\N	3	\N	f	exact	5	\N	tsp	\N
418	50	7	\N	\N	\N	4	\N	f	exact	17.5	\N	tsp	\N
419	50	18	\N	\N	\N	5	or natural oil	f	exact	80	\N	cup	\N
420	50	21	\N	\N	\N	6	large	f	exact	1	\N	\N	\N
421	50	19	\N	\N	\N	7	\N	f	exact	240	\N	cup	\N
422	51	66	\N	\N	\N	0	fresh, washed and dried	f	exact	453.59237	\N	lb	\N
423	51	4	\N	\N	\N	1	less than og recipe	f	exact	120	\N	cup	\N
424	51	145	\N	\N	\N	2	\N	f	exact	80	\N	cup	\N
425	51	64	\N	\N	\N	3	\N	f	exact	1	\N	stick	\N
426	51	91	\N	\N	\N	4	\N	f	exact	2.5	\N	tsp	\N
427	51	115	\N	\N	\N	5	ground	f	exact	1.25	\N	tsp	\N
428	51	118	\N	\N	\N	6	zested and juiced	f	exact	1	\N	\N	\N
429	52	21	\N	\N	\N	0	large	f	exact	6	\N	\N	\N
430	52	110	\N	\N	\N	1	\N	f	exact	45	\N	tbsp	\N
431	52	69	\N	\N	\N	2	\N	f	exact	5	\N	tsp	\N
432	52	147	\N	\N	\N	3	\N	f	exact	5	\N	tsp	\N
433	52	14	\N	\N	\N	4	\N	f	to_taste	\N	\N	\N	\N
434	52	37	\N	\N	\N	5	\N	f	to_taste	\N	\N	\N	\N
435	52	119	\N	\N	\N	6	for garnish	f	unspecified	\N	\N	\N	\N
436	53	1	\N	\N	\N	0	divided, or as needed	f	exact	480	\N	cup	\N
437	53	4	\N	\N	\N	1	white	f	exact	30	\N	tbsp	\N
438	53	9	\N	\N	\N	2	Fleischmann's RapidRise, .25 ounce (2-3 tsp)	f	exact	1	\N	packet	\N
439	53	14	\N	\N	\N	3	\N	f	exact	2.5	\N	tsp	\N
440	53	19	\N	\N	\N	4	\N	f	exact	120	\N	cup	\N
441	53	145	\N	\N	\N	5	\N	f	exact	60	\N	cup	\N
442	53	18	\N	\N	\N	6	plus more for brushing	f	exact	30	\N	tbsp	\N
443	53	62	\N	\N	\N	7	\N	t	exact	120	\N	cup	\N
444	53	85	\N	\N	\N	8	\N	t	unspecified	\N	\N	\N	\N
445	53	21	\N	\N	\N	9	for egg wash (egg + little water)	f	unspecified	\N	\N	\N	\N
446	54	18	\N	\N	\N	0	unsalted (1 1/2 sticks)	f	exact	180	\N	tbsp	\N
447	54	28	\N	\N	\N	1	cloves separated and peeled (see note)	f	exact	1	\N	head	\N
448	54	15	\N	\N	\N	2	Italian, freshly grated	f	exact	240	\N	cup	\N
449	54	35	\N	\N	\N	3	minced	f	exact	30	\N	tbsp	\N
450	54	104	\N	\N	\N	4	grated	f	exact	10	\N	tsp	\N
451	54	126	\N	\N	\N	5	crushed	f	exact	1.25	\N	tsp	\N
452	54	14	\N	\N	\N	6	\N	f	exact	7.5	\N	tsp	\N
453	54	37	\N	\N	\N	7	freshly ground	f	exact	2.5	\N	tsp	\N
454	54	43	\N	\N	\N	8	crusty French, 20 to 24 inches long	f	exact	1	\N	\N	\N
455	54	77	\N	\N	\N	9	fleur de sel or sea salt	f	unspecified	\N	\N	\N	\N
456	55	104	\N	\N	\N	0	finely grated	f	exact	2.5	\N	tsp	\N
457	55	103	\N	\N	\N	1	fresh	f	exact	30	\N	tbsp	\N
458	55	134	\N	\N	\N	2	minced	f	exact	30	\N	tbsp	\N
459	55	69	\N	\N	\N	3	\N	f	exact	6.25	\N	tsp	\N
460	55	148	\N	\N	\N	4	\N	f	exact	6.25	\N	tsp	\N
461	55	28	\N	\N	\N	5	small, minced	f	exact	1	\N	clove	\N
462	55	22	\N	\N	\N	6	extra-virgin	f	exact	80	\N	cup	\N
463	55	14	\N	\N	\N	7	\N	f	to_taste	\N	\N	\N	\N
464	55	37	\N	\N	\N	8	freshly ground	f	to_taste	\N	\N	\N	\N
465	56	9	\N	\N	\N	0	or rapid rise (Note 1)	f	exact	5	\N	tsp	\N
466	56	145	\N	\N	\N	1	warm tap water (~40°C/105°F)	f	exact	120	\N	cup	\N
467	56	4	\N	\N	\N	2	white	f	exact	15	\N	tbsp	\N
468	56	19	\N	\N	\N	3	full fat (low fat ok too)	f	exact	30	\N	tbsp	\N
469	56	21	\N	\N	\N	4	whisked, at room temp (around 1/2 an egg, Note 2)	f	exact	22.5	\N	tbsp	\N
470	56	14	\N	\N	\N	5	cooking / kosher	f	exact	2.5	\N	tsp	\N
471	56	2	\N	\N	\N	6	or all-purpose/plain (Note 3)	f	exact	420	\N	cup	\N
472	56	87	\N	\N	\N	7	or unsalted butter, melted (2 tbsp, Note 4)	f	exact	30	\N	g	\N
473	56	87	\N	\N	Finish with	8	or butter, melted (2 tbsp, Note 4)	f	exact	30	\N	g	\N
474	56	28	\N	\N	Finish with	9	small, for Garlic Butter option (Note 5)	f	exact	1	\N	clove	\N
475	56	113	\N	\N	Finish with	10	\N	f	unspecified	\N	\N	\N	\N
476	56	63	\N	\N	Finish with	11	coriander, finely chopped	f	unspecified	\N	\N	\N	\N
477	58	140	\N	\N	\N	0	\N	f	unspecified	\N	\N	\N	\N
478	58	18	\N	\N	\N	1	\N	f	exact	30	\N	tbsp	\N
479	58	5	\N	\N	\N	2	\N	f	exact	160	\N	cup	\N
480	58	93	\N	\N	\N	3	\N	f	unspecified	\N	\N	\N	\N
481	58	94	\N	\N	\N	4	\N	f	unspecified	\N	\N	\N	\N
482	58	115	\N	\N	\N	5	\N	f	unspecified	\N	\N	\N	\N
483	58	143	\N	\N	\N	6	\N	f	unspecified	\N	\N	\N	\N
484	58	103	\N	\N	\N	7	\N	f	unspecified	\N	\N	\N	\N
485	58	29	\N	\N	\N	8	sliced, for topping	f	unspecified	\N	\N	\N	\N
486	58	144	\N	\N	\N	9	\N	f	unspecified	\N	\N	\N	\N
487	58	108	\N	\N	\N	10	\N	f	unspecified	\N	\N	\N	\N
488	59	12	\N	\N	\N	0	old-fashioned (use certified gluten-free oats for gluten-free granola)	f	exact	960	\N	cup	\N
489	59	116	\N	\N	\N	1	raw (I used 1 cup pecans and 1/2 cup pepitas)	f	exact	360	\N	cup	\N
490	59	132	\N	\N	\N	2	fine-grain (if you’re using standard table salt, scale back to 3/4 teaspoon)	f	exact	5	\N	tsp	\N
491	59	93	\N	\N	\N	3	\N	f	exact	2.5	\N	tsp	\N
492	59	65	\N	\N	\N	4	melted, or olive oil	f	exact	120	\N	cup	\N
493	59	107	\N	\N	\N	5	or honey	f	exact	120	\N	cup	\N
494	59	143	\N	\N	\N	6	\N	f	exact	5	\N	tsp	\N
495	59	70	\N	\N	\N	7	chopped if large (I used dried cranberries)	f	exact	160	\N	cup	\N
496	59	13	\N	\N	\N	8	or coconut flakes	t	exact	120	\N	cup	\N
497	60	12	\N	\N	\N	0	\N	f	exact	240	\N	cup	\N
498	60	121	\N	\N	\N	1	\N	f	exact	120	\N	cup	\N
499	60	13	\N	\N	\N	2	\N	f	exact	120	\N	cup	\N
500	60	24	\N	\N	\N	3	\N	f	exact	80	\N	cup	\N
501	32	58	\N	\N	\N	0	\N	f	exact	453.59237	\N	lb	\N
502	32	88	\N	\N	\N	1	\N	f	exact	120	\N	cup	\N
503	32	103	\N	\N	\N	2	\N	f	exact	120	\N	cup	\N
504	32	22	\N	\N	\N	3	\N	f	exact	15	\N	tbsp	\N
505	32	28	\N	\N	\N	4	\N	f	exact	4	\N	clove	\N
506	32	36	\N	\N	\N	5	\N	f	exact	10	\N	tsp	\N
507	32	119	\N	\N	\N	6	\N	f	exact	10	\N	tsp	\N
508	32	14	\N	\N	\N	7	\N	f	to_taste	\N	\N	\N	\N
509	32	37	\N	\N	\N	8	\N	f	to_taste	\N	\N	\N	\N
\.


--
-- Data for Name: recipe_tags; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recipe_tags (recipe_id, tag_id) FROM stdin;
3	4
3	5
4	7
4	4
4	5
5	7
5	12
6	7
6	2
7	7
7	2
8	7
8	198
8	23
9	7
9	26
10	7
10	5
10	199
11	7
12	12
12	199
13	12
14	12
15	12
16	12
17	12
18	12
19	12
20	12
21	12
22	4
22	201
23	4
23	26
24	4
25	4
25	5
26	78
26	23
27	78
27	82
28	78
29	78
29	88
30	78
30	94
30	93
30	23
31	78
31	82
32	78
32	100
33	78
33	1
33	104
34	78
34	104
34	23
35	78
35	2
36	78
36	2
37	78
37	2
38	78
38	2
39	78
39	1
39	2
40	78
40	94
41	78
41	94
41	23
42	5
42	1
42	198
43	1
43	26
44	1
44	23
45	1
46	1
46	2
46	26
47	1
48	1
48	2
49	154
49	155
50	154
50	7
51	154
51	1
52	154
52	5
53	154
53	7
54	154
54	7
54	2
55	1
56	154
56	7
56	104
56	26
57	154
57	155
57	23
58	154
59	4
59	5
59	26
60	5
\.


--
-- Data for Name: recipes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recipes (id, title, description, notes, source, rating, is_favorite, servings, servings_unit, yield_qty, yield_kind, yield_unit, density_g_per_ml, active_minutes, passive_minutes, created_at, updated_at, created_by) FROM stdin;
23	Banana Pancakes	\N	Makes 8 pancakes.	https://feelgoodfoodie.net/recipe/banana-pancakes/#wprm-recipe-container-61791	\N	\N	3	\N	\N	\N	\N	\N	15	\N	2026-12-14 05:21:53.773248+00	2026-12-14 05:21:53.773248+00	\N
24	Blueberry Pancakes	\N	\N	https://pinchofyum.com/fluffiest-blueberry-pancakes	\N	\N	2	\N	\N	\N	\N	\N	20	\N	2026-12-14 05:21:55.836122+00	2026-12-14 05:21:55.836122+00	\N
25	Boiled Eggs	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	10	2026-12-14 05:21:57.96667+00	2026-12-14 05:21:57.96667+00	\N
3	Blueberry Muffins	\N	My rating: 9/10	https://www.allrecipes.com/recipe/6865/to-die-for-blueberry-muffins/	\N	\N	8	muffins	\N	\N	\N	\N	27	18	2026-12-14 05:21:09.612367+00	2026-12-14 05:21:09.612367+00	\N
4	Banana Bread	\N	\N	https://www.allrecipes.com/recipe/20144/banana-banana-bread/	\N	\N	1	loaf	\N	\N	\N	\N	15	60	2026-12-14 05:21:11.691759+00	2026-12-14 05:21:11.691759+00	\N
5	Cocoa Banana Bread	This version of banana bread is more cake than bread, and I wouldn't be able to get away with saying "There's banana in it, so it's basically breakfast!" because no, this is not breakfast. This is a chocolatey, buttery, almost decadent thing and probably not appropriate for anyone to eat first thing in the morning. While mascarpone will give you the richest, moistest cake with the best flavor, sour cream or yogurt will get the job done; just make sure they are full-fat.	This bread will sink slightly from the weight of the banana on top—don't worry, that's okay. If that gives you anxiety, skip the banana on top.\n\n**Do ahead:** Banana bread can be made 5 days ahead, wrapped tightly, and kept at room temperature.	Cookbook, page 275	\N	\N	1	loaf	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:16.799775+00	2026-12-14 05:21:16.799775+00	\N
6	Focaccia 2	\N	\N	https://alexandracooks.com/2018/03/02/overnight-refrigerator-focaccia-best-focaccia/	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:18.87053+00	2026-12-14 05:21:18.87053+00	\N
7	Focaccia	\N	\N	https://rasamalaysia.com/focaccia-bread/	\N	\N	\N	\N	\N	\N	\N	\N	\N	64	2026-12-14 05:21:20.910822+00	2026-12-14 05:21:20.910822+00	\N
8	Pita	\N	\N	https://youtube.com/shorts/l-2sxWwR15E?si=Z0PBfa0cHZRweyhK	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:22.962156+00	2026-12-14 05:21:22.962156+00	\N
9	Sandwich Bread	\N	\N	https://sallysbakingaddiction.com/sandwich-bread/#tasty-recipes-78612	\N	\N	1	loaf	\N	\N	\N	\N	28	212	2026-12-14 05:21:24.993804+00	2026-12-14 05:21:24.993804+00	\N
10	Soft Pretzels	\N	\N	\N	\N	\N	12	pretzels	\N	\N	\N	\N	40	\N	2026-12-14 05:21:27.050819+00	2026-12-14 05:21:27.050819+00	\N
11	White Sandwich Bread	\N	Adjusted to actual measurements I used for overnight load	\N	\N	\N	1	loaf	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:29.115408+00	2026-12-14 05:21:29.115408+00	\N
12	Black Forest Cake	\N	[Better cake]((private link removed))	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:31.18324+00	2026-12-14 05:21:31.18324+00	\N
13	Chocolate Cake	\N	[Video](https://www.youtube.com/watch?v=vI5w-fK25w4)	https://preppykitchen.com/ultimate-chocolate-cake/#recipe	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:33.249667+00	2026-12-14 05:21:33.249667+00	\N
14	Pound Cake	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:35.317827+00	2026-12-14 05:21:35.317827+00	\N
15	Vanilla Cake	\N	Serves 10-12. Total time includes cooling.\n\nThe numbered notes mentioned are in the source.	https://www.recipetineats.com/my-very-best-vanilla-cake/#wprm-recipe-container-49807	\N	\N	10	\N	\N	\N	\N	\N	135	45	2026-12-14 05:21:37.355525+00	2026-12-14 05:21:37.355525+00	\N
16	Chocolate Chip Cookies	\N	Total time is without freezing (+ freeze time if wanted).\n\nTap hard on counter out of oven for the perfect consistency, last time 11 minutes was perfect for small-ish cookies. Did 4-3-4 on pan, 3.5 batches, for like 38 cookies	https://myrecipereviews.com/2017/05/05/chocolate-chip-cookies-back-day-bakery/#mv-creation-187-jtr	\N	\N	38	cookies	\N	\N	\N	\N	28	12	2026-12-14 05:21:39.411681+00	2026-12-14 05:21:39.411681+00	\N
17	Chocolate Crinkle Cookies	\N	Takes 4+ hours, mostly chilling.	https://www.simplyrecipes.com/recipes/chocolate_crinkles/	\N	\N	35	cookies	\N	\N	\N	\N	\N	240	2026-12-14 05:21:41.481583+00	2026-12-14 05:21:41.481583+00	\N
18	Chocolate Triple Chip Cookies	\N	Makes 33+ cookies.\n\nAdding peanuts or peanut butter chips are good too!	https://www.hachettebookgroup.com/cookbooks/triple-chip-chocolate-cookies/?lens=grand-central-publishing	\N	\N	33	cookies	\N	\N	\N	\N	50	10	2026-12-14 05:21:43.532605+00	2026-12-14 05:21:43.532605+00	\N
19	Edible Cookie Dough	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:45.597956+00	2026-12-14 05:21:45.597956+00	\N
20	Ginger Molasses Cookies	\N	Makes 16 large or 24 small cookies.	https://choosingchia.com/ginger-molasses-cookies/	\N	\N	24	cookies	\N	\N	\N	\N	25	40	2026-12-14 05:21:47.647811+00	2026-12-14 05:21:47.647811+00	\N
21	Toffee (for cookies)	\N	COOK TO 290 for perfect soft caramel for cookies\n\nMake ¼ batch for cookies	https://sugarspunrun.com/toffee-recipe/#recipe	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:49.684411+00	2026-12-14 05:21:49.684411+00	\N
22	Croissants	\N	\N	\N	\N	\N	8	croissants	\N	\N	\N	\N	\N	\N	2026-12-14 05:21:51.727326+00	2026-12-14 05:21:51.727326+00	\N
26	BBQ Veggie Bowl	\N	\N	https://www.youtube.com/watch?v=mojEI_4_hpg	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:00.008661+00	2026-12-14 05:22:00.008661+00	\N
27	Beans & Rice	\N	\N	By me	\N	\N	\N	\N	\N	\N	\N	\N	20	\N	2026-12-14 05:22:02.056956+00	2026-12-14 05:22:02.056956+00	\N
28	Crispy Salmon Bites	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:04.120304+00	2026-12-14 05:22:04.120304+00	\N
29	Jambalaya	\N	\N	https://www.allrecipes.com/recipe/31848/jambalaya/	\N	\N	6	\N	\N	\N	\N	\N	35	30	2026-12-14 05:22:06.159841+00	2026-12-14 05:22:06.159841+00	\N
30	Miso Ramen	\N	\N	https://www.youtube.com/watch?v=2LPOfkyqYxw	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:08.205065+00	2026-12-14 05:22:08.205065+00	\N
31	Simple Tacos	\N	\N	By me	\N	\N	\N	\N	\N	\N	\N	\N	20	\N	2026-12-14 05:22:10.244546+00	2026-12-14 05:22:10.244546+00	\N
51	Cranberry Sauce	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	12	5	2026-12-14 05:22:51.357275+00	2026-12-14 05:22:51.357275+00	\N
33	Butter Chicken Sauce	\N	I made this with garbanzo beans. I made 2 cups dried, then mixed them in with the sauce once cooked. This was about the perfect amount.	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:14.346346+00	2026-12-14 05:22:14.346346+00	\N
34	Masala Egg Curry	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:16.404013+00	2026-12-14 05:22:16.404013+00	\N
35	Baked Feta Tomato Pasta	\N	\N	https://www.delish.com/cooking/recipe-ideas/a35421563/baked-feta-pasta-tiktok/	\N	\N	4	\N	\N	\N	\N	\N	15	40	2026-12-14 05:22:18.454485+00	2026-12-14 05:22:18.454485+00	\N
36	Caramelized Onion Pasta	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:20.493686+00	2026-12-14 05:22:20.493686+00	\N
37	Gnocchi	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:22.55593+00	2026-12-14 05:22:22.55593+00	\N
38	Pizza Dough	\N	Make 1.3-1.5 batches for family pizza night (6 pizzas)\n\nMake 0.75 for large deep dish + a little extra	https://www.seriouseats.com/basic-new-york-style-pizza-dough	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:24.607352+00	2026-12-14 05:22:24.607352+00	\N
39	Ragu	\N	2+ hours (more is better). Makes 2 heaping cups, for about 6 servings and 1½ pounds pasta.	https://cooking.nytimes.com/recipes/1017729-sausage-ragu	\N	\N	6	\N	480	volume	cup	\N	\N	120	2026-12-14 05:22:26.670158+00	2026-12-14 05:22:26.670158+00	\N
40	Split Pea Soup	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:28.737259+00	2026-12-14 05:22:28.737259+00	\N
41	Tomato Soup	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:30.794335+00	2026-12-14 05:22:30.794335+00	\N
42	Hummus	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:32.833296+00	2026-12-14 05:22:32.833296+00	\N
43	Mayonnaise	\N	\N	https://www.inspiredtaste.net/25943/homemade-mayonnaise-recipe/	\N	\N	\N	\N	240	volume	cup	\N	10	\N	2026-12-14 05:22:34.889631+00	2026-12-14 05:22:34.889631+00	\N
44	Mustard	\N	\N	https://www.allrecipes.com/recipe/240790/chef-johns-dijon-mustard/	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:36.947571+00	2026-12-14 05:22:36.947571+00	\N
45	Peanut Sauce	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:38.996749+00	2026-12-14 05:22:38.996749+00	\N
46	Pesto	\N	\N	https://www.loveandlemons.com/pesto-recipe/	\N	\N	\N	\N	240	volume	cup	\N	10	\N	2026-12-14 05:22:41.043075+00	2026-12-14 05:22:41.043075+00	\N
47	Pineapple Habanero Hot Sauce	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:43.087398+00	2026-12-14 05:22:43.087398+00	\N
48	Red Sauce	\N	Makes 6-8 servings.	\N	\N	\N	6	\N	\N	\N	\N	\N	90	300	2026-12-14 05:22:45.151748+00	2026-12-14 05:22:45.151748+00	\N
49	Cole Slaw	\N	\N	\N	\N	\N	12	\N	\N	\N	\N	\N	20	\N	2026-12-14 05:22:47.224111+00	2026-12-14 05:22:47.224111+00	\N
32	Souvlaki Chicken	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:12.303983+00	2026-12-14 05:29:35.706797+00	\N
50	Cornbread	Fill your kitchen with the aroma of homemade cornbread! My family has been making this easy cornbread recipe for decades. The crisp golden crust and moist, fluffy center really can't be beat.	By Melissa Griffiths - Bless this Mess. Serves 8-10.\n\nYou can make it it in a 9-inch round cake pan, square baking dish, or 9-inch cast iron skillet. Bonus! You can also make these into muffins or double the recipe and toss it in a 9x13-inch baking pan. You'll just need to adjust the baking time if you are making muffins or doubling the batch. Muffins take around 15 minutes to bake and a doubled recipe takes 35-40 minutes to bake.\n\nUse yellow cornmeal in this recipe. White works fine, but it just doesn't look the same. Golden yellow cornbread is a must. Also, don't try to sub any of the cornmeals used for making tamales - they are a different grind and the texture doesn't come out the same.\n\nTo make this recipe gluten free simple sub the all-purpose flour for a gluten free 1:1 baking flour.	https://www.blessthismessplease.com/the-best-cornbread-recipe/	\N	\N	8	\N	\N	\N	\N	\N	5	20	2026-12-14 05:22:49.278954+00	2026-12-14 05:22:49.278954+00	\N
52	Deviled Eggs	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:22:53.416374+00	2026-12-14 05:22:53.416374+00	\N
53	Dinner Rolls	\N	Takes about 1.5-2 hours.	\N	\N	\N	12	rolls	\N	\N	\N	\N	30	60	2026-12-14 05:22:55.475798+00	2026-12-14 05:22:55.475798+00	\N
55	Lemon Vinaigrette	\N	\N	https://www.foodandwine.com/recipes/lemon-shallot-vinaigrette	\N	\N	\N	\N	320	volume	cup	\N	5	\N	2026-12-14 05:23:02.155492+00	2026-12-14 05:23:02.155492+00	\N
56	Naan	\N	The numbered notes mentioned are in the source.	https://www.recipetineats.com/naan-recipe/#recipe	\N	\N	6	naan	\N	\N	\N	\N	35	85	2026-12-14 05:23:04.213504+00	2026-12-14 05:23:04.213504+00	\N
57	Pasta Salad	\N	\N	https://www.youtube.com/watch?v=0lQD-SnN57Y	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:23:06.271368+00	2026-12-14 05:23:06.271368+00	\N
58	Sweet Potato with Marshmallows	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:23:08.310148+00	2026-12-14 05:23:08.310148+00	\N
59	Granola	\N	\N	https://cookieandkate.com/healthy-granola-recipe/	\N	\N	\N	\N	1920	volume	cup	\N	9	21	2026-12-14 05:23:10.369761+00	2026-12-14 05:23:10.369761+00	\N
60	Oat Bites	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:23:12.420953+00	2026-12-14 05:23:12.420953+00	\N
54	Garlic Bread	Garlic bread from the 1960s was usually soft, doughy Italian bread dripping with garlic butter. I've taken a fresh look at it and made the ultimate garlic bread by slathering a crusty baguette with lots of slow-cooked garlic, Parmesan, parsley, and lemon zest and baking it until it's beautifully browned on top. It's so good!	Peel the garlic by smashing each clove lightly on a board with a chef's knife or place the cloves in a small pot of boiling water for 15 to 30 seconds and the peels will come right off.\n\n**Make ahead:** Prepare the garlic mixture up to 3 days ahead and refrigerate. Warm it slightly in a microwave to make it just spreadable, then prepare and bake the bread just before serving.	Cookbook, page 177 ("Outrageous Garlic Bread")	\N	\N	8	\N	\N	\N	\N	\N	\N	\N	2026-12-14 05:23:00.009045+00	2026-12-14 05:23:00.009045+00	\N
\.


--
-- Data for Name: seeded_ingredients; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.seeded_ingredients (seed_key) FROM stdin;
all-purpose-flour
bread-flour
whole-wheat-flour
granulated-sugar
brown-sugar
powdered-sugar
baking-powder
baking-soda
instant-yeast
cocoa-powder
cornstarch
rolled-oats
chocolate-chips
kosher-salt
parmesan
mozzarella
table-salt
butter
whole-milk
heavy-cream
egg
olive-oil
canola-oil
honey
soy-sauce
white-rice
onion
garlic
lemon
carrot
tomato
potato
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sessions (token_hash, expires_at, account_id) FROM stdin;
\.


--
-- Data for Name: settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.settings (key, value, updated_at) FROM stdin;
store_id	1	2026-12-13 23:10:18.91548+00
unit_system	"metric"	2026-12-14 03:17:09.776683+00
theme	"dark"	2026-12-14 03:17:13.714167+00
\.


--
-- Data for Name: shopping_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.shopping_items (id, ingredient_id, name, recipe_title, qty_min, qty_max, entered_unit, checked, created_at, account_id) FROM stdin;
\.


--
-- Data for Name: steps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.steps (id, recipe_id, sort_order, text, timer_minutes, is_passive) FROM stdin;
5	3	0	Preheat the oven to 400 degrees F (200 degrees C). Grease 8 muffin cups or line with paper liners.	\N	\N
6	3	1	To make the muffins: Whisk flour, sugar, baking powder, salt, and optionally cocoa powder together in a large bowl.	\N	\N
7	3	2	Pour oil into a small liquid measuring cup. Add egg and enough milk to reach the 1-cup mark; stir until combined. Pour the liquids into the flour mixture and mix just until the batter is combined. Fold in blueberries; set batter aside.	\N	\N
8	3	3	To make the crumb topping: Combine sugar, flour, butter, and cinnamon in a small bowl. Mix with a fork until crumbly.	\N	\N
9	3	4	Spoon batter into the prepared muffin cups, filling right to the top. Sprinkle with crumb topping.	\N	\N
10	3	5	Bake in the preheated oven until a toothpick inserted in the center of a muffin comes out clean, 18+ minutes.	18	t
11	4	0	Preheat the oven to 350 degrees F (175 degrees C). Lightly grease a 9x5-inch loaf pan.	\N	\N
12	4	1	Combine flour, baking soda, and salt in a large bowl. Beat brown sugar and butter with an electric mixer in a separate large bowl until smooth. Stir in eggs, mashed bananas, and vanilla until well blended. Stir banana mixture into flour mixture until just combined. Pour batter into the prepared loaf pan.	\N	\N
13	4	2	Bake in the preheated oven until a toothpick inserted into the center comes out clean, about 60 minutes. Let bread cool in pan for 10 minutes, then turn out onto a wire rack to cool completely.	60	t
14	5	0	Preheat the oven to 350°F. Spray a 9 x 4-inch loaf pan with nonstick spray. Sugar the inside of the pan with ¼ cup of the Demerara sugar (or regular sugar if you don't have Demerara), tapping out any excess.	\N	\N
15	5	1	In a medium bowl, whisk the flour, cocoa powder, baking soda, and salt together; set aside.	\N	\N
16	5	2	Using an electric mixer and a separate medium bowl or a stand mixer fitted with the paddle attachment, beat the butter, granulated sugar, light brown sugar, and vanilla on high speed until the mixture is super light and fluffy, 3 to 5 minutes. Using a spatula, scrape down the sides of the bowl and add the egg. Beat until well combined and the mixture returns to that previously light, fluffy state, about 2 minutes. With the mixer on low, slowly add the dry ingredients and beat just to blend. Using a spatula, fold in the mashed bananas, followed by the mascarpone, mixing just to blend.	\N	\N
17	5	3	Pour the batter into the prepared loaf pan, smoothing the top. Place the banana halves, cut-side up, on top of the batter. Sprinkle with the remaining ¼ cup Demerara sugar and bake until the sides start to pull away and the cake is baked through in the center (it's a very dense, moist cake, but it should still spring back slightly when pressed in the center), 90 to 100 minutes.	90	t
18	5	4	Let cool completely before slicing.	\N	\N
19	6	0	Mix dough ingredients (no olive oil yet)	\N	\N
20	6	1	Stretch & fold	\N	\N
21	6	2	Fridge bulk ferment overnight	\N	\N
22	6	3	Punch down, transfer to oiled baking dish, and cover with towel for 2-4 hours	\N	\N
23	6	4	Poke holes in dough, add toppings	\N	\N
24	6	5	Bake 425F for 25 minutes	25	t
25	7	0	Drizzle about 2 tablespoons of olive oil into a 9" x 13" (22cm x 33cm) pan.	\N	\N
26	7	1	Combine all of the dough ingredients, and beat at high speed with an electric mixer for 60 seconds.	\N	\N
27	7	2	Scoop the sticky batter into the prepared pan, cover the pan, and let it rise at room temperature for 60 minutes.	60	t
28	7	3	While the dough is rising, preheat the oven to 375°F (190°C).	\N	\N
29	7	4	Gently poke the dough all over with your index finger.	\N	\N
30	7	5	Drizzle it lightly with olive oil, and sprinkle with the salt, minced garlic, rosemary and oregano.	\N	\N
31	7	6	Add Focaccia toppings to Focaccia bread dough.	\N	\N
32	7	7	Bake the bread until it’s golden brown, 30 minutes. Remove it from the oven, wait 5 minutes, then turn it out of the pan onto a rack and cut into pieces. Serve warm or at room temperature.	30	t
33	9	0	Prepare the dough: Whisk the warm water, warm milk, yeast, and sugar together in the bowl of your stand mixer fitted with a dough hook attachment. Cover and allow to sit for 5 minutes.	\N	\N
34	9	1	Add the butter, salt, and 1 cup flour. Beat on low speed for 30 seconds, scrape down the sides of the bowl with a silicone spatula, then add another cup of flour. Beat on medium speed until relatively incorporated (there may still be chunks of butter). Add the remaining flour and beat on medium speed until the dough comes together and pulls away from the sides of the bowl, about 2 minutes. *If you do not own a mixer, you can mix this dough with a large wooden spoon or silicone spatula. It will take a bit of arm muscle!*	\N	\N
35	9	2	Knead the dough: Keep the dough in the mixer and beat for an additional 5–8 full minutes, or knead by hand on a lightly floured surface for 5–8 full minutes. (If you’re new to bread-baking, my How to Knead Dough video tutorial can help here.) If the dough becomes too sticky during the kneading process, sprinkle 1 teaspoon of flour at a time on the dough or on the work surface/in the bowl to make a soft, slightly tacky dough. Do not add more flour than you need; you do not want a dry dough. After kneading, the dough should still feel a little soft. Poke it with your finger—if it slowly bounces back, your dough is ready to rise. You can also do a “windowpane test” to see if your dough has been kneaded long enough: tear off a small (roughly golfball-size) piece of dough and gently stretch it out until it’s thin enough for light to pass through it. Hold it up to a window or light. Does light pass through the stretched dough without the dough tearing first? If so, your dough has been kneaded long enough and is ready to rise. If not, keep kneading.	\N	\N
36	9	3	1st Rise: Lightly grease a large bowl with olive oil or nonstick spray. Place the dough in the bowl, turning it to coat all sides in the oil. Cover the bowl and allow the dough to rise in a relatively warm environment for 1-2 hours or until double in size. (I always let it rise on the counter. Takes about 2 hours. For a tiny reduction in rise time, see my answer to Where Should Dough Rise? in my Baking with Yeast Guide.)	60	t
37	9	4	Grease a 9×5-inch loaf pan.	\N	\N
106	16	1	Sift together the flour, baking soda, and sea salt. Set aside.	\N	\N
107	16	2	In a large mixing bowl of a stand mixer, cream together the butter, vanilla, and both sugars on medium speed until light and fluffy, about 3 to 5 minutes. Stop and scrape down the sides of the bowl a couple of times.	\N	\N
108	16	3	Add the eggs and mix for no more than 1 minute - just to mix in. Turn the speed down to low and add the dry ingredients 1 cup at a time and beat until just combined. Add the chocolate chips and stir until completely and evenly incorporated.	\N	\N
38	9	5	Shape the bread: When the dough is ready, punch it down to release the air. Lightly flour a work surface, your hands, and a rolling pin. Roll the dough out into a large rectangle, about 8×15 inches. It does not have to be perfect—in fact, it will probably be rounded on the edges. That’s ok! Roll it up into an 8 inch log and place in the prepared loaf pan.	\N	\N
39	9	6	2nd Rise: Cover shaped loaf with aluminum foil, plastic wrap, or a clean kitchen towel. Allow to rise until it’s about 1 inch above the top of the loaf pan, about 1 hour. (See video and photo above for a visual.)	60	t
40	9	7	Adjust oven rack to a lower position and preheat oven to 350°F (177°C). (It’s best to bake the bread towards the bottom of the oven so the top doesn’t burn.)	\N	\N
41	9	8	Bake the bread: Bake for 32-36 minutes or until golden brown on top. If you notice the top browning too quickly, loosely tent the pan with aluminum foil. (I usually add aluminum foil over the loaf around the 20 minute mark.) To test for doneness, if you gently tap on the loaf, it should sound hollow. For a more accurate test, the bread is done when an instant-read thermometer reads the center of the loaf as 195–200°F (90–93°C).	32	t
42	9	9	Remove from the oven and allow bread to cool for a few minutes in the pan on a cooling rack before removing the bread from the pan and slicing. Feel free to let it cool completely before slicing, too.	\N	\N
43	9	10	Cover leftover bread tightly and store at room temperature for 6 days or in the refrigerator for up to 10 days.	\N	\N
44	10	0	Mix water, salt, sugar, and yeast	\N	\N
45	10	1	Rest 5 mins	5	t
46	10	2	Add flour and oil, knead a little	\N	\N
47	10	3	Rise warm place 1 hourr	60	t
48	10	4	Prep baking soda bath, preheat 450	\N	\N
49	10	5	Baking soda bath 1ish min	\N	\N
50	10	6	Egg wash	\N	\N
51	10	7	Bake 10 mins	10	t
52	10	8	Finish under broiler	\N	\N
53	11	0	Knead the dough. Combine the flour, sugar, yeast, and salt in a large mixing bowl. Then, slowly add the lukewarm water and vegetable oil (or melted butter). Using a stand mixer with a dough hook, bread machine, or your hands, knead the dough for about 5-7 minutes. The dough should be soft, smooth, and slightly tacky.	\N	\N
54	11	1	Tip: The long rise time will further develop gluten, so don’t worry about over-kneading.	\N	\N
55	11	2	The first rise (overnight fermentation). Cover the bowl with plastic wrap or a damp cloth and leave the dough to rise at cool room temperature for 8-12 hours, depending on your kitchen’s temperature. The dough may take closer to 12 hours to double in size in cooler environments. If your kitchen is very warm, put it in the fridge	\N	\N
56	11	3	Shape the loaf. After the overnight rise, your dough should have doubled in size and be full of air bubbles. Then, gently turn the dough onto a lightly floured surface and stretch it into a 9 x 18 inches rectangle. Next, tuck the corners neatly, then roll the dough from the top down into a log. Pinch the seam to seal the loaf tightly.	\N	\N
57	11	4	Tip: Lightly flatten the dough before rolling for an extra smooth shape.	\N	\N
58	11	5	The second rise. Lightly grease a standard-sized loaf pan with nonstick spray or melted butter. Place the dough seam-side down into the prepared pan. Cover it loosely with greased plastic wrap or a damp cloth. Let it rise in a warm place (like a turned-off oven) for 1-2 hours or until the dough has risen about 1 inch above the rim of the pan.	\N	\N
59	11	6	Tip: Preheat your oven to 350°F (176°C) for about 30 minutes before the dough completes its second rise.	\N	\N
60	11	7	Bake the bread. Once risen, bake the bread for 30-40 minutes or until the top is golden brown and the internal temperature of the bread reaches between 190°F and 210°F. Remove from the oven and immediately turn the loaf onto a wire cooling rack. Allow it to cool completely before slicing.	30	t
61	11	8	Optional: Brush the top of the bread with melted butter right before or after baking for a softer crust. Alternatively, dust with flour before baking for a rustic look.	\N	\N
62	11	9	Slice and serve. Once the bread has completely cooled, slice it into even pieces with a serrated knife. Serve it as sandwich bread, toast, or however you like!	\N	\N
63	12	0	Heat the oven to 350 degrees. Grease two 9-inch round cake pans with oil and line the bottom of each with parchment paper.	\N	\N
64	12	1	To prepare the cake, in a large bowl, whisk together the cocoa powder and boiling water until smooth. Add the buttermilk and 1 cup vegetable oil, and whisk to combine. Add the eggs, brown sugar and vanilla extract, then whisk to combine.	\N	\N
65	12	2	In a medium bowl, whisk together the flour, baking powder, salt and baking soda. Add the dry ingredients to the wet, then whisk to combine. Divide the batter evenly between the two pans.	\N	\N
66	12	3	Bake until a toothpick inserted into the center comes out clean, 30 to 35 minutes. Transfer the cakes to a rack to cool for about 20 minutes, then flip the cakes out onto the rack and let them cool completely. Flip the cakes again, so the domed portion is on top, and trim a bit of the dome off each cake to flatten the top. Carefully cut each layer in half horizontally, creating four layers.	30	t
67	12	4	While the cake cools, prepare the cherry jam: In a small saucepan, combine the cherries and sugar over medium heat. Cook, stirring occasionally and breaking the cherries down with a wooden spoon or potato masher, until the fruit has released its juice, about 6 minutes.	\N	\N
68	12	5	Pass the cherry mixture through a fine-mesh sieve, reserving the syrup in a medium bowl and setting aside the cooked cherries. Measure out 1/2 cup/120 milliliters of the syrup. (If you have more, store the rest in the refrigerator for another use). Transfer 1 tablespoon syrup from the 1/2 cup to eeesmall bowl, then stir the Kirsch into remaining syrup; set aside to cool completely.	\N	\N
69	12	6	Add 1 teaspoon cornstarch to the reserved 1 tablespoon cherry syrup in the small bowl; whisk to combine. Transfer it to the saucepan, add the cooked cherries and cook over medium, stirring, until the mixture has thickened, 3 to 5 minutes. Transfer to a bowl to cool completely. (You should have about 1 1/4 cups/300 milliliters jam.)	\N	\N
70	12	7	Prepare the whipped cream: In a small saucepan, whisk together the confectioners’ sugar, cornstarch and 1 cup heavy cream. Bring that mixture to a low boil over medium heat and cook, stirring, until thickened to the consistency of thin pudding, reducing heat as necessary to avoid scorching, about 2 minutes. Transfer cream mixture to a large bowl to cool completely.	\N	\N
109	16	4	Use a large ice cream scoop or a ¼-cup measuring cup to form the cookies and place about 2 inches apart on the cookie sheets (about 6 per sheet). Lightly pat down the tops of the cookies and barely sprinkle a bit of sea salt on the tops of all six cookies.	\N	\N
71	12	8	Assemble the cake: Whisk the cream mixture to loosen it, then add the remaining 3 cups heavy cream. Using an electric mixer on medium, beat the mixture until you have medium-stiff peaks, about 2 minutes. Set one cake layer on a serving plate, cut-side up. Brush it with some of the cherry-Kirsch syrup, spread about 1 cup whipped cream over the top, then 1/3 of the cherry jam. Swirl the jam and the cream together a bit to spread it out evenly. Repeat this process two more times and top it with the last cake layer, cut-side down. Then cover the entire cake with a thin layer of whipped cream. Refrigerate for 30 minutes.	\N	\N
72	12	9	To finish, frost the cake with the remaining whipped cream. Prepare the chocolate curls: Warm the chocolate bar in the microwave for 10 to 15 seconds, then use a vegetable peeler to create curled chocolate shavings. Press the chocolate shavings onto the sides of the cake and over a 1-inch of the border on top. Top with the 8 cherries. Store leftovers, well wrapped, in the refrigerator for up to 3 days.	\N	\N
73	13	0	**For the Cake:** Preheat the oven to 350°F. Grease 2 (9-inch) round cake pans with butter or baking spray and line the bottom of each pan with parchment paper. (I highly recommend using cake strips for a more even bake.)	\N	\N
74	13	1	Sift the flour, sugar, cocoa, baking soda, baking powder, and salt into a large mixing bowl and whisk to combine.	\N	\N
75	13	2	In a medium mixing bowl, whisk together the milk, egg, oil, and vanilla. Add to the flour mixture and whisk together until well combined. Pour in the boiling water and whisk until well combined. (The batter will be runny.)	\N	\N
76	13	3	Divide the batter between the prepared cake pans.	\N	\N
77	13	4	Bake for 35 minutes or until a toothpick inserted in the center comes out clean. Let the cakes cool in the pans on a wire cooling rack for 15 minutes. Carefully invert the cake layers onto the wire rack, remove the parchment paper, and let cool completely.	35	t
78	13	5	**For the Chocolate Buttercream:** In the bowl of a stand mixer fitted with the paddle attachment, beat the butter on medium speed until soft and creamy, about 2 minutes. Add the cocoa powder and salt and mix on low speed until combined. Scrape the bowl down.	\N	\N
79	13	6	While mixing on low speed, gradually add in the powdered sugar alternating with a little bit of milk on occasion up to 4 tablespoons. Once the sugar is added, beat in the vanilla. Scrape down the bowl and beat on medium-low speed until light and fluffy, about 1 minute.	\N	\N
80	13	7	**For the Assembly:** Place a cooled cake layer on a cake stand. Top with 1 cup of frosting and spread it out the edges in an even layer. Place the remaining cake layer on top and spread the rest of the frosting all over the outside of the cake. You can reserve some of the frosting to pipe decorations if desired.	\N	\N
81	14	0	Heat the oven to 325 degrees. Generously butter and flour one 12-cup Bundt pan or two 8.5-inch-by-4.5-inch loaf pans, and set aside.	\N	\N
82	14	1	Using an electric mixer or by hand, cream together the remaining butter and sugar. Add the eggs 1 at a time, beating well after each addition. Beat in the vanilla and salt.	\N	\N
83	14	2	Gently stir in the flour by hand, adding it very gradually; this will help to keep the cake tender. Add the cream and stir just until thoroughly combined.	\N	\N
84	14	3	Pour the batter into the pan or pans and smooth the top. Bake until a toothpick inserted in the center comes out clean, about 1 hour and 15 minutes. Cool in the pan for 10 minutes, then turn the cake out onto a rack to cool completely.	75	t
85	15	0	**Preparation:** Preheat oven to 180°C/350°F (160°C fan) for 20 minutes before starting the batter (Note 8). Place shelf in the middle of the oven.	\N	\N
86	15	1	Grease 2 x 20cm / 8” cake pans with butter, then line with parchment / baking paper. (Note 9 more pan sizes) Best to use cake pan without loose base, if you can.	\N	\N
87	15	2	**Combine Dry Ingredients:** Whisk flour, baking powder and salt in a large bowl. Set aside.	\N	\N
88	15	3	**Beat eggs until aerated:** 30 sec beat: Beat eggs for 30 seconds on speed 6 of a Stand Mixer fitted with a whisk attachment, or hand beater.	\N	\N
89	15	4	Slowly add sugar: With the beater still going, pour the sugar in over 45 seconds.	\N	\N
90	15	5	Triple volume: Then beat for 7 minutes on speed 8, or until tripled in volume and white.	\N	\N
91	15	6	**Finish cake batter:** Heat Milk-Butter (Note 5): While egg is beating, place butter and milk in a heatproof jug and microwave 2 minutes on high to melt butter (or use stove).	\N	\N
92	15	7	Gently add flour: When the egg is whipped, scatter 1/3 flour across surface, then beat on Speed 1 for 5 seconds. Add half remaining flour, then mix on Speed 1 for 5 sec. Add remaining flour, then mix on Speed 1 for 5 – 10 sec until the flour is just mixed in. Once you can’t see flour, stop straight away.	\N	\N
93	15	8	Combine milk, vanilla & oil – Pour hot milk, vanilla and oil into the now empty flour bowl.	\N	\N
94	15	9	Lighten with some Egg Batter: Add about 1 1/2 cups (2 ladles or so) of the Egg Batter into the Milk-Butter (don't need to be 100% accurate with amount). Use a whisk to mix until smooth – you can be vigorous here. Will look foamy.	\N	\N
95	15	10	Slowly add milk: Turn beater back on Speed 1 then pour the Milk mixture into the Egg Batter over 15 seconds, then turn beater off.	\N	\N
96	15	11	Scrape and final mix: Scrape down sides and base of bowl. Beat on Speed 1 for 10 seconds – batter should now be smooth and pourable.	\N	\N
97	15	12	**Bake:** Pour batter into pans.	\N	\N
98	15	13	Knock out bubbles: Bang each cake pan on the counter 3 times to knock out big bubbles (Note 10 for why)	\N	\N
99	15	14	Bake 30 minutes or until golden and toothpick inserted into centre comes out clean.	30	t
100	15	15	**Cool & frost:** Turn out & cool: Remove from oven. Cool in cake pans for 15 minutes, then gently turn out onto cooling racks. If using as layer cakes, cool upside down – a slight dome will flatten perfectly. Level cake = neat layers.	\N	\N
101	15	16	Frost: Once cake layers are fully cool, top with frosting of choice, or cream and fresh berries or jam. See list of ideas in post!	\N	\N
102	15	17	**Vanilla Buttercream:** Beat butter with paddle attachment in stand mixer for 3 minutes on high until it changes from yellow to almost white, and it becomes fluffy and creamy.	\N	\N
103	15	18	Add icing sugar / powdered sugar gradually in 3 lots, beating slowly (to avoid a powder storm) then once mostly incorporated, beat on high for a full 3 minutes until fluffy.	\N	\N
104	15	19	Add vanilla and milk, then beat for a further 30 seconds. Use milk only if needed to make it lovely and soft but still holds it's form (eg for piping). Use immediately. (If you make ahead, refrigerate then beat to re-fluff).	\N	\N
105	16	0	Move a rack to the bottom third of your oven and preheat to 350°. Line two cookie sheets with parchment paper.	\N	\N
110	16	5	Bake one sheet of cookies at a time for 12-16 minutes, rotating the pan halfway through the baking time for even doneness.	12	t
111	16	6	Remove the cookies when they are lightly brown around the edges - they will still be light in the center. Let the cookies cool in the pan for 3 to 4 minutes, then remove and cool completely on a rack. Store in an airtight container at room temperature.	\N	\N
112	17	0	Beat together the cocoa powder, white sugar, and vegetable oil	\N	\N
113	17	1	Add the eggs, one at a time, and then the vanilla	\N	\N
114	17	2	Whisk together the flour, baking powder, salt, and espresso powder (if using)	\N	\N
115	17	3	Beat the dry ingredients into the cocoa-oil mix	\N	\N
116	17	4	Cover and chill	\N	\N
117	17	5	Preheat the oven to 350°F and prepare the baking sheets with parchment. Place the powdered sugar in a bowl	\N	\N
118	17	6	Roll the cookies into 1-inch balls and thoroughly coat in powdered sugar and place 12 to 16 on each sheet	\N	\N
119	17	7	Bake at 350°F for 10 to 13 minutes	10	t
120	18	0	Preheat the oven to 350°F. Line a large baking sheet with a silicone baking mat or parchment paper. Set aside.	\N	\N
121	18	1	In a medium bowl, whisk together the flour, cocoa, baking soda, and sea salt. Set aside.	\N	\N
122	18	2	In the bowl of a stand mixer fitted with the paddle attachment, combine the butter and both sugars. Mix until smooth, 2 minutes. Add the eggs one at a time, mixing well after each addition. Add the vanilla and mix until combined.	\N	\N
123	18	3	Gradually add the flour mixture and beat on low speed until just combined. Use a spatula to stir in all the chocolate chips.	\N	\N
124	18	4	Drop the dough by the rounded tablespoon on the prepared baking sheet, about 2 inches apart. Not all the cookies will fit on the sheet for one batch. Bake for 10 minutes, until the cookies are set but still soft in the center. Don’t overbake. Gently press a few more chocolate chips and chunks into the tops of the cookies. Let the cookies cool on the baking sheet for 3 to 5 minutes before transferring to a cooling rack to cool completely. While the cookies are still soft, gently press the extra chocolate chips into the cookies to make them look pretty. Once the baking sheet has cooled completely, repeat with the remaining dough.	10	t
125	18	5	Store the cookies in an airtight container at room temperature for up to 4 days or in the freezer for up to 1 month.	\N	\N
126	19	0	To heat-treat your flour so it is safe to use: Place flour in a microwave-safe dish and cook for 1 minute and 15 seconds, stirring it every 15 seconds. Set aside.	\N	\N
127	20	0	Preheat the oven to 350 degrees and line a baking pan with parchment paper	\N	\N
128	20	1	Cream the butter, brown sugar and white sugar together in a stand mixer until creamy.	\N	\N
129	20	2	Then add the egg and molasses and mix until well combined.	\N	\N
130	20	3	Mix all the dry ingredients together in a bowl then slowly pour the dry ingredients into the stand mixer while mixing on low speed.	\N	\N
131	20	4	Mix until everything is well combined.	\N	\N
132	20	5	Place the cookie dough mixture in the fridge for 30-60 minutes until the dough is easy to handle.	30	t
133	20	6	Roll the dough into small 1-inch balls, then roll each ball to coat in sugar.	\N	\N
134	20	7	Place on the cookie sheet and bake for 10-13 minutes, until the cookies begin to crack on top.	10	t
135	20	8	Remove and let cool before eating.	\N	\N
136	21	0	Line a 9×9 pan with parchment paper	\N	\N
137	21	1	Combine butter, sugar, water, and salt in a medium-sized pot over low heat. Meanwhile measure out your vanilla extract and have it ready nearby.	\N	\N
138	21	2	Stir ingredients frequently over medium heat. During this time (only before boiling), use a wet pastry brush to brush down the sides where any sugar may settle on the side of the pot to prevent sugar crystals.	\N	\N
139	21	3	Once butter is melted, increase heat to medium and continue to stir frequently until mixture comes to a boil (this may take a while, have patience and do not turn up the heat or you will ruin your toffee).	\N	\N
140	21	4	Once the mixture comes to a boil, attach your candy thermometer. Make sure that the point of the candy thermometer is not touching the bottom of your pan.	\N	\N
141	21	5	Continue to stir occasionally, the mixture will slowly thicken and will turn a more yellow hue as it cooks, and cook to hard crack (305°F/151°C).	\N	\N
142	21	6	Once toffee reaches 305°F/151°C, immediately remove from heat and stir in vanilla extract (careful, it bubbles and steams a bit).	\N	\N
143	21	7	Pour mixture evenly into your prepared pan	\N	\N
144	22	0	Add water, milk, yeast, sugar, flour, and salt to the bowl of your stand mixer with dough hook attachment. Mix on medium speed for 2-3min. When dough begins to come together, add butter, one piece at a time. Once butter is incorporated, increase speed to high and continue to mix for about 5 minutes until dough is well combined and strong.	\N	\N
145	22	1	Transfer dough to a bowl and tuck and fold up under itself as shown @2:05 to create a round taught ball of dough. Place a cover on bowl and let sit at room temp for 90 minutes.	\N	\N
146	22	2	Flour dough then flip onto floured work surface. Roll the dough out into about a 18" (45cm) tall by 9" (22cm) wide. Place a piece of parchment over the top half of the dough, then fold the dough in half over the parchment. Place on a tray and refrigerate for 20 minutes. Remove butter sheet from the fridge, and allow to sit at room temperature until it's pliable and flexible as shown at 6:37. For me, that took about 20min at 73F room temp.	\N	\N
147	22	3	Remove dough from the fridge and roll out until it's 18-20" tall and 8-9" wide. Place butter on top of the dough near bottom short edge as shown @7:11. Pull top 1/2 of dough and fold it over the middle 1/3. Grab bottom of dough and fold that up over the middle 1/3. Pinch open seam together to seal in butter. Using a rolling pin, pound out and gently roll dough into about a 16" tall by 8" wide and complete a book fold as shown @8:12.	\N	\N
148	22	4	Refrigerate for 20 minutes. Pound and gently roll out dough in two stages. First into about a 16" (40cm) x 12" (30cm) ish. Cover with towel, refrigerate and allow to rest for 15min. Continue to pound out and gently roll into about a 1/4" thick slab that's about 18-20" (48cm) by about 14" (35cm). Cut into 8 even triangles. Roll from wide end to tip. Place rolled croissants onto parchment lined tray. Proof for about 90 minutes until about doubled in size. Brush with egg wash. Wait 20min and brush with another coat of egg wash. Bake for 18-20min in a 425F/218C oven until golden brown.	\N	\N
199	37	2	Let the potatoes cool slightly, then peel. Set the potatoes aside until cool enough to handle. Peel the potatoes while still warm.	\N	\N
149	22	5	**Butter sheet:** Using two pieces of parchment, fold two 8" (20cm) x 12-14" (33cm) rectangles that you'll use as a guide for your butter. Place butter between large pieces of parchment and roll out into a rectangular butter sheet as shown @2:22. Place in the fridge until the dough is ready.	\N	\N
150	23	0	In a medium bowl, whisk together the flour, baking powder, cinnamon, and salt. In another, larger bowl, beat the banana and egg together until blended. Whisk in the milk until combined, then whisk in the dry ingredients. The batter will be slightly lumpy.	\N	\N
151	23	1	Heat a large nonstick pan over medium heat. Spray with nonstick cooking spray.	\N	\N
152	23	2	Using a ⅓-cup measuring cup, pour 3-4 circles of batter into the pan. Cook until the pancakes are puffed on top and golden brown on the bottom, 2-3 minutes, then flip and cook on the other side until risen and cooked through, 1-2 minutes more. Makes 8 pancakes.	\N	\N
153	23	3	Serve with banana slices and maple syrup.	\N	\N
154	24	0	Mix the milk and vinegar and let it sit for a minute or two (you’re making “buttermilk” here)	\N	\N
155	24	1	Whisk the dry ingredients together. Whisk the egg, milk, and melted butter into the dry ingredients until just combined	\N	\N
156	24	2	Heat a nonstick pan over medium heat. Melt a little smear of butter in the pan (essential for giving a yummy golden brown crust)	\N	\N
157	24	3	Pour about 1/3 cup of batter into the hot skillet and spread it flat-like (it will be pretty thick). Arrange a few blueberries on top. Cook until you see little bubbles on top and the edges starting to firm up. Flip and cook for another 1-2 minutes until the pancakes are sky-high fluffy and cooked through	\N	\N
158	25	0	Boil water in a small pot	\N	\N
159	25	1	Add eggs and boil uncovered for: 7 minutes for soft (runny yolk), 8 for soft (jammy yolk), 9-10 for medium ish?? (10 PERFECT for overnight), 12 for hard	\N	\N
160	25	2	Immediately place in cold water to cool	\N	\N
161	27	0	Start cooking rice	\N	\N
162	27	1	Fry onion and pepper	\N	\N
163	27	2	Add rice to cooked veggies with beans and seasoning	\N	\N
164	27	3	Cook for a few minutes	\N	\N
165	27	4	Add lime and cheese	\N	\N
166	28	0	Cut salmon into 1 inch cubes and toss with seasonings and a drizzle of olive oil	\N	\N
167	28	1	Air fry at 320 for 15 minutes, then 390 for 3-4 minutes (optional)	15	t
168	29	0	Gather all ingredients.	\N	\N
169	29	1	Heat 1 tablespoon of peanut oil in a large heavy Dutch oven over medium heat. Season the sausage and chicken pieces with Cajun seasoning. Sauté sausage until browned. Remove with slotted spoon, and set aside.	\N	\N
170	29	2	Add 1 tablespoon peanut oil, and sauté chicken pieces until lightly browned on all sides. Remove with a slotted spoon, and set aside.	\N	\N
171	29	3	In the same pot, saute onion, bell pepper, celery, and garlic until tender.	\N	\N
172	29	4	Stir in crushed tomatoes, and season with red pepper, black pepper, salt, hot pepper sauce, Worcestershire sauce, and filé powder.	\N	\N
173	29	5	Stir in chicken and sausage. Cook for 10 minutes, stirring occasionally.	10	t
174	29	6	Stir in the rice and chicken broth.	\N	\N
175	29	7	Bring to a boil, reduce heat, and simmer for 20 to 25 minutes, or until liquid is absorbed.	20	t
176	29	8	Serve and enjoy!	\N	\N
177	31	0	Combine diced tomatoes, some diced onion, and lime to make pico de gallo	\N	\N
178	31	1	Fry pepper and leftover onion, add seasoning	\N	\N
181	33	0	Set Instant Pot to Sauté mode, add 2 tbsp butter or oil, then add chopped onion, and sauté for 2–3 minutes until soft.	\N	\N
182	33	1	Add garlic, ginger, and green chili. Cook for 1 more minute.	\N	\N
183	33	2	Add chopped tomatoes, spices excluding garam masala which we will add once the curry is almost done, salt, chicken thighs, and ½ cup water.	\N	\N
184	33	3	Stir well to combine then cancel sauté mode. Close the lid, set valve to sealing, and cook on high pressure for 8 minutes. Let the pressure naturally release for 5 minutes, then quick release the rest.	8	t
185	33	4	Remove the chicken pieces with tongs and set aside. Use an immersion blender directly in the pot to blend the sauce smooth. (Or transfer to a blender, then return to pot.)	\N	\N
186	33	5	Turn on Sauté mode (Low). Break up the chicken thighs with a spatula then stir in the cream, 2 tbsp butter, crushed fenugreek, garam masala and sugar (if using). Add more salt if needed. Let it simmer 3–5 minutes until thickened and creamy.	\N	\N
187	35	0	Preheat the oven to 400°. In a large ovenproof skillet or medium baking dish, combine tomatoes, shallot, garlic, and all but 1 Tbsp. oil; season with salt and red pepper flakes and toss to combine.	\N	\N
188	35	1	Place feta into the center of the tomato mixture and drizzle with reserved 1 Tbsp. oil. Scatter thyme sprigs over tomatoes.	\N	\N
189	35	2	Bake until tomatoes are bursting and the feta is golden on top, 40 to 45 minutes.	40	t
190	35	3	Meanwhile, in a large pot of boiling salted water, cook pasta, stirring occasionally, until al dente according to package directions. Reserve 1/2 c. pasta water before draining.	\N	\N
191	35	4	To skillet, add cooked pasta, reserved pasta water, and lemon zest (if using) and stir until combined. Top with basil.	\N	\N
192	36	0	Preheat 400	\N	\N
193	36	1	Sliced onions on a baking sheet. Toss with spices and 4 tbsp olive oil	\N	\N
194	36	2	Slice the top off the garlic head and place on the baking sheet.	\N	\N
195	36	3	Bake 1 hour total, tossing and adding a splash of water every 20 minutes	60	t
196	36	4	Squeeze out garlic, mash together with create (or coconut milk), soy sauce, lemon juice, cheese, and pasta. Add pasta water if needed	\N	\N
197	37	0	Boil the potatoes. Scrub 2 1/4 pounds Yukon Gold potatoes and place in a large pot. Add enough cold water to cover the potatoes by about 2 inches. Bring to a boil over medium-high heat. Reduce the heat to maintain a simmer and simmer until the potatoes are knife tender and cooked through, 20 to 30 minutes depending on the size. Start heating a large frying pan over medium heat when the potatoes are almost ready.	20	t
198	37	1	Drain and dry the potatoes. Drain the potatoes. Transfer to the hot pan and cook, turning them occasionally, until the skin and any exposed flesh is dry on all sides (do not let the skin brown), about 2 minutes.	\N	\N
200	37	3	Make the gnocchi dough. Place 1 1/3 cups of the all-purpose or ‘00’ flour and 2 teaspoons kosher salt on a work surface. Process the potato flesh through a ricer or a fine-mesh strainer onto the flour. Work and knead the potatoes into the flour, adding in 1/3 cup more of the flour a little at a time, until a soft and pliable but not sticky ball of dough forms. If the dough is too sticky, knead in more flour a tablespoon at a time as needed.	\N	\N
201	37	4	Roll the dough out into ropes. Dust the work surface with more flour and divide the dough into 8 portions. Working with one piece at a time, use your hands and roll it out from the center into a rope that is about 1/2-inch wide.	\N	\N
202	37	5	Cut the ropes. Cut each rope crosswise into 1-inch pieces, then transfer them to a floured rimmed baking sheet.	\N	\N
203	37	6	Form the gnocchi. Roll each piece out on a grooved surface (such as a gnocchi board), or gently roll along the back of the fork with your thumb. (Grooves help them trap in more sauce.) Return to the baking sheet.	\N	\N
204	37	7	Boil the gnocchi. Bring a large pot of heavily salted water to a boil over medium-high heat. Add half the gnocchi and stir. Boil until they float to the surface and are cooked through, about 2 minutes. Use a slotted spoon to transfer to a serving platter. Repeat cooking the remaining gnocchi.	\N	\N
205	37	8	Top with sauce and serve. Top with sauce if desired and serve immediately.	\N	\N
206	38	0	Combine flour, sugar, salt, and yeast in bowl of food processor. Pulse 3 to 4 times until incorporated. Add olive oil and water. Run food processor until mixture forms ball that rides around the bowl above the blade, about 15 seconds. Continue processing 15 seconds longer.	\N	\N
207	38	1	Transfer dough ball to lightly floured surface and knead once or twice by hand until smooth ball is formed. It should pass the windowpane test. Divide dough into three even parts and place each in a covered quart-sized deli container or in a zipper-lock freezer bag. Place in refrigerator and allow to rise at least 1 day, and up to 5. Remove from refrigerator, shape into balls, and allow to rest at room temperature for at least 2 hours before baking.	\N	\N
208	38	2	(FAST VERSION: Rise for several hours outside of fridge)	\N	\N
209	39	0	Put the oil, butter and chopped onion in the pot and turn the heat on to medium. Cook and stir the onion until it has become translucent, then add the chopped celery and carrot. Cook for about 2 minutes, stirring vegetables to coat them well.	\N	\N
210	39	1	Add ground beef, a large pinch of salt and a few grindings of pepper. Crumble the meat with a fork, stir well and cook until the beef has lost its raw, red color.	\N	\N
211	39	2	Add milk and let it simmer gently, stirring frequently, until it has bubbled away completely. Add a tiny grating -- about ⅛ teaspoon -- of nutmeg, and stir.	\N	\N
212	39	3	Add the wine, let it simmer until it has evaporated, then add the tomatoes and stir thoroughly to coat all ingredients well. When the tomatoes begin to bubble, turn the heat down so that the sauce cooks at the laziest of simmers, with just an intermittent bubble breaking through to the surface. Cook, uncovered, for 3 hours or more, stirring from time to time. While the sauce is cooking, you are likely to find that it begins to dry out and the fat separates from the meat. To keep it from sticking, add ½ cup of water whenever necessary. At the end, however, no water at all must be left and the fat must separate from the sauce. Taste and correct for salt.	\N	\N
213	39	4	Toss with cooked drained pasta, adding the tablespoon of butter, and serve with freshly grated Parmesan on the side.	\N	\N
214	40	0	Salute veggies	\N	\N
215	40	1	Cover and simmer 1-2 hours	60	t
216	42	0	Peel then roughly puree garbanzo beans. Add tahini, salt, cumin, and lemon. Puree for several minutes, and stream in a little olive oil at some point. Gradually add ice or cold water until smooth, blending lots between additions. Serve topped wirh paprika and olive oil.	\N	\N
217	43	0	An immersion blender makes this so quick! Important: Do not use the mini-processor bowl attachment. You need an immersion (stick) blender and a tall, narrow jar.	\N	\N
218	43	1	Add egg, mustard, vinegar, lemon juice (optional), and salt to a tall, narrow jar. Then, pour all the oil directly over the other ingredients.	\N	\N
219	43	2	Insert the immersion blender wand, pressing the head firmly against the bottom of the jar so that it fully covers the egg. Turn the blender on high. Keep the blender head pressed to the bottom. Don’t lift it yet! You’ll quickly see a thick, white, creamy mayonnaise begin to form at the very bottom of the jar, creating a stable base (this usually takes about 15 to 30 seconds). This initial formation is crucial as it establishes the stable emulsion that will incorporate the rest of the oil.	\N	\N
220	43	3	Once you have a thick layer of mayo at the bottom, slowly lift the blender up and down to incorporate the remaining oil until all is thick and creamy. Taste mayonnaise for seasoning then add salt, lemon juice or extra vinegar to taste.	\N	\N
221	46	0	In a food processor, combine the pine nuts, lemon juice, garlic, salt, and pepper and pulse until well chopped.	\N	\N
222	46	1	Add the basil and pulse until combined.	\N	\N
223	46	2	With the food processor running, drizzle in the olive oil and pulse until combined. Add the Parmesan cheese, if using, and pulse to briefly combine. For a smoother pesto, add more olive oil.	\N	\N
224	47	0	Roast at 400 for 15 mins	15	t
225	47	1	Blend	\N	\N
226	47	2	Strain	\N	\N
227	48	0	Adjust oven rack to lower position and preheat oven to 300°F (165°C). Place tomatoes in a large bowl. Using your hands, crush the tomatoes by squeezing them in your fingers until pieces no larger than 1/2-inch remain. Transfer 3 cups of crushed tomatoes to a sealed container and reserve in the refrigerator until step 4.	\N	\N
228	48	1	Heat olive oil and butter over medium heat in a large Dutch oven until butter is melted. Add garlic and cook, stirring, until softened and fragrant but not browned, about 2 minutes. Add pepper flakes and oregano and cook, stirring, until fragrant, about 1 minute. Add tomatoes, carrot, onion, and basil, and stir to combine. Season lightly with salt and pepper. Bring to a simmer over high heat.	\N	\N
229	48	2	Cover the Dutch oven with a lid slightly ajar and transfer to the oven. Cook, stirring once every 1 to 2 hours, until reduced by about half and darkened to a deep red, 5 to 6 hours (reduce oven temperature if the sauce is bubbling too rapidly or the browned bits begin to turn too dark).	300	t
270	59	2	Pour in the oil, maple syrup and/or honey and vanilla. Mix well, until every oat and nut is lightly coated. Pour the granola onto your prepared pan and use a large spoon to spread it in an even layer.	\N	\N
230	48	3	Remove from the oven. Using tongs, discard onion halves, carrot chunks, and basil stems. Add reserved tomatoes to sauce and stir to combine. Add fish sauce, if using. Season generously with salt and pepper and stir in minced herbs along with additional olive oil as desired. Serve immediately, or allow to cool at room temperature, transfer to airtight containers, and refrigerate for up to 1 week. Sauce can also be frozen in sealed containers for up to 6 months. To reheat, warm very gently in a saucepan with 1/2 cup water, stirring until it all melts and heats through.	\N	\N
231	49	0	In a large bowl, combine cabbage and carrots. In a smaller bowl, make dressing by combining mayonnaise, vinegar, celery seed, sugar, salt and pepper. Toss dressing into cabbage mixture and let chill. Serve in a family style bowl.	\N	\N
232	50	0	Grease a 9-inch round cake pan or cast iron skillet well and set aside. Preheat the oven to 400 degrees.	\N	\N
233	50	1	In a medium mixing bowl, add the flour, cornmeal, sugar, salt, and baking powder. Whisk to combine well.	\N	\N
234	50	2	Make a well in the center of your dry ingredients and add your oil or butter, milk, and egg. Stir just until the mixture comes together and there are only a few lumps remaining.	\N	\N
235	50	3	Pour the batter into the prepared pan and bake for 20-25 minutes until the top is a deep golden brown and a toothpick inserted into the center comes out clean.	20	t
236	50	4	Serve hot.	\N	\N
237	51	0	In a medium pot, combine the cranberries, sugar and water. Stir to blend. Bring the mixture to a boil over medium heat. Reduce to a simmer and add the cinnamon stick, allspice and nutmeg. Stir to blend and simmer for an additional 5 to 7 minutes. Some of the cranberries will burst and some will remain whole. Add the orange juice and zest, stir and allow to cool before serving.	\N	\N
238	53	0	Combine 3/4 cup flour, sugar, undissolved yeast, and salt in a large bowl.	\N	\N
239	53	1	Heat milk, water, and 2 tablespoons butter in a saucepan until very warm (120 degrees to 130 degrees F).	\N	\N
240	53	2	Add warm milk mixture to the flour mixture. Beat for 2 minutes on medium speed of an electric mixer, scraping the bowl occasionally. Add 1/4 cup flour; beat for 2 minutes at high speed. Stir in enough remaining flour to make soft dough.	\N	\N
241	53	3	Knead dough on a lightly floured surface until smooth and elastic, about 8 to 10 minutes. Cover; let rest for 10 mins	10	t
242	53	4	Divide dough into 12 equal pieces.	\N	\N
243	53	5	Shape pieces into balls and place in a greased 8-inch round pan. Cover and rise for 30-60 minutes. (Roughly double)	30	t
244	53	6	Preheat the oven to 375 degrees F (190 degrees C).	\N	\N
245	53	7	Top the rolls with cracked pepper and egg wash. Bake rolls in the preheated oven until golden brown on top, about 20 minutes.	20	t
246	53	8	Brush with melted garlic butter if you like, then top with flakey salt. Serve warm and enjoy!	\N	\N
247	54	0	Preheat the oven to 450 degrees. (Make sure your oven is clean or it will smoke!)	\N	\N
248	54	1	Melt the butter in a small saucepan over low heat. Add the garlic, stir to coat with the butter, and cook, covered, for 20 minutes, stirring occasionally, until the garlic is very tender. Transfer to a small bowl and set aside until cool enough to handle. Mash the garlic in the butter with a fork. Stir in the Parmesan, parsley, lemon zest, red pepper flakes, 1½ teaspoons kosher salt, and ½ teaspoon black pepper.	20	t
249	54	2	Slice the baguette in half lengthwise and place both halves, cut sides up, on a cutting board. Score each half diagonally (don't cut all the way through) in large serving-size pieces. Spoon all of the garlic mixture generously on the cut sides of the bread. Cut each half of the baguette in half crosswise along a score and place the 4 pieces on a sheet pan lined with parchment paper.	\N	\N
250	54	3	Bake for 5 to 7 minutes, until the topping is bubbly and starting to brown and the bread is crisp. Transfer to a board, cut in serving pieces along the scores, sprinkle with fleur de sel, and serve warm.	5	t
251	56	0	Bloom yeast: Mix yeast with warm water and sugar in a small bowl. Cover with cling wrap, leave for 10 minutes until foamy.	10	t
252	56	1	Egg and milk: Whisk milk and egg together.	\N	\N
253	56	2	Flour: Sift flour and salt into a separate bowl.	\N	\N
254	56	3	Add wet ingredients: Make a well in the flour, add yeast mixture, and butter and egg mixture. Mix together with a spatula. Once the flour is mostly incorporated, switch to your hands and bring it together into a ball. No kneading is required.	\N	\N
255	56	4	Proof 1: Cover the bowl with cling-wrap, then leave in a warm place for 1 – 1.5 hrs until it doubles in size. (Note 7)	60	t
256	56	5	Cut into 6 pieces: Place the dough on a lightly floured surface. Cut into 6 equal pieces, then shape the balls into spheres with a smooth surface by stretching the surface and tucking it under (see video).	\N	\N
257	56	6	Proof 2: Place balls on a lightly-floured tray or plate. Sprinkle lightly with flour, cover loosely with a lightweight tea towel. Put it in a warm place to rise for 15 minutes until it increases in size by about 50%.	15	t
258	56	7	Roll out: Place a round on a lightly-floured work surface, flatten with your hand. Roll out into 3 – 4mm / 0.12 – 0.16" thick rounds (about 16cm / 6.5" wide).	\N	\N
259	56	8	Heat skillet: Rub a cast iron skillet with a very light coat of oil using 1/2 tsp oil on a paper towel (unless already well seasoned). Set over high heat until you see wisps of smoke. (Note 8 for other pans)	\N	\N
260	56	9	Cook naan: Place a naan dough in the skillet and cook for 1 to 1 1/2 minutes until the underside is deep golden / slightly charred – the surface should get bubbly. Flip then cook the other side for 1 minute until the bubbles become deep golden brown.	\N	\N
261	56	10	Cook remaining naan: Remove, set aside, and repeat with remaining naan, taking care to regulate the heat of the skillet so it doesn't get too hot.	\N	\N
262	56	11	Finishing: Brush freshly cooked naan with melted butter or ghee. Sprinkle with nigella seeds and coriander. Serve hot!	\N	\N
263	58	0	Preheat 350	\N	\N
264	58	1	Par boil potatoes 8-10 mins	8	t
265	58	2	Melt 2 tbsp butter, ⅔C brown sugar, cinnamon, cloves, nutmeg, vanilla extract, lemon juice and simmer 5-10 min	\N	\N
266	58	3	Post over potatoes, top with lemon slices, walnuts, and bake 30ish mins until done	30	t
267	58	4	Broil with marshmallows until golden brown	\N	\N
268	59	0	Preheat oven to 350 degrees Fahrenheit and line a large, rimmed baking sheet with parchment paper.	\N	\N
269	59	1	In a large mixing bowl, combine the oats, nuts and/or seeds, salt and cinnamon. Stir to blend.	\N	\N
271	59	3	Bake until lightly golden, about 21 to 24 minutes, stirring halfway (for extra-clumpy granola, press the stirred granola down with your spatula to create a more even layer). The granola will further crisp up as it cools.	21	t
272	59	4	Let the granola cool completely, undisturbed (at least 45 minutes). Top with the dried fruit (and optional chocolate chips, if using). Break the granola into pieces with your hands if you want to retain big chunks, or stir it around with a spoon if you don’t want extra-clumpy granola.	45	t
273	59	5	Store the granola in an airtight container at room temperature for 1 to 2 weeks, or in a sealed freezer bag in the freezer for up to 3 months. The dried fruit can freeze solid, so let it warm to room temperature for 5 to 10 minutes before serving.	\N	\N
274	32	0	Marinate for at least 30 minutes.	30	t
275	32	1	Sear in a hot pan or air fry at 400F for 20 minutes.	20	t
\.


--
-- Data for Name: stores; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.stores (id, name, created_at) FROM stdin;
1	My store	2026-12-13 23:10:18.91548+00
\.


--
-- Data for Name: tags; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tags (id, name, color) FROM stdin;
1	sauce	\N
2	italian	\N
4	breakfast	\N
5	snack	\N
7	bread	\N
12	dessert	\N
23	needs-recipe	\N
26	untested	\N
78	dinner	\N
82	mexican	\N
88	cajun	\N
93	japanese	\N
94	soup	\N
100	greek	\N
104	indian	\N
154	side	\N
155	salad	\N
198	middle eastern	\N
199	german	\N
201	french	\N
\.


--
-- Name: accounts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.accounts_id_seq', 3, true);


--
-- Name: images_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.images_id_seq', 5, true);


--
-- Name: ingredients_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ingredients_id_seq', 151, true);


--
-- Name: recipe_lines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recipe_lines_id_seq', 509, true);


--
-- Name: recipes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.recipes_id_seq', 60, true);


--
-- Name: shopping_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.shopping_items_id_seq', 11, true);


--
-- Name: steps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.steps_id_seq', 275, true);


--
-- Name: stores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stores_id_seq', 1, true);


--
-- Name: tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tags_id_seq', 211, true);


--
-- PostgreSQL database dump complete
--

\unrestrict A3XUer8XsFS3aCf71IFrpxgcVMJLxWahhn5zrCqAHv3SWFucUq6BY6bZ5ha9UqZ

--
-- PostgreSQL database dump
--

\restrict Z0HKXVqCaerav4kpeGbzHurBKA6rt03DJE4yFOVUVDmpgzDaY8Dbya4QqroT0jX

-- Dumped from database version 19.0 (Debian 19.0-2.pgdg13+1)
-- Dumped by pg_dump version 19.0 (Debian 19.0-2.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

--
-- Name: _sqlx_migrations _sqlx_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._sqlx_migrations
    ADD CONSTRAINT _sqlx_migrations_pkey PRIMARY KEY (version);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- Name: images images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.images
    ADD CONSTRAINT images_pkey PRIMARY KEY (id);


--
-- Name: ingredient_prices ingredient_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredient_prices
    ADD CONSTRAINT ingredient_prices_pkey PRIMARY KEY (ingredient_id, store_id);


--
-- Name: ingredients ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_pkey PRIMARY KEY (id);


--
-- Name: ingredients ingredients_seed_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_seed_key_key UNIQUE (seed_key);


--
-- Name: recipe_lines recipe_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_lines
    ADD CONSTRAINT recipe_lines_pkey PRIMARY KEY (id);


--
-- Name: recipe_tags recipe_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_tags
    ADD CONSTRAINT recipe_tags_pkey PRIMARY KEY (recipe_id, tag_id);


--
-- Name: recipes recipes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipes
    ADD CONSTRAINT recipes_pkey PRIMARY KEY (id);


--
-- Name: seeded_ingredients seeded_ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.seeded_ingredients
    ADD CONSTRAINT seeded_ingredients_pkey PRIMARY KEY (seed_key);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (token_hash);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (key);


--
-- Name: shopping_items shopping_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopping_items
    ADD CONSTRAINT shopping_items_pkey PRIMARY KEY (id);


--
-- Name: steps steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.steps
    ADD CONSTRAINT steps_pkey PRIMARY KEY (id);


--
-- Name: stores stores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stores
    ADD CONSTRAINT stores_pkey PRIMARY KEY (id);


--
-- Name: tags tags_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_name_key UNIQUE (name);


--
-- Name: tags tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);


--
-- Name: accounts_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX accounts_username_key ON public.accounts USING btree (lower(username));


--
-- Name: images_recipe_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX images_recipe_id_idx ON public.images USING btree (recipe_id);


--
-- Name: ingredients_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ingredients_name_key ON public.ingredients USING btree (lower(name));


--
-- Name: recipe_lines_ingredient_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recipe_lines_ingredient_id_idx ON public.recipe_lines USING btree (ingredient_id);


--
-- Name: recipe_lines_recipe_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recipe_lines_recipe_id_idx ON public.recipe_lines USING btree (recipe_id);


--
-- Name: recipe_lines_sub_recipe_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recipe_lines_sub_recipe_id_idx ON public.recipe_lines USING btree (sub_recipe_id);


--
-- Name: shopping_items_ingredient_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX shopping_items_ingredient_id_idx ON public.shopping_items USING btree (ingredient_id);


--
-- Name: steps_recipe_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX steps_recipe_id_idx ON public.steps USING btree (recipe_id);


--
-- Name: stores_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX stores_name_key ON public.stores USING btree (lower(name));


--
-- Name: images images_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.images
    ADD CONSTRAINT images_recipe_id_fkey FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE CASCADE;


--
-- Name: ingredient_prices ingredient_prices_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredient_prices
    ADD CONSTRAINT ingredient_prices_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id) ON DELETE CASCADE;


--
-- Name: ingredient_prices ingredient_prices_store_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredient_prices
    ADD CONSTRAINT ingredient_prices_store_id_fkey FOREIGN KEY (store_id) REFERENCES public.stores(id) ON DELETE CASCADE;


--
-- Name: ingredients ingredients_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.accounts(id) ON DELETE SET NULL;


--
-- Name: recipe_lines recipe_lines_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_lines
    ADD CONSTRAINT recipe_lines_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id);


--
-- Name: recipe_lines recipe_lines_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_lines
    ADD CONSTRAINT recipe_lines_recipe_id_fkey FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE CASCADE;


--
-- Name: recipe_lines recipe_lines_sub_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_lines
    ADD CONSTRAINT recipe_lines_sub_recipe_id_fkey FOREIGN KEY (sub_recipe_id) REFERENCES public.recipes(id);


--
-- Name: recipe_tags recipe_tags_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_tags
    ADD CONSTRAINT recipe_tags_recipe_id_fkey FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE CASCADE;


--
-- Name: recipe_tags recipe_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipe_tags
    ADD CONSTRAINT recipe_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;


--
-- Name: recipes recipes_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recipes
    ADD CONSTRAINT recipes_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.accounts(id) ON DELETE SET NULL;


--
-- Name: sessions sessions_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;


--
-- Name: shopping_items shopping_items_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopping_items
    ADD CONSTRAINT shopping_items_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;


--
-- Name: shopping_items shopping_items_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopping_items
    ADD CONSTRAINT shopping_items_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id) ON DELETE CASCADE;


--
-- Name: steps steps_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.steps
    ADD CONSTRAINT steps_recipe_id_fkey FOREIGN KEY (recipe_id) REFERENCES public.recipes(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict Z0HKXVqCaerav4kpeGbzHurBKA6rt03DJE4yFOVUVDmpgzDaY8Dbya4QqroT0jX

