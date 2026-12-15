# Ce qui fonctionne et ce qui reste à fournir

## Fonctionne dès maintenant (testé)

- Site public complet : catalogue de 36 produits et 66 formats aux prix exacts du PDF, recherche, filtres, fiches, guide des chocolats, collections, idées cadeaux, boutiques, pages légales, référencement (sitemap, données structurées).
- Formulaires de devis et de contact : enregistrement en base, protection anti-spam, consultation et suivi dans l'admin, export CSV.
- Administration complète : produits, catégories, collections, guide des chocolats, médiathèque (téléversement, recadrage, remplacement, droits), page d'accueil, boutiques, demandes, import/export, prix groupés, rapport des données, journal, réglages, comptes et rôles.

## Fonctionne une fois les accès fournis

| Élément | À fournir | Où le saisir |
| --- | --- | --- |
| Hébergement | Compte Vercel, projet Supabase, nom de domaine | Voir [deploiement.md](deploiement.md) |
| Images téléversées en production | Bucket public `medias`, clé `service_role` | Variables `STORAGE_DRIVER=supabase`, `SUPABASE_*` |
| E-mails de notification et « mot de passe oublié » | Serveur SMTP (Brevo, Google Workspace…) et adresse d'expédition d'un domaine vérifié | Variables `SMTP_*`, `MAIL_FROM` ; destinataires dans **Réglages > Notifications** |
| Premier compte administrateur | Adresse e-mail de la personne responsable | `npm run admin:create` |

## Informations à confirmer par Jeff de Bruges Tunisie

Ces informations ne sont pas dans les sources : le site ne les invente pas et les affiche seulement une fois renseignées.

1. **Adresse e-mail officielle** : le catalogue en donne deux (p.27 et p.28). L'adresse `jeff.de.bruges.tunisie@gmail.com` est utilisée par défaut (**Réglages > Contact**).
2. **Horaires d'ouverture** des deux boutiques (**Boutiques**).
3. **Coordonnées GPS** vérifiées des boutiques, pour afficher la carte (**Boutiques**).
4. **Numéro WhatsApp** professionnel et confirmation (**Réglages > WhatsApp**).
5. **Page Facebook** : URL exacte (**Réglages > Réseaux sociaux**).
6. **Droits des images** : valider l'utilisation sur le web des photos du catalogue (**Médiathèque**, filtre « À vérifier »).
7. **Catalogue PDF téléchargeable** : fournir une version sans l'annotation de travail de la page 6, la déposer dans la médiathèque, puis l'activer (**Réglages > Catalogue PDF**).
8. **Mentions légales** : raison sociale, forme juridique, identifiant fiscal, adresse du siège, hébergeur (**Réglages > Textes légaux**, mentions entre crochets).
9. **Points du rapport des données** : 2 bloquants (les points 1 et 7 ci-dessus), 8 à vérifier (poids, attributions de photos, familles de chocolats) — voir [rapport-donnees.md](rapport-donnees.md).
10. **Photos manquantes** : 8 chocolats du guide (Divins Desserts et Giandujas) n'ont pas de photo individuelle.

## Non inclus (évolutions possibles)

- Versions arabe (avec mise en page de droite à gauche) et anglaise : la structure est prête (`src/i18n`, champ `i18n` des produits), les traductions sont à fournir.
- Synchronisation automatique avec Instagram : nécessite un compte professionnel Meta et une application validée. La galerie est gérée à la main dans l'admin.
- Vente en ligne et paiement : hors du périmètre d'un site vitrine.
- Double authentification pour l'administration.
