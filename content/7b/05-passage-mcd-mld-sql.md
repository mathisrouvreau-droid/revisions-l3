# Du MCD au MLD, puis au SQL

Le MLD (modèle logique de données) traduit le MCD en **tables**. Le professeur le présente comme des **points quasi gratuits** à l'examen : la traduction est mécanique, et elle sert aussi à **vérifier le MCD** (Looping génère le MLD automatiquement : s'il est faux, c'est que le MCD est faux).

## 1. La notation du MLD

Une table s'écrit en ligne : `NomTable (cle, attribut1, attribut2, #cleEtrangere)`.

- **Clé primaire** : **soulignée** sur la copie (en **gras** sur ce site).
- **Clé étrangère** : précédée d'un **#**.
- Une colonne peut être **les deux** : `Chambre (**#code, num**, nbPlaces)` ; ici `code` est à la fois une partie de la clé primaire et une clé étrangère vers `Service`.

> [!DEFINITION] MLD relationnel
> Ensemble des schémas de tables (nom, colonnes, clé primaire, clés étrangères) déduit du MCD. Il ne contient ni types précis ni syntaxe SQL : c'est le rôle du modèle physique.

## 2. Les trois règles de base

### Règle 1 : chaque entité devient une table

L'identifiant devient la **clé primaire**, les attributs deviennent des colonnes. **Exception** : les entités **fictives** (entre parenthèses) ne donnent **pas** de table.

`Utilisateur (**pseudo**, mail, motDePasse, dateNaissance)`

### Règle 2 : association avec un 1,1 (ou 0,1) d'un côté → clé étrangère

L'association **ne devient pas une table**. La clé de l'entité côté **0,n / 1,n** migre comme **clé étrangère** dans la table côté **1,1** (celle qui participe une seule fois). Les éventuels attributs de l'association suivent la clé étrangère.

```mermaid
flowchart LR
  CLI["<b>Client</b><br/>numClient 🔑<br/>nomClient"]
  PAS(["Passer"])
  COM["<b>Commande</b><br/>numCommande 🔑<br/>dateCommande"]
  CLI ---|"0,n"| PAS
  PAS ---|"1,1"| COM
  classDef ent fill:#fff4c2,stroke:#a68a00,color:#222
  classDef asso fill:#d4f4fb,stroke:#0089a8,color:#222
  class CLI,COM ent
  class PAS asso
```

```text
Client (numClient, nomClient)
Commande (numCommande, dateCommande, #numClient)
```

> [!ASTUCE]
> « **La clé étrangère va là où il y a le 1** » : la commande connaît **son** client (une seule valeur), le client ne peut pas stocker **ses** commandes dans une seule case. C'est la DF `numCommande → numClient`.

> [!ATTENTION]
> - **0,1** : la clé étrangère est **facultative** (elle peut être `NULL`) : `Medecin (**matricule**, nom, #matricule_referent)` ; un médecin sans référent a `NULL`. Avec **1,1**, on ajoute `NOT NULL` en SQL.
> - Des cardinalités mal posées créent une table en trop (un 0,n à la place d'un 1,1 transforme une simple clé étrangère en table d'association).

### Règle 3 : association avec n des deux côtés → nouvelle table

Une association **0,n / 1,n des deux côtés** devient une **table** dont la clé primaire est **composée des clés étrangères** des entités reliées. Ses attributs deviennent des colonnes hors clé.

`Contenir (**#numCommande, #refProduit**, quantite)`

`Rattache (**#code, #matricule**)`

## 3. Les cas particuliers

### Association ternaire

Même principe que la règle 3, avec les **trois clés** : `Observation (**#pseudo, #idEspece, #idZone**, dateHeure)`.

### Ternaire avec CIF

La **cible** de la CIF **sort de la clé primaire** mais **reste dans la table** comme simple clé étrangère : le couple des sources devient unique.

- CIF Service + Date → Medecin : `Garde (**#code, date**, #matricule)` ; pour un service et une date, un seul médecin.
- CIF Patient + DateEntree → Chambre : `Hospitalisation (**#numDossier, date**, #code, #num, dateSortiePrevue, dateSortieReelle)`.

### Identification relative 1,1(R)

La clé de l'entité **forte** **entre dans la clé primaire** de l'entité dépendante : `Chambre (**#code, num**, nbPlaces)`. Plusieurs services peuvent ainsi avoir chacun une chambre 23. Attention, toute table qui référence `Chambre` doit alors porter **les deux colonnes** (`#code, #num`).

### Entité fictive

Pas de table ; son identifiant devient une **simple colonne, sans #** (il n'y a pas de table à référencer) : `saison` dans `FaitPartie (**#licence, saison**, #numAffiliation, #categorie, numMaillot)`.

### Associations réflexives

| MCD | MLD | Exemple |
|---|---|---|
| réflexive **0,1 / 0,n** | une clé étrangère **vers la même table**, suffixée par le rôle | `Joueur (**licence**, nom, prenom, #licence_parraine)` |
| réflexive **0,n / 0,n** | une table avec **deux fois** la clé (renommée) | `Partenariat (**#numAffiliation, #numAffiliation_1**, libelle, dateSignature)` |
| réflexive n-n avec rôles | les clés prennent le nom des rôles | `GeniteurDe (**#estParentDe, #estEnfantDe**)` |

### Héritage

Méthode du cours : **une table par entité** (mère et filles). Chaque fille reprend la clé de la mère, qui est **à la fois clé primaire et clé étrangère** vers la mère.

```text
Personnel (numPersonnel, nom, prenom, adresse)
Infirmier (#numPersonnel, statut)
Docteur (#numPersonnel, specialite)
```

(avec `numPersonnel` souligné dans les trois tables)

> [!EXEMPLE] Les deux autres traductions possibles
> - **Tout dans la mère** : `Personnel (**numPersonnel**, nom, prenom, typePersonnel, statut, specialite)` avec des colonnes `NULL` selon le type. Simple, mais beaucoup de NULL.
> - **Seulement les filles** : `Infirmier (**numPersonnel**, nom, prenom, statut)` et `Docteur (**numPersonnel**, nom, prenom, specialite)`. Pas de NULL, mais impossible si la mère a ses propres associations, et rien n'empêche un même numéro dans les deux tables.
>
> À l'examen, sauf consigne contraire, utilise la méthode du cours (une table par entité).

## 4. Ce que le MLD ne montre pas

Certaines contraintes du MCD **n'apparaissent pas** dans le MLD et devront être écrites à la main en SQL (`CHECK`, `UNIQUE`, déclencheurs `TRIGGER`) :

- les contraintes **d'inclusion, d'exclusion, de simultanéité** (une inclusion peut parfois se traduire par une clé étrangère composée vers la table d'association : `Garde (code, matricule)` → `Rattache`) ;
- les cardinalités **minimales 1** côté n (« toutes les catégories sont utilisées ») et les **maximales précises** (2,2 ; 0,3 ; 3,6) ;
- les règles de gestion (« aéroport de départ ≠ aéroport d'arrivée », « dateFin postérieure à dateDebut »).

## 5. Exemple complet : le centre hospitalier

MCD corrigé par le professeur (résumé) :

- **contient** : Service 0,n — Chambre **1,1(R)** (chambres numérotées dans chaque service) ;
- **Communique** : réflexive sur Chambre, 0,n / 0,n ;
- **rattache** : Service 0,n — Medecin **1,n** (« un ou plusieurs services ») ;
- **Encadre** : réflexive sur Medecin, 0,1 `estEncadrePar` / 0,n `encadre` ;
- **garde** : ternaire Service, Medecin, (Date1), tout en 0,n ; CIF Service + Date1 → Medecin ; inclusion garde ⊆ rattache ;
- **hospitalisation** : ternaire Patient, Chambre, (DateEntree), tout en 0,n, avec dateSortiePrevue et dateSortieReelle ; CIF Patient + DateEntree → Chambre.

MLD déduit (clé primaire en gras, # = clé étrangère) :

- Service (**code**, nom, etage)
- Chambre (**#code, num**, nbPlaces)
- Communique (**#code, #num, #code_1, #num_1**)
- Medecin (**matricule**, nom, specialite, #matricule_referent)
- Rattache (**#code, #matricule**)
- Garde (**#code, date**, #matricule)
- Patient (**numDossier**, nom, prenom, dateNaissance)
- Hospitalisation (**#numDossier, date**, #code, #num, dateSortiePrevue, dateSortieReelle)

![MLD du centre hospitalier : flèches des clés étrangères vers les tables référencées](ressources/7b/img/mld-centre-hospitalier.png)

Lecture règle par règle : Service, Chambre, Medecin et Patient viennent de la **règle 1** ; (DateEntree) et (Date1) sont fictives, donc sans table ; Encadre (0,1 / 0,n) ne crée qu'une clé étrangère (**règle 2**) ; Rattache et Communique deviennent des tables (**règle 3**) ; dans Garde et Hospitalisation, la **cible de la CIF** sort de la clé.

### Passage au SQL

On ajoute les types et la syntaxe, et on écrit les contraintes que le MLD ne porte pas.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE service (
  code  TEXT PRIMARY KEY,
  nom   TEXT NOT NULL,
  etage INTEGER
);

CREATE TABLE chambre (
  code     TEXT NOT NULL,
  num      INTEGER NOT NULL,
  nbPlaces INTEGER CHECK (nbPlaces > 0),
  PRIMARY KEY (code, num),
  FOREIGN KEY (code) REFERENCES service(code)
);

CREATE TABLE medecin (
  matricule          TEXT PRIMARY KEY,
  nom                TEXT NOT NULL,
  specialite         TEXT,
  matricule_referent TEXT,                     -- 0,1 : peut être NULL
  FOREIGN KEY (matricule_referent) REFERENCES medecin(matricule)
);

CREATE TABLE rattache (
  code      TEXT NOT NULL,
  matricule TEXT NOT NULL,
  PRIMARY KEY (code, matricule),
  FOREIGN KEY (code) REFERENCES service(code),
  FOREIGN KEY (matricule) REFERENCES medecin(matricule)
);

CREATE TABLE garde (
  code      TEXT NOT NULL,
  date      TEXT NOT NULL,                     -- entité fictive : simple colonne
  matricule TEXT NOT NULL,                     -- cible de la CIF, hors clé
  PRIMARY KEY (code, date),
  FOREIGN KEY (code, matricule) REFERENCES rattache(code, matricule)  -- inclusion
);

CREATE TABLE patient (
  numDossier    INTEGER PRIMARY KEY,
  nom           TEXT NOT NULL,
  prenom        TEXT,
  dateNaissance TEXT
);

CREATE TABLE hospitalisation (
  numDossier       INTEGER NOT NULL,
  date             TEXT NOT NULL,
  code             TEXT NOT NULL,
  num              INTEGER NOT NULL,
  dateSortiePrevue TEXT,
  dateSortieReelle TEXT,
  PRIMARY KEY (numDossier, date),
  FOREIGN KEY (numDossier) REFERENCES patient(numDossier),
  FOREIGN KEY (code, num) REFERENCES chambre(code, num),
  CHECK (dateSortieReelle IS NULL OR dateSortieReelle >= date)
);
```

> [!ATTENTION]
> Une clé étrangère vers une table à **clé composée** référence **toutes** ses colonnes à la fois : `FOREIGN KEY (code, num) REFERENCES chambre(code, num)`, et non deux clés étrangères séparées.

## 6. Les erreurs de MLD à reconnaître (Looping)

| Symptôme dans le MLD généré | Cause dans le MCD |
|---|---|
| `CLE_ABSENTE` en rouge | une entité (souvent la fictive `(Saison)`) n'a pas d'identifiant souligné |
| table d'association sans la colonne attendue (Licencie sans saison) | il manque une patte à l'association |
| clé trop longue dans une ternaire (le joueur dans la clé de Capitaine) | la CIF n'est pas reliée correctement |
| table d'association sans ses attributs (Partenariat sans dateSignature) | attributs non saisis dans l'ovale |
| une table en trop pour une association 1,1 | cardinalité 0,n mise à la place de 1,1 |
| `idEquipe` au lieu de (numAffiliation, categorie) | identification relative oubliée |

## 7. Tableau récapitulatif

| Dans le MCD | Dans le MLD | Exemple |
|---|---|---|
| Entité | une table ; identifiant → clé primaire | Patient (**numDossier**, nom, prenom) |
| Entité fictive | pas de table ; colonne sans # | `date` dans Garde |
| Binaire avec 1,1 ou 0,1 | pas de table ; clé étrangère côté 1,1 | Match (**id**, date, #code) |
| Binaire n des deux côtés | table ; clé = les deux clés étrangères | Rattache (**#code, #matricule**) |
| Ternaire sans CIF | table ; clé = les trois clés | Observation (**#pseudo, #idEspece, #idZone**, dateHeure) |
| Ternaire avec CIF | table ; clé = les sources ; cible en # hors clé | Garde (**#code, date**, #matricule) |
| 1,1(R) | clé = clé de l'entité forte + identifiant propre | Chambre (**#code, num**, nbPlaces) |
| Réflexive 0,1 / 0,n | clé étrangère vers la même table, suffixée | Medecin (…, #matricule_referent) |
| Réflexive n-n | table avec deux fois la clé | Communique (**#code, #num, #code_1, #num_1**) |
| Héritage | une table par fille, clé = clé de la mère (PK + FK) | Docteur (**#idPersonnel**, specialite) |

> [!RETENIR]
> - Notation : clé primaire **soulignée**, clé étrangère **#**.
> - **Règle 1** : entité → table (sauf fictive). **Règle 2** : 1,1 ou 0,1 → clé étrangère côté 1,1, pas de table. **Règle 3** : n-n → table dont la clé = les clés étrangères.
> - Ternaire : clé = 3 clés ; avec **CIF**, la cible sort de la clé mais reste en #.
> - **1,1(R)** : la clé de l'entité forte entre dans la clé de l'entité faible.
> - Fictive : colonne sans #. Réflexive : clé étrangère renommée avec le rôle, ou table avec deux fois la clé.
> - Héritage (méthode du cours) : une table par fille, clé = clé de la mère, à la fois PK et FK.
> - Inclusions, exclusions, cardinalités précises et règles de gestion se codent à la main en SQL (`CHECK`, clés étrangères composées, triggers).
