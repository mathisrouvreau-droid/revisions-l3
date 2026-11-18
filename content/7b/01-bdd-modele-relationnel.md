# Bases de données et modèle relationnel

Ce chapitre pose le vocabulaire de toute la matière : à quoi sert une base de données, ce qu'est une table, une clé, un SGBD, et pourquoi on parle d'intégrité et de transactions. Tout le reste (SQL, Merise) s'appuie dessus.

## 1. Pourquoi des bases de données ?

Une **base de données** sert à **stocker, organiser et retrouver efficacement** des données. Chaque action numérique (message, achat, « like », mesure d'un capteur IoT) produit des données qu'il faut pouvoir exploiter.

### Des volumes énormes

Chiffres cités en cours : environ **400 millions de To créés chaque jour** (≈ 3,8 Po par seconde). IDC compte **129 Zo en 2023**, environ 180 Zo en 2025 et près de **394 Zo prévus en 2028** : le volume mondial double à peu près tous les 3 à 4 ans.

| Unité | Valeur | Ordre de grandeur |
|---|---|---|
| 1 Ko (kilo-octet) | \( 10^3 \) octets | un court texte |
| 1 Mo (méga-octet) | \( 10^6 \) octets | une photo |
| 1 Go (giga-octet) | \( 10^9 \) octets | un film HD |
| 1 To (téra-octet) | \( 10^{12} \) octets | un disque dur personnel |
| 1 Po (péta-octet) | \( 10^{15} \) octets | un centre de données |
| 1 Eo (exa-octet) | \( 10^{18} \) octets | |
| 1 Zo (zetta-octet) | \( 10^{21} \) octets | les données mondiales |

> [!ASTUCE]
> Les préfixes vont de 1000 en 1000 dans l'ordre **K M G T P E Z** : « **K**ilo **M**ange **G**âteaux **T**artes **P**uis **É**clairs **Z**en ».

### Repères historiques

| Année | Événement |
|---|---|
| 1968 | IBM met en production **IMS** pour le programme Apollo, un des premiers SGBD commerciaux (modèle hiérarchique) |
| 1970 | **Edgar F. Codd** (IBM) propose le **modèle relationnel** : des données rangées dans des tables liées |
| 1979 | **Oracle V2**, premier SGBD relationnel commercial utilisant **SQL** |
| vers 2009 | Le terme **NoSQL** (*Not Only SQL*) se popularise pour les bases non relationnelles |
| aujourd'hui | Les clouds (AWS, Azure, GCP) proposent des SGBD managés |

## 2. Enjeux et qualité de l'information

### Les enjeux actuels

- **Volume** : croissance exponentielle, jusqu'aux zettaoctets.
- **Performance** : traiter des flux massifs, parfois en temps réel.
- **Fiabilité** : cohérence, réplication, tolérance aux pannes.
- **Sécurité** : données sensibles, cyberattaques, RGPD.
- **Coût et énergie** : stockage, cloud, impact environnemental.

### Les critères de qualité de l'information

| Critère | Ce qu'il exige | Exemple de défaut |
|---|---|---|
| **Pertinence** | données utiles, à jour, adaptées au besoin | stocker le signe astrologique des clients d'une banque |
| **Disponibilité** | accès garanti (24 h/24, tolérance aux pannes) | site marchand en panne un jour de soldes |
| **Confidentialité** | accès réservé aux personnes autorisées | dossiers médicaux lisibles par tous les employés |
| **Efficience** | bon rapport performances / ressources / coûts | serveur surdimensionné pour 10 utilisateurs |
| **Intégrité** | pas d'altération, contraintes de cohérence respectées | une commande rattachée à un client inexistant |
| **Conformité** | respect des lois et normes (RGPD, ISO) | conserver des données personnelles sans finalité |

> [!ASTUCE]
> **P-D-C-E-I-C** : « **P**our **D**es **C**lients **E**xigeants, **I**l **C**alcule ». La synthèse Merise ajoute parfois la **fiabilité** : si on te la demande, c'est la même idée que l'intégrité (une donnée juste et digne de confiance).

## 3. Le modèle relationnel

Dans une base **relationnelle**, les données sont rangées dans des **tables liées entre elles**. Chaque table représente un type d'objet du monde réel (Client, Produit, Commande).

> [!DEFINITION] Table, ligne, colonne
> - **Table** (ou relation) : ensemble structuré de données sur un même sujet, par exemple `villes_france_free`.
> - **Colonne** (ou attribut, champ) : un type d'information, avec un type de données (nom, prix, date).
> - **Ligne** (ou tuple, enregistrement) : un enregistrement complet. Toutes les lignes d'une table ont la **même structure**.

| Vocabulaire « table » | Vocabulaire théorique | Vocabulaire Merise (chapitre 4) |
|---|---|---|
| table | relation | entité (ou association) |
| ligne | tuple, n-uplet | occurrence |
| colonne | attribut | propriété, attribut |

### Clé primaire et clé étrangère

> [!DEFINITION] Clé primaire (PRIMARY KEY)
> Colonne (ou groupe de colonnes) qui **identifie chaque ligne de façon unique**. Elle ne peut être **ni nulle, ni dupliquée**. C'est souvent un identifiant numérique (`id`), mais pas forcément : dans `france.db`, la clé de `departement` est `departement_code`, un texte.

> [!DEFINITION] Clé étrangère (FOREIGN KEY)
> Colonne qui **fait référence à la clé primaire d'une autre table**. Elle matérialise le lien entre deux tables : dans `commandes`, la colonne `client_id` pointe vers `clients.id`, donc toute commande est liée à un client existant.

Exemple du cours :

**clients**

| id | nom | ville |
|---|---|---|
| 1 | Alice | Angers |
| 2 | Bob | Tours |

**commandes**

| id | client_id | montant |
|---|---|---|
| 10 | 1 | 49,90 |
| 11 | 1 | 15,00 |
| 12 | 2 | 120,00 |

Alice (id 1) a passé deux commandes, Bob (id 2) une seule. La clé étrangère est **du côté « plusieurs »** : c'est la commande qui porte le numéro du client, jamais l'inverse (un client ne peut pas stocker une liste de commandes dans une seule case).

> [!DEFINITION] Clé composée
> Clé primaire formée de **plusieurs colonnes** : aucune ne suffit seule, mais leur combinaison est unique. Exemple : une chambre d'hôpital identifiée par (code du service, numéro de chambre), car il existe une chambre 12 dans chaque service.

### Les trois intégrités

| Intégrité | Règle | Ce qu'elle empêche |
|---|---|---|
| **de domaine** | chaque valeur respecte le type et les contraintes de sa colonne | un âge égal à « bonjour » ou à -5 |
| **d'entité** | la clé primaire est toujours unique et non nulle | deux clients avec l'id 1, un client sans id |
| **référentielle** | une clé étrangère pointe toujours vers une ligne qui existe | une commande du client 99 alors qu'il n'existe pas |

Ensemble, elles empêchent les incohérences logiques. Le professeur insiste : des contraintes bien posées **protègent la base même contre l'erreur d'un développeur**, qui reçoit une erreur au lieu de pouvoir enregistrer une donnée fausse.

> [!ATTENTION]
> L'intégrité référentielle interdit aussi de **supprimer** un client qui a encore des commandes (sinon les commandes pointeraient dans le vide). Et dans SQLite, elle n'est vérifiée que si l'on active `PRAGMA foreign_keys = ON;`.

### Avantages et limites du relationnel

| Avantages | Limites |
|---|---|
| modèle simple et formellement défini | moins adapté aux données très volumineuses ou très distribuées |
| forte cohérence des données | moins adapté aux données peu structurées |
| standardisé grâce à SQL | scalabilité horizontale plus complexe, coût élevé à grande échelle |
| très utilisé en applications de gestion | |

## 4. Le SGBD

> [!DEFINITION] SGBD (Système de Gestion de Base de Données)
> Logiciel qui **stocke, organise, sécurise et interroge** les données. Il fait l'intermédiaire entre les applications et les fichiers sur le disque : on ne touche jamais les fichiers directement, on passe par lui.

### Ce qui se passe quand on lance une requête

L'utilisateur écrit une requête SQL ; le SGBD la traite et renvoie **un résultat** (pas les fichiers bruts). Cinq composants interviennent :

1. **Analyseur** (*parser*) : vérifie la syntaxe et comprend la requête.
2. **Optimiseur** : choisit la meilleure stratégie d'exécution (ordre des jointures, index à utiliser).
3. **Moteur d'exécution** : parcourt réellement les données.
4. **Gestionnaire de stockage** : lit et écrit sur le disque (fichiers binaires découpés en **pages**, **index**, cache en RAM, écritures différées).
5. **Gestionnaire de transactions** : garantit la cohérence quand plusieurs utilisateurs travaillent en même temps.

> [!DEFINITION] Langage déclaratif
> SQL est **déclaratif** : on décrit **le résultat voulu** (« les villes de plus de 100 000 habitants »), et c'est le SGBD qui décide **comment** l'obtenir. À l'opposé, un langage impératif (C#, Python) décrit pas à pas comment faire.

> [!DEFINITION] Index
> Structure annexe (souvent un arbre B) qui permet de retrouver vite les lignes ayant une valeur donnée, comme l'index d'un livre. Il accélère les lectures mais ralentit un peu les écritures. La clé primaire est toujours indexée.

### Les transactions et les propriétés ACID

Une **transaction** est un ensemble d'opérations traité comme un tout (`BEGIN` … `COMMIT`, ou `ROLLBACK` pour tout annuler).

| Lettre | Propriété | Exemple : virement de 100 € |
|---|---|---|
| **A** | **Atomicité** | le débit et le crédit se font tous les deux, ou aucun |
| **C** | **Cohérence** | la base passe d'un état valide à un état valide : le total d'argent ne change pas |
| **I** | **Isolation** | deux virements simultanés ne se mélangent pas |
| **D** | **Durabilité** | une fois validé, le virement survit à une panne |

> [!ASTUCE]
> Atomicité = « **tout ou rien** » ; Durabilité = « **validé = gravé** ». Pour ne pas confondre Cohérence et Intégrité : la cohérence est la *propriété de la transaction* qui garantit que les contraintes d'intégrité restent respectées.

### Sécurité

Le SGBD gère les **utilisateurs, rôles et droits d'accès** (qui peut lire, modifier, supprimer quoi), protège contre les accès non autorisés et intègre **sauvegardes et restaurations**.

### Exemples de SGBD

| Famille | SGBD | Particularité |
|---|---|---|
| Relationnel | MySQL / MariaDB | très utilisés pour le Web |
| Relationnel | PostgreSQL | très complet, open source avancé |
| Relationnel | Oracle Database | très présent en entreprise |
| Relationnel | Microsoft SQL Server | écosystème Microsoft |
| Relationnel | **SQLite** | base locale dans **un seul fichier** (utilisée en TP et sur ce site) |
| NoSQL | MongoDB | documents |
| NoSQL | Redis | clé-valeur en mémoire |
| NoSQL | Cassandra | grandes volumétries distribuées (colonnes) |
| NoSQL | Neo4j | graphes |

| Critère | Relationnel | NoSQL |
|---|---|---|
| Schéma | strict | souple |
| Cohérence | forte (ACID) | souvent relâchée |
| Scalabilité | plutôt verticale (machine plus puissante) | très grande, horizontale (plus de machines) |
| Langage | SQL | variable selon le modèle |
| Modèles | tables | document, clé-valeur, graphe, colonnes |

> [!ATTENTION]
> Les bases du SQL sont communes à tous les SGBD relationnels, mais **chaque SGBD a ses spécificités** de syntaxe et de types (par exemple `LIMIT` en SQLite/MySQL/PostgreSQL, `TOP` en SQL Server).

## 5. Les types de données dans SQLite

SQLite n'a que **5 types de stockage réels** :

| Type | Contenu | Exemple |
|---|---|---|
| `NULL` | absence de valeur | altitude non renseignée |
| `INTEGER` | entier | population, âge |
| `REAL` | nombre à virgule | superficie, latitude |
| `TEXT` | chaîne de caractères | nom, code postal, date au format ISO |
| `BLOB` | binaire brut | image, fichier |

Si l'on déclare `VARCHAR(45)`, SQLite le stocke comme `TEXT` (on parle d'*affinité* de type). SQLite n'a **pas de type date** : on stocke un `TEXT` au format ISO `'AAAA-MM-JJ HH:MM'`, qui se trie correctement. Pas de booléen non plus : on utilise `INTEGER` 0 ou 1.

> [!ATTENTION]
> Un code (postal, de département, de commune) se stocke en **TEXT**, pas en nombre : `01` perdrait son zéro et `2A`, `2B` (Corse) ne sont pas des nombres. Règle simple : si on ne fait pas de calcul dessus, c'est probablement du texte.

## 6. La base du TP : `france.db`

Tous les exercices SQL du site tournent sur cette base SQLite.

| Table | Lignes | Clé primaire | Colonnes utiles |
|---|---|---|---|
| `departement` | 101 | `departement_code` (TEXT) | `departement_nom`, `departement_nom_uppercase`, `departement_slug` |
| `villes_france_free` | 36 699 | `ville_id` (INTEGER) | `ville_departement` (clé étrangère), `ville_nom`, `ville_nom_reel`, `ville_code_postal`, `ville_population_1999`, `ville_population_2010`, `ville_population_2012`, `ville_surface` (km²), `ville_zmin`, `ville_zmax` (altitudes en m) |

Le lien : `villes_france_free.ville_departement` → `departement.departement_code`. Un département contient plusieurs communes ; une commune appartient à un seul département.

> [!EXEMPLE] Particularités à connaître
> - `ville_nom` est en **MAJUSCULES**, presque toujours sans accents (`TOURS`, `JOUE-LES-TOURS`) ; `ville_nom_reel` a la casse normale (`Joué-lès-Tours`). Comme `LIKE` ignore la casse dans SQLite, `ville_nom LIKE 'tours'` fonctionne aussi.
> - `ville_population_2012` est **arrondie à la centaine** (les petits villages valent 0) ; `ville_population_2010` est exacte.
> - Les 131 communes d'outre-mer n'ont pas d'altitude : `ville_zmin` et `ville_zmax` y valent `NULL`.
> - `ville_departement` est du texte (`'01'`, `'2A'`, `'971'`) : on écrit `WHERE ville_departement = '37'`, avec des guillemets simples.

> [!RETENIR]
> - Base de données = stocker, organiser, retrouver. Qualité de l'information : **P**ertinence, **D**isponibilité, **C**onfidentialité, **E**fficience, **I**ntégrité, **C**onformité.
> - Modèle relationnel (Codd, 1970) : **tables** (relations) faites de **lignes** (tuples) et de **colonnes** (attributs).
> - **Clé primaire** : unique et non nulle. **Clé étrangère** : référence la clé primaire d'une autre table, placée côté « plusieurs ».
> - Trois intégrités : **domaine** (types), **entité** (clé primaire valide), **référentielle** (clé étrangère qui pointe vers une ligne existante).
> - **SGBD** = logiciel intermédiaire : analyseur, optimiseur, moteur d'exécution, stockage, transactions. SQL est **déclaratif**.
> - **ACID** : Atomicité (tout ou rien), Cohérence, Isolation, Durabilité.
> - SQLite : 5 types (`NULL`, `INTEGER`, `REAL`, `TEXT`, `BLOB`), pas de type date ni booléen, clés étrangères vérifiées seulement avec `PRAGMA foreign_keys = ON`.
