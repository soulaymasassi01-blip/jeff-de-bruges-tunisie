# Sécurité et choix d'architecture

## Principes

- **Aucun secret côté navigateur.** La base de données, la clé Supabase `service_role`, SMTP et le secret serveur ne sont lus que dans du code serveur. Les modules concernés sont marqués `server-only` : la compilation échoue s'ils sont importés dans un composant client. Aucune variable `NEXT_PUBLIC_*` n'est utilisée.
- **Aucune donnée métier dans `localStorage`.** Tout est en base PostgreSQL : produits, demandes, comptes, sessions, journal.
- **Validation serveur systématique** (zod) de chaque formulaire et de chaque action d'administration. La validation dans le navigateur n'est qu'un confort.

## Authentification de l'administration

Le cahier des charges proposait Supabase Auth. Nous avons choisi une authentification intégrée à l'application, pour les raisons suivantes :

1. **Pas de jeton dans le navigateur.** Supabase Auth côté client place des JWT lisibles par JavaScript. Ici, la session est un identifiant aléatoire de 256 bits, dans un cookie `HttpOnly`, `Secure` et `SameSite=Lax`. Le nom `__Host-` le rend non modifiable par un sous-domaine. La base ne stocke que l'empreinte SHA-256 du jeton : une fuite de la table des sessions ne permet pas de se connecter.
2. **Révocation immédiate.** Déconnexion, désactivation d'un compte ou changement de mot de passe suppriment les sessions en base. Un JWT reste valide jusqu'à son expiration.
3. **Portabilité.** Le site fonctionne avec n'importe quel PostgreSQL : Supabase, Neon, un serveur dédié. Il ne dépend pas d'un fournisseur d'identité.
4. **Rôles simples** (administrateur / éditeur) vérifiés sur le serveur dans chaque page et chaque action (`requireUser`). Le middleware ne fait qu'une redirection de confort : ce n'est pas lui qui protège.

Mesures complémentaires :

- **Mots de passe** : bcrypt (coût 12), 12 caractères minimum avec lettres et chiffres.
- **Force brute** : verrouillage du compte 15 minutes après 5 échecs, et limitation à 10 tentatives par adresse IP sur 10 minutes. Le message d'erreur est identique que le compte existe ou non.
- **Réinitialisation** : jeton à usage unique valable 1 heure, stocké sous forme d'empreinte. La réponse à « mot de passe oublié » est neutre, pour ne pas révéler les comptes existants.
- **Durée de session** : 7 jours.
- **CSRF** : les Server Actions de Next.js vérifient l'en-tête `Origin` ; les cookies sont `SameSite=Lax`.
- **Protection des comptes** : impossible de supprimer le dernier administrateur actif ou de retirer ses propres droits.
- **Journal** : connexions et toutes les modifications (avec l'ancien et le nouveau prix pour les changements de prix).

## Base de données et RLS

- **Row Level Security** activée et **forcée** (`FORCE ROW LEVEL SECURITY`) sur les 24 tables (`db/migrations/0002_rls.sql`).
- **Rôles publics Supabase** (`anon`, `authenticated`) :
  - lecture seule des contenus **publiés** (produits publiés, collections publiées…) ;
  - aucune écriture ;
  - aucun accès aux comptes, sessions, demandes, messages, réglages, au journal ni aux limites anti-spam.

  Même si la clé `anon` du projet était divulguée, l'API REST de Supabase ne permettrait de lire que ce que le site affiche déjà.
- **Application** : elle se connecte côté serveur avec le rôle propriétaire. La politique `app_owner_all` est limitée à ce rôle.
- **Requêtes** : toutes paramétrées (gabarits `postgres`), sans concaténation SQL.

## Formulaires publics (devis, contact)

- **Robots** : champ piège invisible ; jeton horodaté signé par HMAC, qui refuse les envois en moins de 3 secondes ou après 12 heures ; limite de 5 envois par adresse IP sur 10 minutes. Le jeton et l'empreinte IP utilisent `SESSION_SECRET`, obligatoire en production (32 caractères minimum).
- **Consentement** explicite au traitement des données, avec lien vers la politique de confidentialité.
- **E-mails** : notifications en texte brut, sans injection d'en-têtes. La réponse au client se fait par `Reply-To`.
- **Exports CSV** : les formules (`=`, `+`, `-`, `@`) sont neutralisées pour éviter l'injection dans Excel.

## Fichiers

- **Images** : type et taille vérifiés (12 Mo, 80 mégapixels maximum), décodage par sharp, réencodage en WebP. Les métadonnées EXIF (dont la position GPS) sont supprimées. Noms de fichiers aléatoires.
- **PDF** : 40 Mo maximum, signature `%PDF` vérifiée.
- **Fichiers locaux** : `/fichiers/…` ne sert qu'un fichier référencé dans la médiathèque. Les chemins sont normalisés, ce qui bloque la traversée de répertoires.

## En-têtes HTTP

- `Content-Security-Policy` :
  - scripts, styles et polices limités au domaine du site ;
  - images limitées au site et à Supabase Storage ;
  - cadres limités à Google Maps ;
  - `object-src 'none'`, `frame-ancestors 'self'`, `form-action 'self'`.
- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Administration :
  - `Cache-Control: no-store` ;
  - `X-Robots-Tag: noindex`, et exclusion dans `robots.txt`.

## Limites connues

- **CSP** : elle autorise `'unsafe-inline'` pour les scripts. Next.js injecte des scripts en ligne pour l'hydratation. Une CSP à nonces est possible, mais elle rendrait toutes les pages dynamiques et supprimerait le cache.
- **Double authentification (2FA)** : non incluse. Les comptes sont peu nombreux ; c'est une évolution possible.
