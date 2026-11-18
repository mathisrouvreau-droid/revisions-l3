# SQL : interroger une table

Ce chapitre couvre tout ce qu'on peut faire avec **une seule table** : choisir les colonnes, filtrer, trier, calculer, regrouper. Tous les exemples tournent sur `france.db` (table `villes_france_free`, 36 699 communes). Teste-les dans le bac à sable du site.

## 1. La structure d'une requête

### Ordre d'écriture (à connaître par cœur)

```sql
SELECT   colonnes            -- 5. ce qu'on affiche
FROM     table               -- 1. d'où viennent les données
WHERE    condition           -- 2. filtre les lignes
GROUP BY colonne             -- 3. regroupe
HAVING   condition           -- 4. filtre les groupes
ORDER BY colonne             -- 6. trie
LIMIT    n;                  -- 7. garde les n premières lignes
```

Les numéros donnent l'**ordre logique d'évaluation** : le SGBD part de la table (`FROM`), filtre les lignes (`WHERE`), forme les groupes (`GROUP BY`), filtre les groupes (`HAVING`), calcule les colonnes affichées (`SELECT`), trie (`ORDER BY`) et coupe (`LIMIT`). L'optimiseur peut faire autrement en interne, mais le résultat est toujours celui de cet ordre logique.

> [!ASTUCE]
> Ordre d'écriture : « **S**i **F**rançois **W**alter **G**agne, **H**élène **O**btient **L**e reste » (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).

Conséquences directes :

- `WHERE` agit **avant** le regroupement : il ne peut pas filtrer sur un `SUM` ou un `COUNT`. Pour ça, on utilise `HAVING`.
- `ORDER BY` agit **après** le `SELECT` : il peut utiliser un alias de colonne (`ORDER BY population DESC`).

## 2. Choisir les colonnes : SELECT, alias, DISTINCT

```sql
SELECT * FROM departement;                            -- toutes les colonnes
SELECT ville_nom, ville_population_2012
FROM villes_france_free;                              -- certaines colonnes
SELECT ville_nom AS nom FROM villes_france_free;      -- alias de colonne
SELECT DISTINCT ville_nom FROM villes_france_free;    -- sans doublons
SELECT ville_nom, ville_population_2010 - ville_population_1999 AS evolution
FROM villes_france_free;                              -- colonne calculée
```

> [!DEFINITION] Alias
> Nom temporaire donné à une colonne (`AS nom`) ou à une table (`villes_france_free v`). Il ne modifie pas la base, seulement l'affichage ou l'écriture de la requête.

> [!DEFINITION] DISTINCT
> Supprime les **lignes** en double du résultat. `SELECT DISTINCT a, b` élimine les couples (a, b) identiques, pas les doublons de `a` seul.

## 3. Filtrer les lignes : WHERE

| Opérateur | Rôle | Exemple |
|---|---|---|
| `=`, `<>` (ou `!=`), `<`, `>`, `<=`, `>=` | comparaison | `ville_zmin >= 1000` |
| `AND`, `OR`, `NOT` | combiner des conditions | `ville_zmin >= 1000 AND ville_population_2010 > 500` |
| `BETWEEN a AND b` | intervalle, **bornes incluses** | `ville_population_2012 BETWEEN 100000 AND 200000` |
| `IN (...)` | appartient à une liste | `ville_departement IN ('37', '49')` |
| `LIKE` | motif de texte : `%` = n'importe quelle suite (même vide), `_` = exactement un caractère | `ville_nom LIKE 'SAINT-%'` |
| `IS NULL` / `IS NOT NULL` | valeur manquante | `ville_zmax IS NULL` |

```sql
-- Les communes d'Indre-et-Loire de plus de 10 000 habitants en 2010
SELECT ville_nom_reel, ville_population_2010
FROM villes_france_free
WHERE ville_departement = '37'
  AND ville_population_2010 > 10000;
```

> [!EXEMPLE] Motifs LIKE
> - `'SAINT%'` : commence par SAINT (SAINT-MALO, mais aussi SAINTE-COLOMBE, SAINTES).
> - `'SAINT-%'` : commence par SAINT- avec le tiret (exclut SAINTE-…).
> - `'%LOUP%'` : contient LOUP n'importe où.
> - `'_A%'` : deuxième lettre A (PARIS, NANTES).
> - Dans SQLite, `LIKE` **ignore la casse** pour les lettres sans accent : `'tours'` trouve `TOURS`.

> [!ATTENTION]
> **Priorité des opérateurs** : `AND` est évalué avant `OR`. `WHERE ville_departement = '37' OR ville_departement = '49' AND ville_population_2010 > 10000` garde **toutes** les communes du 37 ! Mets des parenthèses : `WHERE (ville_departement = '37' OR ville_departement = '49') AND ...`, ou mieux, utilise `IN ('37', '49')`.

### Le cas de NULL

> [!DEFINITION] NULL
> Marqueur d'**absence de valeur** (inconnue ou non applicable). Ce n'est ni 0, ni la chaîne vide.

Toute comparaison avec `NULL` donne « inconnu », et `WHERE` ne garde que les lignes où la condition est **vraie**. Donc `ville_zmax = NULL` ne renvoie **jamais rien**, même pas les lignes où `ville_zmax` est vide.

> [!ATTENTION]
> On n'écrit jamais `= NULL`, toujours **`IS NULL`** (et `IS NOT NULL`). C'est le piège n° 1 de la synthèse de cours.

## 4. Trier et limiter : ORDER BY, LIMIT

```sql
-- Les 10 communes les plus peuplées en 2012
SELECT ville_nom, ville_population_2012
FROM villes_france_free
ORDER BY ville_population_2012 DESC   -- DESC décroissant, ASC croissant (par défaut)
LIMIT 10;
```

- On peut trier sur plusieurs colonnes : `ORDER BY ville_departement ASC, ville_population_2010 DESC` trie par département, puis, dans chaque département, du plus peuplé au moins peuplé.
- `LIMIT n OFFSET k` saute les k premières lignes (pagination).

> [!ATTENTION]
> `LIMIT` coupe **arbitrairement** en cas d'ex æquo. Exemple : deux communes culminent à 4 807 m (Chamonix et Saint-Gervais) ; `ORDER BY ville_zmax DESC LIMIT 1` n'en montre qu'une. Pour avoir « toutes les communes les plus hautes », on utilise une sous-requête (chapitre suivant). Pour départager, ajoute un second critère de tri : `ORDER BY ville_zmax DESC, ville_nom ASC`.

## 5. Les fonctions sur une ligne

| Fonction | Rôle | Exemple | Résultat |
|---|---|---|---|
| `LENGTH(x)` | longueur d'un texte | `LENGTH('TOURS')` | 5 |
| `SUBSTR(x, debut, n)` | extrait une partie (début à 1, n facultatif) | `SUBSTR('SAINT-MALO', 7)` | `MALO` |
| `REPLACE(x, a, b)` | remplace a par b | `REPLACE('SAINT-MALO', 'SAINT-', '')` | `MALO` |
| `UPPER(x)` / `LOWER(x)` | majuscules / minuscules | `UPPER('tours')` | `TOURS` |
| `ROUND(x, n)` | arrondit à n décimales | `ROUND(2.567, 2)` | 2.57 |
| `x \|\| y` | concaténation | `'a' \|\| 'b'` | `ab` |

> [!ATTENTION]
> **Division entière** : dans SQLite, `7 / 2` vaut **3** (deux entiers donnent un entier tronqué). Multiplie par `1.0` pour forcer un calcul décimal : `1.0 * 7 / 2` vaut 3.5. Indispensable pour une densité `1.0 * ville_population_2012 / ville_surface`.

## 6. Les fonctions d'agrégat

> [!DEFINITION] Fonction d'agrégat
> Fonction qui **résume plusieurs lignes en une seule valeur** : `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`.

```sql
SELECT COUNT(*) FROM villes_france_free;              -- 36699 communes
SELECT AVG(ville_surface) FROM villes_france_free;    -- superficie moyenne (≈ 17,25 km²)
SELECT MAX(ville_population_2012) FROM villes_france_free;
```

| Écriture | Ce qu'elle compte | Sur france.db |
|---|---|---|
| `COUNT(*)` | toutes les lignes | 36 699 |
| `COUNT(ville_zmax)` | les lignes où `ville_zmax` **n'est pas NULL** | 36 568 |
| `COUNT(DISTINCT ville_nom)` | les valeurs **différentes** non nulles | 34 083 |

> [!ATTENTION]
> Les agrégats **ignorent les NULL** (sauf `COUNT(*)`). `AVG(ville_zmax)` fait la moyenne des 36 568 valeurs connues, pas des 36 699 lignes.

## 7. Regrouper : GROUP BY et HAVING

`GROUP BY` découpe la table en **paquets** de lignes ayant la même valeur, puis calcule un agrégat **par paquet**. `HAVING` filtre ensuite les paquets.

```sql
-- Population totale par département, en ne gardant que ceux au-dessus de 2 millions (2012)
SELECT ville_departement, SUM(ville_population_2012) AS population
FROM villes_france_free
GROUP BY ville_departement
HAVING SUM(ville_population_2012) > 2000000
ORDER BY population DESC;
```

Résultat : le Nord (59) et Paris (75).

Pour bien visualiser, imagine `GROUP BY ville_departement` sur trois départements :

| ville_departement | COUNT(*) | SUM(ville_population_2010) |
|---|---|---|
| 37 | 277 | 590 515 |
| 49 | 363 | 784 810 |
| 72 | 375 | 563 518 |

Chaque ligne du résultat est **un groupe**, plus une commune.

> [!RETENIR]
> **Règle du GROUP BY** : toute colonne du `SELECT` qui n'est **pas dans un agrégat** doit apparaître dans le `GROUP BY`. SQLite tolère l'oubli et affiche une valeur au hasard du groupe ; les autres SGBD renvoient une erreur. Ne compte jamais sur cette tolérance.

### WHERE ou HAVING ?

| | `WHERE` | `HAVING` |
|---|---|---|
| Moment | **avant** le regroupement | **après** le regroupement |
| Filtre | des **lignes** | des **groupes** |
| Peut contenir un agrégat ? | **non** | **oui** |
| Exemple | `WHERE ville_zmin >= 1000` | `HAVING COUNT(*) >= 10` |

```sql
-- Départements ayant au moins 10 communes à plus de 1000 m d'altitude minimale
SELECT ville_departement, COUNT(*) AS nb
FROM villes_france_free
WHERE ville_zmin >= 1000          -- filtre les communes (lignes)
GROUP BY ville_departement
HAVING COUNT(*) >= 10             -- filtre les départements (groupes)
ORDER BY nb DESC;
```

> [!ATTENTION]
> `WHERE COUNT(*) > 1` provoque une erreur (« misuse of aggregate ») : un agrégat n'existe pas encore au moment du `WHERE`. Réflexe : **condition sur un agrégat ⇒ HAVING**.

## 8. Méthode pour écrire une requête

1. **Quelles colonnes** afficher ? (→ `SELECT`)
2. **Quelle table** ? (→ `FROM`)
3. **Quelles lignes** garder ? (→ `WHERE`)
4. Faut-il un résultat **par groupe** (« par département », « pour chaque ») ? (→ `GROUP BY` + agrégat)
5. Faut-il filtrer **sur le résultat d'un agrégat** ? (→ `HAVING`)
6. **Ordre** et **nombre** de lignes ? (→ `ORDER BY`, `LIMIT`)
7. Teste par petits morceaux : d'abord le `FROM` + `WHERE`, puis ajoute le reste.

| Je veux… | J'utilise |
|---|---|
| choisir les colonnes affichées | `SELECT` |
| enlever les doublons | `SELECT DISTINCT` |
| filtrer des lignes | `WHERE` |
| chercher un motif dans un texte | `LIKE '%motif%'` |
| tester une valeur manquante | `IS NULL` |
| trier / garder les N premiers | `ORDER BY ... DESC` + `LIMIT N` |
| calculer par groupe | `GROUP BY` + agrégat |
| filtrer sur un résultat d'agrégat | `HAVING` |

> [!RETENIR]
> - Ordre d'écriture : `SELECT` → `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `ORDER BY` → `LIMIT`. Ordre logique : FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.
> - `BETWEEN` inclut ses bornes ; `LIKE` : `%` = n'importe quelle suite, `_` = un caractère ; `IN` remplace une série de `OR`.
> - `IS NULL`, jamais `= NULL`. Les agrégats ignorent les NULL, sauf `COUNT(*)`.
> - `WHERE` filtre les lignes avant regroupement ; `HAVING` filtre les groupes et accepte les agrégats.
> - Toute colonne non agrégée du `SELECT` va dans le `GROUP BY`.
> - Division de deux entiers = entier tronqué : multiplier par `1.0`.
> - `LIMIT` sans critère de départage coupe arbitrairement les ex æquo.
