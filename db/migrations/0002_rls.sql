-- =============================================================================
-- Row Level Security
-- -----------------------------------------------------------------------------
-- Modèle de sécurité :
--  * L'application Next.js accède à la base UNIQUEMENT côté serveur, avec une
--    connexion privilégiée (DATABASE_URL, rôle propriétaire / service). Aucune
--    clé de base de données n'est envoyée au navigateur.
--  * RLS est activé sur TOUTES les tables. Les rôles publics de Supabase
--    (anon, authenticated) ne peuvent LIRE que les contenus publiés, et ne
--    peuvent RIEN écrire. Les données privées (comptes, sessions, demandes,
--    messages, journal) n'ont aucune politique : elles sont inaccessibles via
--    l'API REST publique de Supabase, même si la clé anon fuitait.
-- =============================================================================

-- En local (hors Supabase), on crée les rôles pour que les politiques s'appliquent.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

do $$
declare t text;
begin
  foreach t in array array['roles','profiles','sessions','password_reset_tokens','media','categories',
    'collections','products','product_variants','product_images','product_categories','product_collections',
    'chocolate_recipes','homepage_sections','banners','occasions','instagram_posts','stores','site_settings',
    'quote_requests','contact_messages','rate_limits','audit_logs','data_issues']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    -- Révoque tout accès direct par défaut pour les rôles publics
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
end $$;

-- Le propriétaire des tables (rôle de l'application) doit pouvoir tout faire malgré FORCE RLS
do $$
declare t text;
begin
  foreach t in array array['roles','profiles','sessions','password_reset_tokens','media','categories',
    'collections','products','product_variants','product_images','product_categories','product_collections',
    'chocolate_recipes','homepage_sections','banners','occasions','instagram_posts','stores','site_settings',
    'quote_requests','contact_messages','rate_limits','audit_logs','data_issues']
  loop
    execute format('drop policy if exists app_owner_all on %I', t);
    execute format('create policy app_owner_all on %I for all to current_user using (true) with check (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Lecture publique limitée aux contenus publiés
-- ---------------------------------------------------------------------------
grant select on categories, collections, products, product_variants, product_images,
  product_categories, product_collections, chocolate_recipes, homepage_sections, banners,
  occasions, instagram_posts, stores, media to anon, authenticated;

drop policy if exists public_read on categories;
create policy public_read on categories for select to anon, authenticated using (is_published);

drop policy if exists public_read on collections;
create policy public_read on collections for select to anon, authenticated using (is_published);

drop policy if exists public_read on products;
create policy public_read on products for select to anon, authenticated using (status = 'published');

drop policy if exists public_read on product_variants;
create policy public_read on product_variants for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.status = 'published'));

drop policy if exists public_read on product_images;
create policy public_read on product_images for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.status = 'published'));

drop policy if exists public_read on product_categories;
create policy public_read on product_categories for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.status = 'published'));

drop policy if exists public_read on product_collections;
create policy public_read on product_collections for select to anon, authenticated
  using (exists (select 1 from products p where p.id = product_id and p.status = 'published'));

drop policy if exists public_read on chocolate_recipes;
create policy public_read on chocolate_recipes for select to anon, authenticated using (is_published);

drop policy if exists public_read on homepage_sections;
create policy public_read on homepage_sections for select to anon, authenticated using (is_visible);

drop policy if exists public_read on banners;
create policy public_read on banners for select to anon, authenticated
  using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));

drop policy if exists public_read on occasions;
create policy public_read on occasions for select to anon, authenticated using (is_published);

drop policy if exists public_read on instagram_posts;
create policy public_read on instagram_posts for select to anon, authenticated using (is_published);

drop policy if exists public_read on stores;
create policy public_read on stores for select to anon, authenticated using (is_published);

-- Les images dont l'utilisation a été refusée ne sont jamais lisibles publiquement
drop policy if exists public_read on media;
create policy public_read on media for select to anon, authenticated using (rights_status <> 'refuse');
