Ce premier chapitre pose le vocabulaire de toute la matière : ce qu'est un paradigme, d'où viennent les langages, comment un programme s'exécute réellement, et le panorama des huit paradigmes étudiés en cours. Les chapitres suivants détaillent chacun d'eux.

## 1. Qu'est-ce qu'un paradigme ?

> [!DEFINITION] Paradigme
> Une représentation du monde, une manière de voir les choses. Du grec *paradeigma* (« modèle », « exemple ») et *paradeiknunai* (« démontrer »).

> [!DEFINITION] Paradigme de programmation
> Un **style fondamental de programmation** qui traite de la manière dont les solutions aux problèmes doivent être formulées dans un langage. C'est **la vue qu'a le développeur de l'exécution de son programme**.

Un paradigme n'est donc pas un langage : c'est une façon de penser. Un même problème (calculer une factorielle, gérer une liste de salariés) peut se résoudre dans plusieurs paradigmes. La plupart des langages actuels sont **multi-paradigmes** : en C# on peut écrire de l'impératif pur (`goto`), du structuré, du procédural, de l'objet, du fonctionnel (lambdas) et du concurrent (threads).

> [!PROF]
> Les paradigmes ne sont pas des îlots : ils se sont construits les uns à partir des autres. On part de l'assembleur (impératif pur), on regroupe le code en procédures, on interdit le `goto` (structuré), on range données et procédures dans des modules, puis le module devient un **objet** qui porte ses propres données et méthodes. Le TP de la session 2 refait exactement ce chemin avec la factorielle.

## 2. Repères historiques

Les premiers langages apparaissent vers **1950**. Le support du cours cite :

| Décennie | Langages cités |
|---|---|
| 1950 | Fortran, **Lisp**, Cobol, (Algol) |
| 1960 | APL, Basic, PL/1 |
| 1970 | Pascal, **Prolog**, **Smalltalk**, **C**, Ada |
| 1980 | dBase, **C++**, Eiffel, Perl, Tcl/Tk |
| 1990 | Java(Script), PHP, MySQL, Visual Basic |
| 2000 | Java, Delphi, PHP, Perl, **C#** |
| 2010 | Matlab, Scilab, R, Ruby, Python et bibliothèques JavaScript |

> [!ATTENTION]
> Le tableau du support mélange dates de création et période de diffusion (Python date de 1991, Java de 1995). MySQL est un système de gestion de bases de données, pas un langage de programmation. Pour l'examen, retiens surtout : **Lisp 1958** (premier langage fonctionnel), **Smalltalk 72/80** (naissance de l'objet), **C++ dans les années 1980**, **C# en 2000**.

## 3. Comment un programme s'exécute

1. Le programme est stocké sur le disque.
2. Le système d'exploitation le **charge en mémoire vive** (RAM).
3. Le processeur lit la première instruction (le **point d'entrée**, la fonction `Main`) puis exécute les instructions **une à une**.
4. Il travaille avec ses **registres** (petites mémoires internes) et dialogue avec la RAM.
5. Une instruction de **saut** (`jmp`) lui dit d'aller lire la prochaine instruction à une autre adresse : c'est ainsi que sont réalisés les tests, les boucles et les appels de fonctions.

> [!RETENIR]
> Quel que soit le paradigme ou le langage, le code finit **toujours** exécuté sous forme d'opérations élémentaires du processeur (charger, ranger, additionner, comparer, sauter). C'est le **langage machine** ; l'assembleur en est la version texte. Tous les paradigmes sont des couches d'abstraction au-dessus de l'impératif.

### Compilé ou interprété ?

| | Compilé | Interprété |
|---|---|---|
| Principe | Un compilateur traduit tout le source en code machine **avant** l'exécution | Un interpréteur lit et exécute le programme **pendant** qu'il tourne |
| Exemples | C, C++ | Python, JavaScript |
| Points forts | Rapide, autonome | Portable (tourne partout où il y a l'interpréteur) |
| Points faibles | Lié à un processeur et un OS | Plus lent, nécessite l'interpréteur |

Cas intermédiaire : **Java et C#** sont compilés en **code intermédiaire** (bytecode Java, IL pour .NET), exécuté par une machine virtuelle (JVM, CLR) qui le traduit en code machine au dernier moment (compilation « juste à temps », JIT).

> [!PROF]
> Un code d'entreprise peut vivre 10, 15, 20 ans. Il faut pouvoir le relire des années plus tard : règles de nommage cohérentes (fonctions, variables, constantes, modules), commentaires, découpage en petites fonctions.

## 4. Les huit paradigmes du cours

Le support montre qu'il existe des dizaines de paradigmes (par contraintes, dataflow, multi-agent, transactionnel, fonctionnel paresseux, FRP…). Le cours en retient **huit** :

```mermaid
flowchart LR
  subgraph imp["Famille impérative : le comment"]
    I["Impératif"] --> P["Procédural"] --> S["Structuré"] --> O["Orienté objet"]
  end
  subgraph dec["Famille déclarative : le quoi"]
    F["Fonctionnel"]
    L["Logique"]
  end
  subgraph tr["Styles transverses"]
    C["Concurrent"]
    R["Réactif"]
  end
```

### Impératif (le plus ancien)
Une suite d'opérations élémentaires qui **modifient l'état de la mémoire**. Quatre instructions de base : **assignation, branchement conditionnel, branchement sans condition (goto), bouclage**. Voir chapitre 2.

### Procédural
Découpage du code en **procédures** (routines, sous-routines, fonctions) réutilisables, appelables de n'importe où, y compris par elles-mêmes (**récursivité**). Voir chapitre 2.

### Structuré (vers 1970)
Sous-ensemble de l'impératif et du procédural : **suppression du `goto`** au profit des structures de contrôle (`if`, `for`, `while`), petites fonctions, variables locales. Voir chapitre 2.

### Orienté objet (Smalltalk 72/80, essor dans les années 1980)
Le programme est découpé en **objets** qui regroupent des données (**attributs**) et le code associé (**méthodes**). Apporte l'héritage, le polymorphisme, la généricité, l'introspection. Voir chapitres 4 et 5.

### Fonctionnel (Lisp, 1958)
Le calcul est vu comme **l'évaluation de fonctions mathématiques** : pas d'affectation, pas de changement d'état, pas d'effet de bord. Voir chapitre 3.

### Concurrent
Plusieurs **piles d'exécution** (threads, processus, tâches) coexistent. Les threads partagent une zone mémoire, les processus sont isolés. Indispensable pour interagir avec le monde réel ou exploiter plusieurs processeurs. Voir chapitre 6.

### Réactif

> [!DEFINITION] Programmation réactive
> Lors d'une modification de valeur ou d'un événement, **maintenir automatiquement la cohérence des valeurs dépendantes**. Elle est née du **patron de conception Observateur** afin d'en corriger les défauts.

```text
a := 50
b := a + 22      // dépend de a        -> 72
c := a + 6       // dépend de a        -> 56
d := b + c       // dépend de b et c   -> 128
```

Toute modification de `a` met à jour automatiquement `b`, `c` puis `d`. Si `a` passe à 0 : `b = 22`, `c = 6`, `d = 28`.

```mermaid
flowchart LR
  a --> b
  a --> c
  b --> d
  c --> d
```

> [!EXEMPLE]
> **Tableurs** (Excel, Calc, Google Sheets) : une cellule à formule se recalcule dès qu'une cellule dont elle dépend change. **Interfaces graphiques** : déplacement de la souris, clic, saisie dans un champ génèrent des **événements** auxquels le programme réagit.

> [!ATTENTION]
> En impératif, `b = a + 22;` est calculé **une seule fois** : si on modifie `a` ensuite, `b` garde l'ancienne valeur. C'est exactement ce que le réactif change.

### Logique

> [!DEFINITION] Programmation logique
> On définit l'application à l'aide de trois composants : une **base de faits** (faits élémentaires sur le domaine), une **base de règles** (règles logiques qui associent des conséquences aux faits) et un **moteur d'inférence** (démonstrateur de théorèmes) qui exploite faits et règles pour répondre à une question.

C'est une programmation **déclarative** : on décrit le **quoi**, pas le **comment** ; le moteur assume les enchaînements. Langage emblématique : **Prolog** (années 1970). Très utilisée en intelligence artificielle sous le nom de **système expert**.

```text
% Prolog : deux faits, une règle, une question
parent(paul, marie).
parent(marie, lea).
grand_parent(X, Z) :- parent(X, Y), parent(Y, Z).
?- grand_parent(paul, lea).      % réponse : true
```

> [!PROF]
> Exemple du cours : gérer un chauffage. Faits : la température de la pièce, l'état de la chaudière. Règle : « si la pièce est froide alors allumer la chaudière ». Le moteur d'inférence fait tourner faits et règles : il produit de nouveaux faits ou déclenche des actions.

## 5. Deux grandes familles

| Impératif : le « comment » | Déclaratif : le « quoi » |
|---|---|
| On décrit les **étapes** à exécuter | On décrit le **résultat** voulu |
| Impératif, procédural, structuré, objet (en grande partie), concurrent | Fonctionnel, logique (et aussi SQL, HTML, formules de tableur) |

## 6. Tableau comparatif

| Paradigme | Idée clé | Mots-clés | Langages |
|---|---|---|---|
| Impératif | Suite d'instructions qui modifient la mémoire | assignation, test, saut, boucle | Assembleur, Fortran, C |
| Procédural | Découper en procédures réutilisables | fonction, portée, récursivité, module | C, Pascal |
| Structuré | Pas de `goto`, structures de contrôle | if/else, for, while, ≤ 60 lignes | Pascal, C, Ada |
| Objet | Regrouper données et comportements | classe, héritage, polymorphisme, encapsulation | Smalltalk, C++, Java, C# |
| Fonctionnel | Évaluer des fonctions mathématiques | pas d'état, pas d'effet de bord | Lisp, Scheme, Haskell |
| Concurrent | Plusieurs fils d'exécution | thread, processus, exclusion mutuelle | C#, Java, Go |
| Réactif | Propager les changements, réagir aux événements | dépendance, événement, observateur | Tableurs, interfaces graphiques |
| Logique | Faits + règles + moteur d'inférence | déclaratif, système expert | Prolog |

## 7. Bonus de l'oral : temps réel et IA

Ces notions ne figurent pas dans les supports PDF ; l'intervenant les a développées à l'oral.

> [!DEFINITION] Système temps réel
> Un système dont on **garantit** qu'il réagit correctement à une information en un **temps maximal connu**. Temps réel ne veut pas dire « très rapide » : cela veut dire **temps de réponse borné et déterministe**.

> [!PROF]
> Un capteur de vitesse d'avion doit être traité en quelques millisecondes ; le refroidissement d'un méthaniseur peut attendre 10 secondes : les deux sont du temps réel, car le délai est garanti. Pour garantir un temps, on compte les instructions dans le pire cas : on préfère une boucle `for` bornée à un `while` dont on ne connaît pas le nombre de tours. Pour la signalisation de métro, deux équipes développent indépendamment le même programme et on vérifie que les deux font exactement la même chose.

**Réseaux de neurones** : chaque entrée est multipliée par un **poids**, on fait la somme, puis on applique une **fonction d'activation** (par exemple une sigmoïde). On empile des couches ; l'apprentissage corrige les poids (rétropropagation) à partir d'exemples étiquetés. Un LLM applique ce principe à très grande échelle. Apprentissage (très coûteux) ≠ inférence (utilisation, rapide).

> [!PROF]
> Il n'y a « pas d'intelligence » au sens humain : c'est de la connaissance humaine apprise et recombinée. Si les données d'apprentissage sont biaisées ou fausses, les réponses le seront aussi. Il faut toujours vérifier.

> [!RETENIR]
> - **Paradigme de programmation** = style fondamental, la vue du développeur sur l'exécution de son programme.
> - Tout finit en **instructions machine** : l'impératif est la base de tout.
> - **8 paradigmes** : impératif, procédural, structuré, objet, fonctionnel, concurrent, réactif, logique.
> - **Réactif** = cohérence automatique des valeurs dépendantes (tableur, IHM), issu du patron Observateur.
> - **Logique** = faits + règles + moteur d'inférence (Prolog, systèmes experts), déclaratif.
> - **Impératif = comment**, **déclaratif = quoi**.
> - **Temps réel** = temps de réponse **garanti**, pas forcément rapide.
