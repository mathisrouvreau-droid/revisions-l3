# Ordonnancement des processus

Sur un processeur, **un seul processus s'exécute à la fois**, alors que plusieurs attendent en mémoire. L'**ordonnanceur** décide lequel passe et combien de temps. À l'examen, on te donne un tableau de processus et une politique : tu traces le **chronogramme**, puis tu calcules les **temps de réponse** et les **temps d'attente**. Tout ce chapitre sert à faire ça sans erreur.

## 1. Le rôle de l'ordonnanceur

> [!DEFINITION] Ordonnanceur (scheduler)
> Partie du système d'exploitation qui **choisit, parmi les processus prêts, celui qui reçoit le processeur** (l'UCT) et **pour combien de temps**. Le processus choisi passe de l'état **Prêt** à l'état **Élu** (*élection*).

Le cours dit que l'ordonnanceur doit résoudre **deux problèmes** :

1. le **choix** du processus à exécuter ;
2. le **temps d'allocation** du processeur au processus choisi.

Une **politique d'ordonnancement** répond donc à **trois questions** :

| Question | Exemple de réponse |
|---|---|
| **Qui** va être exécuté ? | le premier arrivé, le plus court, le plus prioritaire… |
| **Pour combien de temps** ? | jusqu'à la fin, ou un **quantum** au maximum |
| **Quand** appeler l'ordonnanceur ? | voir la liste ci-dessous |

**Quand** l'ordonnanceur est-il appelé ? Les principales possibilités :

- quand le processus élu **se termine** ;
- quand le processus élu **se bloque** (il attend une entrée-sortie, une ressource) ;
- quand le processus élu a **épuisé son quantum** ;
- quand un **nouveau processus devient prêt** (surtout s'il est prioritaire) ;
- à **chaque interruption d'horloge**.

```mermaid
flowchart LR
  N(["Nouveaux processus"]) --> RQ["File des processus prêts<br/>(classée selon la politique)"]
  RQ --> ORD{{"Ordonnanceur"}}
  ORD -->|"élection"| CPU(("CPU"))
  CPU -->|"préemption ou<br/>libération volontaire"| RQ
  CPU -->|"requête (E/S, ressource)"| BQ["File des processus bloqués"]
  BQ -->|"allocation par le<br/>gestionnaire de ressources"| RQ
  CPU -->|"fin"| FIN(["Terminé"])
```

Rappel des états (chapitre Processus) : **Prêt** (attend le processeur), **Élu** (s'exécute), **Bloqué** (attend un événement). Prêt → Élu = **élection** ; Élu → Prêt = **préemption** ; Élu → Bloqué = **blocage** ; Bloqué → Prêt = **déblocage** (réveil).

> [!PROF] Deux principes donnés en cours
> - Les processus **temps réel** devraient avoir la **plus haute priorité**.
> - On veut **favoriser les processus qui utilisent peu le processeur** : en général, ce sont des processus **interactifs** (l'utilisateur attend leur réponse).

## 2. Préemptif ou non préemptif

> [!DEFINITION] Préemption (réquisition)
> Retirer le processeur à un processus élu **qui pourrait continuer à s'en servir**, pour le donner à un autre. Le processus préempté repasse à l'état **Prêt** (transition Élu → Prêt).

L'ordonnanceur prend une décision quand la **liste des processus prêts change** :

| Événement | Préemption ? |
|---|---|
| 1. le processus élu **se termine** | non |
| 2. le processus élu **se bloque** (attente) | non |
| 3. un processus passe d'**Élu à Prêt** (fin de quantum, arrivée d'un plus prioritaire) | **oui** |
| 4. un processus passe de **Bloqué à Prêt** (et peut prendre la place de l'élu) | **oui** |

- **Non préemptif** : le processus élu garde le processeur **jusqu'à ce qu'il se termine ou se bloque** (par exemple une requête d'entrée-sortie). Il ne passe jamais d'Élu à Prêt.
- **Préemptif** : le processus élu peut **perdre** le processeur au profit d'un autre (fin de quantum, arrivée d'un processus plus prioritaire ou plus court).

Classement du cours :

| Non préemptifs | Préemptifs |
|---|---|
| **FCFS / PAPS** : premier arrivé, premier servi | **SRT** : plus court temps restant |
| **SJF / PCTE** : plus court d'abord | **Tourniquet** (Round Robin) |
| | **Priorités** (le cours les montre **avec et sans** préemption) |

## 3. Les critères et les formules

### Les temps à calculer

> [!DEFINITION] Temps de réponse (ED) = temps de traitement (diapos)
> Durée totale passée dans le système, de l'**arrivée** (soumission) à la **fin** de l'exécution :
> $$ T_{\text{réponse}} = t_{\text{fin}} - t_{\text{arrivée}} $$

> [!DEFINITION] Temps d'attente
> Temps passé **dans la file des prêts**, à attendre le processeur (sans entrées-sorties) :
> $$ T_{\text{attente}} = T_{\text{réponse}} - \text{durée d'exécution} $$

Les **moyennes** se calculent sur les \( n \) processus :

$$ \overline{T}_{\text{réponse}} = \frac{1}{n}\sum_{i=1}^{n} T_{\text{réponse},i} \qquad \overline{T}_{\text{attente}} = \frac{1}{n}\sum_{i=1}^{n} T_{\text{attente},i} $$

Raccourci utile : la moyenne des attentes = moyenne des réponses − moyenne des durées d'exécution.

> [!ATTENTION] Le mot « temps de réponse » change de sens selon les documents
> - **Dans l'ED (et donc à l'examen)** : temps de réponse = **fin − arrivée**. Les diapos appellent la même chose « **temps de traitement** » ; d'autres cours disent « temps de séjour » ou « de rotation » (*turnaround time* en anglais). Preuve dans l'ED : en FIFO avec P1 à P4 arrivés à 0, les réponses attendues sont « 8, 16, 26, 30 », c'est-à-dire les dates de fin.
> - Dans les livres en anglais, *response time* = délai avant la **première** exécution : ce n'est **pas** la définition du cours.
> - La diapo sur le tourniquet dit « le temps de réponse est au maximum (n−1)·q » : là, il s'agit du **délai avant de retrouver le processeur**, pas de fin − arrivée.
> - Dans les tableaux des diapos, la ligne « − temps début » contient la **date d'arrivée**, pas la date de première exécution.
>
> Écris toujours ta formule sur ta copie.

### Les autres critères (pour comparer les politiques)

| Critère | Définition | Objectif |
|---|---|---|
| **Utilisation du processeur** | part du temps où le processeur exécute des processus | la **maximiser** |
| **Débit** | nombre de processus terminés par unité de temps | le maximiser |
| **Temps de réponse** (fin − arrivée) | durée de séjour d'un processus | le minimiser (en moyenne) |
| **Temps d'attente** | temps passé dans la file des prêts | le minimiser |
| **Équité** | chaque processus finit par obtenir le processeur (pas de **famine**) | la garantir |

Le cours résume le compromis : le système doit **maximiser l'utilisation du processeur tout en fournissant un temps de réponse acceptable**, et assurer l'**équité** d'accès aux ressources.

> [!ASTUCE]
> Quand tous les processus sont présents à t = 0, sans entrées-sorties et sans trou, la **date de fin du dernier** (et donc le débit et l'utilisation du processeur) est **la même pour toutes les politiques** : c'est la somme des durées. Seules les moyennes de réponse et d'attente changent.

## 4. FCFS / PAPS : premier arrivé, premier servi

> [!DEFINITION] FCFS (First-Come, First-Served) = PAPS = FIFO
> Le processeur est donné au processus **arrivé le premier**. La file des prêts est une **file FIFO** : le PCB d'un nouveau processus est chaîné **en fin de file**, et quand le processeur se libère on prend le processus **en tête**. **Non préemptif** : le processus garde le processeur jusqu'à sa fin ou jusqu'à une requête d'entrée-sortie.

> [!EXEMPLE] L'exemple du cours : P1 (24), P2 (3), P3 (3), tous arrivés à 0
> Ordre d'arrivée P1, P2, P3 :
> ```text
> |           P1          | P2| P3|
> 0                       24  27  30
> ```
>
> | Processus | Arrivée | Durée | Fin | Réponse (fin − arrivée) | Attente (réponse − durée) |
> |---|---|---|---|---|---|
> | P1 | 0 | 24 | 24 | 24 | 0 |
> | P2 | 0 | 3 | 27 | 27 | 24 |
> | P3 | 0 | 3 | 30 | 30 | 27 |
> | **Moyenne** | | | | **81 / 3 = 27** | **51 / 3 = 17** |
>
> Même processus, mais arrivés dans l'ordre P2, P3, P1 :
> ```text
> | P2| P3|           P1          |
> 0   3   6                       30
> ```
> Réponses 3, 6, 30 → moyenne **13** ; attentes 0, 3, 6 → moyenne **3**.

Conclusions du cours : le temps d'attente moyen en FCFS est **souvent long**, il n'est **pas minimal** et il **varie beaucoup selon l'ordre d'arrivée** et la durée des processus. Un long processus en tête fait attendre tous les courts derrière lui (on parle d'**effet convoi**).

- **Pour** : très simple, pas de famine (tout le monde finit par passer).
- **Contre** : mauvais temps d'attente moyen, peu adapté à l'interactif.

## 5. SJF / PCTE : le plus court d'abord

> [!DEFINITION] SJF (Shortest Job First) = PCTE (plus court temps d'exécution)
> Quand le processeur se libère, on choisit, **parmi les processus prêts**, celui dont la **durée d'exécution est la plus courte**. **Non préemptif** : une fois lancé, il va jusqu'au bout. En cas d'égalité, le premier arrivé passe d'abord.

Sur l'exemple du cours (24, 3, 3 arrivés à 0), SJF choisit directement l'ordre P2, P3, P1 : attente moyenne **3** au lieu de 17. Quand tous les processus sont là dès le départ, SJF donne le **temps d'attente moyen minimal** (résultat classique).

> [!EXEMPLE] Arrivées décalées : P1 (arrivée 0, durée 8), P2 (1, 4), P3 (2, 9), P4 (3, 5)
> À t = 0, seul P1 est là : il part, et en **non préemptif** il va jusqu'à 8. À t = 8, la file contient P2 (4), P3 (9), P4 (5) : on prend le plus court, P2. À t = 12 : P4 (5) avant P3 (9).
> ```text
> |       P1      |   P2  |    P4   |        P3       |
> 0               8       12        17                26
> ```
>
> | Processus | Arrivée | Durée | Fin | Réponse | Attente |
> |---|---|---|---|---|---|
> | P1 | 0 | 8 | 8 | 8 | 0 |
> | P2 | 1 | 4 | 12 | 11 | 7 |
> | P3 | 2 | 9 | 26 | 24 | 15 |
> | P4 | 3 | 5 | 17 | 14 | 9 |
> | **Moyenne** | | | | **57 / 4 = 14,25** | **31 / 4 = 7,75** |
>
> Pour comparer, en FCFS (P1, P2, P3, P4) : réponse moyenne 61 / 4 = 15,25 ; attente moyenne 35 / 4 = 8,75.

- **Pour** : excellent temps d'attente moyen.
- **Contre** : il faut **connaître (ou estimer) la durée** à l'avance ; les longs processus risquent la **famine** si des courts arrivent sans arrêt.

## 6. SRT / SRTF : le plus court temps restant

> [!DEFINITION] SRT (Shortest Remaining Time) = SJF préemptif
> À chaque **arrivée**, on compare la durée du nouveau processus au **temps restant** du processus élu. S'il est **strictement plus court**, il **préempte** l'élu (qui retourne dans la file avec son temps restant). À chaque fin, on élit le processus prêt de plus court temps restant.

> [!EXEMPLE] Même jeu : P1 (0, 8), P2 (1, 4), P3 (2, 9), P4 (3, 5)
> - t = 0 : P1 seul, il démarre.
> - t = 1 : P2 arrive (4) ; il reste 7 à P1 → 4 < 7, **P2 préempte P1**.
> - t = 2 : P3 arrive (9) > 3 restant pour P2 → P2 continue. t = 3 : P4 (5) > 2 restant → P2 continue.
> - t = 5 : P2 fini. Restants : P1 = 7, P3 = 9, P4 = 5 → P4. t = 10 : P1 (7). t = 17 : P3.
> ```text
> | P1|   P2  |    P4   |      P1     |        P3       |
> 0   1       5         10            17                26
> ```
>
> | Processus | Arrivée | Durée | Fin | Réponse | Attente |
> |---|---|---|---|---|---|
> | P1 | 0 | 8 | 17 | 17 | 9 |
> | P2 | 1 | 4 | 5 | 4 | 0 |
> | P3 | 2 | 9 | 26 | 24 | 15 |
> | P4 | 3 | 5 | 10 | 7 | 2 |
> | **Moyenne** | | | | **52 / 4 = 13** | **26 / 4 = 6,5** |

SRT fait encore mieux que SJF en moyenne, mais il a les mêmes défauts (durée à connaître, famine des longs), plus des **commutations de contexte** supplémentaires.

> [!ATTENTION]
> On compare la durée du nouvel arrivant au **temps restant** de l'élu, pas à sa durée totale. Et il faut **strictement** plus court : à égalité, l'élu continue.

## 7. Le tourniquet (Round Robin)

> [!DEFINITION] Tourniquet (Round Robin, RR)
> La file des prêts est une **file FIFO**. L'ordonnanceur prend le processus **en tête**, arme une minuterie d'un **quantum** et le lance. Les nouveaux processus sont ajoutés **en queue** de file. Algorithme ancien, simple, fiable et très utilisé, pensé pour les systèmes **à temps partagé** (interactifs).

> [!DEFINITION] Quantum
> Durée **maximale** d'allocation du processeur à un processus avant qu'on le lui retire : en pratique **quelques dizaines ou centaines de millisecondes**.

Deux cas à chaque élection :

1. **Le processus a besoin de moins d'un quantum** : il se termine (ou se bloque) et **libère lui-même** le processeur. Le suivant démarre **tout de suite**, avec un quantum complet.
2. **Le processus a besoin de plus d'un quantum** : la minuterie déclenche une **interruption**, on fait une **commutation de contexte**, le processus va **en queue de file**, et on élit le suivant.

> [!EXEMPLE] L'exemple du cours : quantum = 4, P1 (20), P2 (3), P3 (7), tous arrivés à 0
> - t = 0 : file P1, P2, P3. P1 tourne 4 (reste 16) puis va en queue → file P2, P3, P1.
> - t = 4 : P2 n'a besoin que de 3 : il finit à **7**.
> - t = 7 : P3 tourne 4 (reste 3) → file P1, P3. t = 11 : P1 tourne 4 (reste 12). t = 15 : P3 finit à **18**.
> - t = 18 : P1 est seul : il enchaîne des quanta (18-22, 22-26, 26-30) et finit à **30**.
> ```text
> |   P1  |  P2 |   P3  |   P1  |  P3 |           P1          |
> 0       4     7       11      15    18                      30
> ```
>
> | Processus | Durée | Fin = réponse | Attente |
> |---|---|---|---|
> | P1 | 20 | 30 | 10 (7 + 3) |
> | P2 | 3 | 7 | 4 |
> | P3 | 7 | 18 | 11 (7 + 4) |
> | **Moyenne** | | **55 / 3 ≈ 18,33** | **25 / 3 ≈ 8,33** |

### Performance et choix du quantum

Avec \( n \) processus dans la file et un quantum \( q \) :

- chaque processus reçoit **1/n du temps processeur**, par morceaux d'au plus \( q \) ;
- un processus n'attend **jamais plus de \( (n-1) \times q \)** avant son prochain quantum.

Exemple du cours : 5 processus, \( q = 20 \) ms → chaque processus obtient 20 ms **toutes les 100 ms**, et attend au plus \( 4 \times 20 = 80 \) ms.

Les performances dépendent surtout du quantum :

| Quantum | Conséquence |
|---|---|
| **trop petit** | trop de **commutations de contexte**, l'efficacité du processeur baisse (si une commutation coûte 1 ms et q = 4 ms, 1 ms sur 5 est perdue) |
| **trop grand** | le tourniquet se comporte comme **FCFS** : le temps de réponse des commandes interactives augmente |

La commutation de contexte doit rester **bien plus courte que le quantum**.

### Arrivée pendant une préemption : la convention

Le cours ne traite que des arrivées à t = 0. Avec des arrivées décalées, un cas est ambigu : **un processus arrive à l'instant t où un autre est préempté par la fin de son quantum**. Qui passe devant dans la file ?

> [!RETENIR] Convention appliquée dans toute cette fiche
> À un même instant t : on place d'abord **les nouveaux arrivants** en queue de file, **puis le processus préempté** derrière eux. (C'est la convention la plus répandue ; si un énoncé en impose une autre, suis l'énoncé.)

> [!EXEMPLE] q = 2 ; P1 (arrivée 0, durée 3), P2 (arrivée 2, durée 2)
> À t = 2, le quantum de P1 se termine **et** P2 arrive : file = P2, puis P1. Donc P2 de 2 à 4, puis P1 de 4 à 5.
> ```text
> |  P1 |  P2 | P1|
> 0     2     4   5
> ```

- **Pour** : équitable, **pas de famine**, bon temps de réaction pour l'interactif.
- **Contre** : temps de réponse moyen souvent **moins bon** que SJF (les processus finissent tard) ; tout dépend du quantum.

## 8. Ordonnancement avec priorités

> [!DEFINITION] Ordonnanceur à priorités
> Chaque processus reçoit une **priorité** (souvent un entier). Le processeur est donné au processus prêt de **plus haute priorité**. L'algorithme existe **avec ou sans préemption**. Les processus de **même priorité** sont regroupés dans une **file FIFO** : il y a **une file de prêts par niveau de priorité** (ordonnanceur **multi-files**).

```mermaid
flowchart LR
  ADM(["Admission"]) --> R["Rangement dans la file<br/>de son niveau de priorité"]
  R --> RQ0["RQ0 : plus haute priorité (FIFO)"]
  R --> RQ1["RQ1 (FIFO)"]
  R --> RQn["RQn : plus basse priorité (FIFO)"]
  RQ0 --> D{{"Dispatch : tête de la file<br/>non vide la plus prioritaire"}}
  RQ1 --> D
  RQn --> D
  D --> CPU(("Processeur"))
  CPU -->|"préemption"| R
  CPU -->|"attente d'événement"| BQ["File des bloqués"]
  BQ -->|"l'événement arrive"| R
  CPU -->|"fin"| FIN(["Terminé"])
```

- **Sans préemption** : un processus plus prioritaire qui arrive **attend la fin** de l'élu.
- **Avec préemption** : un processus **strictement** plus prioritaire qui arrive **prend immédiatement** le processeur ; l'élu retourne dans la file des prêts.
- **Égalité de priorité** : on prend le **premier arrivé** (le cours : « 2 choix, prend le 1er arrivé »).

> [!PROF] Lis toujours la convention de priorité
> - **Diapos du cours** : « **4 est la plus forte priorité** » (plus grand nombre = plus prioritaire).
> - **ED, exercices 2 et 3** : « **le plus petit chiffre** égal à la priorité la plus forte ».
> - **ED, exercice 4** (Linux) : « **la plus grande valeur** correspond à la priorité la plus forte ».
>
> Recopie la convention en haut de ta copie avant de commencer.

### Exemple du cours, étape par étape (4 = plus forte priorité)

| Processus | Arrivée | Durée | Priorité |
|---|---|---|---|
| P1 | 5 | 5 | 3 |
| P2 | 3 | 1 | 1 |
| P3 | 2 | 2 | 3 |
| P4 | 1 | 1 | **4** (la plus forte) |
| P5 | 0 | 8 | 2 |

> [!EXEMPLE] Sans préemption, étape par étape
> On avance d'**événement en événement** (une arrivée ou une fin). Règle : **sans préemption, l'élu garde le processeur jusqu'à sa fin** ; quand il se libère, on élit le prêt le plus prioritaire (égalité : le premier arrivé). Dans la colonne CPU, chaque chiffre est le numéro du processus qui s'exécute pendant une unité de temps (`·` = pas encore décidé).
>
> | Étape | t | Ce qui se passe | Décision de l'ordonnanceur | File des prêts après (priorité · reste) | Élu | CPU de 0 à 17 |
> |---|---|---|---|---|---|---|
> | 1 | **0** | P5 arrive (priorité 2) | Le processeur est libre et **P5** est le seul prêt : il est élu. | vide | **P5** jusqu'à 1 | `5················` |
> | 2 | **1** | P4 arrive (priorité 4) | P4 (priorité 4) est plus prioritaire que l'élu P5 (priorité 2), mais **sans préemption P5 garde le processeur** jusqu'à sa fin. | P4 (4 · 1) | **P5** jusqu'à 2 | `55···············` |
> | 3 | **2** | P3 arrive (priorité 3) | P3 (priorité 3) est plus prioritaire que l'élu P5 (priorité 2), mais **sans préemption P5 garde le processeur** jusqu'à sa fin. | P4 (4 · 1), P3 (3 · 2) | **P5** jusqu'à 3 | `555··············` |
> | 4 | **3** | P2 arrive (priorité 1) | P2 (priorité 1) est moins prioritaire que l'élu P5 (priorité 2) : P5 continue (et de toute façon, sans préemption, il garde le processeur). | P4 (4 · 1), P3 (3 · 2), P2 (1 · 1) | **P5** jusqu'à 5 | `55555············` |
> | 5 | **5** | P1 arrive (priorité 3) | P1 (priorité 3) est plus prioritaire que l'élu P5 (priorité 2), mais **sans préemption P5 garde le processeur** jusqu'à sa fin. | P4 (4 · 1), P3 (3 · 2), P1 (3 · 5), P2 (1 · 1) | **P5** jusqu'à 8 | `55555555·········` |
> | 6 | **8** | P5 se termine | Le processeur est libre : on élit le plus prioritaire des prêts, **P4** (priorité 4). | P3 (3 · 2), P1 (3 · 5), P2 (1 · 1) | **P4** jusqu'à 9 | `555555554········` |
> | 7 | **9** | P4 se termine | Le processeur est libre. P3 et P1 ont la même priorité (3) : on prend le **premier arrivé** (P3 arrivé à 2, P1 arrivé à 5) → **P3** est élu. | P1 (3 · 5), P2 (1 · 1) | **P3** jusqu'à 11 | `55555555433······` |
> | 8 | **11** | P3 se termine | Le processeur est libre : on élit le plus prioritaire des prêts, **P1** (priorité 3). | P2 (1 · 1) | **P1** jusqu'à 16 | `5555555543311111·` |
> | 9 | **16** | P1 se termine | Le processeur est libre et **P2** est le seul prêt : il est élu. | vide | **P2** jusqu'à 17 | `55555555433111112` |
> | 10 | **17** | P2 se termine | Tous les processus sont terminés. | vide | — | `55555555433111112` |
>
> Résultat :
> ```text
> |           P5          | P4|  P3 |      P1      | P2|
> 0                       8   9     11             16  17
> ```
>
> | | P1 | P2 | P3 | P4 | P5 | Total | Moyenne |
> |---|---|---|---|---|---|---|---|
> | Fin | 16 | 17 | 11 | 9 | 8 | | |
> | − arrivée | 5 | 3 | 2 | 1 | 0 | | |
> | **Réponse** | 11 | 14 | 9 | 8 | 8 | 50 | **10** |
> | − durée | 5 | 1 | 2 | 1 | 8 | 17 | 3,4 |
> | **Attente** | 6 | 13 | 7 | 7 | 0 | 33 | **6,6** |

> [!EXEMPLE] Avec préemption, étape par étape
> Même jeu, mais **à chaque arrivée** on compare la priorité du nouveau à celle de l'élu : s'il est **strictement** plus prioritaire, il prend le processeur tout de suite et l'élu retourne dans la file avec son temps restant.
>
> | Étape | t | Ce qui se passe | Décision de l'ordonnanceur | File des prêts après (priorité · reste) | Élu | CPU de 0 à 17 |
> |---|---|---|---|---|---|---|
> | 1 | **0** | P5 arrive (priorité 2) | Le processeur est libre et **P5** est le seul prêt : il est élu. | vide | **P5** jusqu'à 1 | `5················` |
> | 2 | **1** | P4 arrive (priorité 4) | P4 (priorité 4) est **plus prioritaire** que l'élu P5 (priorité 2) → **P4 préempte P5**, qui retourne dans la file avec 7 unités restantes. | P5 (2 · 7) | **P4** jusqu'à 2 | `54···············` |
> | 3 | **2** | P4 se termine ; P3 arrive (priorité 3) | Le processeur est libre : on élit le plus prioritaire des prêts, **P3** (priorité 3). | P5 (2 · 7) | **P3** jusqu'à 3 | `543··············` |
> | 4 | **3** | P2 arrive (priorité 1) | P2 (priorité 1) est moins prioritaire que l'élu P3 (priorité 3) : P3 continue. | P5 (2 · 7), P2 (1 · 1) | **P3** jusqu'à 4 | `5433·············` |
> | 5 | **4** | P3 se termine | Le processeur est libre : on élit le plus prioritaire des prêts, **P5** (priorité 2). | P2 (1 · 1) | **P5** jusqu'à 5 | `54335············` |
> | 6 | **5** | P1 arrive (priorité 3) | P1 (priorité 3) est **plus prioritaire** que l'élu P5 (priorité 2) → **P1 préempte P5**, qui retourne dans la file avec 6 unités restantes. | P5 (2 · 6), P2 (1 · 1) | **P1** jusqu'à 10 | `5433511111·······` |
> | 7 | **10** | P1 se termine | Le processeur est libre : on élit le plus prioritaire des prêts, **P5** (priorité 2). | P2 (1 · 1) | **P5** jusqu'à 16 | `5433511111555555·` |
> | 8 | **16** | P5 se termine | Le processeur est libre et **P2** est le seul prêt : il est élu. | vide | **P2** jusqu'à 17 | `54335111115555552` |
> | 9 | **17** | P2 se termine | Tous les processus sont terminés. | vide | — | `54335111115555552` |
>
> Résultat :
> ```text
> | P5| P4|  P3 | P5|      P1      |        P5       | P2|
> 0   1   2     4   5              10                16  17
> ```
>
> | | P1 | P2 | P3 | P4 | P5 | Total | Moyenne |
> |---|---|---|---|---|---|---|---|
> | Fin | 10 | 17 | 4 | 2 | 16 | | |
> | **Réponse** | 5 | 14 | 2 | 1 | 16 | 38 | **7,6** |
> | **Attente** | 0 | 13 | 0 | 0 | 8 | 21 | **4,2** |

> [!RETENIR] Sans ou avec préemption : ce qui change
> | Processus | Priorité | Réponse sans | Réponse avec | Attente sans | Attente avec |
> |---|---|---|---|---|---|
> | P1 | 3 | 11 | **5** | 6 | **0** |
> | P2 | 1 | 14 | **14** | 13 | **13** |
> | P3 | 3 | 9 | **2** | 7 | **0** |
> | P4 | 4 | 8 | **1** | 7 | **0** |
> | P5 | 2 | 8 | **16** | 0 | **8** |
> | **Moyenne** | | 10 | **7,6** | 6,6 | **4,2** |
>
> - Les processus **prioritaires** sont servis tout de suite : P4 répond en 1 au lieu de 8, P3 en 2 au lieu de 9, P1 en 5 au lieu de 11.
> - P5, long et peu prioritaire, est **préempté deux fois** (t = 1 et t = 5) : il répond en 16 au lieu de 8.
> - P2, le moins prioritaire, passe **en dernier dans les deux cas** (réponse 14 pour 1 unité de calcul) : c'est le risque de famine.
> - 7 segments au lieu de 5 : chaque préemption coûte une **commutation de contexte** de plus. La moyenne baisse (10 → 7,6), mais le dernier finit toujours à 17.

### Le problème des priorités : la famine

> [!DEFINITION] Famine
> Un processus peu prioritaire **n'obtient jamais le processeur**, parce que des processus plus prioritaires arrivent sans cesse.

**Solution : le vieillissement.** On modifie la priorité d'un processus **en fonction de son âge et de son historique d'exécution** : plus il attend, plus sa priorité monte, et il **change de file**. Plus généralement, la **modification dynamique des priorités** est très utilisée : c'est le principe des **files à rétroaction** (*multilevel feedback queues*) : un processus qui consomme beaucoup de processeur descend vers des files moins prioritaires, un processus qui attend longtemps remonte.

> [!EXEMPLE] Plusieurs classes, comme sous Linux (ED, exercice 4)
> Classe **SCHED_FIFO** : le plus prioritaire garde le processeur jusqu'à sa fin ou son blocage, sauf si un processus **plus prioritaire de la même classe** arrive. Classe **SCHED_RR** : tourniquet (quantum de 10 ms) entre processus de même priorité. Dans l'énoncé, **SCHED_FIFO passe toujours avant SCHED_RR**.

## 9. Tableau comparatif

| Politique | Préemptive ? | Qui est élu ? | Points forts | Points faibles | Famine ? |
|---|---|---|---|---|---|
| **FCFS / PAPS** | non | le premier arrivé | très simple | attente moyenne longue, dépend de l'ordre (effet convoi) | non |
| **SJF / PCTE** | non | la plus courte durée | attente moyenne minimale si tous présents | durée à connaître ; un court arrivé juste après un long attend | oui (les longs) |
| **SRT** | oui (à chaque arrivée) | le plus court temps restant | meilleure moyenne | durée à connaître, plus de commutations | oui (les longs) |
| **Tourniquet** | oui (fin de quantum) | la tête de file, pour un quantum | équitable, bon pour l'interactif, attente ≤ (n−1)·q | moyenne souvent moins bonne, sensible au quantum | non |
| **Priorités** | avec ou sans | le plus prioritaire (égalité : premier arrivé) | favorise l'important (temps réel) | famine → vieillissement | oui |
| **Multi-files / rétroaction** | oui | tête de la file non vide la plus prioritaire | combine les politiques, priorités dynamiques | plus complexe à régler | limitée par le vieillissement |

## 10. Méthode : résoudre un exercice d'ordonnancement

> [!PROF] Comment lire les formulations de l'ED
> - « Soumis **dans cet ordre, mais quasi simultanément** » : tous les processus arrivent à **t = 0** ; l'ordre de soumission sert d'ordre FIFO et départage les égalités.
> - « Un **ordre initial** des processus qui est celui de FIFO » (tourniquet) : la file de départ est l'ordre de soumission.
> - « Les temps de réponse de P1, P2, P3 et P4 sont **respectivement** » : les valeurs sont dans l'ordre des processus, pas dans l'ordre de fin.
> - « Ces travaux ne font **pas d'entrées-sorties** » : aucun blocage, donc attente = réponse − durée.

1. **Lis l'énoncé et note les règles** : politique, préemptive ou non, quantum, **convention de priorité**, dates d'arrivée. « Soumis dans cet ordre, quasi simultanément » = **tous arrivés à t = 0**, l'ordre de soumission départage les égalités.
2. **Recopie le tableau** : processus, arrivée, durée, priorité, et une colonne **reste** à mettre à jour.
3. **Avance d'instant de décision en instant de décision** : t = 0, chaque **fin**, chaque **fin de quantum**, et chaque **arrivée** si la politique est préemptive. À chaque instant, **écris la file des prêts dans l'ordre**, puis applique la règle.
4. **Trace le chronogramme** (diagramme de Gantt) avec la date sous chaque frontière. S'il n'y a aucun processus prêt, laisse un **trou** (processeur inactif).
5. **Remplis le tableau des segments** : processus, début, fin, durée. Contrôle : somme des durées = somme des temps d'exécution.
6. **Pour chaque processus** : fin = fin de son **dernier** segment ; réponse = fin − arrivée ; attente = réponse − durée.
7. **Moyennes** : donne la fraction et la valeur décimale (102 / 5 = 20,4).
8. **Vérifie** : aucune attente négative, aucun processus exécuté avant son arrivée, en non préemptif **un seul segment par processus**.

> [!ASTUCE] Pour le tourniquet, la file avant tout
> Écris la file à chaque élection, par exemple « t = 4 : [P2, P3, P1] ». La plupart des erreurs viennent d'un processus remis au mauvais endroit dans la file.

> [!PROF] Le format de correction du prof (gabarit de l'exercice 2)
> Pour chaque politique : l'**ordre de passage**, un tableau **Segment / Processus / Début / Fin / Durée**, le **chronogramme** seconde par seconde (une ligne CPU et une ligne par processus), puis le **temps de réponse de chaque processus** et la **moyenne**.

## 11. Pièges classiques

> [!ATTENTION] Les erreurs qui coûtent des points
> - **Convention de priorité inversée** : sur les données de l'ED, la moyenne passe de 16 à 20 si tu prends « grand = prioritaire » au lieu de « petit = prioritaire ».
> - **Oublier de soustraire l'arrivée** : avec des arrivées décalées, la réponse est fin − arrivée, pas la date de fin.
> - **Préempter en non préemptif** : sans préemption, un processus plus prioritaire (ou plus court) qui arrive **attend** la fin de l'élu.
> - **Préempter à égalité** : il faut une priorité **strictement** plus forte (ou un temps restant strictement plus court).
> - **Tourniquet : quantum non consommé** : un processus qui finit avant la fin de son quantum libère le processeur ; le suivant démarre **aussitôt**, sans attendre la fin théorique du quantum.
> - **Tourniquet : arrivée et fin de quantum au même instant** : applique la convention (arrivant d'abord, préempté ensuite) et dis-le sur ta copie.
> - **Processeur inactif** : si personne n'est prêt, le processeur attend la prochaine arrivée ; ne décale pas les processus vers la gauche.
> - **SRT** : compare au **temps restant** de l'élu, pas à sa durée initiale.
> - **Moyenne** : divise par le **nombre de processus**, pas par le nombre de segments.

> [!RETENIR]
> - L'ordonnanceur choisit **qui** prend le processeur, **pour combien de temps**, et **quand** décider (fin, blocage, fin de quantum, nouveau prêt, interruption d'horloge).
> - **Non préemptif** : on ne quitte le processeur qu'en finissant ou en se bloquant. **Préemptif** : on peut le perdre (Élu → Prêt).
> - **Temps de réponse (ED) = temps de traitement (diapos) = fin − arrivée.** **Attente = réponse − durée.** Moyenne = somme / n.
> - **FCFS** : file FIFO, simple, attente moyenne longue et dépendante de l'ordre. **SJF** : le plus court d'abord, non préemptif, attente moyenne minimale. **SRT** : SJF préemptif sur le temps restant.
> - **Tourniquet** : quantum q, retour en queue de file ; attente ≤ (n−1)·q ; q trop petit = trop de commutations, q trop grand = FCFS.
> - **Priorités** : avec ou sans préemption, une file FIFO par niveau, égalité → premier arrivé ; risque de **famine**, réglé par le **vieillissement** (files à rétroaction).
> - Conventions de priorité : diapos **4 = la plus forte** ; ED ex. 2 et 3 **plus petit = plus fort** ; ED ex. 4 **plus grand = plus fort**.
