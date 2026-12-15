# Gestion de la mémoire centrale

Un processus ne peut s'exécuter que si son code et ses données sont **en mémoire centrale**. Avec la multiprogrammation, plusieurs processus se partagent cette mémoire : le système doit donner à chacun son espace, les protéger les uns des autres et **traduire** leurs adresses. Ce chapitre suit la séquence 4 : adresses logiques et physiques, MMU, liaison d'adresses, puis la **pagination**, le **défaut de page**, le **TLB** et le **remplacement de pages** (FIFO). À l'examen, attends-toi à **convertir une adresse logique en adresse physique**, à **compter des bits** et à **dérouler un algorithme de remplacement** en comptant les défauts de page.

> [!ATTENTION] Les coquilles des diapos
> Tous les calculs de cette fiche (conversions d'adresses, nombres de bits, tailles, traces de remplacement) ont été **refaits et vérifiés par un programme**. Les diapos contiennent quelques erreurs, signalées à leur place dans des encadrés « Attention » : la formule des bits de la diapo 21 (\( m \) et \( n \) inversés), une case fausse dans la file FIFO de la diapo 53, une phrase abîmée sur la diapo 34, et le « bit d'invalidité » de la diapo 33, qui est en fait un bit de validité.

## 1. Pourquoi le système doit gérer la mémoire

- **Système monoprogrammé** : la mémoire centrale est coupée en deux, une partie pour le système et le reste pour **un seul** processus. Quand ce processus attend une ressource (une entrée-sortie, par exemple), le processeur n'a rien à faire.
- **Système multiprogrammé** : la mémoire est découpée en **plusieurs parties** pour garder **plusieurs processus** en mémoire en même temps. Quand l'un se bloque, un autre, déjà en mémoire, peut prendre le processeur.

> [!RETENIR] Les trois problèmes que doit résoudre le système (cours)
> 1. **Définir un espace d'adresses par processus** : chaque processus garde son indépendance ; il crée et détruit ses objets dans son espace sans interférer avec les autres. Le matériel offre plus ou moins de souplesse pour cela.
> 2. **Protéger les processus entre eux** : « chacun reste chez soi ». Il faut limiter les actions d'un processus sur certains objets, et surtout lui interdire l'accès à ceux qui ne lui appartiennent pas.
> 3. **Attribuer un espace de mémoire physique** : un objet n'est accessible au processeur que s'il est en mémoire physique. Le système doit donc **allouer** de la mémoire aux processus et **traduire** l'adresse d'un objet dans l'espace du processus en l'adresse physique où il se trouve.

## 2. L'espace d'adressage d'un processus

> [!DEFINITION] Espace d'adressage
> Ensemble des **adresses auxquelles le processus a accès** pendant son exécution. Il contient **au moins** trois parties :
> 1. le **code** du processus ;
> 2. ses **données** ;
> 3. sa **pile d'exécution** (variables locales des fonctions), avec le **tas** pour les allocations dynamiques (`malloc`).
>
> On l'appelle **espace d'adresses logiques** ou **virtuelles** : il est **indépendant de la mémoire physique** qui se trouve dessous.

Le schéma du cours montre deux processus en multiprogrammation : chacun voit ses adresses **commencer à 0**, alors qu'en mémoire physique ils sont rangés à des endroits différents, sous le noyau. Il faut donc **traduire** les adresses logiques en adresses physiques. Le cours pose la question « quand ? » (à la compilation, au chargement ou à l'exécution, voir la section 4) et signale les deux difficultés : la **protection** et la **performance**.

## 3. Adresse logique, adresse physique et MMU

> [!DEFINITION] Adresse logique et adresse physique
> - **Adresse logique** (ou **virtuelle**) : adresse **vue par le processus**, relative au début de son espace d'adressage (qui commence à 0). C'est celle que le processeur produit en exécutant le code.
> - **Adresse physique** (ou **réelle**) : adresse effectivement envoyée à la **mémoire centrale**, sur le bus.

Le programme source contient des **adresses symboliques** (des noms de variables et d'étiquettes). Une fois compilé, il contient des adresses **relatives au processus**, par exemple `mov ad_1, ad_2` ou `jmp ad_3`. Ces adresses **doivent être traduites** en adresses physiques : c'est la **translation d'adresse**.

> [!DEFINITION] MMU (Memory Management Unit, unité de gestion de la mémoire)
> Composant **matériel** placé entre le processeur et la mémoire, chargé de **traduire les adresses logiques en adresses physiques**. Sans mémoire virtuelle, les adresses logiques sont placées directement sur le bus de la mémoire. Avec la mémoire virtuelle, elles passent d'abord par la MMU.

```mermaid
flowchart LR
  CPU(("Processeur")) -->|"adresse logique (virtuelle)"| MMU["MMU<br/>traduction"]
  MMU -->|"adresse physique"| MEM[("Mémoire centrale")]
  MEM -.->|"données"| CPU
```

## 4. La liaison d'adresses : quand traduire ?

Rappel : la chaîne de traitement d'un programme utilisateur.

```mermaid
flowchart LR
  S["Programme source"] -->|"compilateur"| O["Module objet<br/>(représentation intermédiaire)"]
  O -->|"éditeur de liens<br/>+ autres modules objets"| E["Programme exécutable<br/>(modules liés)"]
  E -->|"chargeur"| M["Programme en mémoire<br/>(représentation physique)"]
```

Dans l'exemple du cours, le compilateur transforme `A = B` en `MOV B, A` dans un module objet où les variables `A` et `B`, le début `Prog` et l'étiquette `L1` ont des adresses **relatives au début du module** (0). L'éditeur de liens met bout à bout les objets A et B dans un seul code exécutable, qui commence lui aussi à 0. Le chargeur place enfin ce programme quelque part en mémoire.

La **liaison**, c'est-à-dire le passage des adresses logiques aux adresses physiques, peut se faire à trois moments :

| Moment | Quand l'utiliser | Code produit | Si l'adresse de début change… | Exemple du cours |
|---|---|---|---|---|
| **1. Compilation** | on connaît dès la compilation l'adresse R où le processus résidera | **code absolu**, qui commence en R | il faut **recompiler** | programmes `.COM` de MS-DOS |
| **2. Chargement** | on ne connaît pas cette adresse à la compilation | **code translatable** ; la liaison finale est faite par le **chargeur**, qui produit soit des adresses physiques (code exécutable **non relogeable**), soit des adresses logiques (code **relogeable**) | il suffit de **recharger** le programme | |
| **3. Exécution** | le processus peut être **déplacé** d'une zone de la mémoire à une autre pendant son exécution | des adresses logiques jusqu'au bout | rien à refaire : la traduction a lieu à chaque accès | (matériel spécial : la MMU) |

> [!RETENIR] La liaison à l'exécution exige du matériel
> Pour reporter la liaison au moment de l'exécution, il faut un **matériel spécial**, la **MMU**, qui fait la translation **dynamique** des adresses logiques en adresses physiques. C'est elle qui rend possibles le chargement dynamique, le recouvrement et la permutation (*swapping*) des processus. **La pagination repose sur cette liaison à l'exécution.**

## 5. Allocation non contiguë et mémoire virtuelle

> [!DEFINITION] La contrainte (cours)
> La taille d'un processus doit pouvoir **dépasser la taille de la mémoire physique disponible**, même si l'on enlève tous les autres processus.

La réponse est la **mémoire virtuelle**, dont le principe a été proposé par **J. Fotheringham en 1961** : le système garde en mémoire centrale **les parties utilisées** des processus et range le reste **sur disque** si nécessaire. Mémoire virtuelle et multiprogrammation se complètent : un processus qui attend une ressource peut quitter la mémoire centrale si l'on a besoin de place.

- **Sans mémoire virtuelle**, un processus est chargé **en entier** à des **adresses contiguës**. La conversion se fait par simple **translation** : adresse physique = adresse de début + adresse logique.
- **Avec la mémoire virtuelle**, un processus peut être chargé dans des **pages** ou des **segments non contigus**. La translation seule ne suffit plus. Il faut :
  1. **dissocier** complètement les adresses utilisées par le processus des adresses physiques disponibles ;
  2. créer entre l'espace logique et l'espace physique une **correspondance**, réalisée **dynamiquement** pendant l'exécution : la **table des pages**.

Deux choix fondamentaux, selon la taille des zones :

| Système | Taille des zones | Nom des zones |
|---|---|---|
| **Paginé** | toutes de **même taille** | **pages** |
| **Segmenté** | de **taille variable** | **segments** |

Certains systèmes combinent les deux : des segments eux-mêmes découpés en pages (**segmentation paginée**).

> [!NOTE] Ce que les diapos traitent vraiment
> Le sommaire (diapo 9) annonce aussi les algorithmes NRU et LRU, les systèmes segmentés et les systèmes combinés, mais les diapos s'arrêtent après FIFO et l'anomalie de Belady. Cette fiche suit les diapos ; LRU, OPT et NRU sont ajoutés en **complément** à la fin, signalés comme tels.

### Le principe de la conversion

Le cours appelle **bloc** une page ou un segment. Une adresse logique est un couple **(b, d)** :

- **b** est le **numéro du bloc** ;
- **d** est le **déplacement** du mot dans ce bloc, c'est-à-dire sa position à partir du début du bloc.

Chaque processus possède une **table des blocs**, rangée par numéro de bloc croissant. L'entrée b contient l'**adresse physique b'** du début du bloc. L'adresse physique r du mot est alors :

$$ r = b' + d $$

## 6. La pagination

### Pages et cadres

> [!DEFINITION] Page et cadre de page
> - L'espace logique d'un processus est découpé en **pages**, toutes de la même taille.
> - La mémoire physique est découpée en **cadres de page** (on dit aussi **cases**), de **la même taille que les pages**.
> - Charger un programme, c'est **placer ses pages dans n'importe quels cadres libres**, pas forcément voisins.

Exemple du cours (diapo 15, cadres numérotés à partir de 1) : les pages 0 et 1 de P1 sont dans les cadres 4 et 2 ; les pages 0, 1 et 2 de P2 sont dans les cadres 7, 3 et 8. Les pages des deux processus sont **mélangées** en mémoire, et l'ordre des cadres ne suit pas l'ordre des pages : c'est l'**allocation non contiguë**.

### Le support matériel

- Chaque adresse logique produite par le processeur est coupée en deux : un **numéro de page p** et un **déplacement d** dans la page.
- Le numéro de page sert d'**index** dans la **table des pages** du processus.
- L'entrée p de la table donne le **numéro du cadre f**, donc l'adresse de base de la page en mémoire physique.
- La MMU **combine** ce cadre avec le déplacement pour obtenir l'adresse physique envoyée à la mémoire. **Le déplacement ne change pas.**

```mermaid
flowchart LR
  AL["Adresse logique<br/>(p, d)"] -->|"p sert d'index"| TP["Table des pages<br/>entrée p : cadre f"]
  TP -->|"f"| AP["Adresse physique<br/>(f, d)"]
  AL -->|"d recopié tel quel"| AP
  AP --> MEM[("Mémoire physique")]
```

Dans l'exemple de la diapo 17, la table contient 4, 3, 1 : la page 0 est dans le cadre 4, la page 1 dans le cadre 3 et la page 2 dans le cadre 1.

> [!NOTE] Le schéma « p + b » de la diapo 16
> La diapo 16 part de la translation (adresse de base b, plus le numéro de page p), puis montre une table qui contient b, b + 1, b + 2 : dans ce cas particulier, les pages sont rangées dans des cadres consécutifs, d'où « p + b ». En général, la table contient **n'importe quel** numéro de cadre. La notation « b | 0000 » désigne l'adresse du début du cadre b : le numéro de cadre suivi d'un déplacement nul.

### Découper une adresse : les formules

La taille d'une page (et donc d'un cadre) est **fixée par le matériel**. C'est en principe une **puissance de 2**, entre 512 octets et 16 Mo. Avec une puissance de 2, le découpage est immédiat : il suffit de couper l'adresse en deux paquets de bits.

> [!RETENIR] Les formules
> Si l'espace logique fait \( 2^n \) unités d'adressage (octets ou mots) et une page \( 2^m \) unités :
> - une adresse logique s'écrit sur **\( n \) bits** ;
> - le **déplacement d** est formé des **\( m \) bits de poids faible** ;
> - le **numéro de page p** est formé des **\( n - m \) bits de poids fort** ;
> - il y a donc au plus **\( 2^{n-m} \) pages**, et autant d'entrées dans la table des pages.
>
> | numéro de page p | déplacement d |
> |---|---|
> | \( n - m \) bits de poids fort | \( m \) bits de poids faible |

> [!ATTENTION] Coquille de la diapo 21
> La diapo écrit que « les **m − n** bits les plus significatifs » désignent le numéro de page et « les **n** bits les moins significatifs » le déplacement. C'est faux avec ses propres définitions (\( 2^n \) = taille de l'espace logique, \( 2^m \) = taille d'une page) : le déplacement doit pouvoir désigner chacune des \( 2^m \) positions d'une page, il lui faut donc **\( m \) bits**, et il reste **\( n - m \) bits** pour le numéro de page. Vérification sur l'exemple de la diapo 23 : espace logique de 16 octets (\( n = 4 \)), pages de 4 octets (\( m = 2 \)), donc 2 bits de numéro de page (4 pages) et 2 bits de déplacement. Certains manuels notent l'inverse (espace de \( 2^m \), pages de \( 2^n \)) : retiens le raisonnement plutôt que les lettres.

> [!EXEMPLE] Adresses sur 32 bits, pages de 4 Ko (exemple ajouté, hors diapos)
> 4 Ko = \( 2^{12} \) octets, donc \( m = 12 \) bits de déplacement et \( n - m = 32 - 12 = 20 \) bits de numéro de page, soit \( 2^{20} \) = 1 048 576 pages. Si chaque entrée de la table occupe 4 octets, la table des pages d'**un seul** processus occupe \( 2^{20} \times 4 \) octets = 4 Mo.

### Recherche d'une adresse

Avec **c** la taille d'une page et **L** une adresse logique :

$$ p = L \text{ div } c \;\;(\text{quotient}) \qquad d = L \bmod c \;\;(\text{reste}) \qquad L = p \cdot c + d $$

Si la table des pages indique que la **page p est dans le cadre y**, l'adresse physique est :

$$ P = y \cdot c + d $$

(Avec les notations de la diapo 13, l'adresse de base b' du bloc vaut y · c.)

> [!ASTUCE] Div et mod, ou découpage des bits : c'est la même chose
> Quand c est une puissance de 2, « L div c » revient à garder les bits de poids fort et « L mod c » les bits de poids faible. En hexadécimal, avec des pages de 4 Ko (12 bits, soit 3 chiffres hexadécimaux) : 12 292 = `0x3004`, donc page `3` et déplacement `0x004`. On remplace le chiffre de page par le numéro de cadre (2), sans toucher au déplacement : `0x2004` = 8196.

### Exemple du cours n° 1 : pages de 4 Ko (diapo 18)

Table des pages du schéma (une croix signifie que la page est absente, « non mappée ») :

| Page virtuelle | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Cadre | 4 | 5 | x | 2 | 8 |

> [!EXEMPLE] L'adresse virtuelle 12 292
> 1. c = 4 Ko = 4096 octets.
> 2. p = 12 292 div 4096 = **3** et d = 12 292 mod 4096 = **4**, car 12 292 = 12 288 + 4 et 12 288 = 3 × 4096 = 12 × 1024.
> 3. La table des pages donne : page 3 → **cadre 2**.
> 4. P = 2 × 4096 + 4 = 8192 + 4 = **8196**.

Autres conversions avec la même table :

| Adresse virtuelle | p | d | Cadre | Adresse physique |
|---|---|---|---|---|
| 0 | 0 | 0 | 4 | 16 384 |
| 4100 | 1 | 4 | 5 | 20 484 |
| 9000 | 2 | 808 | absente | **défaut de page** |
| 12 292 | 3 | 4 | 2 | **8196** (cours) |
| 20 000 | 4 | 3616 | 8 | 36 384 |

### Exemple du cours n° 2 : pages de 4 octets, mémoire de 32 octets (diapo 23)

La mémoire logique contient 16 octets, les lettres A à P, soit 4 pages. La mémoire physique fait 32 octets, soit **8 cadres** de 4 octets (la diapo dit « 8 pages »). Table des pages : page 0 → cadre 5, page 1 → cadre 6, page 2 → cadre 1, page 3 → cadre 2.

| Adresse logique L | Lettre | p = L div 4 | d = L mod 4 | Cadre y | P = 4y + d |
|---|---|---|---|---|---|
| 0 | A | 0 | 0 | 5 | **20** |
| 3 | D | 0 | 3 | 5 | **23** |
| 4 | E | 1 | 0 | 6 | **24** |
| 10 | K | 2 | 2 | 1 | 6 |
| 13 | N | 3 | 1 | 2 | **9** |
| 15 | P | 3 | 3 | 2 | 11 |

Les résultats en gras sont ceux du cours. En mémoire physique, on trouve donc I J K L aux adresses 4 à 7 (cadre 1), M N O P de 8 à 11 (cadre 2), A B C D de 20 à 23 (cadre 5) et E F G H de 24 à 27 (cadre 6). Les cadres 0, 3, 4 et 7 restent libres pour d'autres processus.

> [!ASTUCE] Le même calcul en binaire
> 16 octets logiques : adresses sur 4 bits ; pages de 4 octets : 2 bits de déplacement et 2 bits de page. L = 13 = `11 01` en binaire, donc p = `11` = 3 et d = `01` = 1. Le cadre 2 s'écrit `010`, donc P = `010 01` = 9 (adresse physique sur 5 bits, car 32 = \( 2^5 \)).

### Fragmentation

> [!RETENIR] Pagination et fragmentation (cours)
> - La pagination est une **forme de translation dynamique** : chaque page a sa propre adresse de base, lue dans la table à chaque accès.
> - **Pas de fragmentation externe** : n'importe quel cadre libre peut être donné à n'importe quel processus qui en a besoin. Il ne reste jamais de « trou » inutilisable entre deux zones.
> - **Fragmentation interne possible** : la mémoire est attribuée par cadres entiers, et le **dernier cadre** d'un processus n'est en général **pas complètement rempli**. La fin de ce cadre est perdue.

$$ \text{cadres} = \left\lceil \frac{\text{taille du processus}}{c} \right\rceil \qquad \text{fragmentation interne} = \text{cadres} \times c - \text{taille du processus} $$

> [!EXEMPLE] L'exemple du cours : pages de 2048 octets, processus de 72 766 octets
> 72 766 = 35 × 2048 + 1086 (car 35 × 2048 = 71 680). Il faut 35 pages pleines plus 1086 octets, donc **36 cadres**. Le dernier cadre ne contient que 1086 octets : la **fragmentation interne** vaut 2048 − 1086 = **962 octets**.

## 7. Le défaut de page

Dans le schéma de la diapo 19, la page virtuelle 2 n'a pas de cadre : elle n'est **pas mappée**. Toute adresse virtuelle comprise entre 8192 et 12 287 (la page 2, avec des pages de 4 Ko) provoque un **défaut de page**.

> [!DEFINITION] Défaut de page (faute de page)
> Accès à une adresse virtuelle dont la page n'est **pas en mémoire** (page non mappée, bit de présence à 0). La MMU déclenche un **déroutement** (*trap*) et le processeur est **rendu au système d'exploitation**.

Le système doit alors effectuer les opérations suivantes (cours) :

1. **déterminer la page à charger** ;
2. **déterminer la page à décharger** sur le disque pour libérer un cadre (s'il n'y a plus de cadre libre) ;
3. **lire sur le disque** la page à charger ;
4. **mettre à jour la table de bits et la table des pages**. La table de bits indique l'état des cadres, libres ou occupés (c'est la « table des cadres » de la diapo 28). Le processus est ensuite relancé, et l'accès qui avait échoué est refait.

### Le principe de localité

> [!DEFINITION] Principe de localité
> Les adresses utilisées par un processus ne sont pas réparties uniformément : elles **se regroupent dans le temps et dans l'espace**.
> - **Localité temporelle** : des adresses utilisées dans un passé immédiat seront très probablement réutilisées dans un futur immédiat. Exemples : une **boucle** (la suite des instructions de la boucle est répétée) ; un **sous-programme** (pendant son exécution, l'ensemble des adresses utilisées change peu).
> - **Localité spatiale** : sur un intervalle de temps moyen, les accès portent surtout sur des **adresses voisines**. Exemple : le **parcours d'un tableau**, qui utilise des adresses consécutives.

Conséquences tirées par le cours :

- **toutes les pages d'un processus n'ont pas besoin d'être en mémoire** pendant son exécution ;
- il faut donc un **bit de validité** dans chaque entrée de la table des pages : **1 = page en mémoire**, l'entrée peut servir à la traduction ; **0 = page non chargée**, l'accès lève une exception (**défaut de page**) traitée par le système.

Bénéfices : chaque processus occupe **moins de mémoire**, donc on peut garder **plus de processus** en mémoire ; et on peut exécuter des processus dont l'espace virtuel est **plus grand que la mémoire disponible**.

> [!ATTENTION] « Bit d'invalidité » (diapo 33)
> La diapo parle d'un « bit d'invalidité », mais avec 1 = page en mémoire et 0 = page absente. C'est en fait un **bit de validité** (ou **bit de présence**) : à 1, l'entrée est **valide**. C'est le même bit que le bit « présence/absence » de la diapo 34.

## 8. Partage et protection des pages

### Le partage

Pour **partager** une page chargée dans le cadre y, il suffit que **ce numéro de cadre apparaisse dans la table des pages de plusieurs processus**.

> [!EXEMPLE] L'éditeur de texte du cours : 30 Ko de code, 5 Ko de données, 40 utilisateurs
> - **Sans partage**, chaque utilisateur a sa copie complète (les diapos écrivent « K » pour Ko) : 40 × (30 + 5) = 40 × 35 = **1400 Ko**.
> - **Avec partage du code**, une seule copie du code et 40 copies des données : 30 + 40 × 5 = 30 + 200 = **230 Ko**.
> - Gain : 1400 − 230 = **1170 Ko**, soit environ 6 fois moins de mémoire. On peut donc accueillir **plus d'utilisateurs**.

Dans le schéma de la diapo 26, la table du processus 1 contient les cadres 0, 1, 2, 3 ; celle du processus 2, les cadres 3 et 5 ; celle du processus 3, les cadres 7, 1, 3, 10, 11. Le **cadre 3** est partagé par les trois processus, le **cadre 1** par les processus 1 et 3.

### La protection

Partager impose des précautions : il faut par exemple empêcher qu'un processus modifie des données lues par un autre. Le cours distingue deux catégories d'objets :

- les procédures ou données **modifiables** : **pas de partage** ;
- les procédures ou données **non modifiables**, partageables **en lecture seule** : on les dit **réentrantes**.

Ce caractère modifiable ou non est reporté sur les pages : **chaque entrée de la table des pages contient un ou plusieurs bits de protection**, chacun associé à un type d'accès (lecture, écriture, exécution). Les pages partagées sont en **lecture seule** : une tentative d'écriture est **détectée par le matériel** et provoque une **interruption** (un déroutement vers le système).

> [!EXEMPLE] Diapo 28 : deux processus, pages de 4 Ko
> P1 a un espace de 16 Ko (4 pages). P2 a un espace de 7 Ko, donc 2 pages, dont la seconde n'est remplie qu'à 3 Ko sur 4 (1 Ko de fragmentation interne). Les pages sont numérotées à partir de 1.
>
> | Processus | Page | Droits | Cadre |
> |---|---|---|---|
> | P1 | 1 | `r--` (lecture) | **2** |
> | P1 | 2 | `rw-` (lecture, écriture) | 6 |
> | P1 | 3 | `r-x` (lecture, exécution) | 3 |
> | P1 | 4 | `r-x` | 7 |
> | P2 | 1 | `r--` | **2** |
> | P2 | 2 | `rw-` | 8 |
>
> La page 1, en lecture seule, est **partagée** : elle se trouve dans le cadre 2 pour les deux processus. La **table des cadres** du système note, pour chaque cadre, la page et le ou les processus qui l'utilisent (cadre 2 : page 1 de P1 et de P2 ; cadres 1, 4 et 5 libres). Grâce au partage, les 6 pages n'occupent que **5 cadres**.

## 9. Accélérer la conversion : le TLB

Si la table des pages est rangée en mémoire centrale, chaque accès d'un programme coûte en fait **deux** accès à la mémoire : un pour lire l'entrée de la table, un pour la donnée elle-même (précision ajoutée). Le cours propose d'accélérer la conversion en plaçant la table, ou une partie de la table, **dans une mémoire cache**.

> [!DEFINITION] TLB (Translation Look-aside Buffer), ou mémoire associative
> Petit tableau de **registres matériels** dont chaque ligne contient une paire **numéro de page logique → numéro de cadre**. C'est une **mémoire associative** : le numéro de page cherché est comparé **simultanément à toutes les lignes** (recherche **en parallèle**, grâce à un matériel spécial), ce qui rend la traduction beaucoup plus rapide.

- Si la page a été **utilisée récemment**, sa paire se trouve probablement dans le TLB : la **recherche est rapide**. C'est le principe de localité qui rend le TLB efficace.
- Chaque paire porte un **indicateur de référence** qui dit si elle a servi récemment. Quand il faut de la place, une paire qui n'a pas servi récemment est remplacée par la nouvelle paire dont on a besoin.

Exemple de TLB (diapo 30) : 3 → 15, 7 → 19, 0 → 17, 2 → 23 (numéro de page → numéro de cadre). Une référence à la page 7 est traduite immédiatement en cadre 19, sans lire la table des pages. La page 5 n'y figure pas : pour elle, il faut consulter la table des pages.

La diapo 31 compare les deux chemins pour l'adresse virtuelle (page 5, déplacement 502). Quand la page est **absente du TLB**, on lit l'entrée 5 de la table des pages ; quand elle est **présente dans le TLB**, la paire 5 → 37 est trouvée directement. Dans les deux cas, l'adresse réelle est (cadre 37, déplacement 502).

> [!NOTE] Complément hors diapos : le temps d'accès effectif
> Avec un taux de succès h dans le TLB, un temps \( t_{TLB} \) pour consulter le TLB et un temps \( t_M \) par accès à la mémoire :
> $$ T_{eff} = h\,(t_{TLB} + t_M) + (1 - h)\,(t_{TLB} + 2\,t_M) $$
> Exemple : \( t_{TLB} \) = 20 ns, \( t_M \) = 100 ns et h = 80 % donnent 0,8 × 120 + 0,2 × 220 = **140 ns**, contre 200 ns sans TLB. Avec h = 98 %, on descend à 122 ns.

## 10. La structure d'une entrée de la table des pages

Dans l'ordre du schéma de la diapo 34 : le bit **référencé**, le bit **modifié**, 3 bits de **protection**, le bit de **présence/absence**, puis le **numéro de cadre**.

| Champ | Rôle (cours) |
|---|---|
| **Présence/absence** (validité) | À **0**, la page n'est pas en mémoire : la MMU provoque un **déroutement** (défaut de page). À **1**, la MMU forme l'adresse physique avec le **numéro de cadre** de l'entrée. |
| **Protection** | type d'accès autorisé : **lecture / écriture / exécution** |
| **Modifié (M)**, ou *dirty bit* | mis à 1 **par le matériel** quand la page est **écrite**. Si M = 1, la page doit être **réécrite sur le disque** avant d'être retirée ; si M = 0, on peut simplement la retirer de la mémoire. |
| **Référencé (R)** | mis à 1 à **chaque accès** à la page, en lecture ou en écriture. Il aide à **choisir la page à retirer** en cas de défaut de page. |
| **Numéro de cadre** | le cadre où se trouve la page en mémoire physique |

Les bits M et R **mémorisent l'utilisation de la page**.

> [!ATTENTION] Phrase abîmée de la diapo 34
> La diapo dit : « Sinon, il détermine l'adresse physique en recopiant dans les numéro de case correspondant au numéro de page ». Il faut comprendre : si le bit de présence est à 1, la MMU **remplace le numéro de page par le numéro de case (cadre) trouvé dans l'entrée**, et y accole le déplacement, inchangé.

## 11. La conversion avec TLB, étape par étape

```mermaid
flowchart TD
  A(["Adresse virtuelle (p, d)"]) --> B{"p dans le TLB ?"}
  B -->|"oui"| C{"Accès conforme aux<br/>bits de protection ?"}
  C -->|"non"| DP["Défaut de protection"]
  C -->|"oui"| G["Adresse physique = (cadre, d)"]
  B -->|"non"| E["Lecture de l'entrée p<br/>de la table des pages"]
  E --> F{"Bit de présence = 1 ?"}
  F -->|"oui"| U["Mise à jour du TLB"]
  U --> G
  F -->|"non : défaut de page"| M{"Mémoire pleine ?"}
  M -->|"oui"| R["Remplacement de page<br/>(algorithme)"]
  M -->|"non"| T["Transfert de la page<br/>du disque vers la mémoire"]
  R --> T
  T --> MT["Mise à jour de la table des pages"]
  MT --> U
```

Les étapes du cours (diapos 35 et 36) :

1. La MMU reçoit l'adresse virtuelle et cherche le **numéro de page dans le TLB**, en le comparant **simultanément** à toutes les entrées.
   - **Trouvé, et mode d'accès conforme** aux bits de protection : le numéro de cadre est pris **directement dans le TLB**, sans passer par la table des pages.
   - **Trouvé, mais mode d'accès non conforme** (par exemple une écriture dans une page en lecture seule) : **défaut de protection**.
2. **Pas dans le TLB** : la MMU lit l'**entrée correspondante de la table des pages**.
3. Si le bit de présence de cette entrée est à **1**, la MMU **remplace une des entrées du TLB** par l'entrée trouvée, puis produit l'adresse physique.
4. Si le bit de présence est à **0**, la MMU provoque un **défaut de page**. Le système charge la page (avec un **remplacement** si la mémoire est pleine), met à jour la table des pages puis le TLB.

> [!EXEMPLE] Un exemple déroulé (ajouté, avec le TLB de la diapo 30)
> Pages de 1 Ko. TLB : 3 → 15, 7 → 19, 0 → 17, 2 → 23. Dans la table des pages, la page 4 est présente dans le cadre 9 et la page 1 est absente.
> - **Lecture à l'adresse 3100** : p = 3, d = 28. La page 3 est dans le TLB → cadre 15 → P = 15 × 1024 + 28 = **15 388**. Succès dans le TLB, aucune lecture de la table.
> - **Lecture à l'adresse 4500** : p = 4, d = 404. Absente du TLB → table des pages : présente, cadre 9 → P = 9 × 1024 + 404 = **9620**. La paire 4 → 9 entre dans le TLB.
> - **Lecture à l'adresse 1100** : p = 1, d = 76. Absente du TLB et absente de la table → **défaut de page**.

## 12. Le remplacement de pages

Quand on a besoin d'une page qui n'est pas en mémoire alors que **tous les cadres sont pris**, il faut **choisir une page peu utilisée** (la **victime**) et la **sauvegarder** dans le stockage de réserve (le disque) si nécessaire.

Les étapes (cours, diapo 38) :

1. **Trouver l'emplacement sur disque** de la page souhaitée.
2. **Trouver un cadre libre** :
   - s'il en existe un, l'utiliser ;
   - sinon, utiliser un **algorithme de remplacement** pour choisir un **cadre victime** ;
   - **écrire la page victime sur le disque**, puis mettre à jour les tables des pages et des cadres.
3. **Lire la page souhaitée** dans le cadre libéré, puis mettre à jour les tables des pages et des cadres.
4. **Relancer le processus** utilisateur.

### Le bit de modification (dirty bit)

Sans précaution, quand aucun cadre n'est libre, un remplacement coûte **deux transferts** : la victime vers le disque, puis la nouvelle page vers la mémoire. Le temps de traitement du défaut de page **double**, et le temps d'accès effectif augmente d'autant.

La solution du cours est le **bit de modification** de chaque entrée :

- **dirty bit = 1** : la page a été **modifiée** depuis sa lecture sur le disque, il faut la **réécrire** sur le disque ;
- **dirty bit = 0** : la page n'a pas été modifiée, sa copie sur disque est encore fidèle : **pas de réécriture**, un seul transfert suffit.

Pour estimer le coût d'une référence à la mémoire, il faut donc aussi tenir compte de la **probabilité qu'une page soit « sale »** et du temps de réécriture.

## 13. Les algorithmes de remplacement

Le but est de **choisir la victime de façon à minimiser le nombre de défauts de page**. Ce n'est pas évident : la page dont on n'aura plus besoin ? Impossible à savoir. La page peu utilisée ? Celle qui est en mémoire depuis longtemps ?

> [!RETENIR] Comment on évalue un algorithme (cours)
> On prend une **chaîne de références** (la suite des numéros de pages demandées) et un **nombre de cadres**, puis on **compte les défauts de page**. La chaîne du cours, avec **3 cadres** :
>
> **7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1** (20 références)
>
> Le remplissage des cadres vides au début compte aussi comme des défauts (le cours les marque F).

### FIFO : premier entré, premier sorti

> [!DEFINITION] FIFO (First In, First Out)
> On associe à chaque page le **moment où elle a été chargée** en mémoire. Au moment de remplacer, on choisit **la plus ancienne**. En pratique, on garde une **file** des pages en mémoire : on remplace la page **en tête de file**, et chaque page chargée est insérée **en fin de file**. Une page déjà en mémoire qu'on référence de nouveau **ne change pas de place** dans la file.

> [!EXEMPLE] La trace du cours, étape par étape (3 cadres)
> F = défaut de page. La nouvelle page prend la place de la victime, dans le cadre de celle-ci (en gras). La file est écrite de la page la plus ancienne (la prochaine victime, à gauche) à la plus récente.
>
> | N° | Réf. | Cadre 1 | Cadre 2 | Cadre 3 | Défaut | Victime | File après (ancienne → récente) |
> |---|---|---|---|---|---|---|---|
> | 1 | 7 | **7** | | | F | cadre libre | 7 |
> | 2 | 0 | 7 | **0** | | F | cadre libre | 7, 0 |
> | 3 | 1 | 7 | 0 | **1** | F | cadre libre | 7, 0, 1 |
> | 4 | 2 | **2** | 0 | 1 | F | 7 | 0, 1, 2 |
> | 5 | 0 | 2 | 0 | 1 | | (0 est en mémoire) | 0, 1, 2 |
> | 6 | 3 | 2 | **3** | 1 | F | 0 | 1, 2, 3 |
> | 7 | 0 | 2 | 3 | **0** | F | 1 | 2, 3, 0 |
> | 8 | 4 | **4** | 3 | 0 | F | 2 | 3, 0, 4 |
> | 9 | 2 | 4 | **2** | 0 | F | 3 | 0, 4, 2 |
> | 10 | 3 | 4 | 2 | **3** | F | 0 | 4, 2, 3 |
> | 11 | 0 | **0** | 2 | 3 | F | 4 | 2, 3, 0 |
> | 12 | 3 | 0 | 2 | 3 | | | 2, 3, 0 |
> | 13 | 2 | 0 | 2 | 3 | | | 2, 3, 0 |
> | 14 | 1 | 0 | **1** | 3 | F | 2 | 3, 0, 1 |
> | 15 | 2 | 0 | 1 | **2** | F | 3 | 0, 1, 2 |
> | 16 | 0 | 0 | 1 | 2 | | | 0, 1, 2 |
> | 17 | 1 | 0 | 1 | 2 | | | 0, 1, 2 |
> | 18 | 7 | **7** | 1 | 2 | F | 0 | 1, 2, 7 |
> | 19 | 0 | 7 | **0** | 2 | F | 1 | 2, 7, 0 |
> | 20 | 1 | 7 | 0 | **1** | F | 2 | 7, 0, 1 |
>
> Résultat : **15 défauts de page** sur 20 références (3 pour remplir les cadres vides, puis 12 remplacements). Les 5 références sans défaut sont les n° 5, 12, 13, 16 et 17.

> [!ATTENTION] Coquilles des diapos 43 à 53
> - Sur les diapos 43 à 52, la ligne des références n'affiche que **19 références** : le dernier « 1 » n'apparaît que sur la diapo 53. La chaîne complète (diapo 41) en compte bien **20**.
> - Sur la diapo 53, la dernière colonne de la file, après la référence n° 19 (la page 0), montre « 2, 7, 1 ». La bonne file est **2, 7, 0** : la page 0 vient d'être chargée, elle va en fin de file, et la page 1 vient d'être retirée. Après la référence n° 20, la file devient **7, 0, 1** (la diapo ne la montre pas). Le total de **15 défauts** est juste.

> [!PROF] Les limites de FIFO (diapo 54)
> FIFO est **simple à comprendre et à programmer**, mais ses performances ne sont **pas toujours excellentes**. La page la plus ancienne peut être un **module d'initialisation** dont on n'a plus besoin (bon choix), mais aussi une **variable très utilisée**, initialisée depuis longtemps et **constamment sollicitée** (mauvais choix : elle sera redemandée aussitôt).

### L'anomalie de Belady

> [!DEFINITION] Anomalie de Belady
> Pour certaines chaînes de références, FIFO fait **plus** de défauts de page avec **4 cadres qu'avec 3**. Donner plus de mémoire peut donc **augmenter** le nombre de défauts.

La diapo 54 donne la chaîne **1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5** sans la dérouler. Les deux traces ci-dessous sont calculées.

> [!EXEMPLE] FIFO avec 3 cadres : 9 défauts
> | Réf. | 1 | 2 | 3 | 4 | 1 | 2 | 5 | 1 | 2 | 3 | 4 | 5 |
> |---|---|---|---|---|---|---|---|---|---|---|---|---|
> | Cadre 1 | **1** | 1 | 1 | **4** | 4 | 4 | **5** | 5 | 5 | 5 | 5 | 5 |
> | Cadre 2 | | **2** | 2 | 2 | **1** | 1 | 1 | 1 | 1 | **3** | 3 | 3 |
> | Cadre 3 | | | **3** | 3 | 3 | **2** | 2 | 2 | 2 | 2 | **4** | 4 |
> | Défaut | F | F | F | F | F | F | F | | | F | F | |

> [!EXEMPLE] FIFO avec 4 cadres : 10 défauts
> | Réf. | 1 | 2 | 3 | 4 | 1 | 2 | 5 | 1 | 2 | 3 | 4 | 5 |
> |---|---|---|---|---|---|---|---|---|---|---|---|---|
> | Cadre 1 | **1** | 1 | 1 | 1 | 1 | 1 | **5** | 5 | 5 | 5 | **4** | 4 |
> | Cadre 2 | | **2** | 2 | 2 | 2 | 2 | 2 | **1** | 1 | 1 | 1 | **5** |
> | Cadre 3 | | | **3** | 3 | 3 | 3 | 3 | 3 | **2** | 2 | 2 | 2 |
> | Cadre 4 | | | | **4** | 4 | 4 | 4 | 4 | 4 | **3** | 3 | 3 |
> | Défaut | F | F | F | F | | | F | F | F | F | F | F |
>
> Avec 4 cadres, les références n° 5 et 6 (pages 1 et 2) ne provoquent pas de défaut, donc les pages 1 et 2 restent les plus anciennes de la file. Quand 5 arrive, FIFO retire 1, puis 2, puis 3, puis 4, chaque fois juste avant qu'on en ait besoin : six défauts de suite à partir de la référence n° 7. Avec 3 cadres, au contraire, les pages 1 et 2 venaient d'être rechargées et sont restées pour les références n° 8 et 9.

### Compléments hors diapos : OPT, LRU et NRU

> [!NOTE] Ces algorithmes ne sont pas déroulés dans les diapos
> LRU et NRU sont annoncés dans le sommaire (diapo 9) sans être traités ; OPT correspond à l'idée « la page dont nous n'aurons pas besoin dans le futur » de la diapo 41, jugée « impossible à savoir ».

- **OPT** (optimal) : on retire la page dont la **prochaine utilisation est la plus lointaine**, ou qui ne sera plus jamais utilisée. C'est le **meilleur résultat possible**, mais il faut **connaître l'avenir** : on s'en sert comme **référence** pour juger les autres algorithmes.
- **LRU** (*Least Recently Used*) : on retire la page **utilisée le moins récemment**. On se sert du passé pour deviner l'avenir (principe de localité). Il donne de bons résultats, mais il est coûteux à réaliser exactement, car il faut dater chaque accès.
- **NRU** (*Not Recently Used*) : il utilise les bits **R** et **M** de la table des pages. Le système remet régulièrement R à 0 (par exemple à chaque interruption d'horloge) et range les pages en 4 classes : (R = 0, M = 0), (R = 0, M = 1), (R = 1, M = 0), (R = 1, M = 1). Il retire une page de la **première classe non vide** dans cet ordre : de préférence une page ni utilisée récemment ni modifiée, qui n'a pas besoin d'être réécrite.

> [!EXEMPLE] OPT et LRU sur la chaîne du cours (3 cadres, traces calculées)
> | N° | Réf. | OPT : cadres | OPT : victime (pourquoi) | LRU : cadres | LRU : victime (pourquoi) |
> |---|---|---|---|---|---|
> | 1 | 7 | 7 · · | F | 7 · · | F |
> | 2 | 0 | 7 0 · | F | 7 0 · | F |
> | 3 | 1 | 7 0 1 | F | 7 0 1 | F |
> | 4 | 2 | 2 0 1 | F : 7 (prochain usage au n° 18) | 2 0 1 | F : 7 (dernier usage au n° 1) |
> | 5 | 0 | 2 0 1 | | 2 0 1 | |
> | 6 | 3 | 2 0 3 | F : 1 (n° 14) | 2 0 3 | F : 1 (n° 3) |
> | 7 | 0 | 2 0 3 | | 2 0 3 | |
> | 8 | 4 | 2 4 3 | F : 0 (n° 11) | 4 0 3 | F : 2 (n° 4) |
> | 9 | 2 | 2 4 3 | | 4 0 2 | F : 3 (n° 6) |
> | 10 | 3 | 2 4 3 | | 4 3 2 | F : 0 (n° 7) |
> | 11 | 0 | 2 0 3 | F : 4 (plus jamais) | 0 3 2 | F : 4 (n° 8) |
> | 12 | 3 | 2 0 3 | | 0 3 2 | |
> | 13 | 2 | 2 0 3 | | 0 3 2 | |
> | 14 | 1 | 2 0 1 | F : 3 (plus jamais) | 1 3 2 | F : 0 (n° 11) |
> | 15 | 2 | 2 0 1 | | 1 3 2 | |
> | 16 | 0 | 2 0 1 | | 1 0 2 | F : 3 (n° 12) |
> | 17 | 1 | 2 0 1 | | 1 0 2 | |
> | 18 | 7 | 7 0 1 | F : 2 (plus jamais) | 1 0 7 | F : 2 (n° 15) |
> | 19 | 0 | 7 0 1 | | 1 0 7 | |
> | 20 | 1 | 7 0 1 | | 1 0 7 | |
>
> OPT : **9 défauts**. LRU : **12 défauts**. Pour OPT, on regarde la **prochaine** utilisation de chaque page ; pour LRU, sa **dernière** utilisation.

Bilan sur la chaîne du cours : FIFO fait **15** défauts avec 3 cadres et 10 avec 4 ; LRU, 12 et 8 ; OPT, 9 et 8. LRU et OPT ne présentent jamais l'anomalie de Belady : avec plus de cadres, ils ne font jamais plus de défauts. Sur la chaîne de Belady, LRU fait 10 défauts avec 3 cadres et 8 avec 4 ; OPT en fait 7 puis 6.

## 14. Méthodes pour l'examen

**Convertir une adresse logique en adresse physique**

1. Écris la taille de page c en octets : 1 Ko = 1024, 2 Ko = 2048, 4 Ko = 4096.
2. Calcule p = L div c et d = L mod c. Vérifie que p × c + d = L et que d < c.
3. Cherche p dans le TLB ou dans la table des pages. Si la page est absente, c'est un **défaut de page** : dis-le, et ne calcule pas d'adresse physique.
4. Calcule P = cadre × c + d. Contrôle : P mod c doit redonner d.

**Compter les bits**

1. Pages de \( 2^m \) octets : \( m \) bits de déplacement.
2. Adresses logiques sur \( n \) bits : \( n - m \) bits de numéro de page, \( 2^{n-m} \) entrées dans la table.
3. Mémoire physique de \( 2^k \) octets : \( 2^{k-m} \) cadres, numéro de cadre sur \( k - m \) bits, adresse physique sur \( k \) bits.

**Dérouler un algorithme de remplacement**

1. Recopie la chaîne et numérote les références.
2. Fais une ligne par référence : contenu des cadres, F ou non, victime, et la **file** (FIFO) ou la date de dernière utilisation de chaque page (LRU).
3. Une page déjà en mémoire ne provoque pas de défaut, et en FIFO, la file **ne bouge pas**.
4. Compte les F et vérifie : défauts = cadres remplis au départ + remplacements.

## 15. Pièges classiques

> [!ATTENTION] Les erreurs qui coûtent des points
> - **Inverser \( n \) et \( m \)**, comme la diapo 21 : le déplacement a autant de bits que l'exige la **taille d'une page** ; le reste sert au numéro de page.
> - **Compter 1 Ko pour 1000 octets** : 1 Ko = 1024 octets. La page 3 de 4 Ko commence à 12 288, pas à 12 000.
> - **Modifier le déplacement** : il est recopié tel quel ; seul le numéro de page est remplacé par un numéro de cadre.
> - **Donner une adresse physique pour une page absente** : c'est un **défaut de page**, il n'y a pas d'adresse physique tant que la page n'est pas chargée.
> - **Confondre le numéro de cadre et l'adresse du cadre** : P = cadre × c + d, et non cadre + d (sauf si la table contient directement l'adresse de base b', comme sur la diapo 13).
> - **FIFO : remettre en fin de file une page qu'on vient de référencer**. En FIFO, seul le **chargement** compte ; c'est LRU qui tient compte des utilisations.
> - **Oublier les premiers défauts** : remplir les cadres vides compte comme des défauts (les 3 premiers F de la trace du cours).
> - **Fragmentation** : la pagination supprime la fragmentation **externe**, pas la fragmentation **interne** (dans le dernier cadre).
> - **Dirty bit** : une victime **non modifiée** n'est pas réécrite sur le disque.

> [!RETENIR]
> - Trois problèmes : un **espace d'adresses par processus**, la **protection** entre processus, l'**attribution de mémoire physique** avec traduction des adresses.
> - **Adresse logique** (vue par le processus) → **MMU** → **adresse physique**. Liaison à la **compilation** (code absolu, `.COM`), au **chargement** (code translatable) ou à l'**exécution** (MMU, processus déplaçable).
> - **Pagination** : pages et cadres de même taille, une puissance de 2 ; une table des pages par processus. Espace de \( 2^n \), pages de \( 2^m \) : **\( n - m \) bits de page, \( m \) bits de déplacement**.
> - p = L div c, d = L mod c, **P = cadre × c + d**. Exemple du cours : 12 292 → page 3, déplacement 4 → cadre 2 → 8196.
> - Pas de fragmentation externe, mais une **fragmentation interne** dans le dernier cadre (72 766 octets avec des pages de 2048 octets : 36 cadres, 962 octets perdus).
> - **Défaut de page** : page absente (bit de présence à 0) → déroutement → le système charge la page, avec un remplacement si besoin → relance du processus.
> - **Partage** : le même cadre dans plusieurs tables ; les pages partagées sont en **lecture seule** (réentrantes). Éditeur du cours : 1400 Ko sans partage, **230 Ko** avec.
> - **TLB** : mémoire associative page → cadre, recherche en parallèle, efficace grâce à la **localité**.
> - Entrée de la table : **présence**, **protection**, **modifié (dirty)**, **référencé**, numéro de cadre.
> - **FIFO** : on retire la page chargée en premier. Chaîne du cours, 3 cadres : **15 défauts**. **Anomalie de Belady** : 9 défauts avec 3 cadres, 10 avec 4. En complément : LRU 12, OPT 9.
