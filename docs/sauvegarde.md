# Sauvegarde et restauration

Trois éléments sont à sauvegarder :

1. la **base de données** : produits, prix, contenus, demandes, comptes, journal ;
2. les **images téléversées** depuis l'admin (bucket Supabase `medias` ou dossier `STORAGE_LOCAL_DIR`) ;
3. le **code**, versionné dans Git.

Les images extraites du catalogue sont dans le code (`public/media/catalogue`).

## 1. Sauvegardes automatiques (Supabase)

- **Offre gratuite** : pas de sauvegarde quotidienne restaurable par vous-même. Mettez en place la sauvegarde manuelle ci-dessous, au moins une fois par semaine.
- **Offre Pro et au-delà** : sauvegarde quotidienne automatique conservée 7 jours (**Database > Backups**). Option *Point-in-Time Recovery* pour revenir à une minute précise.

## 2. Sauvegarde manuelle de la base

Avec les outils PostgreSQL (`pg_dump` en version 15 ou plus récente) et l'URL de **connexion directe** (port 5432, pas le pooler 6543) :

```bash
pg_dump "postgres://postgres:MOT_DE_PASSE@db.REF.supabase.co:5432/postgres" --schema=public --no-owner --no-privileges -Fc -f jdb-$(date +%Y-%m-%d).dump
```

Conservez les fichiers hors de Supabase : disque chiffré, stockage d'entreprise… Ils contiennent des données personnelles (demandes de devis) : limitez-en l'accès.

## 3. Sauvegarde fonctionnelle depuis l'administration

Sans outil technique, un administrateur peut télécharger :

- **Import / export > Catalogue complet (JSON)** : tous les produits, variantes, catégories, collections et noms d'images ;
- **Demandes > Exporter en CSV** : demandes de devis et messages.

Ces exports ne remplacent pas une sauvegarde de la base (comptes, journal, contenus de la page d'accueil), mais permettent de reconstituer le catalogue.

## 4. Images téléversées

- **Supabase Storage** : téléchargez le bucket `medias` depuis le tableau de bord (**Storage**), ou avec la CLI Supabase.
- **Stockage local** : copiez le dossier `STORAGE_LOCAL_DIR`, par défaut `storage/uploads`.

## 5. Restauration

1. Créez une base vide, ou un nouveau projet Supabase.
2. Restaurez la sauvegarde :

   ```bash
   pg_restore --no-owner --no-privileges -d "postgres://…:5432/postgres" jdb-AAAA-MM-JJ.dump
   ```

3. Lancez `npm run db:migrate`. Cette étape réapplique les politiques RLS pour le rôle de l'application si celui-ci a changé.
4. Remettez les fichiers du bucket `medias`.
5. Mettez à jour `DATABASE_URL` dans Vercel et redéployez.

**Testez une restauration au moins une fois**, sur un projet de test, avant d'en avoir besoin.
