-- =============================================================================
-- Jeff de Bruges Tunisie — schéma initial
-- Compatible PostgreSQL 15+ (Supabase). Idempotent autant que possible.
-- Monnaie : prix stockés en MILLIMES entiers (1 DT = 1000 millimes).
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- Fonction utilitaire : mise à jour automatique de updated_at
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- Comptes & rôles
-- -----------------------------------------------------------------------------
create table if not exists roles (
  key         text primary key check (key in ('admin', 'editor')),
  label       text not null,
  description text not null default ''
);

create table if not exists profiles (
  id             uuid primary key default gen_random_uuid(),
  email          citext not null unique,
  full_name      text not null default '',
  password_hash  text not null,
  role           text not null default 'editor' references roles(key),
  is_active      boolean not null default true,
  last_login_at  timestamptz,
  failed_logins  integer not null default 0,
  locked_until   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists sessions (
  id          text primary key,              -- SHA-256 du jeton (le jeton brut n'est jamais stocké)
  profile_id  uuid not null references profiles(id) on delete cascade,
  expires_at  timestamptz not null,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index if not exists sessions_profile_idx on sessions(profile_id);
create index if not exists sessions_expires_idx on sessions(expires_at);

create table if not exists password_reset_tokens (
  token_hash  text primary key,
  profile_id  uuid not null references profiles(id) on delete cascade,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Médiathèque
-- -----------------------------------------------------------------------------
create table if not exists media (
  id             uuid primary key default gen_random_uuid(),
  storage        text not null default 'local' check (storage in ('static', 'local', 'supabase')),
  path           text not null unique,     -- chemin relatif dans le stockage
  filename       text not null,
  mime_type      text not null,
  width          integer,
  height         integer,
  size_bytes     integer,
  alt            text not null default '',
  source         text not null default 'upload',  -- ex. « Catalogue 2026/2027 p.5 », « Upload admin »
  source_page    integer,
  rights_status  text not null default 'a_verifier'
                 check (rights_status in ('valide', 'a_verifier', 'refuse')),
  notes          text not null default '',
  folder         text not null default 'general',
  created_by     uuid references profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists media_folder_idx on media(folder);

-- -----------------------------------------------------------------------------
-- Catalogue
-- -----------------------------------------------------------------------------
create table if not exists categories (
  id              uuid primary key default gen_random_uuid(),
  parent_id       uuid references categories(id) on delete restrict,
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null,
  description     text not null default '',
  cover_media_id  uuid references media(id) on delete set null,
  sort_order      integer not null default 0,
  is_published    boolean not null default true,
  i18n            jsonb not null default '{}'::jsonb,   -- traductions futures {"ar": {...}, "en": {...}}
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create index if not exists categories_parent_idx on categories(parent_id);

create table if not exists collections (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null,
  tagline         text not null default '',
  description     text not null default '',
  kind            text not null default 'permanente'
                  check (kind in ('permanente', 'artisanale', 'saisonniere')),
  theme           text not null default 'chocolat',  -- clé de thème visuel (voir design system)
  cover_media_id  uuid references media(id) on delete set null,
  sort_order      integer not null default 0,
  is_published    boolean not null default true,
  is_featured     boolean not null default false,
  starts_on       date,                               -- collections saisonnières
  ends_on         date,
  i18n            jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null,
  subtitle         text not null default '',
  description      text not null default '',
  details          text not null default '',          -- informations complémentaires vérifiées
  status           text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_featured      boolean not null default false,
  availability     text not null default 'non_renseignee'
                   check (availability in ('non_renseignee', 'disponible', 'sur_commande', 'indisponible')),
  source_page      integer,
  source_note      text not null default '',
  seo_title        text not null default '',
  seo_description  text not null default '',
  sort_order       integer not null default 0,
  i18n             jsonb not null default '{}'::jsonb,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists products_status_idx on products(status);
create index if not exists products_featured_idx on products(is_featured) where is_featured;

create table if not exists product_variants (
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null references products(id) on delete cascade,
  label           text not null,                      -- ex. « T1 », « Ballotin n°3 »
  sku             text unique,
  price_millimes  integer check (price_millimes is null or price_millimes >= 0),  -- null = prix non communiqué
  weight_g        integer check (weight_g is null or weight_g > 0),
  pieces_min      integer check (pieces_min is null or pieces_min > 0),
  pieces_max      integer check (pieces_max is null or pieces_max >= pieces_min),
  size_label      text not null default '',
  availability    text not null default 'non_renseignee'
                  check (availability in ('non_renseignee', 'disponible', 'sur_commande', 'indisponible')),
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists product_variants_product_idx on product_variants(product_id, sort_order);
create index if not exists product_variants_price_idx on product_variants(price_millimes);

create table if not exists product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  media_id    uuid not null references media(id) on delete restrict,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (product_id, media_id)
);
create index if not exists product_images_product_idx on product_images(product_id, sort_order);

create table if not exists product_categories (
  product_id   uuid not null references products(id) on delete cascade,
  category_id  uuid not null references categories(id) on delete restrict,
  primary key (product_id, category_id)
);
create index if not exists product_categories_cat_idx on product_categories(category_id);

create table if not exists product_collections (
  product_id     uuid not null references products(id) on delete cascade,
  collection_id  uuid not null references collections(id) on delete restrict,
  primary key (product_id, collection_id)
);
create index if not exists product_collections_col_idx on product_collections(collection_id);

-- Guide de dégustation (chocolats à l'unité, sans prix)
create table if not exists chocolate_recipes (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  family        text not null check (family in ('blanc', 'lait', 'noir', 'dessert', 'gianduja')),
  description   text not null default '',
  allergens     smallint[] not null default '{}',     -- codes du catalogue : 1..7
  is_seasonal   boolean not null default false,
  media_id      uuid references media(id) on delete set null,
  source_page   integer,
  sort_order    integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists chocolate_recipes_family_idx on chocolate_recipes(family, sort_order);

-- -----------------------------------------------------------------------------
-- Contenus éditoriaux
-- -----------------------------------------------------------------------------
create table if not exists homepage_sections (
  key         text primary key,                 -- hero, universes, selection, occasions, ...
  label       text not null,                    -- nom lisible dans l'admin
  eyebrow     text not null default '',
  title       text not null default '',
  subtitle    text not null default '',
  body        text not null default '',
  cta_label   text not null default '',
  cta_href    text not null default '',
  cta2_label  text not null default '',
  cta2_href   text not null default '',
  media_id    uuid references media(id) on delete set null,
  data        jsonb not null default '{}'::jsonb,   -- ex. {"collection_ids": [...]}
  is_visible  boolean not null default true,
  sort_order  integer not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists banners (
  id          uuid primary key default gen_random_uuid(),
  text        text not null,
  link_label  text not null default '',
  link_href   text not null default '',
  is_active   boolean not null default true,
  starts_at   timestamptz,
  ends_at     timestamptz,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists occasions (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  description   text not null default '',
  href          text not null default '',        -- lien vers un filtre du catalogue ou une page
  media_id      uuid references media(id) on delete set null,
  sort_order    integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists instagram_posts (
  id            uuid primary key default gen_random_uuid(),
  media_id      uuid not null references media(id) on delete restrict,
  permalink     text not null default '',
  caption       text not null default '',
  sort_order    integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists stores (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique,
  name               text not null,
  address            text not null,
  city               text not null default '',
  phones             text[] not null default '{}',
  email              text not null default '',
  opening_hours      text not null default '',     -- vide = non communiqué (jamais inventé)
  latitude           double precision,
  longitude          double precision,
  location_verified  boolean not null default false,
  maps_query         text not null default '',     -- requête d'itinéraire
  media_id           uuid references media(id) on delete set null,
  sort_order         integer not null default 0,
  is_published       boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists site_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Demandes commerciales (données privées)
-- -----------------------------------------------------------------------------
create table if not exists quote_requests (
  id                     uuid primary key default gen_random_uuid(),
  company                text not null,
  full_name              text not null,
  phone                  text not null,
  email                  citext not null,
  products_wanted        text not null default '',
  quantity               text not null default '',
  budget                 text not null default '',
  occasion               text not null default '',
  desired_date           date,
  needs_personalization  boolean not null default false,
  message                text not null default '',
  status                 text not null default 'nouveau'
                         check (status in ('nouveau', 'en_cours', 'contacte', 'devis_envoye', 'traite', 'archive')),
  internal_notes         text not null default '',
  notification_status    text not null default 'en_attente'
                         check (notification_status in ('en_attente', 'envoyee', 'echec', 'non_configuree')),
  source_path            text not null default '',
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index if not exists quote_requests_status_idx on quote_requests(status, created_at desc);

create table if not exists contact_messages (
  id                   uuid primary key default gen_random_uuid(),
  full_name            text not null,
  email                citext not null,
  phone                text not null default '',
  subject              text not null default '',
  message              text not null,
  product_ref          text not null default '',
  store_slug           text not null default '',
  status               text not null default 'nouveau'
                       check (status in ('nouveau', 'en_cours', 'contacte', 'devis_envoye', 'traite', 'archive')),
  internal_notes       text not null default '',
  notification_status  text not null default 'en_attente'
                       check (notification_status in ('en_attente', 'envoyee', 'echec', 'non_configuree')),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists contact_messages_status_idx on contact_messages(status, created_at desc);

-- Limitation de débit anti-spam (clé = action + empreinte IP)
create table if not exists rate_limits (
  key           text primary key,
  window_start  timestamptz not null,
  hits          integer not null default 0
);

-- -----------------------------------------------------------------------------
-- Journal & rapport d'import
-- -----------------------------------------------------------------------------
create table if not exists audit_logs (
  id          bigserial primary key,
  profile_id  uuid references profiles(id) on delete set null,
  actor_email text not null default '',
  action      text not null,          -- create, update, delete, publish, import, login...
  entity      text not null,          -- product, category, ...
  entity_id   text,
  summary     text not null default '',
  diff        jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on audit_logs(created_at desc);
create index if not exists audit_logs_entity_idx on audit_logs(entity, entity_id);

create table if not exists data_issues (
  id           uuid primary key default gen_random_uuid(),
  entity       text not null,
  entity_ref   text not null default '',
  severity     text not null default 'info' check (severity in ('info', 'attention', 'bloquant')),
  message      text not null,
  source_page  integer,
  resolved     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Triggers updated_at
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','media','categories','collections','products','product_variants',
    'chocolate_recipes','homepage_sections','banners','occasions','instagram_posts','stores',
    'site_settings','quote_requests','contact_messages','data_issues']
  loop
    execute format('drop trigger if exists trg_%1$s_updated on %1$s', t);
    execute format('create trigger trg_%1$s_updated before update on %1$s
                    for each row execute function set_updated_at()', t);
  end loop;
end $$;

-- Données de référence
insert into roles(key, label, description) values
  ('admin',  'Administrateur', 'Accès complet, y compris comptes, paramètres et suppressions.'),
  ('editor', 'Éditeur',        'Gestion des contenus, produits et demandes. Pas de gestion des comptes ni des paramètres.')
on conflict (key) do update set label = excluded.label, description = excluded.description;
