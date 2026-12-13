# Gestion des processus

Le processus est **la** notion centrale d'un système d'exploitation : presque tout ce que fait le SE (partager le processeur, la mémoire, les périphériques) s'exprime par rapport aux processus. Cette fiche suit le cours 2 de la séquence 2 : processus et programme, graphes d'états, files d'attente, swapping, PCB et commutation. Elle se termine par les réponses à l'**Exercice 1 de l'ED1**, à savoir par cœur.

## 1. Pourquoi la notion de processus ?

Les systèmes actuels chargent **plusieurs programmes en mémoire** pour les exécuter de manière **concurrente**. Il a donc fallu :

- un **contrôle plus ferme** des programmes ;
- plus de **séparation** entre eux ;
- pouvoir distinguer, parmi les programmes en mémoire centrale, celui qui **s'exécute** de ceux qui **attendent**.

Ces besoins ont donné le concept de **processus**. La plupart des exigences d'un SE s'expriment par rapport à lui. Le SE doit :

1. **commuter** l'exécution des processus pour **maximiser l'utilisation du processeur**, tout en gardant un **temps de réponse acceptable** ;
2. **allouer les ressources** aux processus selon la politique choisie (certains sont plus prioritaires que d'autres), en **évitant l'interblocage** (*deadlock*) ;
3. permettre la **communication entre processus** (IPC) et la **création de processus** par l'utilisateur.

## 2. Du programme au processus

### 2.1 La chaîne de production d'un programme

| Étape | Commande (exemple Linux du cours) | Ce qui se passe | Résultat |
|---|---|---|---|
| 1. Édition | `vi toto.c` | on saisit le texte du programme | fichier **source** `toto.c` |
| 2. Compilation | `cc -c toto.c` | vérification de la **syntaxe** du langage et génération du code objet | **module objet** `toto.o` |
| 3. Édition des liens | `ld -o toto toto.o` | **résolution des références externes** : on relie le module objet aux autres modules objets et aux bibliothèques (usager, système) | **module exécutable** `toto` |
| 4. Chargement | `toto` | l'exécutable est **monté en mémoire centrale** : le système **alloue la place mémoire** pour le code et les données, puis lance l'exécution | un **processus** |

```mermaid
flowchart TB
  SRC["Texte du programme : toto.c"] -->|"Compilation : cc -c toto.c"| OBJ["Module objet : toto.o"]
  OBJ -->|"Édition des liens : ld -o toto toto.o"| EXE["Module exécutable : toto"]
  LIB["Bibliothèques usager et système"] -->|"Édition des liens"| EXE
  EXE -->|"Chargement : toto"| PROC(["PROCESSUS en mémoire centrale"])
```

> [!ASTUCE] En pratique sous Linux
> Les commandes du cours montrent le principe. En vrai, on fait l'édition des liens avec `cc -o toto toto.o` (qui appelle `ld` en ajoutant la bibliothèque C et le code de démarrage), et on lance le programme avec `./toto` si le répertoire courant n'est pas dans le `PATH`. À l'examen, retiens surtout les **4 étapes** et **ce que produit chacune**.

### 2.2 Processus ≠ programme

> [!DEFINITION] Processus
> Un **programme en cours d'exécution** auquel est associé un **environnement processeur** (compteur ordinal CO, mot d'état PSW, registres généraux…) et un **environnement mémoire**. Ces deux environnements forment le **contexte** du processus. En résumé : processus = programme (code) + exécution (environnement).

Le cours le dit aussi autrement : un processus est l'**instance dynamique** d'un programme. Il incarne le **fil d'exécution** de ce programme dans un **espace d'adressage protégé** (ses instructions et ses données propres).

| | Programme | Processus |
|---|---|---|
| Nature | objet **inerte** : une suite d'instructions dans un fichier | objet **dynamique** : une exécution en cours |
| Durée de vie | existe tant que le fichier existe | naît à la création, disparaît à la terminaison |
| Nombre | un programme peut être exécuté **plusieurs fois**, et même **en même temps** par plusieurs processus | à un instant donné, un processus exécute **un** programme |
| Ce qu'il doit connaître | rien : il ne fait que décrire | à chaque instant : le **code**, le **pointeur d'instruction** (CO), l'**état de la pile**, les **variables**… |

> [!ATTENTION] Processus ≠ programme
> Trois utilisateurs qui lancent `vi` en même temps : **1 programme**, **3 processus**. Chaque processus a son propre contexte (CO, registres, pile, données), même s'ils exécutent le même code.

> [!DEFINITION] Programme réentrant
> Programme dont **une seule copie du code** est placée en mémoire centrale, même si plusieurs utilisateurs l'exécutent : il peut donc exister **plusieurs processus en même temps** pour ce programme. Seul le code est partagé : chaque processus garde **ses propres données et sa propre pile**.

## 3. Les états d'un processus

### 3.1 Pourquoi des états ?

Les processus sont indépendants, mais ils doivent parfois **interagir** : les résultats de l'un sont les données de l'autre.

> [!EXEMPLE] `cat Chapitre1 Chapitre2 Chapitre3 | grep arbre`
> Deux processus : `cat` concatène les trois fichiers et envoie le résultat sur sa sortie standard ; `grep` lit ce flux et garde les lignes qui contiennent le mot « arbre ». Si `grep` a tout lu et que `cat` n'a pas encore produit la suite, `grep` doit **attendre**, même si le processeur est libre. Un processus peut donc se trouver dans des **états différents** selon le contexte et la disponibilité des ressources dont il a besoin.

### 3.2 Le modèle à deux états

Le modèle le plus simple : à chaque instant, un processus est **soit en exécution** (*Running*), **soit non** (*Not Running*). Quand le SE crée un processus, il le met dans l'état *Not Running* (≈ prêt). De temps en temps, le processus en exécution est interrompu et le contrôle passe à un autre processus, choisi par l'**ordonnanceur**.

```mermaid
stateDiagram-v2
  direction LR
  state "Not Running (prêt)" as NotRunning
  state "Running (en exécution)" as Running
  [*] --> NotRunning : Enter
  NotRunning --> Running : Dispatch
  Running --> NotRunning : Pause
  Running --> [*] : Exit
```

| Transition | De → vers | Sens |
|---|---|---|
| **Enter** | création → *Not Running* | le SE crée le processus et le range parmi ceux qui attendent |
| **Dispatch** | *Not Running* → *Running* | l'ordonnanceur lui donne le processeur |
| **Pause** | *Running* → *Not Running* | il est interrompu, le processeur passe à un autre |
| **Exit** | *Running* → sortie | il se termine |

Ce modèle impose déjà deux **exigences** :

1. **représenter chaque processus** pour que le SE garde sa trace : au minimum son **état** actuel et sa **position en mémoire** (ce sera le PCB, section 6) ;
2. un **dispatcher** (l'ordonnanceur) qui **bascule** le processus *Running* dans la **file d'attente** des processus prêts, **enlève** les processus qui ont fini (abandon ou *Exit*) et **sélectionne** le prochain processus à exécuter (*Dispatch*).

```mermaid
flowchart LR
  IN([Création]) -->|Enter| F[["File des processus en attente"]]
  F -->|Dispatch| CPU["Processeur"]
  CPU -->|Exit| OUT([Fin])
  CPU -->|Pause| F
```

Sa limite : *Not Running* mélange deux situations très différentes. Un processus qui **attend seulement le processeur** et un processus qui **attend un événement** (fin d'E/S, données d'un autre processus) sont dans la même file. L'ordonnanceur pourrait choisir un processus incapable d'avancer. D'où le modèle à cinq états, qui sépare **Prêt** et **Bloqué**.

### 3.3 Création, terminaison, hiérarchie

**Création.** Quand un nouveau processus doit être ajouté à la liste des processus, le SE **construit les structures de données** nécessaires pour le gérer (identifiant, tables, PCB). Raisons de création :

1. traitement **par lots** (*batch*) : un processus est créé quand on soumet un **job** ;
2. environnement **interactif** : un processus est créé quand un **nouvel utilisateur se connecte** ;
3. le **SE crée un processus pour le compte d'une application** (par exemple pour gérer une impression).

**Terminaison.** Un processus se termine quand :

- un travail par lots (*batch job*) exécute une instruction **Halt** ;
- l'utilisateur **se déconnecte** (*log off*) ;
- l'utilisateur **quitte une application** ;
- une **erreur** ou une **faute** survient (division par zéro, accès mémoire interdit…).

Dans tous les cas, une **interruption** (au sens large : appel système de fin, ou exception en cas d'erreur) prévient le SE que le processus a fini.

**Hiérarchie.** Un processus peut lui-même créer d'autres processus : le créateur est le **père**, le processus créé est le **fils**. Les fils peuvent créer à leur tour : on obtient un **arbre de processus**. Sous Unix, la création se fait par `fork()` et tous les processus descendent de `init` (PID 1), qui adopte les orphelins (détails dans le cours 4, processus et threads sous Linux).

### 3.4 Le modèle à cinq états

| État | Signification |
|---|---|
| **Nouveau** | Le SE a **créé** le processus : il lui a construit un **identifiant** et les **tables** pour le gérer, mais ne s'est **pas encore engagé à l'exécuter** (pas encore **admis**, pas encore de ressources allouées). |
| **Prêt** | Le processus a tout ce qu'il faut **sauf le processeur** : il **attend d'être affecté au processeur** (« en attente de processeur »). |
| **Élu** | Il est **en cours d'exécution**. Sur un monoprocesseur, **un seul** processus est élu à la fois. |
| **Bloqué** | Il **attend un événement extérieur** pour continuer (fin d'E/S, ressource, réponse d'un autre processus). Même avec le processeur, il ne pourrait pas avancer. |
| **Terminé** | Il **n'est plus exécutable**, mais ses **données sont encore requises par le SE** (comptabilité, etc.). |

```mermaid
stateDiagram-v2
  state "Prêt" as Pret
  state "Élu" as Elu
  state "Bloqué" as Bloque
  state "Terminé" as Termine
  Nouveau --> Pret : Admission
  Pret --> Elu : Élection
  Elu --> Pret : Préemption (réquisition)
  Elu --> Bloque : Blocage (attente d'E/S ou d'événement)
  Bloque --> Pret : Déblocage (fin d'E/S ou d'événement)
  Elu --> Termine : Fin
```

| Transition | Nom | Ce qui la déclenche |
|---|---|---|
| Nouveau → Prêt | **Admission** (le processus est *admis*, accepté) | le SE s'engage à exécuter le processus |
| Prêt → Élu | **Élection** | l'ordonnanceur **alloue** le processeur au processus |
| Élu → Prêt | **Préemption** (réquisition) | le processeur lui est **réquisitionné** au profit d'un autre : fin de quantum (*time out*), arrivée d'un processus plus prioritaire |
| Élu → Bloqué | **Blocage** | **attente d'E/S ou d'événement** : le processus attend, après sa requête, un service que le SE ne peut pas offrir immédiatement, une ressource pas encore disponible, le résultat d'une E/S qu'il a lancée, ou la réponse d'un autre processus |
| Bloqué → Prêt | **Déblocage** | **l'événement attendu se produit** (terminaison d'E/S…) |
| Élu → Terminé | **Fin** | le processus a fini (normalement ou sur erreur) |

> [!ATTENTION] « Réveil » sur la flèche Nouveau → Prêt
> Sur les schémas des diapos, la flèche Nouveau → Prêt porte l'étiquette « Réveil ». Le terme juste est **admission** : le même cours dit que l'état Nouveau n'est « pas encore *admis* », et le schéma des files appelle cette flèche *Accepter* / *Admit*. Le mot **réveil** désigne d'habitude **Bloqué → Prêt** : on « réveille » un processus quand l'événement qu'il attendait arrive (c'est le **déblocage**).

> [!PROF] Préemptif ou non préemptif
> - **Ordonnancement non préemptif** : le processus élu ne peut quitter son état que s'il **finit son exécution** (→ Terminé) ou s'il **demande une ressource** (→ Bloqué). Il ne peut **jamais** passer de Élu à Prêt.
> - **Ordonnancement préemptif** : un processus élu **peut perdre** le processeur dans deux cas : **(A)** il se bloque de lui-même (→ Bloqué) ; **(B)** le processeur est **réquisitionné** pour un autre processus (→ Prêt).

> [!ATTENTION] Transitions impossibles (piège classique)
> - **Bloqué → Élu** : impossible. Quand l'événement arrive, le processus repasse par **Prêt** et attend d'être élu.
> - **Prêt → Bloqué** : impossible. Seul un processus **qui s'exécute** peut demander une E/S ou une ressource, donc seul l'**Élu** se bloque.
> - **Nouveau → Élu** : impossible, on passe toujours par Prêt.
> - **Terminé → …** : rien ne sort de Terminé.
> - **Élu → Prêt** en ordonnancement **non préemptif** : n'existe pas.
> - **Prêt → Terminé** et **Bloqué → Terminé** ne figurent pas dans le graphe du cours : seul l'Élu passe à Terminé (par *Fin*). Dans un vrai système, un processus peut être tué dans n'importe quel état, mais ce n'est pas ce qu'on attend dans un exercice sur ce graphe.

> [!ATTENTION] Bloqué ≠ Prêt
> Un processus **prêt** pourrait s'exécuter tout de suite : il ne lui manque **que le processeur**. Un processus **bloqué** ne peut pas avancer **même si le processeur est libre** : il lui manque un **événement**. Le cours décrit Prêt comme « suspendu provisoirement pour permettre l'exécution d'un autre processus » : là, « suspendu » veut juste dire « mis en pause ». Ne le confonds pas avec l'état **Suspendu** du swapping (section 5).

> [!ASTUCE] Trois règles pour vérifier un graphe ou un scénario
> 1. On **n'entre dans Élu que par Prêt** (élection).
> 2. **Seul l'Élu** peut se bloquer, être préempté ou finir.
> 3. On **ne sort de Bloqué que vers Prêt** (déblocage).

## 4. Les files d'attente

### 4.1 Deux files : les prêts et les bloqués

Le cours propose d'implémenter l'ordonnanceur par un **diagramme de files d'attente**. Il y a maintenant deux files : une file des processus **prêts** et une file des processus **bloqués**.

```mermaid
flowchart TB
  NEW([Nouveau processus]) -->|Accepter| FP[["File des processus prêts"]]
  FP -->|Dispatch| CPU["Processeur"]
  CPU -->|Exit| OUT([Terminé])
  CPU -->|TimeOut| FP
  CPU -->|"Attente d'un événement"| FB[["File des processus bloqués"]]
  FB -->|"L'événement arrive"| FP
```

Fonctionnement :

1. Un processus **accepté** par le SE est placé dans la **file des prêts**.
2. Quand il faut choisir un autre processus à exécuter, le SE en **sélectionne un dans la file des prêts**. Sans algorithme particulier, c'est une simple **FIFO**.
3. Quand le SE arrête l'exécution de l'élu, celui-ci passe :
   - **soit** à l'état **Terminé** ;
   - **soit** à l'état **Prêt** (*time out*) : il retourne dans la **file des prêts** ;
   - **soit** à l'état **Bloqué** (un événement provoque son blocage) : il va dans la **file des bloqués**.
4. Quand un **événement arrive**, le processus de la file des bloqués qui l'attendait est **déplacé dans la file des prêts**.

> [!RETENIR]
> Ce qu'on range dans les files, ce sont les **PCB** des processus (pas les programmes). Le cours 3 le dit : lorsqu'un processus entre dans la file des prêts, **son PCB est chaîné à la fin de la file**.

### 4.2 Plusieurs files de processus bloqués

Avec une seule file de bloqués, quand un événement arrive, le SE doit parcourir **toute** la file pour trouver les processus qui l'attendaient. Le schéma de principe de l'ordonnanceur utilise donc **une file par événement** (une par périphérique d'E/S, une par type d'interruption…). Quand l'événement *i* se produit, le SE n'a qu'à regarder la **file *i***.

```mermaid
flowchart TB
  NEW([Nouveau processus]) -->|Admit| RQ[["Ready Queue (prêts)"]]
  RQ -->|Dispatch| CPU["Processor"]
  CPU -->|Release| OUT([Terminé])
  CPU -->|Timeout| RQ
  CPU -->|"Event 1 Wait (E/S 1)"| Q1[["Event 1 Queue"]]
  CPU -->|"Event 2 Wait (E/S 2)"| Q2[["Event 2 Queue"]]
  CPU -->|"Event n Wait (interruption)"| QN[["Event n Queue"]]
  Q1 -->|"Event 1 Occurs"| RQ
  Q2 -->|"Event 2 Occurs"| RQ
  QN -->|"Event n Occurs"| RQ
```

Le vocabulaire anglais du schéma correspond aux transitions : *Admit* = admission, *Dispatch* = élection, *Timeout* = préemption, *Event Wait* = blocage, *Event Occurs* = déblocage, *Release* = fin.

## 5. Swapping et processus suspendus

### 5.1 Le problème

Les trois états principaux du modèle à 5 états (Prêt/*Ready*, Élu/*Running*, Bloqué/*Blocked*) modélisent bien le comportement des processus, et la plupart des SE sont conçus sur ce modèle. Mais il y a de bonnes raisons d'ajouter d'autres états.

On se place dans un système **sans mémoire virtuelle** : pour être exécuté, un processus doit être **chargé totalement en mémoire principale**. Avec l'ordonnanceur précédent, **tous les processus de toutes les files** doivent donc **résider en mémoire principale**.

Conséquence : les E/S sont bien plus lentes que le processeur. Il arrive que **tous** les processus en mémoire soient **bloqués**. Le processeur reste alors **inactif**, alors que d'autres processus attendent de pouvoir entrer en mémoire.

### 5.2 Les solutions

1. **Ajouter de la mémoire principale** : ce n'est pas une vraie solution. Le plus souvent, cela permet surtout de créer des **processus plus grands**, plutôt que d'**augmenter le nombre** de processus.
2. **Permuter** (*swapper*) tout ou partie des processus de la mémoire vers le **disque** pour libérer de la place. La place libérée sert à **amener un autre processus** en mémoire. C'est la solution efficace.

> [!DEFINITION] Swapping (permutation)
> Quand un ou plusieurs processus en mémoire principale sont **bloqués**, le SE peut en **suspendre** un : il lui donne l'état **Suspendu** et **transfère son image sur le disque**. La mémoire libérée sert à charger un autre processus.

> [!DEFINITION] État Suspendu
> État d'un processus que le SE a mis **temporairement hors de la mémoire principale** (sur le disque). Les processus suspendus forment la **file des suspendus**.

### 5.3 Le graphe avec l'état Suspendu (modèle du cours)

```mermaid
stateDiagram-v2
  state "Prêt" as Pret
  state "Élu" as Elu
  state "Bloqué" as Bloque
  state "Suspendu (sur disque)" as Suspendu
  state "Terminé" as Termine
  Nouveau --> Pret : Admission
  Pret --> Elu : Élection
  Elu --> Pret : Préemption
  Elu --> Bloque : Blocage
  Bloque --> Pret : Déblocage
  Elu --> Termine : Fin
  Bloque --> Suspendu : Suspension (swap out)
  Suspendu --> Pret : Activation (swap in)
```

- **Suspension** (Bloqué → Suspendu) : le SE copie sur le disque l'image d'un processus bloqué et libère sa mémoire (*swap out*).
- **Activation** (Suspendu → Prêt) : le SE ramène le processus en mémoire (*swap in*). Cela n'a d'intérêt que si l'événement qu'il attendait **est arrivé** : ramener en mémoire un processus encore bloqué ne servirait à rien.

Les noms *suspension* et *activation* sont les noms usuels (Stallings : *Suspend*, *Activate*) ; le cours introduit l'état sans nommer ses flèches.

> [!ATTENTION] Suspendu ≠ Bloqué
> - **Bloqué** : le processus **attend un événement**, et il est **en mémoire principale**.
> - **Suspendu** : le processus est **sur le disque**, par décision du **SE**, pour libérer de la mémoire. Un processus suspendu **ne peut pas être élu** : il faut d'abord le ramener en mémoire.
>
> Ce sont deux questions différentes : *attend-il un événement ?* (bloqué ou non) et *est-il en mémoire ?* (suspendu ou non). Le **PCB** d'un processus suspendu, lui, **reste dans la table des processus** du noyau : c'est ce qui permet au SE de savoir qu'il existe et où se trouve son image sur le disque.

### 5.4 Pour aller plus loin : deux états suspendus

Le cours s'arrête à un seul état Suspendu. Le modèle classique (Stallings) le dédouble pour lever l'ambiguïté « il est suspendu, mais attend-il encore quelque chose ? » :

- **Bloqué suspendu** : sur le disque **et** en attente d'un événement ;
- **Prêt suspendu** : sur le disque, mais **prêt** à s'exécuter dès qu'il sera ramené en mémoire.

```mermaid
stateDiagram-v2
  state "Prêt" as Pret
  state "Élu" as Elu
  state "Bloqué" as Bloque
  state "Prêt suspendu" as PretSusp
  state "Bloqué suspendu" as BloqueSusp
  state "Terminé" as Termine
  Nouveau --> Pret : Admission
  Nouveau --> PretSusp : Admission (mémoire pleine)
  Pret --> Elu : Élection
  Elu --> Pret : Préemption
  Elu --> Bloque : Blocage
  Bloque --> Pret : Déblocage
  Elu --> Termine : Fin
  Bloque --> BloqueSusp : Suspension
  BloqueSusp --> PretSusp : Événement arrivé
  PretSusp --> Pret : Activation
  Pret --> PretSusp : Suspension
  BloqueSusp --> Bloque : Activation (rare)
```

Quand l'événement arrive pour un processus **bloqué suspendu**, il devient **prêt suspendu** : il reste sur le disque. Il ne pourra être élu qu'après **activation** (retour en mémoire, état Prêt), puis **élection**.

## 6. Sauvegarde du contexte : le PCB

### 6.1 Pourquoi sauvegarder ?

En multiprogrammation, un processus s'exécute sur le processeur (l'UCT) **de façon intermittente**. Chaque fois qu'il **reprend** l'UCT (transition Prêt → Élu), il doit la reprendre **dans la même situation que lorsqu'il l'a laissée** : même contenu du PSW (*Program Status Word*), même compteur ordinal, mêmes registres…

Donc, au moment où un processus **sort de l'état Élu**, il faut **sauvegarder ses informations essentielles**, pour les **récupérer** quand il y reviendra. Elles sont rangées dans son **bloc de contrôle de processus** (PCB).

### 6.2 Les tables du noyau

Le noyau garde une table par type de ressource :

- une ou plusieurs tables des **fichiers** ;
- une table des **périphériques** ;
- une table des régions pour l'**allocation de la mémoire** ;
- une **table des processus**, avec **une entrée par processus** : chaque entrée est un **PCB**, qui pointe vers l'**image** du processus (code + données) en mémoire.

Les PCB sont rangés dans des **listes chaînées**, ce qui permet de les faire passer facilement d'une file à l'autre.

> [!DEFINITION] PCB (*Process Control Block*, bloc de contrôle de processus, BCP)
> Structure du noyau qui **décrit un processus** : c'est son **entrée dans la table des processus**. Elle contient tout ce dont le SE a besoin pour **gérer** le processus et pour **reprendre son exécution** là où elle s'était arrêtée.

> [!ATTENTION] Table des processus ≠ PCB
> La diapo 22 appelle « Bloc de Contrôle de Processus » la table elle-même. Plus précisément : la **table des processus** est l'ensemble, et **chaque entrée** de cette table est **un PCB** (un par processus). Le cours 4 le formule correctement : une entrée par processus, le PCB.

### 6.3 Contenu d'un PCB

| Rubrique | Exemples |
|---|---|
| **Identification** | PID (numéro unique), PID du père, utilisateur propriétaire |
| **État** | nouveau, prêt, élu, bloqué (et l'événement attendu), suspendu, terminé |
| **Contexte processeur** | compteur ordinal (CO), mot d'état (PSW), registres généraux, pointeur de pile : leurs valeurs lors de la dernière sortie de l'état Élu |
| **Mémoire** | position du processus en mémoire (où est son image, sa taille) |
| **Ordonnancement** | priorité, temps processeur consommé, lien vers le PCB suivant dans la file |
| **Ressources** | fichiers ouverts, périphériques alloués |
| **Divers** | signaux (à capturer, masquer, ignorer), comptabilité, statistiques et limites d'utilisation |

Le cours 2 cite l'état, la position en mémoire, le PSW et le compteur ordinal ; le cours 4 complète avec le PID, la priorité, les ressources, les signaux et le lien père/fils.

> [!ATTENTION] Le PCB ne contient pas le programme
> Le **code** et les **données** du programme sont dans l'**image** du processus (en mémoire, ou sur le disque s'il est swappé). Le PCB dit seulement **où** les trouver.

### 6.4 La commutation de contexte (changement de processus)

Quand l'UCT passe de l'exécution d'un processus **P0** à celle d'un processus **P1**, il faut :

1. **mettre à jour le PCB de P0** (son nouvel état, prêt ou bloqué, et la file où il va) ;
2. **sauvegarder** le contexte de P0 (CO, PSW, registres…) **dans le PCB de P0** ;
3. **reprendre le PCB de P1**, qui avait été sauvegardé quand P1 a quitté l'état Élu ;
4. **remettre les registres de l'UCT** (compteur d'instructions, etc.) **dans la situation décrite par le PCB de P1**.

Le mécanisme de l'exemple du cours : P0 lance une lecture, se bloque, P1 est élu ; plus tard la lecture se termine, P0 redevient prêt ; à la prochaine interruption, P0 est réélu.

```mermaid
sequenceDiagram
  participant P0 as Processus P0
  participant SE as Noyau (SE)
  participant P1 as Processus P1
  Note over P0: Élu (exécute)
  Note over P1: Prêt
  P0->>SE: Appel système (lecture/écriture)
  Note over P0: Bloqué
  SE->>SE: Sauver contexte dans PCB0
  SE->>SE: Élection de P1
  SE->>SE: Recharger PCB1
  SE->>P1: Reprise de P1
  Note over P1: Élu (exécute)
  Note over P0: Fin de la lecture/écriture, P0 devient Prêt
  P1->>SE: Interruption ou appel système
  Note over P1: Prêt
  SE->>SE: Sauver contexte dans PCB1
  SE->>SE: Élection de P0
  SE->>SE: Recharger PCB0
  SE->>P0: Reprise de P0
  Note over P0: Élu (exécute)
```

> [!PROF] Une commutation coûte du temps
> Pendant une commutation, aucun processus utilisateur n'avance : c'est du temps perdu. Le cours 3 insiste : la commutation de contexte doit être **rapide**, bien **inférieure au quantum**. C'est pourquoi un quantum **trop petit** fait chuter l'efficacité du processeur (trop de commutations).

> [!ATTENTION] Deux sens de « commutation de contexte »
> Dans le cours 1, le passage du **mode utilisateur au mode superviseur** (appel système, exception, interruption) est aussi appelé commutation de contexte : on sauve le CO et le PSW sur la pile noyau, puis on les restaure au retour. Ce passage **ne change pas forcément de processus** : après un appel système rapide, c'est le même processus qui reprend. Le changement **de processus** (P0 → P1) va plus loin : il passe par l'**ordonnanceur** (élection) et par les **PCB**.

## 7. ED1, Exercice 1 : les définitions à connaître

> [!DEFINITION] Chaîne de production de programmes
> Suite des étapes qui transforme un texte source en processus : **édition** du fichier source (`vi toto.c`) → **compilation** (`cc -c toto.c` : vérification de la syntaxe, production du **module objet** `toto.o`) → **édition des liens** (`ld -o toto toto.o` : résolution des **références externes** avec les autres modules et les bibliothèques, production du **module exécutable**) → **chargement** (`toto` : l'exécutable est monté en mémoire centrale, le système alloue la place pour le code et les données) → **exécution** : on a alors un **processus**.

> [!DEFINITION] Processus
> Programme **en cours d'exécution**, auquel est associé un **contexte** : environnement processeur (CO, PSW, registres généraux…) et environnement mémoire. C'est l'**instance dynamique** d'un programme, qui lui est un objet inerte. Plusieurs processus peuvent exécuter le même programme.

> [!DEFINITION] Graphe d'états d'un processus
> Graphe dont les **sommets** sont les états possibles d'un processus et les **arcs** les transitions autorisées entre ces états. Modèle à 5 états : **Nouveau →** (admission) **→ Prêt →** (élection) **→ Élu →** (fin) **→ Terminé**, plus **Élu → Bloqué** (blocage : attente d'E/S ou d'événement), **Bloqué → Prêt** (déblocage : l'événement arrive) et, en ordonnancement préemptif, **Élu → Prêt** (préemption, réquisition). Le dessin est celui de la section 3.4.

> [!DEFINITION] Rôle de l'ordonnanceur
> Module du SE qui **choisit, parmi les processus prêts, celui qui sera élu** et lui **alloue le processeur**. Il doit régler deux problèmes : **quel processus** exécuter et **pendant combien de temps**. Une politique d'ordonnancement répond à trois questions : **qui ?**, **pour combien de temps ?**, **quand appeler l'ordonnanceur ?** (quand l'élu se termine, quand il se bloque, quand son quantum est écoulé, quand un processus devient prêt, surtout s'il est prioritaire, ou à chaque interruption d'horloge). Objectif : **maximiser l'utilisation du processeur** avec un **temps de réponse acceptable**.

> [!DEFINITION] Principales politiques d'ordonnancement
> - **Non préemptives** (on ne peut pas interrompre l'élu) : **premier arrivé, premier servi** (FCFS, PAPS, FIFO) ; **plus court d'abord** (SJF).
> - **Préemptives** (on peut lui retirer le processeur) : **plus court temps restant** (SRT) ; **tourniquet** (*Round Robin*) : chacun son tour pendant un **quantum** ; **priorités** : le plus prioritaire d'abord, avec ou sans préemption, avec un risque de **famine** corrigé par le **vieillissement**.
> - Les ordonnanceurs **multi-files** gèrent une file de prêts par niveau de priorité.

> [!DEFINITION] Temps de réponse
> Temps écoulé entre la **soumission** (arrivée) du processus et sa **fin** :
> $$T_{\text{réponse}} = t_{\text{fin}} - t_{\text{arrivée}}$$
> Le temps de réponse moyen est la moyenne sur tous les processus. Le cours 3 appelle cette durée « temps de traitement ».

> [!DEFINITION] Temps d'attente
> Temps passé par le processus **dans la file des prêts**, à attendre le processeur. Sans entrées-sorties :
> $$T_{\text{attente}} = T_{\text{réponse}} - T_{\text{exécution}}$$

> [!EXEMPLE] Exemple du cours 3 (premier arrivé, premier servi)
> P1 (24 u.t.), P2 (3 u.t.) et P3 (3 u.t.) arrivent à t = 0, dans cet ordre. Ils finissent à 24, 27 et 30.
> Temps de réponse : 24, 27, 30, moyenne **27**. Temps d'attente : 0, 24, 27, moyenne **17**.
> Dans l'ordre P2, P3, P1 : attentes 0, 3, 6, moyenne **3**. L'ordre d'arrivée change tout.

> [!ATTENTION] « Temps de réponse » : un mot, deux sens
> Dans ce cours et dans l'ED, **temps de réponse = fin − arrivée** (on dit aussi temps de séjour, *turnaround*). Dans certains livres, « temps de réponse » désigne le délai jusqu'à la **première** réaction du système. Le cours 3 l'emploie d'ailleurs dans ce sens pour le tourniquet (au plus \( (n-1) \times q \) avant le prochain quantum). Dans une copie, **écris ta formule** pour lever le doute.

## 8. L'essentiel

> [!RETENIR]
> - **Processus** = programme en cours d'exécution + **contexte** (CO, PSW, registres, mémoire). Le programme est inerte, le processus est dynamique.
> - **5 états** : Nouveau, Prêt, Élu, Bloqué, Terminé. **6 transitions** : admission, élection, préemption, blocage, déblocage, fin.
> - **Bloqué → Élu** et **Prêt → Bloqué** sont **impossibles**. En **non préemptif**, **Élu → Prêt** n'existe pas.
> - Deux files : les **prêts** (où l'on choisit l'élu) et les **bloqués** (souvent **une file par événement**). Les files chaînent des **PCB**.
> - **Swapping** : sans mémoire virtuelle, le SE envoie sur le disque des processus bloqués, qui passent à l'état **Suspendu**. Suspendu (hors mémoire) ≠ bloqué (attend un événement).
> - **PCB** = entrée de la **table des processus** : identifiant, état, contexte processeur, mémoire, priorité, ressources. Pas le code.
> - **Commutation P0 → P1** : sauver le contexte de P0 dans son PCB, élire P1, recharger les registres depuis le PCB de P1. C'est du temps perdu.
> - **Temps de réponse** = fin − arrivée ; **temps d'attente** = réponse − exécution (sans E/S).
