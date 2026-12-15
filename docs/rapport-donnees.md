# Rapport des données

## 1. Sources

| Source | Statut | Utilisation |
| --- | --- | --- |
| PDF *Catalogue cadeaux entreprise 2026/2027* (28 pages) | Lu intégralement | **Source unique** des produits, prix, poids, collections, du guide des chocolats, des coordonnées des boutiques et de toutes les images |
| Cahier des charges | Lu | Coordonnées (adresses, téléphones, e-mail `jeff.de.bruges.tunisie@gmail.com`), compte Instagram, charte de couleurs |
| jeff-de-bruges.com | **Inaccessible** depuis l'environnement de développement (réseau restreint) | Rien n'en a été repris : ni texte, ni image, ni produit français |
| Instagram @jeffdebrugestunisie | **Inaccessible** (même raison) | Seul le lien vers le compte est utilisé |

La direction visuelle repose sur la charte décrite dans le cahier des charges : turquoise, chocolat, crème, beige et cuivre ; titres à empattements et texte en linéale. Elle reprend aussi les couleurs et les logos relevés dans le PDF. Le logo n'a pas été redessiné : il est extrait tel quel de la 4e de couverture.

## 2. Données importées

| Élément | Nombre |
| --- | --- |
| Produits (tous publiés) | 36 |
| Formats / variantes avec prix | 66 (aucun prix manquant) |
| Chocolats du guide de dégustation (sans prix) | 65 |
| Catégories | 9 |
| Collections | 12 |
| Images extraites du PDF | 114 (55 produits et ambiances, 57 chocolats, 2 logos) |

- Les prix sont stockés en millimes entiers et affichés au format du catalogue (`50,500 DT`).
- Les libellés exacts des étiquettes de prix sont conservés dans `data/catalogue/catalogue.json` (champ `price_text`).
- Aucune information absente du PDF n'a été ajoutée : disponibilité, stock, conservation, ingrédients des présentations, horaires et coordonnées GPS restent « non renseignés ».

### Catégories

| Catégorie | Produits |
| --- | --- |
| Nos chocolats | 0 |
| Ballotins | 1 |
| Céramique | 15 |
| Boîtes & coffrets | 4 |
| Verre soufflé | 10 |
| Présentations artisanales | 0 |
| Spécialités | 3 |
| Cuivre | 2 |
| Bois | 1 |

### Collections

| Collection | Type | Produits |
| --- | --- | --- |
| Les ballotins | permanente | 1 |
| Boîtes cacao bleu et marron | permanente | 1 |
| Boîtes spécialités | permanente | 1 |
| Boîtes Macao bambou | permanente | 2 |
| Les Giandujas | permanente | 1 |
| Les Divins Desserts | permanente | 1 |
| Les Juliettes | permanente | 1 |
| Céramique blanche | artisanale | 9 |
| Céramique bleue | artisanale | 6 |
| Verre soufflé | artisanale | 10 |
| Cuivre | artisanale | 2 |
| Plateaux en bois | artisanale | 1 |

## 3. Incohérences et points à valider

Ces points figurent aussi dans l'administration (**Rapport des données**), où ils peuvent être marqués comme résolus. Aucun n'a été corrigé en silence : la valeur retenue est indiquée à chaque fois.

| Gravité | Élément | Page | Constat et décision |
| --- | --- | --- | --- |
| Bloquant | `page-6` | 6 | Le PDF contient une annotation de travail visible (icône de commentaire) en page 6 avec le texte « ajouter les photos we transfer ». Le téléchargement public du PDF est désactivé par défaut tant qu'une version nettoyée et validée n'est pas fournie. |
| Bloquant | `contact_email` | 27 | Deux adresses e-mail différentes figurent dans le catalogue : « contactjeffdebrugestunisie@gmail.com » (p.27, rubrique « Contactez ») et « jeff.de.bruges.tunisie@gmail.com » (p.28, 4e de couverture). L'adresse de la p.28 (celle du cahier des charges) est utilisée par défaut. Merci de confirmer l'adresse officielle. |
| À vérifier | `noir-amandeus…noir-satin` | 4 | Les 6 chocolats de la page 4 (droite) — Amandéus, Gavroche, Cabochon, Bagatelle, Velvet, Satin — n'ont pas de titre de famille. Ils ont été classés en « chocolats noirs » par continuité de mise en page. À confirmer. |
| À vérifier | `boite-metal-giandujas` | 8 | Poids incohérent : le texte indique « Une boîte de 28 pièces ~ 260 g », l'étiquette de prix indique « 265g (28 pièces) ». Valeur retenue : 265 g (étiquette de prix). |
| À vérifier | `les-divins-desserts` | 9 | Poids incohérents : le visuel indique « Les boîtes pâtissières, 250 g — 375 g », les étiquettes de prix indiquent T1 265 g et T2 395 g. Valeurs retenues : celles des étiquettes de prix. |
| À vérifier | `coupe-coquillage` | 15 | Attribution photo ambiguë : l'étiquette « Coupe coquillage 98.500dt — 200g » est placée près de la petite coupe, avec une flèche vers la grande coupe coquillage partiellement visible à droite. Photo principale retenue : la petite coupe. À confirmer. |
| À vérifier | `coupe-dzeta` | 25 | Attribution photo à confirmer : la page 25 présente deux produits (Coupe Dzeta 750 g, Coupe Kahena 550 g) avec une photo d'ambiance (gauche) et une photo produit (droite), sans indiquer laquelle est laquelle. Attribution provisoire : photo produit → Dzeta, photo d'ambiance → Kahena. |
| À vérifier | `whatsapp, facebook` | 28 | Aucun numéro WhatsApp professionnel n'est indiqué : le bouton WhatsApp reste désactivé. La 4e de couverture mentionne Facebook et Instagram « JeffDeBrugesTunisie » sans URL : seule l'URL Instagram fournie dans le cahier des charges est activée. |
| À vérifier | `horaires, coordonnees-gps` | 28 | Le catalogue ne donne ni horaires d'ouverture ni coordonnées GPS des boutiques. Aucun horaire n'est affiché ; la carte et l'itinéraire utilisent une recherche d'adresse tant que la position exacte n'est pas validée dans l'administration. |
| À vérifier | `droits` |  | Toutes les photographies proviennent du catalogue tunisien 2026/2027 ; leur statut de droits est « à vérifier » jusqu'à validation par Jeff de Bruges. Le site français et la page Instagram n'étaient pas accessibles depuis l'environnement de développement : aucun visuel n'en a été repris. |
| Information | `blanc-palet-jb-blanc` | 3 | Le « Palet JB blanc », classé parmi les chocolats blancs, est décrit comme « ganache intense de chocolat noir au cacao de Sao Tomé ». Transcrit tel quel. |
| Information | `asterisque` | 4 | L'astérisque (*) a deux sens dans le guide : renvoi « pourcentages de cacao ou de beurre de cacao dans les chocolats de couverture » (p.3) et « Chocolats saisonniers » (p.4). Les chocolats marqués d'un astérisque après leur nom sont enregistrés comme « saisonniers ». |
| Information | `boite-macao-bambou-*` | 7 | Orthographe : le titre de la page 7 indique « Boite Macao Bombou », les étiquettes de prix « Boite Macao bambou ». Libellé retenu : « Macao bambou ». |
| Information | `dessert-*, gianduja-*` | 8 | Les recettes des Divins Desserts (p.9) et des Giandujas (p.8) n'ont pas d'indication d'allergènes dans le catalogue : aucune n'est affichée. |
| Information | `vide-poche-pinia` | 16 | La photo de la page 16 (gauche) montre deux pièces : le vide-poche Pinia (étiqueté) et une coupe sur pied bleue non étiquetée. Seul le vide-poche a été recadré et associé. |
| Information | `bougeoir-oursin` | 18 | Orthographe : le catalogue indique « Bougeoire oursin ». Libellé retenu : « Bougeoir oursin ». |
| Information | `bonbonniere-verre-souffle` | 20 | Le catalogue nomme ce produit simplement « Bonbonnière ». Libellé retenu : « Bonbonnière en verre soufflé », pour le distinguer des bonbonnières céramique, cylindre et Sougui. |
| Information | `coupe-kahena` | 25 | Prix conservé tel quel : la Coupe Kahena (550 g) est plus chère (578,000 DT) que la Coupe Dzeta (750 g, 495,000 DT). Écart probablement lié à la pièce en cuivre ; à confirmer. |
| Information | `disponibilite` |  | Le catalogue ne précise ni disponibilité, ni stock, ni conservation, ni ingrédients pour les présentations artisanales : ces champs sont laissés vides (« non renseigné »). |
| Information | `prix` |  | Prix conservés tels quels malgré des terminaisons inhabituelles : Présentoir coquillage T1 182,450 DT ; Bol ajouré T2 69,800 DT et T3 84,700 DT ; Bonbonnière cylindre 179,900 DT ; Assiette trois boules 194,700 DT. |

## 4. Images

- **Extraction** : les images ont été extraites des objets image du PDF par `scripts/assets/build_catalogue_assets.py`. Elles sont recadrées sans retouche, sans génération et sans modification des produits, puis converties en WebP.
- **Chocolats du guide** : chaque chocolat est découpé dans la planche du catalogue, dont le fond est déjà blanc. Les fragments voisins (texte, bord d’un autre chocolat) sont blanchis. Le chocolat lui-même n’est pas retouché.
- **Inventaire complet** : `data/exports/inventaire-ressources.csv`. Pour chaque fichier, il donne la page source, les dimensions, le poids, le texte alternatif, le statut des droits et les produits associés.
- **Droits** : tous les visuels sont marqués « à vérifier » jusqu'à validation par Jeff de Bruges. Le statut se change dans la médiathèque. Une image passée en « Refusé » disparaît du site.
- **Images manquantes** : chaque produit publié a au moins une photo issue du catalogue. Huit chocolats du guide n'ont pas de photo individuelle dans le PDF : les 4 Divins Desserts et les 4 Giandujas, présentés uniquement en boîte. Ils affichent un emplacement « Photo à venir ». Sans emplacement vérifié, la carte d'une boutique est remplacée par un motif neutre aux couleurs de la marque. Aucune fausse photo n'est utilisée.

## 5. Fichiers livrés

| Fichier | Contenu |
| --- | --- |
| `data/catalogue/catalogue.json` | données structurées extraites du PDF (source du chargement initial) |
| `data/catalogue/media-manifest.json` | manifeste des images extraites |
| `data/exports/produits-variantes.csv` / `.json` | produits et variantes avec prix |
| `data/exports/guide-chocolats.csv` | guide de dégustation |
| `data/exports/inventaire-ressources.csv` | inventaire des images |
