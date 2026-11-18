# SQL : jointures, sous-requêtes, créer et modifier

Ce chapitre passe à **plusieurs tables** (jointures), aux **requêtes imbriquées** (sous-requêtes), puis à la création de la structure (**LDD**) et à la manipulation des données (**LMD**).

> [!DEFINITION] Les familles de commandes SQL
> - **LID** (interrogation) : `SELECT`.
> - **LMD** (manipulation des données) : `INSERT`, `UPDATE`, `DELETE`. On parle aussi de **CRUD** : *Create, Read, Update, Delete*.
> - **LDD** (définition des données) : `CREATE`, `ALTER`, `DROP`.
> - **LCD** (contrôle) : `GRANT`, `REVOKE` (droits des utilisateurs).

## 1. Les jointures

> [!DEFINITION] Jointure
> Opération qui **assemble deux tables en une seule plus grande**, en associant les lignes qui ont la même valeur dans une colonne commune (en général : clé étrangère = clé primaire).

Dans `france.db`, le lien est `v.ville_departement = d.departement_code` :

```sql
SELECT v.ville_nom, d.departement_nom
FROM villes_france_free v
INNER JOIN departement d
  ON v.ville_departement = d.departement_code;
```

Chaque commune est recopiée avec les colonnes de **son** département : on obtient une « grande table » de 36 699 lignes avec les colonnes des deux tables.

### INNER JOIN et LEFT JOIN

| Type | Résultat |
|---|---|
| `INNER JOIN` (ou `JOIN`) | seulement les lignes qui ont une correspondance **dans les deux tables** |
| `LEFT JOIN` | **toutes** les lignes de la table de gauche ; colonnes de droite à `NULL` s'il n'y a pas de correspondance |
| `RIGHT JOIN` / `FULL JOIN` | l'inverse, ou tout des deux côtés (moins utilisés, supportés seulement par les versions récentes de SQLite) |

```mermaid
flowchart LR
  A["Table de gauche"] -->|"INNER JOIN : seulement les lignes appariées"| R1["Résultat"]
  A -->|"LEFT JOIN : toutes les lignes de gauche + NULL si pas de partenaire"| R2["Résultat"]
```

Ici, chaque commune a un département et un seul : `INNER JOIN` suffit (c'est ce qu'a souligné la correction en cours).

> [!EXEMPLE] Quand le LEFT JOIN change tout
> « Pour chaque département, le nombre de communes de plus de 100 000 habitants, **y compris 0** » :
> ```sql
> SELECT d.departement_code, d.departement_nom, COUNT(v.ville_id) AS nb
> FROM departement d
> LEFT JOIN villes_france_free v
>   ON v.ville_departement = d.departement_code
>  AND v.ville_population_2010 > 100000
> GROUP BY d.departement_code, d.departement_nom;
> ```
> La condition sur la population est dans le `ON` : si on la mettait dans le `WHERE`, les lignes `NULL` du LEFT JOIN seraient éliminées et les départements à 0 disparaîtraient. Et on compte `COUNT(v.ville_id)`, pas `COUNT(*)`, pour que les lignes sans commune comptent 0.

### Méthode conseillée en correction

1. Identifier les données nécessaires et **dans quelles tables** elles sont.
2. Écrire le `FROM` sur la table principale (souvent celle où se fait l'agrégat), puis la jointure.
3. **Imaginer la grande table** obtenue et travailler dessus comme sur une seule table.
4. **Tester la jointure seule** avant d'ajouter `WHERE`, `GROUP BY`, etc.

> [!ASTUCE]
> Bonnes pratiques : un **alias court** par table (`v`, `d`), le `JOIN` sur sa propre ligne, et **toujours préfixer** les colonnes (`v.ville_nom`, `d.departement_nom`), même quand le SGBD pourrait s'en passer.

> [!DEFINITION] Jointure cosmétique
> Jointure qui ne sert **qu'à l'affichage**. Le code du département est déjà dans `villes_france_free` : pour compter ou additionner par département, aucune jointure n'est nécessaire. On joint `departement` seulement pour afficher son **nom**.

```sql
-- Nombre de communes par département, avec le nom du département
SELECT d.departement_code, d.departement_nom, COUNT(*) AS nb_communes
FROM villes_france_free v
INNER JOIN departement d ON v.ville_departement = d.departement_code
GROUP BY d.departement_code, d.departement_nom
ORDER BY nb_communes DESC;
```

> [!ATTENTION]
> - **Oublier la condition `ON`** (ou écrire `FROM a, b` sans `WHERE`) produit un **produit cartésien** : chaque ligne de A avec chaque ligne de B, soit 36 699 × 101 ≈ 3,7 millions de lignes.
> - **Ne pas préfixer** les colonnes : erreur « ambiguous column name » dès que deux tables ont une colonne du même nom (`id`, `nom`…).
> - Avec `GROUP BY` après une jointure, mets **dans le GROUP BY** toutes les colonnes non agrégées du `SELECT` (le code et le nom).

### Plusieurs jointures

On enchaîne les `JOIN`, chacun avec sa condition. Exemple de la base biodiversité du cours (5 tables) :

```sql
SELECT o.date_heure, u.pseudo, e.nom AS espece, z.nom AS zone, p.nom AS parc
FROM observations o
INNER JOIN utilisateurs u ON o.utilisateur_id = u.id
INNER JOIN especes e      ON o.espece_id = e.id
INNER JOIN zones z        ON o.zone_id = z.id
INNER JOIN parcs p        ON z.parc_id = p.id
ORDER BY o.date_heure;
```

Le parc n'est pas dans `observations` : on le retrouve **par la zone**. N tables ⇒ au moins N − 1 conditions de jointure.

## 2. Les sous-requêtes

> [!DEFINITION] Sous-requête
> Requête `SELECT` **entre parenthèses** utilisée à l'intérieur d'une autre requête. Elle est calculée d'abord, puis son résultat sert à la requête principale.

| Forme | Renvoie | Exemple d'usage |
|---|---|---|
| **scalaire** | une seule valeur | `WHERE ville_surface > (SELECT AVG(ville_surface) FROM villes_france_free)` |
| **liste** avec `IN` / `NOT IN` | une colonne de valeurs | `WHERE departement_code IN (SELECT ville_departement FROM ...)` |
| **corrélée** | recalculée pour chaque ligne | la commune la plus peuplée **de chaque** département |
| **table dérivée** (dans le `FROM`) | une table temporaire | moyenne de sommes : `SELECT AVG(total) FROM (SELECT SUM(...) AS total ... GROUP BY ...)` |
| avec `EXISTS` | vrai si au moins une ligne | `WHERE EXISTS (SELECT 1 FROM ... WHERE ...)` |

```sql
-- Communes dont la superficie dépasse la moyenne nationale
SELECT ville_nom, ville_surface
FROM villes_france_free
WHERE ville_surface > (SELECT AVG(ville_surface) FROM villes_france_free);
```

La sous-requête calcule d'abord la moyenne (≈ 17,25 km²), puis la requête principale compare chaque commune à cette valeur. On ne peut pas écrire `WHERE ville_surface > AVG(ville_surface)` : un agrégat est interdit dans le `WHERE`.

```sql
-- Toutes les communes qui ont l'altitude maximale de France (il y en a 2 : ex æquo)
SELECT ville_nom, ville_zmax
FROM villes_france_free
WHERE ville_zmax = (SELECT MAX(ville_zmax) FROM villes_france_free);
```

### La sous-requête corrélée

```sql
-- Pour chaque département, la commune la plus peuplée en 2010
SELECT v.ville_departement, v.ville_nom, v.ville_population_2010
FROM villes_france_free v
WHERE v.ville_population_2010 = (SELECT MAX(v2.ville_population_2010)
                                 FROM villes_france_free v2
                                 WHERE v2.ville_departement = v.ville_departement);
```

> [!DEFINITION] Sous-requête corrélée
> Sous-requête qui **utilise une colonne de la requête principale** (`v.ville_departement`). Elle est recalculée pour **chaque ligne** examinée : plus lente, mais indispensable pour « le maximum **de son** groupe ». En cas d'égalité, plusieurs lignes sortent pour un même groupe.

> [!ATTENTION]
> **`NOT IN` et NULL** : si la sous-requête renvoie au moins un `NULL`, `x NOT IN (...)` n'est jamais vrai et la requête ne renvoie **rien**. Ajoute `WHERE colonne IS NOT NULL` dans la sous-requête, ou utilise `NOT EXISTS`.

## 3. Créer et modifier la structure (LDD)

```sql
PRAGMA foreign_keys = ON;   -- SQLite : à activer à chaque connexion

CREATE TABLE clients (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  nom  TEXT NOT NULL,
  mail TEXT UNIQUE,
  age  INTEGER CHECK (age >= 0),
  pays TEXT DEFAULT 'France'
);

CREATE TABLE commandes (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  montant   REAL,
  FOREIGN KEY (client_id) REFERENCES clients(id)
);
```

| Contrainte | Effet |
|---|---|
| `PRIMARY KEY` | identifiant unique et non nul (intégrité d'entité) |
| `NOT NULL` | valeur obligatoire |
| `UNIQUE` | pas deux fois la même valeur (ex. pseudo, mail) |
| `DEFAULT valeur` | valeur utilisée si on n'en fournit pas |
| `CHECK (condition)` | condition à respecter (intégrité de domaine) : `CHECK (rarete IN ('commune', 'rare'))` |
| `FOREIGN KEY (col) REFERENCES t(col)` | intégrité référentielle |
| `PRIMARY KEY (a, b)` | clé primaire **composée**, déclarée en fin de table |

> [!EXEMPLE] Clé primaire composée (table d'association)
> ```sql
> CREATE TABLE participe (
>   id_joueur INTEGER,
>   id_partie INTEGER,
>   PRIMARY KEY (id_joueur, id_partie),
>   FOREIGN KEY (id_joueur) REFERENCES joueur(id),
>   FOREIGN KEY (id_partie) REFERENCES partie(id)
> );
> ```

Modifier ou supprimer une table :

```sql
ALTER TABLE clients ADD COLUMN telephone TEXT;     -- ajouter une colonne
ALTER TABLE clients RENAME TO utilisateurs;        -- renommer une table
DROP TABLE IF EXISTS utilisateurs;                 -- supprimer (sans erreur si absente)
```

> [!ATTENTION]
> - SQLite **ne permet pas d'ajouter une contrainte de clé étrangère sur une colonne existante** : il faut recréer la table. On peut en revanche ajouter une **nouvelle** colonne avec `REFERENCES`, si sa valeur par défaut est `NULL`.
> - Sans `PRAGMA foreign_keys = ON;`, SQLite **n'applique pas** les clés étrangères : l'insertion d'une commande pour un client inexistant passe.
> - `DROP TABLE` supprime la structure **et** les données : irréversible.

## 4. Manipuler les données (LMD)

```sql
INSERT INTO clients (nom, age) VALUES ('Alice', 22);              -- créer une ligne
INSERT INTO clients (nom, age) VALUES ('Bob', 30), ('Claire', 25); -- plusieurs lignes
SELECT * FROM clients;                                            -- lire
UPDATE clients SET age = 23 WHERE nom = 'Alice';                  -- modifier
DELETE FROM clients WHERE nom = 'Bob';                            -- supprimer
```

> [!ATTENTION]
> - Un `UPDATE` ou un `DELETE` **sans `WHERE`** touche **toutes les lignes** de la table. Réflexe : écrire d'abord le `SELECT` avec le même `WHERE` pour voir ce qui sera touché.
> - Dans une chaîne SQL, l'apostrophe se **double** : `'point d''eau'`.
> - On liste les colonnes dans l'`INSERT` : la requête reste juste si l'ordre des colonnes de la table change, et la clé `AUTOINCREMENT` se remplit toute seule.
> - Un `DELETE` d'une ligne encore référencée par une clé étrangère est refusé (si les clés étrangères sont activées).

## 5. Le cas « biodiversité » du cours

Le besoin : des utilisateurs observent des espèces dans des zones de parcs, à une date et une heure, avec une photo. Il se modélise avec **5 tables** : `utilisateurs`, `especes`, `parcs`, `zones`, `observations`.

| Table | Attributs | Clés |
|---|---|---|
| `utilisateurs` | id, pseudo, mail, mot_de_passe, age | PK id ; pseudo et mail `UNIQUE` |
| `especes` | id, nom, famille, rarete | PK id ; `CHECK` sur rarete |
| `parcs` | id, nom, surface_km2, entite_responsable | PK id |
| `zones` | id, parc_id, nom, latitude, longitude, type_zone, accessibilite | PK id ; FK parc_id → parcs |
| `observations` | id, utilisateur_id, espece_id, zone_id, date_heure, photo | PK id ; 3 FK |

Choix justifiés en cours :

- une table `zones` séparée, car un parc a **plusieurs** zones, chacune avec ses coordonnées GPS ;
- **pas de parc dans `observations`** : on le retrouve via la zone, le stocker deux fois créerait un risque d'incohérence (**redondance**) ;
- la photo est stockée comme **chemin** (`TEXT`) plutôt qu'en `BLOB`, pour garder la base légère ;
- le mot de passe se stocke **haché**, jamais en clair ;
- pour ajouter un type d'utilisateur, une **table de référence** `types_utilisateur` reliée par clé étrangère est plus souple qu'un `CHECK` (on ajoute un type sans toucher à la structure).

> [!RETENIR]
> - Jointure : `FROM a x JOIN b y ON x.cle_etrangere = y.cle_primaire`. `INNER JOIN` = lignes appariées seulement ; `LEFT JOIN` = toutes les lignes de gauche (+ NULL).
> - Méthode : tables nécessaires → `FROM` + jointure → tester → raisonner sur la grande table. Préfixer toutes les colonnes.
> - Jointure cosmétique : seulement pour afficher un libellé, inutile pour calculer.
> - Sous-requête scalaire pour comparer à une valeur calculée (moyenne, maximum) ; corrélée pour « le maximum **de chaque** groupe » ; attention à `NOT IN` avec des NULL.
> - LDD : `CREATE TABLE` (types + contraintes `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `DEFAULT`, `CHECK`, `FOREIGN KEY`), `ALTER TABLE`, `DROP TABLE`.
> - LMD : `INSERT INTO t (cols) VALUES (...)`, `UPDATE t SET ... WHERE ...`, `DELETE FROM t WHERE ...` ; jamais d'`UPDATE`/`DELETE` sans `WHERE` par inadvertance.
> - SQLite : `PRAGMA foreign_keys = ON;` sinon pas de vérification des clés étrangères ; apostrophe doublée dans les chaînes.
