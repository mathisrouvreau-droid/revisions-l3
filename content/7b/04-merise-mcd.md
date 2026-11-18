# Merise : le modèle conceptuel de données (MCD)

Le MCD décrit **les données d'un système et leurs liens**, sans se soucier de la technique. C'est la partie la plus « réfléchie » de l'examen : le MLD et le SQL s'en déduisent presque mécaniquement.

## 1. Pourquoi modéliser ?

Modéliser donne un **schéma clair** de la base, oblige à **se poser les bonnes questions** sur le sujet, et permet de **déduire les tables SQL** avec leurs relations et contraintes. Merise est une méthode française, retenue pour son côté pédagogique et ses trois niveaux (UML et le modèle entité-association existent aussi).

| Niveau | Modèle | Question | Exemple |
|---|---|---|---|
| Conceptuel | **MCD** | *Quelles* données et quels liens ? | entités, associations, cardinalités |
| Logique | **MLD** | *Comment* les ranger en tables ? | `Commande (numCommande, date, #numClient)` |
| Physique | **MPD** / SQL | *Avec quel SGBD* ? | `CREATE TABLE commande (...)` |

Chemin suivi : besoin du client → informations à sauvegarder → **MCD** → **MLD** → **SQL**.

> [!PROF] Principe central : pas de redondance
> Une donnée qu'on peut **calculer** ou **retrouver par les liens** ne se stocke pas. Si on stocke le total d'une facture en plus des lignes, un développeur oubliera un jour de le mettre à jour et la base deviendra incohérente. On verrouille d'abord au maximum ; on ne « dénormalise » ensuite que pour des raisons de performance, en connaissance de cause.

## 2. La démarche

### Le dictionnaire des données

Avant de dessiner, on recense toutes les informations de l'énoncé dans un **dictionnaire des données** : une ligne par donnée élémentaire.

| Code | Signification | Type | Remarque |
|---|---|---|---|
| numClient | numéro du client | entier | identifiant |
| nomClient | nom du client | texte (50) | |
| dateCommande | date de la commande | date | |
| quantite | quantité d'un produit dans une commande | entier | dépend de la commande **et** du produit |
| montantTotal | total de la commande | réel | **calculé** → on ne le garde pas |

On y élimine les **synonymes** (deux noms pour la même donnée), les **polysèmes** (un nom pour deux données : `nom` du client et `nom` du produit deviennent `nomClient`, `nomProduit`) et les **données calculées**.

### Les dépendances fonctionnelles

> [!DEFINITION] Dépendance fonctionnelle (DF)
> A → B (« A détermine B ») si **à une valeur de A correspond une seule valeur de B**. Exemple : `numClient → nomClient` (un numéro donne un seul nom), mais pas `nomClient → numClient` (deux clients peuvent s'appeler Martin).

Les DF guident tout le MCD :

- les attributs qui dépendent d'un **même identifiant** forment une **entité** : `numClient → nomClient, prenomClient` ;
- un attribut qui dépend d'**un couple** d'identifiants va sur une **association** : `(numCommande, refProduit) → quantite` ;
- une DF **entre identifiants** donne une cardinalité maximale 1 : `numCommande → numClient` (une commande a un seul client), d'où le **1,1** côté Commande.

### La méthode du cours

1. Lire **tout** le sujet une première fois.
2. **Surligner** avec un code couleur : **noir = entités**, **bleu = attributs**, **vert = associations**, **rouge = contraintes**. Écarter ce qui ne sert pas à la base.
3. Vérifier les **exemples** : une information se cache parfois au détour d'une phrase (« cardiologie » et « pédiatrie » sont des valeurs de l'attribut `nom` du service).
4. Faire au brouillon un MCD rapide avec **seulement les noms** des entités et des associations.
5. Ajouter les **attributs**.
6. Traiter les **contraintes à la fin**, quitte à revenir en arrière.

## 3. Entités, identifiants, attributs

> [!DEFINITION] Entité
> Objet du monde réel qui **existe par lui-même**, a **plusieurs occurrences** et dont chaque occurrence est **identifiable** (un médecin, un patient). Dessin : un rectangle.

> [!DEFINITION] Identifiant
> Attribut (souligné) dont la valeur est **unique pour chaque occurrence**. Un attribut existant s'il est unique (`pseudo`, `isbn`), sinon un attribut créé pour l'occasion (`idEspece`, `numDossier`). **Une entité a toujours un identifiant.**

> [!DEFINITION] Attribut (propriété)
> Donnée **élémentaire** qui décrit une entité ou une association, avec **une seule valeur** par occurrence (texte, nombre, date). Seul, il n'a pas d'utilité.

Règles sur les attributs :

- **Atomique** : `nomPrenom` devient `nom` + `prenom` ; une adresse se découpe (`numeroVoie`, `libelleVoie`, `codePostal`, `ville`). Il est plus facile de recomposer que de découper.
- **Pas d'attribut calculé** : `totalFacture`, `age`, `dateFinValidite` se calculent, on ne les stocke pas.
- **Pas de redondance indirecte** : l'appartement n'a pas d'adresse, elle se lit dans l'immeuble qui le contient.
- **Un attribut n'apparaît qu'une seule fois** dans tout le MCD : d'où `nomMedecin`, `nomPatient` plutôt que `nom` partout.
- **Nommage** : entités et associations en UpperCamelCase (`MedecinReferent`, `EstAmiAvec`), attributs en lowerCamelCase (`dateNaissance`).

> [!ATTENTION]
> - Un élément **unique** dans l'énoncé (« le centre hospitalier », « la ligue », « la compagnie ») n'est **pas** une entité : il n'a qu'une occurrence.
> - Un objet qui ressemble à une action mais a **son propre identifiant et ses attributs** devient une entité : Commande, Transport, Location, Match, Emprunt.

## 4. Les associations

> [!DEFINITION] Association
> Lien entre deux entités ou plus, qui se lit comme une phrase **sujet – verbe – complément** (« un animal *appartient à* une espèce »). Dessin : un ovale. Elle n'a **pas d'identifiant propre** : elle est identifiée par les identifiants des entités qu'elle relie.

| Sorte | Définition | Exemple |
|---|---|---|
| **binaire** | relie 2 entités | Client – Passer – Commande |
| **ternaire** | relie 3 entités | Patient, Chambre, (DateEntree) – hospitalisation |
| **réflexive** | relie une entité à elle-même | Medecin – Encadre – Medecin |
| **porteuse** | porte des attributs | Contenir (quantite), Participer (prime) |
| **multiples** | plusieurs associations entre les mêmes entités | Joueur *participe* à une Partie, Joueur *est MJ* d'une Partie |

Un attribut va sur une association quand il **dépend de toutes les entités reliées** : la note dépend de l'étudiant **et** de l'UE ; le numéro de maillot du joueur, de l'équipe **et** de la saison. On nomme les associations avec un verbe parlant, jamais « Asso 5 ».

## 5. Les cardinalités

> [!DEFINITION] Cardinalité
> Couple **min,max** écrit sur chaque patte, **côté entité**. Il se lit : « **une** occurrence de **cette** entité participe **au minimum** … et **au maximum** … fois à l'association ».

| Cardinalité | Sens | Exemple du cours |
|---|---|---|
| **0,1** | au plus une fois | un médecin est encadré par au plus un référent |
| **1,1** | exactement une fois | une chambre appartient à un seul service |
| **0,n** | zéro ou plusieurs fois (**valeur par défaut du professeur**) | un client passe 0 ou plusieurs commandes |
| **1,n** | au moins une fois, si l'énoncé l'impose | un médecin est rattaché à « un ou plusieurs » services |
| **2,2**, **0,3**… | valeurs précises | un match oppose exactement 2 équipes ; un soignant a au plus 3 spécialités |

```mermaid
flowchart LR
  CLI["<b>Client</b><br/>numClient 🔑<br/>nomClient<br/>prenomClient"]
  PAS(["Passer"])
  COM["<b>Commande</b><br/>numCommande 🔑<br/>dateCommande"]
  CON(["Contenir<br/>quantite"])
  PRO["<b>Produit</b><br/>refProduit 🔑<br/>libelleProduit<br/>prixCatalogue"]
  CLI ---|"0,n"| PAS
  PAS ---|"1,1"| COM
  COM ---|"1,n"| CON
  CON ---|"0,n"| PRO
  classDef ent fill:#fff4c2,stroke:#a68a00,color:#222
  classDef asso fill:#d4f4fb,stroke:#0089a8,color:#222
  class CLI,COM,PRO ent
  class PAS,CON asso
```

Lecture : un client passe **0 à n** commandes ; une commande est passée par **1 et 1 seul** client ; une commande contient **1 à n** produits ; un produit figure dans **0 à n** commandes, avec une quantité pour chaque couple (commande, produit).

> [!ATTENTION] Cardinalités lues « à l'envers »
> En Merise, la cardinalité est écrite **à côté de l'entité qu'elle décrit** : le « 1,1 » à côté de Commande parle **de la commande**. En UML ou dans les schémas « pattes de corbeau », c'est l'inverse (la multiplicité est placée du côté opposé). Pour ne pas te tromper, lis toujours : « **une** [entité à côté de laquelle c'est écrit] … ».

> [!ASTUCE]
> Pour chaque patte, deux questions : « **au minimum** combien de fois ? » (0 ou 1 : peut-elle exister sans ce lien ?) et « **au maximum** ? » (1 ou n). Si l'énoncé ne répond pas, mets **0,n** (règle du professeur) ; dans la vraie vie, on poserait la question au client.

## 6. Les contraintes et cas particuliers

### Identification relative : 1,1(R)

Une entité n'est identifiable **qu'à l'intérieur d'une autre** : la chambre 12 de cardiologie n'a rien à voir avec la chambre 12 de pédiatrie. On écrit **1,1(R)** sur la patte de l'entité dépendante. Question à se poser (seulement sur une binaire avec un 1,1) : si l'entité forte disparaît, l'entité faible disparaît-elle aussi ? Tournures typiques : « numérotées à l'intérieur de chaque… », « deux X différents peuvent avoir chacun leur… ».

### Association réflexive et rôles

Quand une entité est liée à elle-même, on **nomme le rôle** de chaque patte si l'association est **asymétrique** : un médecin `estEncadrePar` au plus un référent (0,1), un référent `encadre` plusieurs médecins (0,n). Une réflexive **symétrique** (être ami, cohabiter, communiquer) n'a pas besoin de rôles.

```mermaid
flowchart LR
  SER["<b>Service</b><br/>code 🔑<br/>nom<br/>etage"]
  CNT(["contient"])
  CHA["<b>Chambre</b><br/>num 🔑<br/>nbPlaces"]
  COMM(["Communique"])
  MED["<b>Medecin</b><br/>matricule 🔑<br/>nom<br/>specialite"]
  ENC(["Encadre"])
  SER ---|"0,n"| CNT
  CNT ---|"1,1 (R)"| CHA
  CHA ---|"0,n"| COMM
  CHA ---|"0,n"| COMM
  MED ---|"0,1 estEncadrePar"| ENC
  MED ---|"0,n encadre"| ENC
  classDef ent fill:#fff4c2,stroke:#a68a00,color:#222
  classDef asso fill:#d4f4fb,stroke:#0089a8,color:#222
  class SER,CHA,MED ent
  class CNT,COMM,ENC asso
```

### Entité fictive (date, saison)

Pour un rendez-vous médecin-patient, si la date est un simple attribut de l'association, un patient ne pourrait voir son médecin **qu'une seule fois** (le couple médecin-patient serait unique). On crée donc une **entité fictive** `(Date)`, **entre parenthèses** : elle sert de troisième patte, ne devient **pas une table**, mais sa date entre dans la clé. Elle doit avoir un identifiant souligné, sinon Looping affiche `CLE_ABSENTE`.

### CIF : contrainte d'intégrité fonctionnelle

> [!DEFINITION] CIF
> Dans une ternaire, une CIF indique que **deux entités en déterminent une troisième** : connaissant le patient et la date d'entrée, on connaît **une seule** chambre. Elle se lit « sources → cible ». Dessin Looping : cercle relié aux sources, flèche vers la cible, pointillé vers l'association.

Sur une ternaire, on met **0,n sur toutes les pattes** sans se poser de question : l'unicité se gère avec la CIF. Pour la détecter, trois questions sur une ternaire A, B, C : pour un couple (A, B), combien de C ? Pour (A, C), combien de B ? Pour (B, C), combien de A ? Si une réponse est « un seul », on pose une CIF (une seule, pour rester simple).

```mermaid
flowchart LR
  PAT["<b>Patient</b><br/>numDossier 🔑<br/>nom<br/>prenom"]
  DAT["<b>(DateEntree)</b><br/>date 🔑"]
  HOS(["hospitalisation<br/>dateSortiePrevue<br/>dateSortieReelle"])
  CHA["<b>Chambre</b><br/>num 🔑<br/>nbPlaces"]
  CIF(("CIF"))
  PAT ---|"0,n"| HOS
  DAT ---|"0,n"| HOS
  HOS ---|"0,n"| CHA
  PAT -.- CIF
  DAT -.- CIF
  CIF -.-> CHA
  classDef ent fill:#fff4c2,stroke:#a68a00,color:#222
  classDef fict fill:#fffbe6,stroke:#a68a00,stroke-dasharray:5,color:#222
  classDef asso fill:#d4f4fb,stroke:#0089a8,color:#222
  classDef cont fill:#ffd9d9,stroke:#c0392b,color:#222
  class PAT,CHA ent
  class DAT fict
  class HOS asso
  class CIF cont
```

### Contraintes entre associations

Elles relient deux associations qui partagent des entités, appelées **pivots** (reliées au cercle par des pointillés).

| Symbole | Nom | Ce qu'elle impose | Exemple |
|---|---|---|---|
| **I** | Inclusion | les occurrences d'une association doivent exister dans une autre (flèche vers celle qui contient) | un médecin de garde dans un service doit y être rattaché : garde ⊆ rattache |
| **S** | Simultanéité | une occurrence participe aux deux associations, ou à aucune | un salarié qui suit une formation est aussi affecté à un service, et inversement |
| **X** | Exclusion | au plus une des associations | un chef de projet ne peut pas être chef de service |
| **T** | Totalité | au moins une des associations | tout produit est fabriqué ou acheté (ou les deux) |
| **XT** | Partition | exactement une des associations | un produit est soit fabriqué, soit acheté |

> [!ASTUCE]
> Les tournures rouges de l'énoncé donnent directement l'outil : « un unique… », « une seule… pour une date donnée » → **CIF** ; « ne peut… que dans un X auquel il est rattaché », « doit obligatoirement être membre » → **inclusion** ; « ne peut pas être à la fois » → **exclusion** ; « numérotées dans chaque… » → **1,1(R)** ; « pour chaque jour / saison » → **ternaire avec entité fictive**.

### Héritage (spécialisation)

Une entité **mère** générale (`Personnel` : numPersonnel, nom, prénom) se **spécialise** en entités **filles** qui n'ont que leurs attributs et associations **propres** (`Titulaire` : dateEmbauche ; `Interimaire` : tauxHoraire). Les filles **n'ont pas d'identifiant propre** : elles héritent de celui de la mère. Un triangle relie les filles à la mère, avec la contrainte **X** (pas les deux à la fois), **T** (forcément l'une des deux) ou **XT** (exactement l'une des deux).

```mermaid
flowchart BT
  TIT["<b>Titulaire</b><br/>dateEmbauche<br/>salaireAnnuel"]
  INT["<b>Interimaire</b><br/>tauxHoraire<br/>typeContrat"]
  H{{"XT"}}
  PER["<b>Personnel</b><br/>numPersonnel 🔑<br/>nomPersonnel<br/>prenomPersonnel"]
  TIT --- H
  INT --- H
  H --> PER
  classDef ent fill:#fff4c2,stroke:#a68a00,color:#222
  classDef cont fill:#e8e8a0,stroke:#7a7a00,color:#222
  class TIT,INT,PER ent
  class H cont
```

On utilise l'héritage quand l'énoncé dit « se répartissent en… », « un X est soit… soit… », **et** que les sous-types ont des attributs ou des associations différents.

## 7. Checklist avant de rendre

- Chaque entité a un **identifiant souligné**.
- Aucun élément unique (le centre, la ligue) transformé en entité.
- Aucun attribut **calculé**, aucun attribut **en double** dans le schéma.
- Chaque phrase rouge est traduite (cardinalité, CIF, inclusion, exclusion, 1,1(R)).
- Les réflexives asymétriques ont leurs **deux rôles**.
- Chaque ternaire est reliée à ses **trois** entités, avec sa CIF si l'énoncé dit « un seul ».
- Les attributs des associations sont saisis (note, numMaillot, score).
- Les règles non dessinables (dates cohérentes, « pas le même aéroport ») sont **écrites à côté** du MCD.

> [!RETENIR]
> - MCD = entités (rectangles, identifiant souligné) + associations (ovales, verbe) + cardinalités (min,max côté entité).
> - Cardinalité = « **une** occurrence de **cette** entité participe min… max… fois ». Par défaut **0,n** ; 1 en minimum seulement si l'énoncé l'impose.
> - Attribut : atomique, non calculé, présent une seule fois ; sur une association s'il dépend de **toutes** les entités reliées.
> - DF : A → B si une valeur de A donne une seule valeur de B ; elles fondent entités, associations porteuses et cardinalités max 1.
> - **1,1(R)** = identification relative ; **(Date)** = entité fictive, pas de table ; ternaire en **0,n partout** + **CIF** si « un seul » ; **réflexive** avec rôles si asymétrique.
> - Contraintes entre associations : **I** inclusion, **S** simultanéité, **X** exclusion, **T** totalité, **XT** partition.
> - Héritage : filles sans identifiant propre, contrainte X / T / XT.
