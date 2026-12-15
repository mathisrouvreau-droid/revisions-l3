# Synchronisation et communication entre processus

Quand plusieurs processus (ou threads) travaillent sur les **mêmes données**, le résultat peut dépendre de l'ordre dans lequel le processeur entrelace leurs instructions. Ce chapitre explique d'où vient le problème (**section critique**, **exclusion mutuelle**), puis l'outil du cours pour le régler : les **sémaphores de Dijkstra**. On termine par les deux problèmes classiques du cours, le **producteur/consommateur** et les **lecteurs/rédacteurs**. À l'examen, attends-toi à **placer des `wait` et des `signal`**, à **donner les valeurs initiales** des sémaphores et à **dérouler une trace** en suivant leurs valeurs.

> [!ATTENTION] Le code des diapos
> Toutes les traces, valeurs de sémaphores et scénarios de cette fiche ont été **vérifiés par simulation** (Python), et le code C des exercices a été **compilé et exécuté**. Les diapos contiennent des coquilles ; on donne ici la version correcte :
> - diapo 26 : `i := i + 1modN` se lit `i + (1 mod N)`, donc `i + 1` : l'index déborde. Il faut **`i := (i + 1) mod N`** (idem pour `j`) ;
> - diapo 27 : `In ++ mod N;` et `Out ++ mod N;` ne veulent rien dire. Il faut **`in = (in + 1) % N;`** et **`out = (out + 1) % N;`**, avec la même casse que dans `b[in]` et `b[out]` ;
> - diapo 29 : après le retrait du consommateur, le dessin vide la case `b[1]`. En FIFO, le consommateur prend d'abord **`b[0]`** (index `j = 0`). La diapo 28 dessine aussi 3 cases pour un tampon de 2 (VIDE = 2) ;
> - diapo 36 : `signal(exm):` (deux-points) au lieu de `signal(exm);`, et `N_lec` au lieu de `n_lec`. Diapos 42 à 44 : `exm.signal()` sans point-virgule ;
> - diapo 14 : « ≤ = 0 » au lieu de « ≤ 0 ». Et le `wait` écrit `while S ≤ 0 {}` est la version à **attente active** ; les diapos 13 et 16 décrivent au contraire un processus **bloqué dans une file** puis réveillé. Les deux donnent les mêmes valeurs (voir section 6) ;
> - diapo 20 : les valeurs initiales de S1 à S6 ne sont pas données : elles valent toutes **0**.

## 1. Séquences d'instructions et entrelacement

Un programme est une **séquence d'instructions** exécutées par le processeur. La séquence a un **aspect temporel** : chaque instruction s'exécute à un moment précis, et le résultat dépend de la suite d'instructions. Cette suite forme la **trace** du programme. Un programme **correct** doit être **reproductible**, donc avoir une trace particulière et distinctive.

Quand deux programmes s'exécutent « en parallèle », on a **deux séquences** dont le **rythme de progression n'est pas constant** : une séquence peut accélérer puis ralentir. Le cours donne deux causes : la **mémoire virtuelle** (délai variable selon que la page demandée est en mémoire ou non) et le **temps d'accès au disque**, lui aussi variable. Il faut y ajouter l'ordonnanceur, qui peut **interrompre** un processus n'importe où (chapitre Ordonnancement).

Conclusions du cours :

1. Si les deux programmes sont **indépendants**, ces variations sont sans importance.
2. S'ils sont **dépendants**, il faut savoir si une instruction de l'un a eu lieu **avant ou après** une instruction de l'autre. L'exécution globale est un **entrelacement** des deux séquences, et il faut **considérer tous les entrelacements possibles**.

> [!EXEMPLE] P1 exécute S1 puis S2, P2 exécute S3 puis S4
> Chaque processus garde son ordre interne (S1 avant S2, S3 avant S4), mais les deux se mélangent. **6 entrelacements** sont possibles (vérifié) :
>
> ```text
> S1 S2 S3 S4      S1 S3 S2 S4      S1 S3 S4 S2
> S3 S1 S2 S4      S3 S1 S4 S2      S3 S4 S1 S2
> ```
>
> Complément : avec \( n \) instructions d'un côté et \( m \) de l'autre, il y a \( \binom{n+m}{n} \) entrelacements : \( \binom{4}{2} = 6 \) ici, \( \binom{6}{3} = 20 \) pour deux séquences de 3 instructions.

### L'exemple `echo` : une variable partagée

```cpp
static char a;
void echo() {
    cin  >> a;    /* saisie du caractère a */
    cout << a;    /* affichage du caractère a */
}
```

P1 et P2 exécutent cette même procédure et **partagent la variable `a`**. Ils peuvent être **interrompus n'importe où**. Scénario du cours (P1 tape `x`, P2 tape `y`) :

| Étape | Processus | Instruction | `a` | Affichage |
|---|---|---|---|---|
| 1 | P1 | `cin >> a` | `x` | |
| — | | P1 est interrompu, P2 s'exécute **au complet** | | |
| 2 | P2 | `cin >> a` | `y` | |
| 3 | P2 | `cout << a` | `y` | P2 affiche `y` |
| 4 | P1 | `cout << a` (après reprise) | `y` | P1 affiche **`y`** au lieu de `x` |

Sur les 6 entrelacements possibles, **2 seulement** sont corrects (chacun affiche son caractère) ; dans les 4 autres, un caractère est perdu et l'autre affiché deux fois (vérifié). **Le résultat dépend de l'ordre d'entrelacement.**

> [!NOTE] Processus ou threads ?
> Après un `fork()`, deux processus **ne partagent pas** une variable `static` : chacun a sa copie (chapitre Linux). L'exemple suppose une **mémoire partagée** : deux threads du même processus, ou un segment de mémoire partagée. Le raisonnement est le même.

### L'exemple du compte bancaire `crediter_compte`

```text
P0 : crediter_compte(1233, 1000)          P1 : crediter_compte(1233, 500)
1. solde = lire_dans_fichier(1233)        1. solde = lire_dans_fichier(1233)
2. solde = solde + 1000                   2. solde = solde + 500
3. ecrire_dans_fichier(1233, solde)       3. ecrire_dans_fichier(1233, solde)
```

Chaque processus a sa variable locale `solde`, mais le **fichier est partagé**. Prenons un solde initial de 1000 € (valeur ajoutée pour l'exemple) : on attend 2500 € à la fin.

| Étape | Processus | Instruction | `solde` de P0 | `solde` de P1 | Fichier |
|---|---|---|---|---|---|
| 1 | P0 | lire | 1000 | | 1000 |
| 2 | P1 | lire | 1000 | 1000 | 1000 |
| 3 | P0 | + 1000 | 2000 | 1000 | 1000 |
| 4 | P0 | écrire | 2000 | 1000 | 2000 |
| 5 | P1 | + 500 | 2000 | 1500 | 2000 |
| 6 | P1 | écrire | 2000 | 1500 | **1500** |

Le crédit de 1000 € est **perdu** (P1 a lu l'ancien solde avant l'écriture de P0). Sur les **20** entrelacements possibles, **2** donnent 2500 (P0 entièrement avant P1, ou l'inverse), **9** donnent 2000 et **9** donnent 1500 (vérifié par simulation ; avec de vrais threads en C, on perd aussi des crédits).

> [!DEFINITION] Condition de course (race condition)
> Situation où **le résultat d'une exécution concurrente dépend de l'ordre d'entrelacement** des instructions. Les diapos ne donnent pas ce nom, mais c'est leur conclusion : « le résultat de l'exécution concurrente de P1 et P2 dépend de l'ordre de leur entrelacement ». La cause : des **conflits d'accès** à une même donnée, en **lecture et en écriture**. Il n'y a **aucun conflit** si tous les accès sont en **lecture seule**.

## 2. Ressources, section critique, exclusion mutuelle

> [!DEFINITION] Ressource
> Toute **entité dont un processus a besoin pour s'exécuter** : ressource **matérielle** (processeur, périphérique) ou **logicielle** (variable). Une ressource est caractérisée par :
> - un **état** : libre ou occupée ;
> - son **nombre de points d'accès** : le nombre de processus qui peuvent l'utiliser **en même temps**.

L'utilisation d'une ressource passe par **trois étapes** : **allocation**, **utilisation**, **restitution**. Contrainte : l'allocation et la restitution doivent garantir que la ressource est utilisée **conformément à son nombre de points d'accès**.

| Terme | Définition du cours |
|---|---|
| **Ressource (objet) critique** | Ressource qui **ne peut pas être accédée simultanément** : elle a **un seul point d'accès**. Exemples : imprimante, mémoire, fichiers, variables. |
| Ressource à N points d'accès | Utilisable par **N processus à la fois** (on la dit parfois partageable). Exemple : un parking de N places. |
| **Section critique (SC)** | Partie d'un programme **dont l'exécution ne doit pas s'entrelacer** avec celle d'autres programmes : la partie où se produit le **conflit d'accès**. Plus précisément, ensemble de suites d'instructions qui opèrent sur un ou plusieurs objets critiques et peuvent produire des **résultats imprévisibles** si elles sont exécutées simultanément. |
| **Exclusion mutuelle** | Des processus en compétition **assurent l'exclusion mutuelle** si l'on **empêche les autres** d'accéder à un objet partagé pendant qu'un processus l'utilise. |

Le cours le dit aussi ainsi : lorsqu'un processus manipule une donnée partagée, il se trouve **dans une section critique associée à cette donnée**. Dans l'exemple `echo`, la SC est le couple `cin >> a; cout << a;` ; dans `crediter_compte`, ce sont les trois lignes lire, ajouter, écrire.

## 3. Le protocole d'accès à une section critique

Chaque processus doit **demander la permission** avant d'entrer en section critique.

```text
repeat
    <entrer_Section_Critique>      /* attente si la SC n'est pas libre */
    <Section_Critique>             /* un seul processus en SC */
    <Quitter_Section_Critique>
    section restante
forever
```

- La **section d'entrée** (`entrer_Section_Critique`, appelée aussi **prologue**) effectue la demande.
- La **section de sortie** (`Quitter_Section_Critique`, ou **épilogue**) suit la section critique.
- Le reste du code est la **section restante**.

```mermaid
flowchart TD
  R["Section restante"] --> E{"Entrée (prologue) :<br/>la SC est-elle libre ?"}
  E -->|"non : attendre"| E
  E -->|"oui"| SC["Section critique<br/>(accès aux données communes)"]
  SC --> Q["Sortie (épilogue) :<br/>libérer la SC"]
  Q --> R
```

D'après le cours, le code de section critique doit être exécuté de façon **indivisible (atomique)** vis-à-vis des autres, par **un seul processus** à la fois (exclusion mutuelle), **indépendamment de la vitesse du processeur**, et **sans blocage ni privation**.

> [!EXEMPLE] Ce que change l'exclusion mutuelle (diapo 9)
> Reprenons P1 (S1, S2) et P2 (S3, S4), et protégeons chaque bloc par un sémaphore `ex` initialisé à 1 :
> ```text
> P1 : wait(ex); S1; S2; signal(ex);        P2 : wait(ex); S3; S4; signal(ex);
> ```
> Des 6 entrelacements, il ne reste que **S1 S2 S3 S4** et **S3 S4 S1 S2** (vérifié) : les blocs ne se mélangent plus, mais on ne sait pas lequel passe en premier.

## 4. Les propriétés attendues d'une solution

| # | Propriété | Ce qu'elle exige |
|---|---|---|
| 1 | **Exclusion mutuelle** | À tout instant, **au plus un processus** exécute sa section critique. |
| 2 | **Absence de blocage** | Si des processus attendent d'entrer et que **personne n'est en SC**, l'un d'eux doit pouvoir entrer **au bout d'un temps fini**. |
| 3 | **Condition de progression** | Un processus **hors de sa SC et hors du protocole** ne doit pas empêcher un autre d'entrer. |
| 4 | **Absence de famine** | Pour un processus qui veut entrer, il existe une **borne supérieure** au nombre de fois où les autres passeront avant lui. La valeur de la borne mesure l'**équité**. |
| 5 | **Code identique** | Le code d'entrée et de sortie est le **même pour tous** les processus. |

> [!ASTUCE] Ne confonds pas blocage et famine
> **Blocage** (interblocage) : **plus personne** n'avance, tout le monde attend. **Famine** : le système avance, mais **un processus** n'obtient jamais son tour parce que d'autres passent sans cesse devant lui.

## 5. Attente active ou attente passive

| | **Attente active** | **Attente passive** |
|---|---|---|
| Principe | `entrer_Section_Critique` est une **boucle** « tant que non (C) » qui teste des variables indiquant si un processus est en SC. | Le processus passe à l'état **endormi** (bloqué) dans une **file**, et n'est **réveillé** que lorsqu'il est autorisé à entrer. |
| Processeur | **gaspillé** : le processus teste en boucle. | **libéré** pour les autres processus. |
| Schéma du cours | plusieurs processus qui bouclent sur « Tant que non (C) » | SC libre ? oui → SC ; non → file, endormir ; à la sortie → réveiller |

Les solutions du cours :

1. **Solutions matérielles** : **inhibition des interruptions** et instruction de type **Test and Set**.
2. **Solutions logicielles** : les **sémaphores**, outils mis à disposition des utilisateurs **par le système d'exploitation**.

> [!NOTE] Complément : pourquoi ne pas simplement masquer les interruptions ?
> Sans interruption, l'ordonnanceur ne peut pas retirer le processeur au processus en SC. Mais c'est dangereux en mode utilisateur (un programme qui ne les rétablit pas bloque la machine) et **inefficace sur un multiprocesseur** (l'autre processeur continue). **Test and Set** est une instruction **atomique** qui lit un verrou et le met à 1 d'un seul coup : `while (TestAndSet(&verrou)) { }` est une attente active. Le système s'en sert pour programmer des sémaphores.

## 6. Les sémaphores de Dijkstra

> [!DEFINITION] Sémaphore [Dijkstra, 1965]
> Un sémaphore S est un **type abstrait** : un **compteur** entier (et, pour l'attente passive, une **file de processus bloqués**). Sauf pour son **initialisation**, il n'est accessible que par **deux opérations atomiques et mutuellement exclusives** :
> - **`wait(S)`**, appelée **P(S)** (du néerlandais *proberen*, tester) : **demander** un élément de la ressource ;
> - **`signal(S)`**, appelée **V(S)** (de *verhogen*, incrémenter) : **libérer** un élément de la ressource.

La définition des diapos est la version à **attente active** :

```text
wait(S) :    while S <= 0 { } ;     /* attend tant que personne ne peut entrer */
             S = S - 1
signal(S) :  S = S + 1               /* un processus de plus peut entrer */
```

Le système programme en réalité la version à **attente passive**, celle que décrivent les diapos 13 et 16 :

```text
wait(S) :    si S > 0 alors S = S - 1
             sinon mettre le processus dans la file de S et l'endormir (état bloqué)
signal(S) :  si la file de S n'est pas vide alors réveiller UN processus de la file
             (il passe à l'état prêt et franchit son wait)
             sinon S = S + 1
```

Les deux versions donnent **les mêmes valeurs** : S ne descend jamais sous 0, et un processus qui ne peut pas passer attend, en bouclant dans la première, endormi dans la seconde. Toutes les traces de cette fiche utilisent la version à attente passive.

> [!RETENIR] Lire la valeur d'un sémaphore
> - **S = nombre de processus qui peuvent encore franchir `wait(S)` sans se bloquer**, c'est-à-dire le nombre d'éléments de ressource disponibles. Dans la convention du cours, **S n'est jamais négatif** : à 0, un `wait` bloque.
> - **Initialisation** : **1** pour une exclusion mutuelle (mutex) ; **N** pour une ressource à N points d'accès ; **0** pour attendre un événement (synchronisation).
> - `wait` et `signal` sont **atomiques** : deux processus ne peuvent pas modifier S en même temps. Dans la boucle active, le test et la décrémentation doivent se faire d'un seul bloc, sinon deux processus pourraient voir `S = 1` et passer tous les deux.

> [!NOTE] Complément : la convention à compteur négatif
> Beaucoup de manuels écrivent : `wait` fait `S = S − 1` puis bloque si **S < 0** ; `signal` fait `S = S + 1` puis réveille un processus si **S ≤ 0**. Alors, **une valeur négative −k signifie que k processus sont bloqués** dans la file. Exemple (vérifié), `exm = 1` et trois processus qui font `wait(exm)` à la suite : **0, −1, −2** dans cette convention, **0, 0, 0** dans celle du cours (les deux derniers sont bloqués dans les deux cas). Les blocages et réveils sont **identiques** ; seule la valeur affichée change. Si un énoncé donne des valeurs négatives, c'est cette convention.

## 7. Le mutex : exclusion mutuelle pour N processus

> [!DEFINITION] Mutex
> Un **sémaphore initialisé à 1**. Pour N processus, un seul peut alors être dans sa section critique. Pour en laisser entrer N à la fois, on **initialise à N**.

```text
Semaphore exm = 1;

Processus Pi :
repeat
    wait(exm);          /* entrée (prologue) */
    Section Critique
    signal(exm);        /* sortie (épilogue) */
    Section Restante
forever
```

Le cours décrit le sémaphore `exm` comme un **verrou** : au départ `exm = 1` et personne n'est en SC ; le premier qui fait `wait(exm)` entre et met `exm` à 0 ; **tout autre** processus qui fait `wait(exm)` est **mis en attente** (bloqué) ; en sortant, le premier fait `signal(exm)`, ce qui **débloque un processus en attente, et un seul**.

> [!NOTE] « Mutex = 1, Réveil » (diapo 15)
> La diapo note `Mutex = 1` après le `signal` de Pi, puis Pj entre. C'est la même chose vue autrement : le compteur remonte à 1 et le processus réveillé le redescend aussitôt à 0 en franchissant son `wait`. Dans les tableaux, on note directement la valeur finale (0).

> [!EXEMPLE] La trace de la diapo 17 : 4 processus, `exm = 1`
> P1 boucle sur la section A ; P2, P3, P4 exécutent une fois B, C, D. Tous commencent par `exm.wait()`.
>
> | # | Processus | Opération | exm | File de `exm` | En SC |
> |---|---|---|---|---|---|
> | 1 | P1 | `wait` | 0 | — | P1 (A) |
> | 2 | P2, P3, P4 | `wait` : bloqués | 0 | P2, P3, P4 | P1 |
> | 3 | P1 | `signal` : réveille P2 | 0 | P3, P4 | P2 (B) |
> | 4 | P1 | reboucle, `wait` : bloqué | 0 | P3, P4, P1 | P2 |
> | 5 | P2 | `signal` : réveille P4 | 0 | P3, P1 | P4 (D) |
> | 6 | P4 | `signal` : réveille P1 | 0 | P3 | P1 (A) |
> | 7 | P1 | `signal` : réveille P3, puis reboucle et se bloque | 0 | P1 | P3 (C) |
> | 8 | P3 | `signal` : réveille P1 | 0 | — | P1 (A) |
>
> Ordre des sections critiques : **A B D A C A**, jamais deux à la fois (vérifié). La diapo réveille P4 avant P3, alors que P3 attend depuis le début : **le cours ne fixe pas l'ordre de réveil**. Si la file n'est pas FIFO, un processus peut attendre très longtemps (risque de famine).

> [!ATTENTION] Oublier un `signal` (ou en faire un de trop)
> - **`signal` oublié** en sortie de SC : `exm` reste à 0, **plus personne n'entre** ; tous les processus finissent bloqués sur `wait(exm)`.
> - **`signal` sans `wait`** (ou mutex initialisé à 2) : la valeur monte à 2 et **deux processus** peuvent être en SC en même temps (vérifié) : l'exclusion mutuelle est perdue.
> - **Mutex initialisé à 0** : personne n'entre jamais (vérifié).

## 8. Les sémaphores de synchronisation

Un sémaphore sert aussi à **imposer un ordre** entre processus, sans section critique.

> [!DEFINITION] Synchronisation « S1 avant S2 »
> L'énoncé S1 de P1 doit s'exécuter **avant** l'énoncé S2 de P2. On utilise un sémaphore **`Synch` initialisé à 0** :
> ```text
> P1 :  S1;                P2 :  wait(Synch);
>       signal(Synch);           S2;
> ```
> - Si P2 arrive le premier, `wait(Synch)` le **bloque** (Synch = 0) jusqu'au `signal` de P1.
> - Si P1 passe le premier, `signal` met Synch à 1 et P2 passera **sans attendre**.
>
> Dans tous les cas, S1 précède S2 (vérifié sur tous les entrelacements).

Dans la diapo 9, deux sémaphores `a = 0` et `b = 0` réduisent les 6 séquences à **une seule** :

```text
P1 : S1; signal(a); wait(b); S2;          P2 : wait(a); S3; S4; signal(b);
```

S3 attend S1 (sémaphore `a`), et S2 attend S4 (sémaphore `b`) : seule **S1 S3 S4 S2** reste possible (vérifié).

### L'alternance forcée HI / HO (diapo 19)

```text
Semaphore S1 = 1, S2 = 0;

Process HI :                    Process HO :
LOOP                            LOOP
    S1.wait();                      S2.wait();
    printf("HI");                   printf("HO");
    S2.signal();                    S1.signal();
```

| # | Processus | Opération | S1 | S2 | Affiché |
|---|---|---|---|---|---|
| 0 | | initialisation | 1 | 0 | |
| 1 | HO | `S2.wait()` : bloqué | 1 | 0 | |
| 2 | HI | `S1.wait()` | 0 | 0 | |
| 3 | HI | `printf` | 0 | 0 | HI |
| 4 | HI | `S2.signal()` : réveille HO | 0 | 0 | |
| 5 | HO | `printf` | 0 | 0 | HI HO |
| 6 | HO | `S1.signal()` | 1 | 0 | |
| 7 | HI | `S1.wait()`, `printf` | 0 | 0 | HI HO HI |

Quel que soit l'ordonnancement, on obtient **HI HO HI HO…** (vérifié, et observé avec de vrais threads). Chaque processus « donne le tour » à l'autre.

> [!ATTENTION] Les valeurs initiales décident de tout
> Avec **S1 = 0, S2 = 1**, l'alternance commence par HO. Avec **S1 = 0, S2 = 0**, les deux se bloquent dès le début : **interblocage**, rien ne s'affiche. Avec **S1 = 1, S2 = 1**, l'alternance n'est plus garantie (HO peut commencer, deux HI peuvent se suivre) : 8 sorties différentes en 3 tours (vérifié).

### Contrôler l'ordre d'exécution de plusieurs processus (diapo 20)

```text
P1 : A;  S1.signal();  S6.wait();  S5.wait();  F;
P2 : S1.wait();  B;  S2.signal();  B2;  S4.signal();  S5.signal();
P3 : S2.wait();  C;  S3.signal();
P4 : S3.wait();  S4.wait();  D;  S6.signal();
```

Les blocs de code, de simples rectangles sur la diapo, sont nommés ici A, B, B2, C, D et F. Avec **S1 à S6 initialisés à 0**, on obtient le graphe de précédence suivant ; les seules exécutions possibles sont `A B C B2 D F` et `A B B2 C D F` (vérifié).

```mermaid
flowchart LR
  A["P1 : A"] -->|"S1"| B["P2 : B"]
  B -->|"S2"| C["P3 : C"]
  B --> B2["P2 : B2"]
  C -->|"S3"| D["P4 : D"]
  B2 -->|"S4"| D
  D -->|"S6"| F["P1 : F"]
  B2 -->|"S5"| F
```

> [!ASTUCE] Méthode pour imposer un ordre
> Pour chaque flèche « X doit précéder Y » : un sémaphore **initialisé à 0**, un **`signal` juste après X** et un **`wait` juste avant Y**. Si Y attend deux événements, il fait deux `wait`.

## 9. Le producteur / consommateur (tampon borné)

**Hypothèses du cours** : deux processus communiquent par un **tampon de N cases**. Le producteur dépose dans la case d'index `i`, le consommateur prélève dans la case d'index `j`. Le tampon est géré en **FIFO circulaire** : de la case 0 à la case N−1, puis retour à 0.

Pour qu'aucun message ne soit perdu, trois règles :

1. le producteur ne doit pas produire si le tampon est **plein** ;
2. le consommateur ne doit pas retirer si le tampon est **vide** ;
3. producteur et consommateur ne doivent **jamais travailler dans la même case**.

L'idée du cours : il y a **deux types de ressources**. Le producteur **consomme des cases vides** et fournit des cases pleines ; le consommateur **consomme des cases pleines** et fournit des cases vides. On associe un sémaphore à chacune, initialisé au nombre de cases disponibles au départ :

| Sémaphore | Rôle | Valeur initiale |
|---|---|---|
| **VIDE** | nombre de cases libres | **N** |
| **PLEIN** | nombre de cases pleines (messages consommables) | **0** |
| **S** | exclusion mutuelle sur l'accès au tampon | **1** |

Le cours part d'un algorithme informel : « **si** il y a au moins une case libre **alors** déposer le message et prévenir le consommateur, **sinon** attendre ». « Si une case libre, sinon attendre » devient `wait(VIDE)` (allocation d'une case vide) et « prévenir le consommateur » devient `signal(PLEIN)` ; symétriquement pour le consommateur avec `wait(PLEIN)` et `signal(VIDE)`.

VIDE et PLEIN sont des sémaphores de **synchronisation** : ils **ne font pas l'exclusion mutuelle**. D'où le troisième sémaphore S.

```text
Initialisation : S = 1 ;  PLEIN = 0 ;  VIDE = N ;  in = 0 ;  out = 0

Producteur
repeat
    produire v;
    wait(VIDE);              /* s'allouer une case vide */
    wait(S);
    b[in] = v;               /* append(v) */
    in = (in + 1) mod N;
    signal(S);
    signal(PLEIN);           /* signaler une nouvelle case pleine */
forever

Consommateur
repeat
    wait(PLEIN);             /* s'allouer une case pleine */
    wait(S);
    w = b[out];              /* w = take() */
    out = (out + 1) mod N;
    signal(S);
    signal(VIDE);            /* signaler une nouvelle case vide */
    consommer w;
forever
```

> [!EXEMPLE] La trace des diapos 28 et 29 (N = 2, version sans S de la diapo 26)
> | # | Processus | Opération | VIDE | PLEIN | b[0] | b[1] | Remarque |
> |---|---|---|---|---|---|---|---|
> | 0 | | initialisation | 2 | 0 | | | |
> | 1 | Cons | `wait(PLEIN)` | 2 | 0 | | | PLEIN = 0 : **consommateur bloqué** |
> | 2 | Prod | `wait(VIDE)` | **1** | 0 | | | « VIDE.Cptr := 1 » |
> | 3 | Prod | dépôt dans b[0] | 1 | 0 | m1 | | i = 1 |
> | 4 | Prod | `signal(PLEIN)` | 1 | 0 | m1 | | **réveille le consommateur**, qui franchit son `wait` |
> | 5 | Prod | `wait(VIDE)` | **0** | 0 | m1 | | « VIDE.Cptr := 0 » |
> | 6 | Prod | dépôt dans b[1] | 0 | 0 | m1 | m2 | i = 0 : « 2 cases pleines » |
> | 7 | Prod | `signal(PLEIN)` | 0 | **1** | m1 | m2 | personne n'attend : PLEIN monte |
> | 8 | Prod | `wait(VIDE)` | 0 | 1 | m1 | m2 | pas de case vide : **producteur bloqué** |
> | 9 | Cons | retrait de b[0] | 0 | 1 | | m2 | j = 1 |
> | 10 | Cons | `signal(VIDE)` | 0 | 1 | | m2 | **réveille le producteur** |
> | 11 | Prod | dépôt dans b[0] | 0 | 1 | m3 | m2 | i = 1 |
> | 12 | Prod | `signal(PLEIN)` | 0 | **2** | m3 | m2 | |
>
> Le consommateur réveillé à l'étape 4 ne reprend le processeur qu'à l'étape 9 : il est **prêt**, pas élu. Il retire bien **b[0] d'abord** (FIFO). Dans la convention à compteur négatif, PLEIN vaut −1 aux étapes 1 à 3 et VIDE vaut −1 aux étapes 8 et 9 ; le reste est identique (vérifié).

> [!ATTENTION] Inverser deux `wait` : l'interblocage
> L'ordre des `wait` compte : **d'abord le sémaphore de synchronisation (VIDE ou PLEIN), ensuite S**. Si le consommateur fait `wait(S)` **puis** `wait(PLEIN)` alors que le tampon est vide :
> 1. il prend S (S = 0) puis se bloque sur PLEIN… **en gardant S** ;
> 2. le producteur fait `wait(VIDE)` (accepté) puis `wait(S)` : **bloqué** ;
> 3. le consommateur attend un message que le producteur ne peut plus déposer : **interblocage** (vérifié en simulation et avec de vrais threads).
>
> Même chose côté producteur avec `wait(S)` avant `wait(VIDE)` quand le tampon est plein. En revanche, l'ordre des **`signal`** n'a pas d'importance (vérifié).

> [!ATTENTION] Oublier un `signal`
> Si le consommateur oublie `signal(VIDE)`, les cases qu'il vide ne sont jamais rendues : avec N = 2 et 3 messages, il reçoit m1 et m2, puis **les deux processus se bloquent** (vérifié). Avec `PLEIN` initialisé à N au lieu de 0, le consommateur lit des cases vides.

> [!NOTE] S est-il vraiment nécessaire ?
> Avec **un seul** producteur et **un seul** consommateur, VIDE et PLEIN suffisent à les empêcher de travailler dans la même case : `in` n'est modifié que par le producteur, `out` que par le consommateur. S devient **indispensable** dès qu'il y a **plusieurs producteurs** (ils partagent `in`) ou plusieurs consommateurs : sans S, deux producteurs peuvent écrire dans la même case et un message est perdu (vérifié). Le cours met S dans tous les cas : fais de même.

> [!ASTUCE] Correspondance avec l'API POSIX (Linux)
> | Cours | POSIX (`<semaphore.h>`, `<pthread.h>`) |
> |---|---|
> | `Semaphore S;` | `sem_t S;` |
> | `Init(S, val)` | `sem_init(&S, 0, val);` (0 : partagé entre les threads du processus) |
> | `wait(S)` / P(S) | `sem_wait(&S);` |
> | `signal(S)` / V(S) | `sem_post(&S);` |
> | mutex (sémaphore à 1) | `pthread_mutex_t m = PTHREAD_MUTEX_INITIALIZER;` puis `pthread_mutex_lock(&m);` et `pthread_mutex_unlock(&m);` |
>
> Un mutex POSIX doit être déverrouillé **par le thread qui l'a verrouillé** ; un sémaphore n'a pas ce « propriétaire ». On compile avec `-pthread`. Attention, **macOS n'implémente pas `sem_init`** (il renvoie −1, « Function not implemented ») : teste sous Linux. Le programme complet est dans l'exercice « Le producteur/consommateur en C ».


## 10. Les lecteurs / rédacteurs

**Le problème** : un fichier ou une zone de mémoire commune (une base de données) est accédé **simultanément en lecture et en écriture**. Deux types de processus : les **lecteurs** et les **rédacteurs** (ou écrivains). Le contenu doit rester **cohérent** (pas deux écritures en même temps) et les lecteurs doivent lire une information **stable** (pas pendant une modification). Il faut donc **une seule écriture en cours, ou une ou plusieurs lectures en cours** (des lectures simultanées ne gênent pas : une lecture ne modifie rien).

**Formulations du cours** : (I) **écriture seule, lectures simultanées** ; (II) les lecteurs peuvent accéder **simultanément** aux données.

| Qui arrive ? | S'il y a déjà un rédacteur | S'il y a déjà des lecteurs |
|---|---|---|
| un **rédacteur** | attend (un rédacteur exclut les rédacteurs) | attend (un rédacteur exclut les lecteurs) |
| un **lecteur** | attend (un lecteur exclut les rédacteurs) | **entre** (un lecteur n'exclut pas les lecteurs) |

**Le rédacteur** accède toujours **seul** : son accès est géré par un sémaphore d'exclusion mutuelle **`wrt` initialisé à 1**.

**Le lecteur** : le **premier** lecteur doit vérifier qu'aucune écriture n'est en cours (et bloquer les rédacteurs) ; le **dernier** doit réveiller un éventuel rédacteur. Il faut donc **compter les lecteurs** avec une variable **`n_lec` initialisée à 0**. Comme tous les lecteurs la modifient, elle est elle-même protégée par un mutex **`exm` initialisé à 1**.

| Élément | Rôle | Initialisation |
|---|---|---|
| `n_lec` (entier) | nombre de processus en train de lire | 0 |
| `exm` (sémaphore) | protège la SC où `n_lec` est mis à jour | 1 |
| `wrt` (sémaphore) | exclusion mutuelle entre rédacteurs et lecteurs | 1 |

```text
int n_lec = 0;
Semaphore exm = 1, wrt = 1;

Lecteur
LOOP
    wait(exm);
        n_lec = n_lec + 1;
        if (n_lec == 1) wait(wrt);    /* le premier lecteur bloque les rédacteurs */
    signal(exm);
    LECTURE
    wait(exm);
        n_lec = n_lec - 1;
        if (n_lec == 0) signal(wrt);  /* le dernier lecteur libère les rédacteurs */
    signal(exm);

Rédacteur
LOOP
    wait(wrt);
    ÉCRITURE
    signal(wrt);
```

Les rédacteurs attendent sur `wrt` **les uns les autres** et la **fin de toutes les lectures**. Les lecteurs **attendent sur `wrt`** quand un rédacteur écrit, **bloquent les rédacteurs** quand des lecteurs lisent, et **redémarrent les rédacteurs** quand plus personne ne lit. Quand le premier lecteur est entré, **les suivants entrent librement**.

> [!EXEMPLE] La trace des diapos 37 à 40 : L1, L2, R1, R2
> | # | Processus | Instruction | exm | wrt | n_lec | Files d'attente | Remarque |
> |---|---|---|---|---|---|---|---|
> | 0 | | initialisation | 1 | 1 | 0 | | |
> | | | **Diapo 37** | | | | | |
> | 1 | L1 | `wait(exm)` | 0 | 1 | 0 | | |
> | 2 | L1 | `n_lec++` | 0 | 1 | **1** | | L1 est le premier lecteur |
> | 3 | L1 | `wait(wrt)` | 0 | **0** | 1 | | accès autorisé, les rédacteurs sont bloqués |
> | 4 | L1 | `signal(exm)`, puis lecture | 1 | 0 | 1 | | |
> | 5 | R1 | `wait(wrt)` | 1 | 0 | 1 | wrt : R1 | **R1 bloqué** |
> | | | **Diapo 38** | | | | | |
> | 6 | L2 | `wait(exm)`, `n_lec++` | 0 | 0 | **2** | wrt : R1 | pas le premier : pas de `wait(wrt)` |
> | 7 | L2 | `signal(exm)`, puis lecture | 1 | 0 | 2 | wrt : R1 | deux lecteurs lisent ensemble |
> | | | **Diapo 39** | | | | | |
> | 8 | L1 | fin de lecture, `wait(exm)`, `n_lec--` | 0 | 0 | **1** | wrt : R1 | pas le dernier : pas de `signal(wrt)` |
> | 9 | L1 | `signal(exm)` | 1 | 0 | 1 | wrt : R1 | |
> | 10 | L2 | fin de lecture, `wait(exm)`, `n_lec--` | 0 | 0 | **0** | wrt : R1 | L2 est le dernier lecteur |
> | 11 | L2 | `signal(wrt)` | 0 | 0 | 0 | | **réveille R1**, qui écrit |
> | 12 | L2 | `signal(exm)` | 1 | 0 | 0 | | |
> | 13 | R2 | `wait(wrt)` | 1 | 0 | 0 | wrt : R2 | **R2 bloqué** (R1 écrit) |
> | | | **Diapo 40** | | | | | |
> | 14 | L1 | `wait(exm)`, `n_lec++` | 0 | 0 | **1** | wrt : R2 | L1 revient, premier lecteur |
> | 15 | L1 | `wait(wrt)` | 0 | 0 | 1 | wrt : R2, L1 | **L1 bloqué en gardant `exm`** |
> | 16 | L2 | `wait(exm)` | 0 | 0 | 1 | exm : L2 ; wrt : R2, L1 | **L2 bloqué sur `exm`**, pas sur `wrt` |
> | 17 | R1 | fin d'écriture, `signal(wrt)` | 0 | 0 | 1 | exm : L2 ; wrt : L1 | réveille **R2** (arrivé avant L1), qui écrit |
> | | | **Suite (flèche de la diapo 40)** | | | | | |
> | 18 | R2 | fin d'écriture, `signal(wrt)` | 0 | 0 | 1 | exm : L2 | réveille **L1** |
> | 19 | L1 | `signal(exm)` | 0 | 0 | 1 | | réveille **L2** ; L1 lit |
> | 20 | L2 | `n_lec++`, `signal(exm)` | 1 | 0 | **2** | | L2 lit avec L1 |
>
> Vérifié par simulation, avec réveil dans l'ordre d'arrivée. Une exploration de tous les entrelacements (2 lecteurs, 2 rédacteurs) confirme qu'un rédacteur n'est **jamais** en même temps qu'un autre processus, et qu'il n'y a aucun interblocage.

> [!RETENIR] Les deux observations à savoir refaire
> - Seuls le **premier** lecteur (`n_lec` passe à 1) et le **dernier** (`n_lec` revient à 0) touchent à `wrt`.
> - Si un rédacteur écrit, le **premier lecteur se bloque sur `wrt` en gardant `exm`** : les lecteurs suivants se bloquent donc sur **`exm`** (étapes 15 et 16).

> [!ATTENTION] La famine des rédacteurs
> Dans cette solution, **les lecteurs sont prioritaires**. Tant qu'il reste au moins un lecteur en train de lire, un nouveau lecteur entre directement, alors qu'un rédacteur qui attend sur `wrt` doit attendre que **`n_lec` revienne à 0**. Si L1 et L2 se relaient (L1 ressort et revient pendant que L2 lit, puis l'inverse), `n_lec` oscille entre 1 et 2 sans jamais valoir 0 : **le rédacteur ne passe jamais** (vérifié sur plusieurs tours). La propriété « absence de famine » de la section 4 n'est **pas** respectée pour les rédacteurs. L'exercice « Rédacteurs sans famine » donne une variante (hors cours) qui corrige ce défaut.

## 11. Complément : le dîner des philosophes

Le cours cite ce troisième problème classique sans le traiter. Énoncé usuel : **5 philosophes** autour d'une table ronde, une **fourchette** entre chaque voisin ; pour manger, un philosophe doit prendre **ses deux fourchettes**. Chaque fourchette est un sémaphore à 1.

- **Solution naïve** : chacun fait `wait(fourchette gauche)` puis `wait(fourchette droite)`. Si les 5 prennent leur fourchette gauche en même temps, chacun attend sa droite : **interblocage** (vérifié).
- **Deux corrections classiques** (vérifiées, aucun interblocage) : un sémaphore `salle` **initialisé à 4** que chaque philosophe prend avant ses fourchettes (au plus 4 à table, donc au moins un peut manger) ; ou un philosophe qui prend ses fourchettes **dans l'ordre inverse** des autres.

## 12. Méthode et pièges

> [!PROF] Résoudre un exercice de synchronisation
> 1. **Repère les ressources et les événements.** Une donnée partagée modifiée par plusieurs processus → un **mutex à 1**. Une ressource à N exemplaires → un sémaphore **à N**. Un événement à attendre (« X avant Y ») → un sémaphore **à 0**.
> 2. **Place les `wait` et les `signal`** : `wait` juste avant d'utiliser la ressource (ou avant Y), `signal` juste après l'avoir libérée (ou après X). Chaque `wait` d'un mutex a son `signal` sur **tous** les chemins.
> 3. **Ordonne les `wait`** : d'abord les sémaphores de synchronisation (VIDE, PLEIN, `wrt`), ensuite le mutex. Ne te bloque jamais en gardant un mutex dont l'autre a besoin pour te réveiller.
> 4. **Déroule une trace** dans un tableau : une ligne par opération, une colonne par sémaphore et par variable partagée, une colonne pour les **files d'attente**. Un processus bloqué ne fait plus rien jusqu'à ce qu'un `signal` le réveille.
> 5. **Vérifie** les cas limites : tampon vide, tampon plein, un seul processus, tout le monde arrive en même temps.

> [!ATTENTION] Les erreurs qui coûtent des points
> - **Deux `wait` inversés** (mutex avant VIDE ou PLEIN) : interblocage quand le tampon est vide ou plein.
> - **`signal` oublié** : la ressource n'est jamais rendue, tout finit bloqué.
> - **Mauvaise valeur initiale** : mutex à 0 (personne n'entre), à 2 (deux en SC), synchronisation à 1 (l'ordre n'est plus imposé).
> - **Lecteurs/rédacteurs** : faire `wait(wrt)` pour **chaque** lecteur (au lieu du seul premier) bloque le deuxième lecteur sur `wrt` **en gardant `exm`**, et celui qui lit ne peut plus sortir : interblocage (vérifié). Oublier `exm` autour de `n_lec` crée une condition de course : `n_lec` peut finir à −1 ou 1, et un rédacteur peut écrire pendant une lecture (vérifié).
> - **Valeurs négatives** : dans la convention du cours, un sémaphore ne descend **jamais sous 0**. Si tu utilises la convention négative, dis-le sur ta copie.
> - **Indices circulaires** : `(i + 1) mod N`, avec les parenthèses.

> [!RETENIR]
> - **Entrelacement** : deux séquences concurrentes se mélangent ; il faut envisager **tous** les entrelacements. **Condition de course** : le résultat dépend de cet ordre (exemples `echo` et `crediter_compte`).
> - **Ressource critique** = un seul point d'accès. **Section critique** = code qui accède à une ressource critique et ne doit pas s'entrelacer. **Exclusion mutuelle** = au plus un processus en SC.
> - Protocole : **entrée (prologue) / SC / sortie (épilogue) / section restante**. Cinq propriétés : exclusion mutuelle, absence de blocage, progression, absence de famine, code identique.
> - **Attente active** (boucle de test, processeur gaspillé) contre **attente passive** (processus endormi dans une file puis réveillé).
> - **Sémaphore** : compteur + file, `wait` = P (demande, bloque à 0), `signal` = V (libère ou réveille un processus), opérations **atomiques**. Init **1** = mutex, **N** = N accès, **0** = synchronisation.
> - **Producteur/consommateur** : VIDE = N, PLEIN = 0, S = 1 ; `wait(VIDE)` ou `wait(PLEIN)` **avant** `wait(S)`.
> - **Lecteurs/rédacteurs** : `n_lec = 0`, `exm = 1`, `wrt = 1` ; le premier lecteur prend `wrt`, le dernier le rend ; les rédacteurs peuvent **souffrir de famine**.
> - POSIX : `sem_init`, `sem_wait` (P), `sem_post` (V), `pthread_mutex_lock` / `unlock`.
