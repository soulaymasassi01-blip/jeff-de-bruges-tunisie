# Installation et mise en ligne

## 1. Développement local

Voir le [README](../README.md#démarrage-rapide-développement). En résumé : `npm install`, `.env.local` copié depuis `.env.example`, `npm run db:setup`, `npm run admin:create`, `npm run dev`.

## 2. Production : Vercel + Supabase

### 2.1 Supabase (base de données et images)

1. Créez un projet Supabase, de préférence dans une région européenne proche de la Tunisie (Francfort ou Paris).
2. **Connect > Session pooler** (port **5432**, hôte `aws-0-<région>.pooler.supabase.com`) : copiez l'URL. Elle servira de `DATABASE_URL`. N'utilisez pas le *Transaction pooler* (port 6543) : la bibliothèque `postgres` y envoie plusieurs requêtes à la suite sur une même connexion et certaines réponses restent bloquées, ce qui fige le build Vercel (« took more than 60 seconds »).
3. Depuis votre poste, avec cette URL dans `.env.local` :

   ```bash
   npm run db:migrate
   ```

   ```bash
   npm run db:seed
   ```

   ```bash
   npm run admin:create -- --email vous@exemple.tn --name "Votre nom" --role admin
   ```

   Les migrations doivent être exécutées **avec le même utilisateur que l'application** : la politique `app_owner_all` est accordée au rôle qui exécute la migration.
4. **Storage** : créez un bucket **public** nommé `medias`. L'application y écrit avec la clé `service_role`, côté serveur uniquement. Les originaux extraits du catalogue sont livrés dans `public/media/catalogue` et ne passent pas par ce bucket.
5. **Authentication** : rien à configurer. L'administration utilise sa propre authentification (voir [securite.md](securite.md)). L'API REST publique de Supabase ne donne accès qu'aux contenus publiés, en lecture seule.

### 2.2 Vercel

1. Importez le dépôt dans Vercel. Le framework Next.js est détecté automatiquement.
2. Renseignez les variables d'environnement (Production et Preview) :

| Variable | Valeur |
| --- | --- |
| `DATABASE_URL` | URL du pooler Supabase en mode session, port 5432 |
| `DATABASE_POOL_MAX` | `2` |
| `SITE_URL` | domaine final, par ex. `https://www.jeffdebruges.tn` |
| `SESSION_SECRET` | 48 caractères aléatoires (`openssl rand -base64 48`) |
| `STORAGE_DRIVER` | `supabase` |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | clé `service_role` (secrète) |
| `SUPABASE_STORAGE_BUCKET` | `medias` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | facultatif : notifications e-mail |

3. **Limite de taille des envois sur Vercel** : une requête est limitée à environ 4,5 Mo. Dans la médiathèque, envoyez donc les images une par une ou par petits lots (une photo de 2 à 3 Mo passe sans difficulté) ; un PDF de catalogue plus lourd doit être compressé ou déposé directement dans le bucket Supabase `medias`, puis référencé. Sur un serveur Node.js classique, la limite est de 45 Mo par envoi.
4. Déployez, puis rattachez le nom de domaine (**Settings > Domains**). Mettez `SITE_URL` à jour si le domaine change.
5. Vérifications après mise en ligne :
   - `/` et `/catalogue` s'affichent ;
   - `/admin` redirige vers la connexion et la connexion fonctionne ;
   - une demande de devis test apparaît dans **Demandes** ;
   - si SMTP est configuré, l'e-mail de notification est reçu ;
   - une image téléversée dans la médiathèque s'affiche ;
   - déclarez le site dans Google Search Console (code de vérification dans **Réglages > Référencement**), puis soumettez `/sitemap.xml`.

### 2.3 Autre hébergement (serveur Node.js)

`npm run build` puis `npm start` (port 3000, derrière un proxy HTTPS). Avec `STORAGE_DRIVER=local`, le dossier `STORAGE_LOCAL_DIR` doit être persistant et sauvegardé. Le cookie de session `__Host-jdb_session` exige HTTPS en production.

## 3. Cache et mises à jour

- Les pages publiques sont mises en cache (régénération toutes les 5 minutes au plus). Chaque enregistrement dans l'administration invalide immédiatement le cache : les changements sont visibles sur le site en quelques secondes.
- L'administration n'est jamais mise en cache (`no-store`) et n'est pas indexée (`noindex`, `robots.txt`).

## 4. Mettre à jour le code

1. `npm install`.
2. `npm run db:migrate` : seules les nouvelles migrations sont appliquées.
3. Déployez.

Ne relancez pas `db:seed -- --reset` en production : cette commande réécrit le catalogue depuis le PDF et annule les modifications faites dans l'admin.
