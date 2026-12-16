# Guide de l'administration

L'administration est disponible à l'adresse **/admin** du site, par exemple `https://www.votre-domaine.tn/admin`. Elle ne demande aucune compétence technique : chaque enregistrement est visible sur le site en quelques secondes.

## Se connecter

- Saisissez votre adresse e-mail et votre mot de passe (12 caractères minimum, avec des lettres et des chiffres).
- Après 5 erreurs, le compte est bloqué 15 minutes.
- **Mot de passe oublié** : un lien valable 1 heure est envoyé par e-mail, si l'envoi d'e-mails est configuré. Sinon, un administrateur peut générer ce lien dans **Utilisateurs**.
- Deux rôles :
  - **Administrateur** : accès complet.
  - **Éditeur** : produits, contenus, médias et demandes. Pas d'accès aux réglages, aux comptes, aux suppressions définitives ni à la mise à jour groupée des prix.

## Tableau de bord

Il affiche le nombre réel de produits, de demandes nouvelles et d'images à vérifier, les dernières demandes et les dernières modifications. La liste **À faire** signale ce qui reste à compléter : horaires, WhatsApp, e-mails, droits des images…

## Produits

- **Liste** : recherche, filtres (statut, collection, catégorie, « sans photo ») et onglets Publiés / Brouillons / Archivés.
- **Actions groupées** : cochez des produits, puis Publier, Passer en brouillon, Archiver, Mettre en avant ou Supprimer (administrateur).
- **Fiche produit** :
  - nom, sous-titre, description et informations complémentaires (uniquement des informations vérifiées) ;
  - **formats / variantes** : libellé, prix au format `50,500` (dinars,millimes), poids, nombre de pièces, référence. Un prix vide s'affiche « Prix sur demande » ;
  - **images** : choisissez-les dans la médiathèque ou téléversez-les directement ; réorganisez-les avec les flèches ; la première image est l'image principale ;
  - **statut** : Brouillon (invisible), Publié ou Archivé (retiré du site, conservé) ;
  - **disponibilité** : laissez « Non renseignée » tant qu'elle n'est pas confirmée ;
  - catégories, collections, mise en avant, ordre, référencement (titre et description avec compteur de caractères).
- **Aperçu** : visualise un brouillon tel qu'il apparaîtra, sans le publier.
- **Dupliquer** : crée une copie en brouillon.
- Un produit ne peut pas être publié sans au moins un format.
- Chaque changement de prix est enregistré dans le **Journal**.

## Catégories, collections, guide des chocolats

- **Catégories** : deux niveaux au maximum. Une catégorie qui contient des produits ou des sous-catégories ne peut pas être supprimée.
- **Collections** :
  - type Permanente, Artisanale (« d'exception ») ou Saisonnière ;
  - dates de début et de fin facultatives ;
  - univers de couleurs relevés dans le catalogue ;
  - image de couverture.
  - Pour rattacher un produit à une collection, cochez la collection dans la fiche du produit.
- **Guide des chocolats** : les chocolats à l'unité (famille, description, allergènes, saisonnier). Ils n'ont jamais de prix.

## Médiathèque

- **Ajouter** : glissez-déposez jusqu'à 30 images à la fois (JPEG, PNG, WebP, AVIF ; 12 Mo maximum chacune) ou un PDF. Les images sont converties automatiquement en WebP optimisé.
- Pour chaque média :
  - **texte alternatif** : une phrase qui décrit l'image, pour l'accessibilité et le référencement ;
  - **droits** : *À vérifier*, *Validés* ou *Refusé*. Une image « Refusé » est masquée du site ;
  - **provenance** ;
  - **recadrage** : tracez la zone à conserver ;
  - **remplacement** : le nouveau fichier remplace l'ancien partout où il est utilisé.
- La liste **Utilisation** indique où l'image apparaît. Une image utilisée ne peut pas être supprimée.

## Page d'accueil

- **Sections** : modifiez les textes, les boutons (lien interne comme `/catalogue`, `https://…`, `mailto:` ou `tel:`) et les visuels. Choisissez les collections ou les produits affichés. Masquez une section ou changez son ordre.
- **Bandeau d'annonce** : message en haut du site, avec dates d'affichage facultatives.
- **Occasions** : les vignettes « L'art d'offrir » et la page Idées cadeaux.
- **Galerie Instagram** : choisissez les visuels affichés, avec le lien de la publication si vous le souhaitez. Le site n'est pas relié automatiquement à Instagram.

## Boutiques

Adresse, téléphones (un par ligne), e-mail, photo.

- **Horaires** : tant qu'ils sont vides, le site affiche « Appelez la boutique ». N'indiquez que des horaires confirmés.
- **Présentation** : texte affiché sur la page de la boutique (`/boutiques/<adresse>`). Séparez les paragraphes par une ligne vide.
- **Page de la boutique** : chaque boutique publiée a sa propre page (photo, coordonnées, horaires, plan d'accès si l'emplacement est vérifié). La fiche d'El Menzah 5 a été complétée depuis la page officielle jeff-de-bruges.com ; sa photo est marquée « à vérifier » dans la médiathèque.
- **Carte** : saisissez la latitude et la longitude relevées sur place, puis cochez « emplacement vérifié ». La carte n'apparaît qu'à cette condition. Le bouton « Itinéraire » utilise toujours le champ « Recherche d'itinéraire ».

## Demandes

- Deux onglets : **Demandes de devis** (entreprises) et **Messages de contact**. Le chiffre dans le menu indique les demandes nouvelles.
- Ouvrez une demande pour :
  - appeler le client ou lui répondre par e-mail en un clic ;
  - changer son **statut** : Nouveau, En cours, Contacté, Devis envoyé, Traité ou Archivé ;
  - ajouter des **notes internes**, jamais visibles par le client.
- L'historique des changements s'affiche sous la demande.
- **Exporter en CSV** : le fichier s'ouvre dans Excel et respecte le filtre de statut choisi.

## Import / export

- **Exporter** le catalogue en CSV (une ligne par variante) ou en JSON (sauvegarde complète du catalogue).
- **Importer** :
  1. Partez de l'export et modifiez-le dans Excel. Enregistrez-le en « CSV UTF-8 ».
  2. Choisissez le fichier, puis cliquez sur **Analyser le fichier**.
  3. L'analyse affiche les produits créés et mis à jour, les prix modifiés (avant / après), les avertissements et les erreurs (doublons, prix illisibles, catégories inconnues…).
  4. Si rien ne bloque, confirmez l'import.
  - Un import ne supprime jamais rien. Les nouveaux produits sont créés en brouillon.
- **Mise à jour groupée des prix** (administrateur) :
  1. Choisissez un pourcentage, un périmètre (tout le catalogue, une collection ou une catégorie) et un arrondi.
  2. Cliquez sur **Prévisualiser**.
  3. Appliquez.
  - Chaque prix modifié est consigné dans le journal.

## Rapport des données

Points relevés lors de la reprise du catalogue PDF : incohérences de poids, attributions de photos à confirmer, informations manquantes… Rien n'a été corrigé automatiquement. Une fois un point traité, cliquez sur **Marquer comme résolu**. Des contrôles automatiques signalent aussi les produits sans photo, les images sans texte alternatif, etc.

## Journal

Historique de toutes les modifications (qui, quoi, quand), consultable et filtrable.

## Réglages (administrateur)

| Section | Contenu |
| --- | --- |
| Général | nom du site, signature, lien vers le site Jeff de Bruges France |
| Contact | e-mail et téléphone principal |
| Réseaux sociaux | liens Instagram et Facebook (un lien vide n'est pas affiché) |
| WhatsApp | numéro et case de confirmation : le bouton n'apparaît qu'une fois la case cochée |
| Notifications | destinataires des e-mails de nouvelles demandes, avec l'état de la configuration e-mail |
| Catalogue PDF | choix du PDF et case « Publication validée » : le bouton de téléchargement n'apparaît qu'à cette condition |
| Référencement | titre et description par défaut, image de partage, vérification Google |
| Textes légaux | mentions légales et confidentialité : complétez les informations entre crochets |

## Utilisateurs (administrateur)

- **Créer un compte** : indiquez un mot de passe, ou laissez le champ vide pour obtenir un lien que la personne utilisera pour choisir son mot de passe. Le lien est valable 1 heure et n'est affiché qu'une fois.
- **Modifier un compte** : nom, rôle, activer ou désactiver. Désactiver un compte le déconnecte immédiatement.
- Il reste toujours au moins un administrateur actif. Vous ne pouvez pas retirer vos propres droits.
