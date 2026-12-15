# Jeff de Bruges Tunisie — site vitrine et back-office

Site vitrine du réseau Jeff de Bruges en Tunisie (boutiques El Menzah 5 et Carrefour La Marsa) avec un back-office pour gérer le catalogue, les contenus et les demandes.

- **Site public** : accueil, Nos chocolats (guide de dégustation), collections, catalogue filtrable, fiches produits, idées cadeaux, cadeaux d'entreprise avec demande de devis, univers, savoir-faire, boutiques, contact, pages légales, recherche.
- **Administration** (`/admin`) : produits et variantes, catégories, collections, guide des chocolats, médiathèque, page d'accueil, boutiques, demandes (devis et messages), import/export CSV, mise à jour groupée des prix, rapport des données, journal, réglages, utilisateurs.
- **Données** : les 36 produits, 66 variantes et 65 chocolats du *Catalogue cadeaux entreprise 2026/2027* (PDF fourni). Les prix sont stockés en millimes entiers (`50500` = 50,500 DT) et repris tels quels. Les incohérences relevées sont listées dans l'admin (« Rapport des données ») et dans [docs/rapport-donnees.md](docs/rapport-donnees.md).

## Démarrage rapide (développement)

Prérequis : Node.js 20 ou plus récent, PostgreSQL 15 ou plus récent (ou un projet Supabase).

```bash
npm install
```

```bash
cp .env.example .env.local   # puis renseignez DATABASE_URL, SITE_URL et SESSION_SECRET
```

Avec un PostgreSQL local, créez la base et les rôles (une seule fois) :

```bash
sudo -u postgres bash scripts/db-local-setup.sh
```

```bash
npm run db:setup          # migrations + catalogue + images
```

```bash
npm run admin:create -- --email vous@exemple.tn --name "Votre nom" --role admin
```

```bash
npm run dev               # http://localhost:3000 et http://localhost:3000/admin
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` / `npm run build` / `npm start` | Développement, compilation, serveur de production |
| `npm run db:migrate` | Applique les migrations de `db/migrations` (suivies dans `schema_migrations`) |
| `npm run db:seed` | Charge le catalogue (`data/catalogue/catalogue.json`) sans écraser les modifications faites dans l'admin |
| `npm run db:seed -- --reset` | Réécrit produits, variantes, catégories et collections depuis le catalogue |
| `npm run admin:create -- --email … --name … --role admin\|editor` | Crée ou réinitialise un compte |
| `npm run catalogue:export` | Régénère les exports de `data/exports/` (CSV et JSON) |
| `npm run assets:build` | Ré-extrait et recadre les images du PDF (Python 3, PyMuPDF, Pillow, NumPy) |
| `npm run typecheck` / `npm run lint` | Vérifications TypeScript et ESLint |
| `npm run test:e2e` | Tests de bout en bout Playwright (base locale peuplée requise) |

## Architecture

| Élément | Choix |
| --- | --- |
| Application | Next.js 15 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styles et animations | Tailwind CSS 4 ; Framer Motion (galerie produit, panneau de filtres mobile) ; révélations au défilement en CSS, désactivées avec `prefers-reduced-motion` |
| Données | PostgreSQL (Supabase en production), accès **uniquement côté serveur** avec `postgres` ; Row Level Security forcée sur toutes les tables |
| Authentification | Comptes en base, mots de passe bcrypt, sessions opaques en cookie `HttpOnly`, rôles administrateur et éditeur — voir [docs/securite.md](docs/securite.md) |
| Médias | Conversion en WebP avec sharp ; stockage sur disque local ou Supabase Storage |
| E-mails | SMTP (nodemailer), facultatif |
| Hébergement | Vercel + Supabase — voir [docs/deploiement.md](docs/deploiement.md) |

Arborescence :

```
src/app/(site)/        pages publiques           src/app/admin/        back-office
src/app/actions/       formulaires publics       src/app/admin/actions actions serveur de l'admin
src/components/        composants                src/lib/              accès aux données, sécurité, utilitaires
src/i18n/              textes (FR, prêt AR/EN)   db/migrations/        schéma SQL et RLS
data/catalogue/        données extraites du PDF  data/exports/         CSV/JSON produits, inventaire des images
public/media/catalogue images extraites du PDF   tests/e2e/            tests Playwright
```

## Documentation

- [docs/deploiement.md](docs/deploiement.md) — installation, mise en ligne (Vercel + Supabase), variables d'environnement
- [docs/guide-administration.md](docs/guide-administration.md) — guide de l'administration pour l'équipe Jeff de Bruges
- [docs/rapport-donnees.md](docs/rapport-donnees.md) — sources, données importées, incohérences, inventaire des images
- [docs/securite.md](docs/securite.md) — sécurité, choix d'architecture de l'authentification, RLS
- [docs/sauvegarde.md](docs/sauvegarde.md) — sauvegarde et restauration
- [docs/tests.md](docs/tests.md) — tests et résultats
- [docs/configuration-restante.md](docs/configuration-restante.md) — ce qui reste à fournir ou valider avant la mise en ligne
