# Mes étiquettes

Projet : Arboris

Une ligne par étiquette. Chaque étiquette, sauf `id`, doit servir à afficher, filtrer ou trier sur au moins un écran du brief.

| Étiquette | Écran du brief qui l'affiche | Sert à (afficher, filtrer, trier) | Sorte de valeur (texte, nombre, vrai/faux) | Unique ? | Exemple |
| --- | --- | --- | --- | --- | --- |
| `id` | aucun | distinguer les fiches d'arbres | nombre | oui | 1 |
| `nom` | accueil, arbre | afficher le nom de l'arbre et le retrouver dans la liste des résultats | texte | non | `Érable` |
| `image` | accueil, arbre | afficher la photo ou l'illustration de l'arbre pour l'identifier visuellement | texte | non | `images/erable-sycomore.jpg` |
| `feuilleAiguille` | accueil, critères, options | filtrer les arbres selon qu'ils ont des aiguilles ou des feuilles | texte | non | `aiguilles` |
| `typeFeuille` | accueil, critères, options | filtrer les arbres selon s'ils ont des feuilles simples ou composées | texte | non | `simple` |
| `formeFeuille` | accueil, critères, options | filtrer les arbres selon s'ils ont des feuilles pennée ou palmée | texte | non | `palmee` |
| `dispositionRameaux` | accueil, critères, options | filtrer et afficher la disposition des feuilles sur le rameau | texte | non | `opposees` |
| `bordFeuille` | accueil, critères, options | filtrer et afficher le bord de la feuille pour comparer les espèces | texte | non | `lisse` |
| `hauteurMax` | arbre | afficher la hauteur maximale que l'arbre peut atteindre, en mètres | nombre | non | `35` |
| `persistant` | accueil, critères, options, arbre | filtrer les arbres qui gardent leur feuillage en hiver (persistant) ou le perdent (caduc), et l'afficher sur la fiche | vrai/faux | non | `false` |
| `credit` | arbre | afficher l'auteur et la licence de la photo, comme l'exigent les licences libres (CC BY, CC BY-SA) | texte | non | `Willow, CC BY 2.5` |
| `description` | arbre | afficher les informations détaillées sur l'arbre et ses caractéristiques | texte | non | `Grandes feuilles vertes claires, dessus des feuilles tous doux, arbre de grande taille (environ 20 m), ...` |
| `filtresActifs` | accueil, critères | afficher les critères sélectionnés et filtrer les résultats de manière dynamique | texte | non | `feuille, simple, opposées, denté` |
| `resultatCorrespondant` | accueil | trier et afficher les arbres correspondant aux filtres choisis | vrai/faux | non | `true` |

## Valeur `null` : critères qui ne s'appliquent pas

Les conifères (`"feuilleAiguille": "aiguilles"`) ont `null` pour `typeFeuille`, `formeFeuille`, `dispositionRameaux` et `bordFeuille`. `null` veut dire « ce critère ne concerne pas cette plante » : une aiguille n'a ni type, ni forme, ni disposition, ni bord comparables à ceux d'une feuille plane.

Règle pour le code de filtre (e3-3) :

1. Une fiche à `null` ne correspond **jamais** à une valeur cochée de ce critère (un conifère n'a pas un « bord lisse »).
2. **Exception** : si l'utilisateur a coché « Aiguilles », les critères de feuille ne s'appliquent qu'aux fiches à feuilles planes. Les conifères restent donc affichés.

Exemples :

| Cases cochées | Résultat |
| --- | --- |
| Bord lisse | feuillus au bord lisse (pas de conifères) |
| Aiguilles | les 4 conifères |
| Aiguilles + Feuille plane + Bord lisse | les 4 conifères + les feuillus au bord lisse |

Dans l'interface, quand seul « Aiguilles » est coché, les critères « Type de feuilles », « Disposition sur le rameau » et « Bord de la feuille » sont grisés et un message explique pourquoi (CSS `:has()`, sans JavaScript).
