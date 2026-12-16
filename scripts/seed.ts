/**
 * Importe les données initiales extraites du catalogue 2026/2027.
 *
 *   npm run db:seed            -> ajoute ce qui manque, NE MODIFIE PAS les contenus existants
 *   npm run db:seed -- --reset -> réécrit produits, variantes, collections, catégories depuis le catalogue
 *                                 (les demandes, messages, comptes et le journal ne sont jamais touchés)
 */
import postgres from "postgres";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnv } from "./load-env";

loadEnv();
const RESET = process.argv.includes("--reset");
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL manquant");
const sql = postgres(url, { max: 1, onnotice: () => {}, prepare: !/:6543\//.test(url), ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require" });

type Manifest = { key: string; file: string; width: number; height: number; size_bytes?: number; source_page: number; alt: string; source: string }[];
const root = process.cwd();
const cat = JSON.parse(readFileSync(join(root, "data/catalogue/catalogue.json"), "utf8"));
const manifest: Manifest = JSON.parse(readFileSync(join(root, "data/catalogue/media-manifest.json"), "utf8"));

const mediaIds = new Map<string, string>();
const count = { media: 0, categories: 0, collections: 0, products: 0, variants: 0, recipes: 0 };

async function seedMedia() {
  const recipeNames = new Map<string, string>(cat.recipes.map((r: { slug: string; name: string; family: string }) =>
    [`chocolat-${r.slug}`, `Chocolat ${r.family === "blanc" ? "blanc" : r.family === "lait" ? "au lait" : "noir"} ${r.name}`]));
  for (const m of manifest) {
    const folder = m.file.startsWith("/brand/") ? "marque" : m.file.includes("/chocolats/") ? "chocolats" : "catalogue";
    const alt = m.alt || recipeNames.get(m.key) || "";
    const ext = m.file.split(".").pop();
    const [row] = await sql<{ id: string; inserted: boolean }[]>`
      insert into media (storage, path, filename, mime_type, width, height, size_bytes, alt, source, source_page, rights_status, folder, notes)
      values ('static', ${m.file}, ${m.file.split("/").pop()!}, ${ext === "png" ? "image/png" : "image/webp"}, ${m.width}, ${m.height},
              ${m.size_bytes ?? null}, ${alt}, ${m.source}, ${m.source_page}, 'a_verifier', ${folder},
              'Extrait du catalogue PDF tunisien. Droits à confirmer par Jeff de Bruges.')
      on conflict (path) do update set width = excluded.width, height = excluded.height, size_bytes = excluded.size_bytes
      returning id, (xmax = 0) as inserted`;
    mediaIds.set(m.key, row.id);
    if (row.inserted) count.media++;
  }
}
const media = (key?: string | null) => {
  if (!key) return null;
  const id = mediaIds.get(key);
  if (!id) throw new Error(`Image inconnue dans le manifeste : ${key}`);
  return id;
};

async function seedTaxonomy() {
  const catIds = new Map<string, string>();
  for (const c of cat.categories) {
    const parent = c.parent ? catIds.get(c.parent)! : null;
    const [row] = RESET
      ? await sql<{ id: string }[]>`
          insert into categories (slug, name, description, parent_id, cover_media_id, sort_order)
          values (${c.slug}, ${c.name}, ${c.description}, ${parent}, ${media(c.cover)}, ${c.sort})
          on conflict (slug) do update set name = excluded.name, description = excluded.description,
            parent_id = excluded.parent_id, cover_media_id = excluded.cover_media_id, sort_order = excluded.sort_order
          returning id`
      : await sql<{ id: string }[]>`
          with ins as (insert into categories (slug, name, description, parent_id, cover_media_id, sort_order)
            values (${c.slug}, ${c.name}, ${c.description}, ${parent}, ${media(c.cover)}, ${c.sort})
            on conflict (slug) do nothing returning id)
          select id from ins union all select id from categories where slug = ${c.slug} limit 1`;
    catIds.set(c.slug, row.id); count.categories++;
  }
  const colIds = new Map<string, string>();
  for (const c of cat.collections) {
    const [row] = RESET
      ? await sql<{ id: string }[]>`
          insert into collections (slug, name, tagline, description, kind, theme, cover_media_id, sort_order, is_featured)
          values (${c.slug}, ${c.name}, ${c.tagline}, ${c.description}, ${c.kind}, ${c.theme}, ${media(c.cover)}, ${c.sort}, ${!!c.featured})
          on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, description = excluded.description,
            kind = excluded.kind, theme = excluded.theme, cover_media_id = excluded.cover_media_id, sort_order = excluded.sort_order,
            is_featured = excluded.is_featured
          returning id`
      : await sql<{ id: string }[]>`
          with ins as (insert into collections (slug, name, tagline, description, kind, theme, cover_media_id, sort_order, is_featured)
            values (${c.slug}, ${c.name}, ${c.tagline}, ${c.description}, ${c.kind}, ${c.theme}, ${media(c.cover)}, ${c.sort}, ${!!c.featured})
            on conflict (slug) do nothing returning id)
          select id from ins union all select id from collections where slug = ${c.slug} limit 1`;
    colIds.set(c.slug, row.id); count.collections++;
  }
  return { catIds, colIds };
}

async function seedProducts(catIds: Map<string, string>, colIds: Map<string, string>) {
  let order = 0;
  for (const p of cat.products) {
    order += 10;
    const existing = await sql<{ id: string }[]>`select id from products where slug = ${p.slug}`;
    if (existing[0] && !RESET) continue;
    await sql.begin(async (tx) => {
      const [row] = await tx<{ id: string }[]>`
        insert into products (slug, name, subtitle, description, details, status, is_featured, source_page, source_note, sort_order, published_at)
        values (${p.slug}, ${p.name}, ${p.subtitle ?? ""}, ${p.description}, ${p.details ?? ""}, 'published', ${!!p.featured},
                ${p.page}, ${`Catalogue cadeaux entreprise 2026/2027, p.${p.page}.${p.source_note ? " " + p.source_note : ""}`}, ${order}, now())
        on conflict (slug) do update set name = excluded.name, subtitle = excluded.subtitle, description = excluded.description,
          details = excluded.details, is_featured = excluded.is_featured, source_page = excluded.source_page,
          source_note = excluded.source_note, sort_order = excluded.sort_order
        returning id`;
      const pid = row.id;
      await tx`delete from product_variants where product_id = ${pid}`;
      await tx`delete from product_images where product_id = ${pid}`;
      await tx`delete from product_categories where product_id = ${pid}`;
      await tx`delete from product_collections where product_id = ${pid}`;
      let vo = 0;
      for (const v of p.variants) {
        vo += 10;
        const sku = `JDB-${p.slug.toUpperCase().slice(0, 28)}-${v.label.toUpperCase().replace(/[^A-Z0-9]+/g, "")}`.slice(0, 60);
        await tx`insert into product_variants (product_id, label, sku, price_millimes, weight_g, pieces_min, pieces_max, sort_order)
                 values (${pid}, ${v.label}, ${sku}, ${v.price}, ${v.weight_g ?? null}, ${v.pieces_min ?? null}, ${v.pieces_max ?? null}, ${vo})`;
        count.variants++;
      }
      let io = 0;
      for (const key of p.images) { io += 10; await tx`insert into product_images (product_id, media_id, sort_order) values (${pid}, ${media(key)}, ${io})`; }
      await tx`insert into product_categories (product_id, category_id) values (${pid}, ${catIds.get(p.category)!})`;
      await tx`insert into product_collections (product_id, collection_id) values (${pid}, ${colIds.get(p.collection)!})`;
    });
    count.products++;
  }
}

async function seedRecipes() {
  let order = 0;
  for (const r of cat.recipes) {
    order += 10;
    const mid = mediaIds.get(`chocolat-${r.slug}`) ?? null;
    const page = cat.families[r.family].page;
    const res = RESET
      ? await sql`insert into chocolate_recipes (slug, name, family, description, allergens, is_seasonal, media_id, source_page, sort_order)
          values (${r.slug}, ${r.name}, ${r.family}, ${r.description}, ${r.allergens}, ${!!r.seasonal}, ${mid}, ${page}, ${order})
          on conflict (slug) do update set name = excluded.name, family = excluded.family, description = excluded.description,
            allergens = excluded.allergens, is_seasonal = excluded.is_seasonal, media_id = excluded.media_id,
            source_page = excluded.source_page, sort_order = excluded.sort_order`
      : await sql`insert into chocolate_recipes (slug, name, family, description, allergens, is_seasonal, media_id, source_page, sort_order)
          values (${r.slug}, ${r.name}, ${r.family}, ${r.description}, ${r.allergens}, ${!!r.seasonal}, ${mid}, ${page}, ${order})
          on conflict (slug) do nothing`;
    count.recipes += res.count;
  }
}

async function seedStores() {
  for (const s of cat.stores) {
    await sql`insert into stores (slug, name, address, city, phones, email, maps_query, sort_order)
              values (${s.slug}, ${s.name}, ${s.address}, ${s.city}, ${s.phones}, '', ${s.maps_query}, ${s.sort})
              on conflict (slug) do nothing`;
  }
}

/** Complète les boutiques avec la fiche officielle jeff-de-bruges.com (champs encore vides seulement). */
async function seedStoreComplements() {
  const file = join(process.cwd(), "data", "boutiques", "complements-officiels.json");
  if (!existsSync(file)) return;
  type Extra = { slug: string; city: string; email: string; opening_hours: string; latitude: number; longitude: number; description: string;
    image?: { path: string; width: number; height: number; size_bytes: number; alt: string; source: string; rights_status?: string } };
  const extra = (JSON.parse(readFileSync(file, "utf8")) as { stores: Extra[] }).stores;
  for (const x of extra) {
    let mediaId: string | null = null;
    if (x.image) {
      const filename = x.image.path.split("/").pop()!;
      const [m] = await sql<{ id: string }[]>`select id from media where path = ${x.image.path}`;
      mediaId = m?.id ?? (await sql<{ id: string }[]>`insert into media (storage, path, filename, mime_type, width, height, size_bytes, alt, source, rights_status, folder)
        values ('static', ${x.image.path}, ${filename}, 'image/webp', ${x.image.width}, ${x.image.height}, ${x.image.size_bytes}, ${x.image.alt}, ${x.image.source}, ${x.image.rights_status ?? "a_verifier"}, 'boutiques')
        returning id`)[0].id;
    }
    await sql`update stores set
        city = case when city in ('', 'Tunis') then ${x.city} else city end,
        email = case when email = '' then ${x.email} else email end,
        opening_hours = case when opening_hours = '' then ${x.opening_hours} else opening_hours end,
        description = case when description = '' then ${x.description} else description end,
        latitude = coalesce(latitude, ${x.latitude}), longitude = coalesce(longitude, ${x.longitude}),
        location_verified = case when latitude is null then true else location_verified end,
        media_id = coalesce(media_id, ${mediaId})
      where slug = ${x.slug}`;
  }
}

async function seedEditorial(colIds: Map<string, string>) {
  await sql`insert into banners (text, link_label, link_href, sort_order)
            select 'Découvrez nos collections gourmandes et nos créations à offrir.', 'Voir les collections', '/collections', 0
            where not exists (select 1 from banners)`;

  const sections = [
    { key: "hero", label: "Bannière principale", eyebrow: "Chocolatier cacaoculteur", title: "L’art du chocolat, le plaisir d’offrir.",
      subtitle: "Découvrez l’univers gourmand et raffiné de Jeff de Bruges en Tunisie.",
      cta_label: "Découvrir nos chocolats", cta_href: "/nos-chocolats", cta2_label: "Explorer nos collections", cta2_href: "/collections",
      media: "chocolat-fondu", data: { secondary_media_id: media("ballotin-ouvert") } },
    { key: "universes", label: "Nos univers gourmands", eyebrow: "Nos univers gourmands", title: "Une collection pour chaque envie",
      subtitle: "Ballotins à composer, boîtes signatures et spécialités : laissez-vous guider.",
      data: { collection_ids: ["les-ballotins", "boites-cacao", "giandujas", "divins-desserts", "les-juliettes", "macao-bambou"].map((s) => colIds.get(s)) } },
    { key: "selection", label: "Sélection de produits", eyebrow: "Notre sélection", title: "Des créations à offrir",
      subtitle: "Une sélection de nos ballotins, boîtes et présentations artisanales.", cta_label: "Voir tout le catalogue", cta_href: "/catalogue",
      data: { product_ids: [] } },
    { key: "occasions", label: "L’art d’offrir", eyebrow: "L’art d’offrir", title: "Pour chaque moment, une attention gourmande",
      subtitle: "Anniversaires, mariages, naissances, Ramadan, Aïd ou remerciements : nos conseillers vous aident à composer le cadeau juste.",
      cta_label: "Toutes nos idées cadeaux", cta_href: "/idees-cadeaux" },
    { key: "exceptional", label: "Collections d’exception", eyebrow: "Collections d’exception", title: "Quand l’artisanat sublime le chocolat",
      body: "Céramique, verre soufflé, cuivre et bois : des pièces façonnées avec soin, garnies de chocolats Jeff de Bruges, pour un cadeau qui se garde bien après la dernière gourmandise.",
      data: { collection_ids: ["ceramique-blanche", "ceramique-bleue", "verre-souffle", "cuivre", "plateaux-en-bois"].map((s) => colIds.get(s)) } },
    { key: "business", label: "Cadeaux d’entreprise", eyebrow: "Cadeaux d’entreprise", title: "Remerciez vos collaborateurs, ravissez vos partenaires",
      body: "Coffrets, présentations artisanales et accompagnement sur mesure : chaque cadeau porte l’exigence de la qualité et l’authenticité qui nous tient à cœur.",
      cta_label: "Demander un devis", cta_href: "/cadeaux-entreprise#devis", media: "plateau-bois-dessus" },
    { key: "savoir_faire", label: "Le savoir-faire", eyebrow: "Chocolatier cacaoculteur", title: "Un bon chocolat, c’est du savoir-faire et de bons ingrédients",
      body: "Des ingrédients d’origine naturelle, sans huile de palme, et des pourcentages de cacao élevés.",
      cta_label: "Notre savoir-faire", cta_href: "/savoir-faire", media: "plantation-cacao" },
    { key: "stores", label: "Nos boutiques", eyebrow: "Nos boutiques en Tunisie", title: "Venez nous rendre visite",
      subtitle: "Deux adresses pour composer votre ballotin et découvrir nos créations." },
    { key: "instagram", label: "Galerie Instagram", eyebrow: "@jeffdebrugestunisie", title: "L’univers Jeff de Bruges en images",
      cta_label: "Suivez-nous sur Instagram", cta_href: "https://www.instagram.com/jeffdebrugestunisie/" },
  ];
  let o = 0;
  for (const s of sections) {
    o += 10;
    await sql`insert into homepage_sections (key, label, eyebrow, title, subtitle, body, cta_label, cta_href, cta2_label, cta2_href, media_id, data, sort_order)
      values (${s.key}, ${s.label}, ${s.eyebrow ?? ""}, ${s.title ?? ""}, ${s.subtitle ?? ""}, ${s.body ?? ""}, ${s.cta_label ?? ""},
              ${s.cta_href ?? ""}, ${s.cta2_label ?? ""}, ${s.cta2_href ?? ""}, ${media(s.media)}, ${sql.json((s.data ?? {}) as never)}, ${o})
      on conflict (key) do nothing`;
  }

  // Occasions : entrées commerciales configurables (aucune collection saisonnière inventée)
  const occasions = [
    ["anniversaires", "Anniversaires", "Un ballotin composé selon ses goûts, une boîte à partager.", "/idees-cadeaux?occasion=anniversaires", "ballotin-ouvert"],
    ["mariages", "Mariages", "Des présentations artisanales pour accompagner les grandes célébrations.", "/idees-cadeaux?occasion=mariages", "presentoirs-coquillage"],
    ["naissances", "Naissances", "Une attention douce pour accueillir un nouveau-né.", "/idees-cadeaux?occasion=naissances", "giandujas-ouverte"],
    ["ramadan", "Ramadan", "Des chocolats à partager autour de la table.", "/idees-cadeaux?occasion=ramadan", "coupe-feuille-verre"],
    ["aid", "Aïd", "Des présentations généreuses pour offrir et recevoir.", "/idees-cadeaux?occasion=aid", "coupe-pinia"],
    ["fetes-de-fin-d-annee", "Fêtes de fin d’année", "Boîtes et coffrets pour clore l’année avec gourmandise.", "/idees-cadeaux?occasion=fetes-de-fin-d-annee", "boites-specialites"],
    ["remerciements", "Remerciements", "Un merci qui se déguste.", "/idees-cadeaux?occasion=remerciements", "juliettes-boites"],
    ["cadeaux-professionnels", "Cadeaux professionnels", "Coffrets, rubans personnalisés et devis sur mesure.", "/cadeaux-entreprise", "plateau-bois-perspective"],
  ];
  o = 0;
  for (const [slug, name, desc, href, m] of occasions) {
    o += 10;
    await sql`insert into occasions (slug, name, description, href, media_id, sort_order)
              values (${slug}, ${name}, ${desc}, ${href}, ${media(m)}, ${o}) on conflict (slug) do nothing`;
  }

  // Galerie : photos du catalogue en attendant des publications Instagram autorisées
  const exists = await sql`select 1 from instagram_posts limit 1`;
  if (!exists.length) {
    const keys = ["ballotins-pile", "coupe-pinia", "juliettes-boites", "verre-souffle-ambiance", "giandujas-joyeux", "coupe-baroque", "divins-desserts-boite", "cuivre-ambiance"];
    o = 0;
    for (const k of keys) {
      o += 10;
      await sql`insert into instagram_posts (media_id, permalink, caption, sort_order)
                values (${media(k)}, 'https://www.instagram.com/jeffdebrugestunisie/', '', ${o})`;
    }
  }
}

async function seedSettingsAndIssues() {
  const legal = {
    mentions: `ÉDITEUR DU SITE
Raison sociale : [À compléter]
Forme juridique et capital : [À compléter]
Siège social : [À compléter]
Registre national des entreprises (RNE) : [À compléter]
Matricule fiscal : [À compléter]
Directeur de la publication : [À compléter]
Contact : jeff.de.bruges.tunisie@gmail.com

MARQUE
« Jeff de Bruges » et le logo Jeff de Bruges sont des marques de leur titulaire. Leur utilisation sur ce site est soumise à l'accord des responsables de la marque.

HÉBERGEMENT
Application : Vercel Inc. — vercel.com [adresse postale à compléter]
Base de données et fichiers : Supabase Inc. — supabase.com
[À adapter selon l'hébergement retenu]

PROPRIÉTÉ INTELLECTUELLE
Les textes, photographies et éléments graphiques de ce site sont protégés. Toute reproduction sans autorisation préalable est interdite.

PRIX
Les prix sont indiqués en dinars tunisiens (DT), toutes taxes comprises selon le catalogue en vigueur, sous réserve de disponibilité en boutique. Ce site ne permet pas la vente en ligne.`,
    privacy: `RESPONSABLE DU TRAITEMENT
[Raison sociale à compléter], joignable à l'adresse jeff.de.bruges.tunisie@gmail.com.

DONNÉES COLLECTÉES
Via les formulaires de contact et de demande de devis : nom, prénom, entreprise, téléphone, adresse e-mail et le contenu de votre demande (produits, quantités, budget, occasion, date souhaitée, message).
Aucune donnée bancaire n'est collectée. Aucun cookie publicitaire ou de mesure d'audience n'est déposé. Un cookie technique de session est utilisé uniquement pour l'espace d'administration.

FINALITÉS
Répondre à vos demandes d'information et de devis, et assurer le suivi commercial de ces demandes. Vos données ne sont ni vendues, ni cédées à des tiers.

DURÉE DE CONSERVATION
Les demandes sont conservées 3 ans à compter du dernier contact, puis supprimées. [Durée à valider]

VOS DROITS
Conformément à la loi organique n° 2004-63 du 27 juillet 2004 portant sur la protection des données à caractère personnel, vous disposez d'un droit d'accès, de rectification et d'opposition. Pour l'exercer, écrivez à jeff.de.bruges.tunisie@gmail.com.

SÉCURITÉ
Les données sont stockées sur des serveurs sécurisés ; l'accès est réservé aux personnes habilitées de Jeff de Bruges Tunisie.`,
    updated_on: "",
  };
  await sql`insert into site_settings (key, value) values ('legal', ${sql.json(legal)}) on conflict (key) do nothing`;

  const n = await sql`select 1 from data_issues limit 1`;
  if (!n.length) {
    for (const i of cat.issues) {
      await sql`insert into data_issues (entity, entity_ref, severity, message, source_page)
                values (${i.entity}, ${i.ref}, ${i.severity}, ${i.message}, ${i.page})`;
    }
  }
}

async function main() {
  await seedMedia();
  const { catIds, colIds } = await seedTaxonomy();
  await seedProducts(catIds, colIds);
  await seedRecipes();
  await seedStores();
  await seedStoreComplements();
  await seedEditorial(colIds);
  await seedSettingsAndIssues();
  await sql`insert into audit_logs (actor_email, action, entity, summary)
            values ('système', 'import', 'catalogue', ${`Import du catalogue 2026/2027${RESET ? " (réinitialisation)" : ""} : ${count.products} produits, ${count.variants} variantes, ${count.recipes} recettes, ${count.media} nouvelles images`})`;
  console.log(`Import terminé${RESET ? " (réinitialisation)" : ""} :`, count);
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
