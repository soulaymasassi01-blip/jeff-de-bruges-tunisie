# Tests

## Lancer les tests

Prérequis : base locale migrée et peuplée (`npm run db:setup`). Les tests créent leurs propres comptes (`e2e-admin@exemple.test`, `e2e-editeur@exemple.test`, base locale uniquement) et suppriment les données qu'ils créent.

```bash
npm run test:e2e
```

Le serveur est démarré automatiquement, ou réutilisé s'il tourne déjà sur le port 3000. Pour tester la version de production, lancez d'abord `npm run build && npm start`. Un rapport HTML est produit dans `test-results/rapport`.

## Couverture (30 tests, Playwright, Chromium)

| Domaine | Ce qui est vérifié |
| --- | --- |
| Parcours client | Accueil (titre, navigation, boutiques, lien vers le site français) ; aucun lien interne cassé sur 7 pages principales ; recherche tolérante aux fautes (« gianduija ») ; filtre budget (tous les prix affichés sous 50 DT) ; prix de la fiche produit identique à la base ; lien de devis prérempli ; absence de bouton WhatsApp non confirmé ; aucun prix dans le guide des chocolats ; ni horaires inventés ni carte non vérifiée ; 404 ; traversée de répertoires refusée ; PDF non publié inaccessible ; sitemap, robots, balises Open Graph, `lang="fr"` |
| Formulaires | Saisie conservée en cas d'erreur ; demande de devis enregistrée en base ; message de contact enregistré ; robot (champ piège) non enregistré |
| Administration | Redirection vers la connexion ; mauvais mot de passe refusé ; chiffres réels du tableau de bord ; changement de prix visible sur le site puis restauré, avec trace dans le journal ; prix illisible refusé ; statut et note interne d'une demande ; export CSV (BOM, neutralisation des formules) ; réimport de l'export sans erreur ni changement de prix ; import avec doublons et prix illisibles bloqué ; téléversement converti en WebP, texte alternatif, suppression ; WhatsApp affiché seulement après confirmation ; création de compte avec lien d'activation ; impossibilité de retirer ses propres droits |
| Permissions | Un éditeur n'accède ni aux réglages ni aux comptes ; la déconnexion révoque la session |
| Mobile (Pixel 7) | Pas de défilement horizontal sur 6 pages ; menu (ouverture, fermeture avec Échap), appel direct, panneau de filtres |

## Résultats (15 décembre 2026)

| Vérification | Résultat |
| --- | --- |
| `npm run typecheck` | 0 erreur |
| `npx eslint src tests scripts` | 0 erreur, 0 avertissement |
| `npm run build` | réussi : pages publiques statiques ou en cache (ISR), administration dynamique |
| `npm run test:e2e` sur le build de production | **30 / 30 réussis**, deux exécutions consécutives dont une sur serveur fraîchement démarré (environ 34 s chacune) |
| `npm audit` | 0 vulnérabilité |

## Observations

- **Serveur à froid** : juste après un démarrage, avec un cache d'images vide, certaines images de `/_next/image` ont mis jusqu'à 30 secondes à arriver dans un conteneur de 4 processeurs. Le serveur génère alors en même temps les miniatures et les pages préchargées par les liens visibles. Une fois les images en cache, elles s'affichent en moins d'une seconde.
  - Mesures prises : format AVIF désactivé (WebP seul, format des originaux), beaucoup moins coûteux en calcul ; le test des liens ne dépend plus du chargement des images.
  - Sur Vercel, l'optimisation des images est assurée par l'infrastructure de Vercel et n'occupe pas le serveur de l'application.
- **Non testé automatiquement** :
  - l'envoi réel d'e-mails (aucun serveur SMTP configuré) ;
  - le stockage Supabase (aucun projet fourni) : seul le stockage local a été exercé ;
  - le recadrage d'image, vérifié par un script ponctuel (zone de 50 % sur une image de 800 × 600 px → image WebP de 400 × 300 px) ;
  - les lecteurs d'écran.
- **Accessibilité** : l'accessibilité a été vérifiée par construction :
  - libellés visibles reliés aux champs ;
  - erreurs annoncées ;
  - navigation au clavier ;
  - focus visible ;
  - contrastes de la charte ;
  - `prefers-reduced-motion` respecté.

  Un audit avec un lecteur d'écran (NVDA ou VoiceOver) reste recommandé avant la mise en ligne.
