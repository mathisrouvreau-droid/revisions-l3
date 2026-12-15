# Processus et threads sous Linux

Ce chapitre passe de la théorie (états, PCB, ordonnancement) à la **pratique sous UNIX/Linux** : comment un processus naît (`fork`), change de programme (`exec`), meurt (`exit`) et est attendu par son père (`wait`). On termine par les **threads POSIX** (`pthread`). À l'examen, attends-toi à **prédire l'affichage** d'un petit programme C et à **compter les processus créés**.

> [!ATTENTION] Le code des diapos
> Tous les exemples de code de cette fiche ont été **compilés et exécutés**. Ceux des diapos contiennent quelques coquilles (guillemets « », `case –1`, `exit()` et `wait()` sans argument, ancienne API des threads) : on donne ici des versions qui compilent, avec la même logique que le cours.

## 1. Qu'est-ce qu'un processus UNIX ?

> [!DEFINITION] Processus UNIX
> Un **programme en cours d'exécution**. Il est caractérisé par :
> - un **numéro d'identification unique** : le **PID** ;
> - un **espace d'adressage** (code, données, pile d'exécution) ;
> - un **état** (prêt, en cours d'exécution, bloqué…) ;
> - l'**état des registres** lors de sa dernière suspension (CO, PSW, sommet de pile…) ;
> - une **priorité** ;
> - les **ressources allouées** (fichiers ouverts, mémoire, périphériques) ;
> - les **signaux** à capturer, masquer ou ignorer, et les actions associées ;
> - d'autres informations : son **père**, ses **fils**, son groupe, ses variables d'environnement, ses statistiques et limites d'utilisation des ressources.

### La table des processus

Le système maintient une **table des processus** : **une entrée par processus** (son **PCB**, ou BCP en français). Elle permet au système de **localiser et gérer** tous les processus. Elle est **interne au noyau** : un programme utilisateur n'y accède pas directement.

Sous UNIX, un processus se décompose en :

- un **espace d'adressage**, visible par le programmeur ;
- un **bloc de contrôle (BCP)**, lui-même en deux parties :
  - une **entrée dans la table des processus** du noyau : `struct proc`, définie dans `<sys/proc.h>` ;
  - une structure `struct user` appelée **zone u**, définie dans `<sys/user.h>`.

| Contenu d'un PCB (schéma du cours) |
|---|
| Compteur ordinal, registres |
| État, priorité |
| Espace d'adressage |
| Père, fils |
| Fichiers ouverts |
| Actions associées aux signaux |

> [!PROF]
> Les processus UNIX communiquent entre eux et avec le reste du monde **grâce aux appels système** (`fork`, `exec`, `wait`, `exit`, `kill`, `getpid`…).

## 2. La hiérarchie des processus

Tout UNIX repose sur une **arborescence** : chaque processus a **un père**, sauf le tout premier.

1. Au démarrage, le **programme amorce** charge une partie du système depuis le disque. Elle détermine le matériel, fait des initialisations et crée le **processus 0** (PID 0, le **swapper**, gestionnaire des pages).
2. Le processus 0 fait d'autres initialisations (système de fichiers…) puis crée **init (PID 1)** et le **démon des pages (PID 2)**.
3. Ensuite, tous les autres processus sont créés à partir d'**init** : c'est l'**ancêtre** des autres processus.

```mermaid
flowchart TD
  P0["Processus 0<br/>swapper"] -->|"fork()"| P1["Processus 1 : init<br/>(lit /etc/inittab)"]
  P0 --> P2["Processus 2<br/>démon des pages"]
  P1 --> D["démons<br/>(inetd…)"]
  P1 --> G1["getty<br/>(terminal 1)"]
  P1 --> G2["getty<br/>(terminal 2)"]
  G1 --> L["login<br/>(vérifie /etc/passwd)"]
  L --> SH["shell<br/>(interpréteur de commandes)"]
  SH --> C1["ls -l"]
  SH --> C2["prog.exe"]
```

Exemple du cours : **init crée un `getty` pour chaque terminal** reconnu. `getty` attend une connexion (login et mot de passe). Quand l'utilisateur est admis, le processus `getty` est remplacé par un **shell** qui appartient à l'utilisateur : ce shell est l'**ancêtre de tous les processus** que l'utilisateur lancera pendant sa session.

> [!ATTENTION] Linux d'aujourd'hui
> Le cours décrit l'UNIX classique. Sur un Linux récent, le PID 1 s'appelle souvent **systemd** (il joue le rôle d'init) et le PID 2 est `kthreadd` (le créateur des threads du noyau). À l'examen, réponds avec le vocabulaire du cours : **swapper (0), init (1)**.

### Ce qu'un processus peut faire

- faire un **appel système**, se **terminer** (`exit`), **dormir** (`sleep`) ;
- connaître son PID avec **`getpid()`** et celui de son père avec **`getppid()`** ;
- s'exécuter **en concurrence avec ses fils** (exécution **asynchrone**) ;
- partager certaines ressources (mémoire, fichiers) avec son père, ou avoir les siennes.

Le père a une **autorité** sur ses fils : il peut les **suspendre**, les **détruire** (`kill`), **attendre leur terminaison** (`wait`), **mais il ne peut pas les renier**.

Si un processus **perd son père**, il est aussitôt **adopté par init (PID 1)**.

> [!ASTUCE] Observer les processus (hors diapos)
> `ps -ef` (ou `ps -l`) liste les processus avec leur **PID**, **PPID** et **état** (`Z` = zombie). `pstree -p` dessine l'arbre avec les PID. `kill -9 1234` tue le processus 1234.

## 3. Créer un processus : `fork()`

`pid_t fork(void);` (dans `<unistd.h>`) crée un **processus fils**, copie presque parfaite du père. Le système :

- attribue un **nouveau PID** au fils ;
- ajoute et initialise une **entrée dans la table des processus** (son PCB). Le fils **hérite** de certaines entités : les **descripteurs de fichiers ouverts**, le **répertoire de travail courant**… ;
- **duplique l'espace d'adressage** du père (code, données, pile).

> [!NOTE] Ce que fait le noyau, étape par étape (document « Le processus Linux »)
> Si les ressources du noyau sont disponibles, la primitive interne `do_fork` :
> 1. alloue un **bloc de contrôle** (PCB) pour le nouveau processus et lui trouve une **entrée libre dans la table des processus** ;
> 2. **copie** le PCB du père dans celui du fils, **sauf le PID et le PPID** ;
> 3. attribue au fils un **PID unique** ;
> 4. **duplique le contexte mémoire** du père : code, données et pile ;
> 5. met le fils dans l'état **`TASK_RUNNING`** (sous Linux, cet état regroupe « prêt » et « en exécution ») ;
> 6. renvoie **le PID du fils au père** et **0 au fils**.
>
> Tout processus Linux, **sauf le processus 0**, est créé par `fork()`.

> [!RETENIR] Ce dont le fils n'hérite pas
> Le cours (« génétique des processus ») trouve plus simple de lister ce que le fils **ne reçoit pas** de son père :
> - son **identifiant** : le fils a son propre PID ;
> - l'**identifiant de son père** : le PPID du fils est le PID du processus qui a fait le `fork` ;
> - les **temps d'exécution** : ses statistiques repartent de **zéro** ;
> - les **verrous sur fichiers** détenus par le père, qui restent la propriété exclusive du père.
>
> Tout le reste est hérité : une copie de la mémoire, les fichiers ouverts, le répertoire courant, l'environnement…

### La valeur de retour : LA clé de `fork`

`fork()` est appelé **une fois** mais **revient deux fois** : une fois dans le père, une fois dans le fils.

| Où ? | Valeur renvoyée par `fork()` |
|---|---|
| dans le **fils** | **0** |
| dans le **père** | le **PID du fils** (> 0) |
| en cas d'**échec** (plus de mémoire, trop de processus) | **−1** (le cours dit « négative »), et aucun fils n'est créé |

> [!RETENIR]
> - Au retour de `fork()`, père **et** fils continuent **à partir de l'instruction qui suit `fork()`**, en temps partagé et de manière **concurrente**.
> - Le fils exécute **le même programme** sur une **copie** des données du père (y compris la pile) : il **hérite des résultats déjà calculés** par le père. Chacun a ensuite **sa propre image mémoire** : une variable modifiée par l'un **ne change pas** chez l'autre.
> - Ils **partagent** les **fichiers ouverts** par le père avant le `fork()`.

> [!PROF] La conclusion du cours
> Père et fils ont la même image mémoire, le même compteur ordinal : pour qu'ils ne fassent pas la même chose, il faut **pouvoir les distinguer**, grâce à la **valeur de retour de `fork()`** (`if (pid == 0)` ou `switch`).

Le schéma du cours : avant le `fork`, un seul processus. Après `i = fork();`, deux images mémoire identiques (même code, même compteur ordinal `co`), mais **`i` vaut 0 dans le fils** et **le PID du fils (27 dans le schéma) dans le père**.

| Après `fork()` | Père | Fils |
|---|---|---|
| Code, variables (globales, locales), tas, pile | les siens | une **copie** de ceux du père |
| Compteur ordinal | après le `fork` | **le même** : après le `fork` |
| Fichiers ouverts avant le `fork` | **partagés** | **partagés** |
| PID | inchangé | **nouveau** |
| PPID (`getppid()`) | son propre père | le **PID du père** |
| Valeur renvoyée par `fork()` | PID du fils | **0** |

> [!ASTUCE] Copie sur écriture
> En pratique, Linux ne recopie pas toute la mémoire au moment du `fork` : les pages sont partagées en lecture et ne sont recopiées qu'à la **première écriture** (*copy-on-write*). Pour le programmeur, tout se passe **comme si** tout avait été copié.

### Exemple 1 du cours : `pere.c`

```c
// pere.c
#include <stdio.h>      // printf
#include <sys/types.h>  // pid_t
#include <unistd.h>     // fork, getpid

int main(void)
{
    printf("Bonjour de %d\n", getpid());
    fork();
    printf("Fin de %d\n", getpid());
    return 0;
}
```

« Bonjour » est affiché **une fois** (avant le `fork`, il n'y a qu'un processus), « Fin de » **deux fois** (une par processus). Sorties possibles, avec un père de PID 1000 et un fils de PID 1001 :

```text
$ ./pere            $ ./pere            $ ./pere
Bonjour de 1000     Bonjour de 1000     Bonjour de 1000
Fin de 1000         Fin de 1001         Fin de 1000
Fin de 1001         Fin de 1000         $ Fin de 1001
$                   $
```

Dans le 3e cas, le père a fini **avant** son fils : le shell, qui n'attend que le père, réaffiche son invite `$`, puis le fils écrit sa ligne derrière. C'est la sortie `>Fin de 15001` de la diapo.

### Exemple 2 du cours : `tfork.c`

```c
// tfork.c : appel système fork()
#include <sys/types.h>  // pid_t
#include <unistd.h>     // fork, getpid
#include <stdio.h>      // perror, printf

int a = 20;

int main(void)
{
    pid_t pid;
    switch (pid = fork()) {
    case -1:                        /* le fork a échoué */
        perror("le fork a échoué !");
        break;
    case 0:                         /* seul le fils exécute ce case */
        printf("ici processus fils, le PID %d.\n", getpid());
        a += 10;
        break;
    default:                        /* seul le père exécute ce case */
        printf("ici processus père, le PID %d.\n", getpid());
        a += 100;
    }
    /* les deux processus exécutent ce qui suit */
    printf("Fin du Process %d avec a = %d\n", getpid(), a);
    return 0;
}
```

Le fils travaille sur **sa copie** de `a` (20 + 10 = **30**), le père sur la sienne (20 + 100 = **120**). Deux exécutions possibles (vues en cours) :

```text
ici processus père, le PID 12339.      ici processus père, le PID 15301.
ici processus fils, le PID 12340.      Fin du Process 15301 avec a = 120
Fin du Process 12340 avec a = 30       ici processus fils, le PID 15302.
Fin du Process 12339 avec a = 120      Fin du Process 15302 avec a = 30
```

> [!ATTENTION] Ordre d'affichage
> L'ordre entre les lignes du père et celles du fils **n'est pas déterministe** : c'est l'ordonnanceur qui décide. Seul l'ordre **à l'intérieur d'un même processus** est garanti (« ici processus fils » avant « Fin du Process … a = 30 »). Lors de nos essais, le père passait souvent le premier, mais ce n'est **jamais** garanti. Le PID du fils n'est pas forcément celui du père + 1.

## 4. Compter les processus créés par des `fork()`

**Méthode** : dessine l'arbre. À chaque `fork()` exécuté, le processus qui l'exécute **se dédouble**, et les deux continuent **avec le même état** (mêmes valeurs de variables, même tour de boucle).

> [!RETENIR] Formule
> Avec \( n \) appels `fork()` exécutés **par tous** les processus (à la suite ou dans une boucle sans condition), on obtient **\( 2^n \) processus au total**, dont **\( 2^n - 1 \) créés** (l'original n'est pas « créé »).

```c
for (int i = 0; i < 3; i++)
    fork();
printf("x\n");
```

**8 processus** (7 créés + l'original), donc **8 « x »** (vérifié). Arbre (sur chaque flèche, la valeur de `i` au moment du `fork`) :

```mermaid
flowchart TD
  P["P (original)"] -->|"i=0"| A
  P -->|"i=1"| B
  P -->|"i=2"| C
  A -->|"i=1"| D
  A -->|"i=2"| E
  B -->|"i=2"| F
  D -->|"i=2"| G
```

Les cas classiques (tous vérifiés) :

| Code | Processus au total | Pourquoi |
|---|---|---|
| `fork(); fork();` | **4** | \( 2^2 \) |
| `for (i=0; i<3; i++) fork();` | **8** | \( 2^3 \) |
| `if (fork() == 0) fork();` | **3** | seul le fils refait un `fork` |
| `for (i=0; i<3; i++) if (fork() == 0) { ...; exit(0); }` | **4** | le père crée 3 fils, chaque fils s'arrête (« éventail ») |
| `for (i=0; i<3; i++) if (fork() != 0) break;` | **4** | chaque processus crée un seul fils puis s'arrête (« chaîne ») |

> [!ATTENTION] Le `exit` oublié
> Pour qu'un père crée N fils, le fils **doit s'arrêter** (`exit`) à la fin de son travail. Sinon il **continue la boucle** et crée à son tour des fils : on retombe sur \( 2^N \) processus au lieu de \( N + 1 \).

### Exemple du cours : la chaîne de processus `chaine.c`

Le programme des diapos « Processus UNIX » (on a seulement ajouté les `#include` pour qu'il compile) :

```c
#include <stdio.h>
#include <sys/types.h>
#include <unistd.h>

int main(void)
{
    int i, j, k, n = 5;
    pid_t fils_pid;
    for (i = 1; i < n; i++) {
        fils_pid = fork();
        if (fils_pid > 0)              /* c'est le père : il sort de la boucle */
            break;
        printf("Processus %d avec pere %d\n", getpid(), getppid());
    }
    for (j = 1; j < 100000; j++)       /* pour faire perdre du temps au processus */
        for (k = 1; k < 1000; k++)
            ;
    return 0;
}
```

- Avec `n = 5`, la boucle fait **au plus 4 tours**. À chaque tour, `fork()` crée un fils ; le **père sort de la boucle** (`break`) et seul le **fils continue** : il affiche sa ligne, puis refait un `fork` au tour suivant.
- Résultat : une **chaîne** de **5 processus** (l'original et 4 fils, chacun fils du précédent) et **4 lignes** affichées. L'original n'affiche rien, car il sort de la boucle dès le premier tour.

```mermaid
flowchart LR
  S["shell"] --> P0["23706"] --> P1["23707"] --> P2["23708"] --> P3["23709"] --> P4["23710"]
```

La sortie du cours, avec les boucles d'attente, est `Processus 23707 avec pere 23706`, puis `23708 avec pere 23707`, `23709 avec pere 23708` et `23710 avec pere 23709`. Vérifié dans un terminal : 4 lignes, et chaque processus a pour père le précédent. Les boucles d'attente gardent chaque père en vie assez longtemps pour que son fils lise le bon PPID.

**Sans les boucles finales** (diapo « 2.bis »), chaque père sort de la boucle et **se termine aussitôt**, souvent avant que son fils n'appelle `getppid()`. Le fils est alors **orphelin**, adopté par **init** : il affiche `avec pere 1`. Le cours obtient ainsi 4 lignes « avec pere 1 ». En réalité c'est une **course** entre père et fils : selon l'exécution, tous, certains ou aucun des fils affichent 1 (vérifié sur plusieurs exécutions).

> [!ATTENTION] Avec une redirection
> `./chaine > out.txt` produit **10 lignes** au lieu de 4 (vérifié). Redirigé vers un fichier, le tampon de `printf` n'est plus vidé à chaque `\n` (voir la partie suivante), et chaque `fork` **copie** les lignes encore dans le tampon. La ligne du 1er fils est écrite 4 fois, celle du 2e 3 fois, etc. : 4 + 3 + 2 + 1 = 10.

## 5. Le piège du tampon de `printf`

`printf` n'écrit pas directement à l'écran : il remplit un **tampon** situé **dans l'espace d'adressage** du processus. Ce tampon est vidé :

- **à chaque `\n`** si la sortie est un **terminal** ;
- seulement quand il est **plein** ou à la **fin du processus** (`exit`, retour de `main`) si la sortie est **redirigée** vers un fichier ou un tube (`./prog > out.txt`, `./prog | cat`) ;
- quand on appelle **`fflush(stdout)`**.

Comme `fork()` **copie l'espace d'adressage**, il copie aussi le tampon : un texte pas encore affiché au moment du `fork` sera affiché **deux fois**.

```c
printf("Bonjour ");     /* pas de \n : reste dans le tampon */
fork();                 /* le tampon est copié dans le fils */
printf("!\n");
```

Affiche **deux fois** `Bonjour !` (vérifié), même sur un terminal.

> [!ATTENTION] Même programme, affichage différent
> `pere.c` affiche « Bonjour » **une fois** sur le terminal, mais **deux fois** avec `./pere > out.txt` : redirigé, le `\n` ne vide plus le tampon avant le `fork` (vérifié). De même, `exec` **remplace** l'espace d'adressage : un texte resté dans le tampon est **perdu**. Remède : **`fflush(stdout);` juste avant `fork()` ou `exec`**.

## 6. Exécuter un autre programme : `exec`

`fork` crée une **copie** du père. Pour lancer **un autre programme**, on utilise `exec` : il **remplace le code, les données et la pile** du processus par ceux d'un nouveau programme.

> [!RETENIR]
> - Pour créer un processus qui exécute un autre programme : **`fork()` puis `exec()` dans le fils**. C'est exactement ce que fait le shell pour chaque commande.
> - **Si `exec` réussit, il ne revient jamais** : les instructions qui le suivent ne sont exécutées **qu'en cas d'échec** (il renvoie alors −1).
> - Le processus garde **son PID** (et son PPID, ses fichiers ouverts) : c'est le même processus qui change de programme (vérifié).

> [!PROF]
> La diapo le souligne : « Si exec() réussit, il ne revient jamais ! ». Conséquence : un `printf` placé juste après un `exec` n'affiche **rien**, sauf si l'`exec` a échoué.

Il n'existe pas de fonction `exec()` toute seule, mais une **famille** (dans `<unistd.h>`) :

| Fonction | Arguments du programme | Recherche dans le `PATH` ? |
|---|---|---|
| `execl(chemin, arg0, arg1, ..., NULL)` | **l**iste | non : chemin complet (`/bin/ls`) |
| `execlp(nom, arg0, arg1, ..., NULL)` | **l**iste | **oui** (**p**ath) : `"ls"` suffit |
| `execv(chemin, argv)` | tableau (**v**ecteur) terminé par `NULL` | non |
| `execvp(nom, argv)` | tableau terminé par `NULL` | **oui** |

Par convention, `arg0` est le **nom du programme**, et la liste se termine **toujours par `NULL`**.

```c
// fork + exec : le fils exécute « ls -l », le père attend
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/wait.h>

int main(void)
{
    pid_t pid = fork();
    if (pid == -1) {
        perror("fork");
        exit(1);
    }
    if (pid == 0) {                                 /* fils */
        execlp("ls", "ls", "-l", NULL);             /* ne revient que si erreur */
        perror("execlp");
        exit(127);
    }
    int status;                                     /* père */
    waitpid(pid, &status, 0);
    if (WIFEXITED(status))
        printf("le fils s'est terminé avec le code %d\n", WEXITSTATUS(status));
    return 0;
}
```

Affiche le contenu du répertoire puis `le fils s'est terminé avec le code 0`. Avec un nom de commande inexistant (`"lss"`), `execlp` échoue : le fils affiche `execlp: No such file or directory` et se termine avec le code 127 (vérifié).

## 7. Terminer et attendre : `exit`, `wait`, `waitpid`

### Terminaison

- Un processus se termine **lui-même** avec **`exit(int valeur)`** (`<stdlib.h>`) : `valeur` est son **code retour** (0 = succès par convention ; seuls les 8 bits de poids faible sont gardés, donc 0 à 255). Un `return n;` dans `main` revient à `exit(n)`.
- Un processus peut en **éliminer un autre** (sous certaines conditions, par exemple être du même utilisateur) : **`kill(pid, SIGTERM)`**.

Quand un fils se termine :

1. son **état de terminaison** est enregistré dans son **PCB** ;
2. la plupart de ses autres **ressources sont libérées** (mémoire, fichiers) ;
3. il passe à l'état **zombie** (`<defunct>`) ;
4. son **PCB et son PID sont conservés** jusqu'à ce que son **père récupère** cet état de terminaison.

### Attente

| Appel | Rôle |
|---|---|
| `pid_t wait(int *status)` | **bloque** jusqu'à la fin de **n'importe quel** fils ; renvoie son **PID** (ou −1 s'il n'y a plus de fils) et range son état dans `*status` |
| `pid_t waitpid(pid_t pid, int *status, int options)` | attend **le fils `pid`** (ou n'importe lequel si `pid` vaut −1) ; avec `options = WNOHANG`, ne bloque pas (renvoie 0 si le fils n'est pas encore fini) |
| `WIFEXITED(status)` | vrai si le fils s'est terminé normalement (par `exit` ou `return`) |
| `WEXITSTATUS(status)` | le **code retour** passé à `exit` |

On passe `NULL` à `wait` si le code retour ne nous intéresse pas. Les macros sont dans `<sys/wait.h>`.

```mermaid
sequenceDiagram
  participant S as Shell
  participant P as Père
  participant F as Fils
  S->>P: lance le programme
  P->>F: fork()
  Note over P,F: exécution concurrente
  F->>F: exit(0), le fils devient zombie
  P->>F: wait() récupère son état
  Note over F: le fils disparaît de la table des processus
```

### Exemple du cours : synchronisation père / fils

Version corrigée de la diapo 16 (on y a ajouté des `\n` et une dernière ligne pour voir l'effet du `wait` ; la version d'origine, sans `\n`, est traitée dans l'exercice « Synchronisation père / fils ») :

```c
#include <stdio.h>
#include <stdlib.h>     // exit
#include <unistd.h>     // fork
#include <sys/wait.h>   // wait

int main(void)
{
    pid_t pid = fork();
    if (pid == 0) {
        printf("je suis le fils\n");
        exit(0);
    } else {
        printf("je suis le père\n");
        printf("pid de mon fils, %d\n", pid);
        wait(NULL);                 /* bloque jusqu'à la fin du fils */
        printf("mon fils est terminé\n");
    }
    return 0;
}
```

« je suis le fils » peut sortir avant, entre ou après les deux premières lignes du père, mais **« mon fils est terminé » est forcément la dernière** : le `wait` ne rend la main qu'après le `exit` du fils. Exemple de sortie :

```text
je suis le père
pid de mon fils, 1001
je suis le fils
mon fils est terminé
```

## 8. Zombies et orphelins

> [!DEFINITION] Zombie
> Processus **terminé** dont le **père n'a pas encore fait `wait`**. Il n'utilise presque plus rien, mais garde son **entrée dans la table des processus** (PCB et PID) pour que le père puisse lire son code retour. `ps` l'affiche avec l'état **`Z`** et la mention **`<defunct>`**.

> [!DEFINITION] Orphelin
> Processus dont le **père s'est terminé avant lui**. Il est aussitôt **adopté par init (PID 1)**, qui fera le `wait` à sa place à sa mort : `getppid()` renvoie alors **1**.

| | Zombie | Orphelin |
|---|---|---|
| Qui est mort ? | le **fils** | le **père** |
| Qui est encore là ? | le père (qui n'a pas fait `wait`) | le fils (qui tourne encore) |
| Problème | une entrée de la table des processus et un PID **gaspillés** ; s'ils s'accumulent, plus de place pour créer des processus | aucun : init l'adopte |
| Solution | le père fait **`wait`/`waitpid`** ; si le père meurt, init adopte le zombie et le fait disparaître | rien à faire |

```c
// zombie.c : le fils meurt, le père dort sans faire wait
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void)
{
    if (fork() == 0) {          /* fils */
        exit(0);                /* il devient zombie... */
    }
    sleep(30);                  /* ...tant que le père ne fait pas wait */
    return 0;
}
```

Pendant les 30 secondes, `ps` montre le fils avec l'état `Z` et la commande `<defunct>` (vérifié). Quand le père meurt, le zombie disparaît.

```c
// orphelin.c : le père meurt avant le fils
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void)
{
    if (fork() == 0) {                                  /* fils */
        printf("mon père est %d\n", getppid());
        sleep(2);                                       /* le père meurt pendant ce temps */
        printf("mon père est maintenant %d\n", getppid());
        exit(0);
    }
    return 0;                                           /* le père se termine tout de suite */
}
```

Sortie typique : `mon père est 1000` puis `mon père est maintenant 1` (vérifié).

> [!ATTENTION] Sur un vrai Linux
> Sur une distribution récente avec systemd, l'orphelin est parfois adopté par un processus « récupérateur » (*subreaper*, par exemple `systemd --user`) plutôt que par le PID 1 : `getppid()` peut alors afficher un autre numéro que 1. À l'examen, réponds **init, PID 1**.

### Signaux et `kill`

Un **signal** est un court message envoyé à un processus. Le PCB contient, pour chaque signal, l'action associée (le capturer, l'ignorer ou le masquer). Les plus courants (complément) :

| Signal | Numéro | Effet |
|---|---|---|
| `SIGINT` | 2 | envoyé par **Ctrl+C** |
| `SIGKILL` | 9 | tue **immédiatement** ; ne peut être ni capturé ni ignoré (`kill -9 PID`) |
| `SIGTERM` | 15 | demande de terminaison « polie » (défaut de la commande `kill PID`) |
| `SIGCHLD` | 17 (Linux) | envoyé au **père** quand un de ses fils se termine |

> [!ATTENTION] Tuer le père ne tue pas les fils
> La diapo 15 affirme que si un processus est tué par un signal, « ce signal est aussi envoyé à tous ses processus fils ». **En général, c'est faux** : `kill(pid, SIGTERM)` ne touche **que** ce processus ; ses fils continuent et deviennent **orphelins**, adoptés par init (vérifié : le fils survit et `getppid()` passe à 1). Ce qui est vrai : **Ctrl+C** envoie `SIGINT` à **tout le groupe** de processus au premier plan (le père et ses fils), et fermer le terminal envoie `SIGHUP` aux programmes qui y tournent. Si la question tombe, donne la phrase du cours puis cette nuance.

## 9. Commandes de base : `ps` et `kill`

Le document « Le processus Linux » de Pierre Sweid ajoute deux commandes à connaître : **`ps`** pour **voir** les processus, et **`kill`** pour leur **envoyer un signal**, le plus souvent pour les arrêter.

### Voir les processus : `ps`

`ps` (*Process Status*) affiche la liste des processus et leurs caractéristiques : **PID**, **PPID**, **état**, **priorité**, terminal associé, **temps CPU** consommé et **commande**. C'est une **photographie à un instant donné**. Pour suivre l'activité **en continu**, on utilise **`top`**.

L'option `-o` choisit les colonnes affichées :

```bash
ps -o state,pid,ppid,pri,time,comm
```

```text
S   PID   PPID   PRI       TIME   COMMAND
S   581    579    60   00:00:01   bash
S   592    581    61   00:00:00   essai1
S   593    592    61   00:00:00   essai
R   599    580    73   00:00:00   ps
```

| Colonne | Signification |
|---|---|
| `S` (*State*) | **état** du processus : `R` = en exécution ou prêt (*running/runnable*), `S` = endormi (*sleeping*), c'est-à-dire bloqué en attente d'un événement |
| `PID` | identifiant unique du processus |
| `PPID` | identifiant de son **père** |
| `PRI` | priorité d'ordonnancement |
| `TIME` | temps CPU **cumulé** consommé |
| `COMMAND` | nom de la commande |

En complément, on croise aussi l'état `Z` (zombie, voir la partie 8) et l'état `T` (stoppé, par exemple après `kill -STOP`).

**Le PID et le PPID suffisent à reconstituer l'arbre.** Ici, `bash` (PID 581) est le père d'`essai1` (PPID 581), lui-même père d'`essai` (PPID 592) :

```mermaid
flowchart LR
  B["bash<br>PID 581"] --> E1["essai1<br>PID 592"] --> E2["essai<br>PID 593"]
```

Les variantes à connaître :

| Commande | Ce qu'elle affiche |
|---|---|
| `ps` | les processus du **terminal courant** |
| `ps aux` | **tous** les processus, avec propriétaire, %CPU, %mémoire, état et commande |
| `ps -u pierre` | les processus de l'**utilisateur** pierre |
| `ps -ef` | tous les processus, format **détaillé** (avec PID et **PPID**) |
| `ps -el` | tous les processus, format **long** (avec **état** et **priorité**) |
| `ps -ef --forest` | tous les processus en **arbre** (relations père-fils) |
| `ps -p 592` | le seul processus de PID 592 |
| `ps aux --sort=-%mem` | tous les processus, triés par mémoire décroissante (`--sort=-%cpu` : par CPU) |

> [!ATTENTION] Deux styles d'options
> `ps` accepte des options **style UNIX**, avec un tiret (`-e`, `-f`, `-u`), et **style BSD**, sans tiret (`a`, `u`, `x`). Une même lettre peut changer de sens : **`ps -u pierre`** *sélectionne* les processus de pierre, alors que **`ps u`** *change le format* d'affichage. Linux distingue aussi les majuscules : si le compte s'appelle `pierre`, `ps -u Pierre` ne le trouve pas.

| Option BSD | Rôle |
|---|---|
| `a` | ajoute les processus des **autres utilisateurs** qui ont un terminal |
| `x` | ajoute les processus **sans terminal** de contrôle |
| `u` | format **orienté utilisateur** : propriétaire, CPU, mémoire, heure de lancement |
| `l` | format **long** |
| `j` | format *job* : groupe de processus (PGID) et session (SID) |
| `v` | informations sur la **mémoire virtuelle** |
| `m` | affiche les **threads** après leur processus |
| `f` | **arbre** des processus (*forest*) |

Ainsi `ps aux` = `a` + `x` (tous les processus) + `u` (format utilisateur).

### Envoyer un signal : `kill`

Un **signal** notifie un processus qu'un événement est survenu. Chaque signal a un **nom symbolique** et un **numéro**. Selon le signal, le processus **se termine**, **se suspend**, **reprend**, ou exécute une **routine de traitement** qu'il a prévue.

Syntaxe : `kill -numero_signal PID`, ou avec le nom : `kill -SIGTERM 592`.

| Commande | Effet |
|---|---|
| `kill 592` | envoie **SIGTERM (15)**, le signal **par défaut** |
| `kill -15 592` ou `kill -SIGTERM 592` | la même chose, explicitement |
| `kill -9 592` ou `kill -SIGKILL 592` | **force** la terminaison |
| `kill -STOP 592` | **suspend** le processus |
| `kill -CONT 592` | **reprend** un processus suspendu |
| `kill -l` | liste les signaux disponibles |

| | SIGTERM (15) | SIGKILL (9) |
|---|---|---|
| Qui agit ? | le **processus lui-même**, qui peut **terminer proprement** : libérer ses ressources, fermer ses fichiers, sauvegarder ses données | le **noyau**, immédiatement |
| Le processus peut-il l'intercepter, l'ignorer ou le bloquer ? | **oui** | **non** |
| Risque | le processus peut ne pas répondre | **perte de données** non sauvegardées, fichiers laissés incohérents |
| Quand l'utiliser ? | **en premier** | **en dernier recours** |

> [!RETENIR] La bonne pratique
> D'abord **`kill PID`** (SIGTERM). Si le processus ne s'arrête pas, **`kill -9 PID`** (SIGKILL). On vérifie ensuite avec **`ps -p PID`** : si plus aucune ligne n'apparaît, le processus est terminé. Un utilisateur ne peut envoyer un signal qu'à **ses propres processus** (sauf l'administrateur, root).

### Les deux exercices du document

> [!EXEMPLE] Lister les processus de l'utilisateur Pierre
> **`ps -u Pierre`**, ou `ps -u pierre` si le compte s'écrit en minuscules. L'option `-u` suivie d'un nom d'utilisateur sélectionne ses processus.

> [!EXEMPLE] Arrêter le processus 2367 de Pierre
> **`kill 2367`** (SIGTERM) pour lui demander de se terminer proprement. S'il ne répond pas : **`kill -9 2367`** (SIGKILL). Pierre en a le droit, car il est **propriétaire** du processus. Vérification : `ps -p 2367`.

> [!ATTENTION] Coquille du document
> Dans l'exemple `fork` de la page 4, la trace annonce « pid de mon fils, 12 244 » alors que le fils a le PID **12 224** : c'est le même processus, le « 244 » est une faute de frappe.

## 10. Les threads

### Processus lourd, processus léger

> [!DEFINITION] Processus classique (lourd)
> Un **espace d'adressage** avec **un seul fil d'exécution**, représenté par une valeur de **compteur ordinal** et une **pile d'exécution**.

> [!DEFINITION] Thread (processus léger, activité, fil d'exécution)
> Extension du modèle : **plusieurs fils d'exécution indépendants dans un même espace d'adressage**. Chaque thread a **son propre compteur ordinal** et **sa propre pile d'exécution**. Le processus qui les contient est aussi appelé **acteur**. **Chaque thread est une entité ordonnançable.**

| | Processus classique | Processus à threads |
|---|---|---|
| Fils d'exécution | 1 | plusieurs |
| Contexte processeur (CO, registres, pile) | 1 | **un par thread** |
| Ressources, espace d'adressage (contexte mémoire) | 1 | **1, partagé par tous les threads** |

| Partagé par les threads d'un processus | Propre à chaque thread |
|---|---|
| le **code** | le **compteur ordinal** et les registres |
| les **variables globales** et le tas (`malloc`) | la **pile** : variables **locales**, paramètres |
| les **fichiers ouverts** et autres ressources | son identifiant (`pthread_self()`) |
| le **PID** (`getpid()` donne la même valeur partout) | |

> [!RETENIR] Les 3 avantages des threads (cours)
> 1. **Commutation de contexte allégée** : entre deux threads du même processus, on change seulement de **pile** et de **compteur ordinal** ; le **contexte mémoire reste le même**.
> 2. **Création allégée** : pas de duplication de l'espace d'adressage (contrairement à `fork`).
> 3. **Parallélisme** dans un même espace d'adressage, exploité réellement sur une machine **multiprocesseur** ou **multicœur**.

Sous Linux, chaque thread est une **tâche** du noyau, ordonnancée comme un processus mais qui partage la mémoire des autres (`ps -L` les liste).

### Les primitives POSIX (`<pthread.h>`)

```c
int  pthread_create(pthread_t *thread, const pthread_attr_t *attr,
                    void *(*start_routine)(void *), void *arg);   /* création */
int  pthread_join(pthread_t thread, void **value_ptr);            /* attente */
void pthread_exit(void *value_ptr);                               /* terminaison */
pthread_t pthread_self(void);                                     /* mon identifiant */
```

- `pthread_create` lance `start_routine(arg)` dans un nouveau thread et range son identifiant dans `*thread`. `attr = NULL` pour les attributs par défaut. Elle renvoie **0 si tout va bien**, sinon un **code d'erreur** (pas −1).
- `pthread_join` **attend la fin** du thread indiqué et récupère sa valeur de retour (ou `NULL` si elle ne nous intéresse pas). C'est l'équivalent de `waitpid` pour les threads.
- `pthread_exit` termine **le thread appelant** (un `return` dans la fonction du thread fait la même chose).
- On compile avec **`gcc prog.c -o prog -pthread`**.

> [!ATTENTION] Coquilles de la diapo 21
> La diapo écrit `int pthread_exit(void **value_ptr)`. La vraie signature est **`void pthread_exit(void *value_ptr)`** : elle ne renvoie rien (le thread est terminé) et prend un simple pointeur.

### L'exemple du cours, corrigé

L'exemple de la diapo 22 utilise une **ancienne version** de l'API (`pthread_attr_default`, `pthread_join()` sans argument) qui ne compile plus. Version actuelle :

```c
#include <stdio.h>
#include <stdint.h>     // intptr_t
#include <unistd.h>     // getpid
#include <pthread.h>

pthread_t pthread_id[3];

void *f_thread(void *arg)                  /* signature imposée : void *f(void *) */
{
    int i = (int)(intptr_t)arg;            /* on récupère le numéro passé en argument */
    printf("je suis la %d-eme pthread d'identite %d.%lu\n",
           i, getpid(), (unsigned long)pthread_self());
    return NULL;                           /* équivaut à pthread_exit(NULL) */
}

int main(void)
{
    int i;
    for (i = 0; i < 3; i++)
        if (pthread_create(&pthread_id[i], NULL, f_thread, (void *)(intptr_t)i) != 0)
            fprintf(stderr, "erreur de creation pthread numero %d\n", i);
    printf("je suis la thread initiale %d.%lu\n", getpid(), (unsigned long)pthread_self());
    for (i = 0; i < 3; i++)
        pthread_join(pthread_id[i], NULL); /* attendre CHAQUE thread */
    return 0;
}
```

Les 4 lignes affichent **le même PID** (un seul processus) mais des identifiants de thread différents ; leur **ordre varie** d'une exécution à l'autre (vérifié). Exemple :

```text
je suis la 0-eme pthread d'identite 4242.6169915392
je suis la 1-eme pthread d'identite 4242.6170488832
je suis la thread initiale 4242.8468209280
je suis la 2-eme pthread d'identite 4242.6171062272
```

> [!ATTENTION] Pièges des threads
> - **Oublier `pthread_join`** : quand `main` se termine, **tout le processus** se termine, threads compris. Sans `join`, les threads n'ont parfois pas le temps d'afficher quoi que ce soit (lors d'un essai : le thread n'a affiché sa ligne que 3 fois sur 10).
> - **Passer `&i`** au lieu de la valeur : tous les threads lisent la **même** variable `i`, qui change pendant la boucle. Résultat vu : `thread numéro 2, 3, 3` au lieu de `0, 1, 2`.
> - **Variable globale modifiée par plusieurs threads** sans protection : `compteur++` n'est pas atomique (lire, ajouter, écrire), des incrémentations se perdent. Deux threads faisant 1 000 000 de `compteur++` donnent par exemple 1 003 311 ou 1 019 959 au lieu de 2 000 000. On protège avec un **mutex** (`pthread_mutex_lock`/`unlock`), vu à la séquence 3.

### Processus ou thread : la variable partagée

Même travail (ajouter 1 000 000 à une variable globale `compteur` qui vaut 0), fait par un **fils** ou par un **thread**, puis le père / le `main` attend et affiche `compteur` :

| Fait par… | Valeur affichée par le père / `main` | Pourquoi |
|---|---|---|
| un **fils** (`fork` + `wait`) | **0** | le fils a modifié **sa copie** |
| un **thread** (`pthread_create` + `pthread_join`) | **1 000 000** | le thread a modifié **la même variable** |

## 11. Récapitulatif

| | `fork()` | `exec…()` | `pthread_create()` |
|---|---|---|---|
| Crée un nouveau processus ? | **oui** | **non** (même PID) | **non** (nouveau thread dans le même processus) |
| Mémoire | **copiée** | **remplacée** | **partagée** |
| Revient… | **deux fois** (0 au fils, PID du fils au père) | **jamais** si succès | une fois (0 si succès) |
| Attente | `wait` / `waitpid` | | `pthread_join` |
| Terminaison | `exit` | | `pthread_exit` ou `return` |

> [!RETENIR]
> - Processus = programme en cours d'exécution ; un **PCB** par processus dans la **table des processus** (`struct proc` + zone u).
> - Arbre : **0 swapper → 1 init → getty → login → shell → commandes**. `getpid()`, `getppid()`.
> - **`fork()`** : 0 dans le fils, PID du fils dans le père, −1 si échec. Les deux reprennent **après le `fork`**, avec des **copies** des variables. Ordre d'affichage **non déterministe**.
> - \( n \) `fork()` exécutés par tous → \( 2^n \) processus. Fils créés dans une boucle → **`exit` dans le fils**.
> - **`exec`** remplace le programme, garde le PID, **ne revient jamais** si succès. Shell = `fork` + `exec` + `wait`.
> - **`exit(v)`** → zombie jusqu'au **`wait(&status)`** du père (`WEXITSTATUS`). **Orphelin** → adopté par **init (PID 1)**.
> - Tampon de `printf` **copié par `fork`**, **perdu par `exec`** : `fflush(stdout)` avant.
> - **`ps`** = photo des processus (`-ef`, `aux`, `-u user`, `-ef --forest`, `-p PID`) ; **`kill PID`** = SIGTERM (15), **`kill -9 PID`** = SIGKILL, ni interceptable ni ignorable.
> - **Thread** = CO + pile propres, **mémoire partagée** ; commutation et création **plus légères** ; `pthread_create` / `pthread_join` / `pthread_exit`.
