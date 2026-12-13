# Introduction : structure de l'ordinateur et notions de base du SE

Ce chapitre couvre toute la **séquence 1**. D'abord comment est construit un ordinateur (processeur, mémoires, périphériques, bus), puis ce que fait le système d'exploitation au-dessus : partager les ressources, gérer les entrées-sorties avec les **interruptions** et le **DMA**, offrir des **appels système** et protéger la machine avec les **modes d'exécution**. Tout le reste du cours (processus, ordonnancement) repose sur ces notions.

> [!PROF] Ce que l'étude de cas « Une station Linux en activité » attend
> Placer chaque élément dans les **trois couches**, classer les périphériques, faire des **conversions** (Go → Mo, GHz → tops par seconde), calculer la **taille de zones mémoire**, compléter un **chronogramme** mono / multiprogrammation avec DMA, suivre le **compteur ordinal** pendant une interruption et distinguer **appel système / interruption / exception**. Toutes les questions sont corrigées dans les exercices de ce chapitre.

## 1. Les trois couches de la machine informatique

On distingue trois couches dans une machine informatique :

| Couche | Désignation | Rôle | Exemples |
|---|---|---|---|
| **3** (en haut) | **Logiciels utilisateurs** (applications, « software ») | permettre à l'utilisateur de réaliser ses tâches | navigateur, traitement de texte, tableur, messagerie, jeux |
| **2** | **Système d'exploitation** (SE, OS) | se place à l'**interface** entre le matériel et les applications ; permet aux applications d'utiliser les ressources matérielles | Linux, Windows, macOS, Unix |
| **1** (en bas) | **Matériel** (« hardware ») | la machine physique : exécuter, stocker, communiquer | processeur, mémoire centrale, périphériques, le tout relié par un **bus** |

```mermaid
flowchart TB
  U["Couche 3 : logiciels utilisateurs<br/>navigateur, tableur, programmes A et B"]
  SE["Couche 2 : système d'exploitation<br/>Linux, Windows, macOS"]
  M["Couche 1 : matériel<br/>CPU, mémoire centrale, périphériques, bus"]
  U <--> SE
  SE <--> M
```

> [!ATTENTION] Une application ne pilote pas le matériel elle-même
> Pour lire un fichier, afficher ou imprimer, une application **demande au SE** (appel système), qui pilote le matériel pour elle. C'est ce qui permet le partage et la protection. En revanche, ses instructions de calcul s'exécutent directement sur le processeur.

## 2. Les fonctions de l'ordinateur et ses composants

L'ordinateur permet aux utilisateurs (via des logiciels) de **calculer**, **stocker** et **communiquer**. Chaque fonction a son composant :

| Fonction | Composant |
|---|---|
| Exécuter les instructions d'un programme (calculer) | le **processeur** (CPU) |
| Stocker les données | les **mémoires** |
| Communiquer avec l'être humain, l'extérieur | les **périphériques** |
| Faire communiquer les composants entre eux | les **bus** |

## 3. Le processeur

> [!DEFINITION] Processeur (CPU, Central Processing Unit)
> Le « cerveau » de l'ordinateur : il exécute les instructions des programmes et manipule des données codées en **binaire**. C'est un circuit électronique de millions (aujourd'hui milliards) de transistors, dans un boîtier appelé **circuit intégré** ou **puce**, surmonté d'un refroidisseur.

### L'horloge

Le processeur est **cadencé** par une horloge interne qui envoie des impulsions appelées **tops**. La **fréquence d'horloge** est le nombre de tops par seconde, en **hertz** (Hz). La durée d'un top (la période, ou **cycle**) est l'inverse de la fréquence :

$$ T = \frac{1}{f} $$

| Fréquence | Tops par seconde | Durée d'un cycle |
|---|---|---|
| 200 MHz (exemple du cours) | 200 000 000 = \( 2 \times 10^8 \) | 5 ns |
| 2 GHz (étude de cas) | 2 000 000 000 = \( 2 \times 10^9 \) | 0,5 ns |

> [!ATTENTION] Les fréquences se comptent en puissances de 10
> 1 kHz = \( 10^3 \) Hz, 1 MHz = \( 10^6 \) Hz, 1 GHz = \( 10^9 \) Hz. **Jamais 1024** : la convention « 1 Ko = 1024 octets » ne concerne que les **capacités mémoire**.

> [!ATTENTION] Tops d'horloge ≠ instructions exécutées
> 2 GHz ne veut pas dire 2 milliards d'instructions par seconde :
> - une instruction prend souvent **plusieurs cycles** (une division bien plus qu'une addition) ;
> - un accès à la RAM, quand la donnée n'est pas dans le cache, fait attendre le processeur (environ 100 ns, soit **200 cycles** à 2 GHz) ;
> - le CPU peut être **inactif** (rien à exécuter, attente d'une E/S) ou occupé par le **SE** (routines d'interruption) ;
> - à l'inverse, un processeur moderne (pipeline) peut terminer plus d'une instruction par cycle en moyenne.

### À l'intérieur du processeur

Le cours montre le compteur ordinal, les registres programmables, les registres d'accès à la mémoire (« registre adresse », « registre valeur ») et le registre d'état. Le découpage classique, à connaître aussi :

| Élément | Rôle |
|---|---|
| **Unité de commande** (ou de contrôle) | va chercher les instructions en mémoire, les **décode**, déclenche et enchaîne les opérations ; entre deux instructions, elle vérifie si une interruption est arrivée |
| **UAL** (unité arithmétique et logique) | fait les **calculs** : addition, soustraction, ET, OU, comparaisons… |
| **Registres** | petites mémoires internes au CPU, les plus rapides de toutes |

Les registres à connaître :

| Registre | Nom | Contenu |
|---|---|---|
| **CO** (PC en anglais) | **compteur ordinal** (Program Counter) | l'adresse de la **prochaine** instruction à exécuter |
| **RI** | registre d'instruction | l'instruction en cours de décodage / d'exécution |
| **PSW** | mot d'état du programme (**registre d'état**) | les indicateurs du dernier calcul (zéro, signe, retenue, débordement), le **mode d'exécution** (utilisateur ou superviseur), le masque des interruptions |
| Registres généraux, accumulateur | registres programmables | les données en cours de calcul |
| Registre d'adresse mémoire | « registre adresse » du cours | l'adresse de la case mémoire à lire ou écrire |
| Registre de données mémoire | « registre valeur » du cours | la valeur lue ou à écrire |

> [!RETENIR]
> **CO + PSW** forment le minimum à sauvegarder pour interrompre un programme et le reprendre exactement où il en était (interruption, appel système, changement de processus).

### Le cycle d'une instruction

Le processeur répète sans fin le même cycle, rythmé par l'horloge :

1. **Chercher** (fetch) : l'adresse contenue dans **CO** est envoyée à la mémoire, l'instruction lue est rangée dans **RI**, puis CO est incrémenté pour pointer sur l'instruction suivante.
2. **Décoder** : l'unité de commande analyse l'instruction dans RI (quelle opération, quels opérandes).
3. **Exécuter** : l'UAL calcule, ou on lit / écrit en mémoire, ou on fait un **saut** (CO reçoit alors une nouvelle adresse). Le PSW est mis à jour.
4. **Tester les interruptions** : avant de commencer l'instruction suivante, l'unité de commande regarde si une interruption est arrivée.

```mermaid
flowchart TB
  F["Étape 1 : chercher<br/>RI ← mémoire[CO]<br/>CO ← instruction suivante"] --> D["Étape 2 : décoder<br/>unité de commande"]
  D --> E["Étape 3 : exécuter<br/>UAL, mémoire ou saut"]
  E --> I{"Étape 4 : interruption<br/>en attente ?"}
  I -- non --> F
  I -- oui --> T["Sauvegarde CO et PSW<br/>puis routine d'interruption"]
  T --> F
```

> [!ATTENTION] Que contient CO au moment d'une interruption ?
> Une interruption est prise en compte **entre deux instructions**. À ce moment-là, CO contient l'adresse de la **prochaine instruction** du programme interrompu : c'est cette valeur qu'on sauvegarde, et c'est là que le programme reprendra. Exemple de l'étude de cas : B vient de terminer une instruction, CO = 0x1008, on sauvegarde 0x1008.

## 4. Les mémoires

> [!DEFINITION] Mémoire
> Composant électronique capable de stocker des informations. Elle est caractérisée notamment par sa **capacité** : le volume total d'informations qu'elle peut contenir.

### Bits, octets et unités

- Le **bit** (binary digit, 0 ou 1) est la plus petite information manipulable.
- Un **octet** = **8 bits**. La mémoire est vue comme une suite d'octets ; sa capacité s'exprime en multiples d'octets.

| Unité | Puissance de 2 | Nombre d'octets |
|---|---|---|
| 1 Ko (kilooctet) | \( 2^{10} \) | 1 024 |
| 1 Mo (mégaoctet) = 1024 Ko | \( 2^{20} \) | 1 048 576 |
| 1 Go (gigaoctet) = 1024 Mo | \( 2^{30} \) | 1 073 741 824 |
| 1 To (téraoctet) = 1024 Go | \( 2^{40} \) | 1 099 511 627 776 |

> [!ATTENTION] Ko ou Kio ?
> Le cours et l'étude de cas utilisent **1 Ko = 1024 octets** : c'est la convention à appliquer à l'examen. La norme officielle distingue pourtant **1 ko = 1000 octets** et **1 Kio** (kibioctet) **= 1024 octets** (de même Mio, Gio). Les fabricants de disques comptent en puissances de 10 : un disque vendu « 500 Go » (\( 500 \times 10^9 \) octets) n'affiche qu'environ 465 Gio. Si un énoncé précise sa convention, suis-la.

### Mémoire vive et mémoire de masse

| | **Mémoire vive** (RAM, mémoire centrale, MC) | **Mémoire de masse** (permanente) |
|---|---|---|
| Rôle | mémoire de **travail** : contient les programmes **en cours d'exécution** et leurs données | **conserver** les données au-delà de l'arrêt de la machine |
| Volatile ? | **oui** : le contenu disparaît sans alimentation électrique | **non** |
| Exemples | barrettes de RAM (8 Go dans l'étude de cas) | disque dur, SSD, clé USB |
| Vitesse / capacité | rapide, capacité moyenne | plus lente, grande capacité |

Il existe aussi une **mémoire morte** (ROM, mémoire flash de la carte mère), non volatile, qui contient le micrologiciel de démarrage (BIOS / UEFI).

> [!EXEMPLE] Coupure de courant (étude de cas, Q1.4)
> Un dossier **enregistré sur le SSD** est conservé : il sera retrouvé au redémarrage. Un dossier **seulement en RAM** est **perdu** : la RAM est volatile. C'est pour ça que le SE gère les fichiers sur une mémoire de masse (fonction « gestion des objets externes », le SGF).

### La hiérarchie des mémoires

Plus une mémoire est proche du processeur, plus elle est **rapide**, **petite** et **chère** par octet. Les ordres de grandeur suivants ne sont pas dans les diapos, mais aident à raisonner :

| Niveau | Où ? | Capacité typique | Temps d'accès (ordre de grandeur) | Volatile ? |
|---|---|---|---|---|
| Registres | dans le CPU | quelques centaines d'octets | < 1 ns (un cycle) | oui |
| Cache (L1, L2, L3) | dans le CPU | de quelques Ko à quelques dizaines de Mo | de 1 à 20 ns | oui |
| RAM (mémoire centrale) | sur la carte mère | quelques Go à dizaines de Go | 50 à 100 ns | oui |
| SSD | mémoire de masse | centaines de Go à quelques To | 10 à 100 µs | non |
| Disque dur (HDD) | mémoire de masse | plusieurs To | 5 à 10 ms | non |

> [!ASTUCE]
> « **Plus c'est près, plus c'est vite, plus c'est petit** ». Le cache garde une copie des données de la RAM utilisées récemment, pour que le CPU attende moins.

## 5. Les périphériques et les bus

> [!DEFINITION] Périphérique
> Matériel électronique raccordé à l'ordinateur par une **interface d'entrées-sorties** (VGA, HDMI, USB, RJ45…), le plus souvent via un connecteur. L'interface est pilotée par un **pilote** (driver).

| Catégorie | Sens | Exemples |
|---|---|---|
| **Entrée** | envoie seulement des informations **vers** l'ordinateur | clavier, souris, scanner, micro |
| **Sortie** | l'ordinateur émet des informations **vers l'extérieur** | écran, imprimante, haut-parleurs |
| **Entrée-sortie** | les deux sens | disque dur, SSD, clé USB, modem, carte réseau |

> [!ATTENTION] On classe selon la fonction principale
> Un disque ou un SSD est en **entrée-sortie** : on y lit **et** on y écrit. Une imprimante renvoie parfois un état (« plus de papier »), mais sa fonction principale reste la **sortie**.

### Contrôleurs (unités d'échange) et pilotes

- Chaque périphérique est relié au bus par une **carte d'interface** ou **contrôleur**, que le cours appelle **UE** (unité d'échange). Elle contient au moins un **registre de commande / d'état** (RC) et un **registre de données** (RD).
- Le **pilote** (driver) est le logiciel du SE qui fait le lien entre les appels de haut niveau des programmes (par exemple `getchar()` ou `read()`) et les opérations de bas niveau de l'UE du périphérique.

### Les bus

Un **bus** est un ensemble de lignes (fils) partagées qui relie le processeur, la mémoire et les contrôleurs, et transporte les informations entre eux. On en distingue trois sortes :

| Bus | Transporte | Remarque |
|---|---|---|
| **Bus de données** | les données et instructions échangées | dans les deux sens |
| **Bus d'adresses** | l'adresse de la case mémoire (ou du contrôleur) visée | sa largeur fixe la mémoire adressable : \( n \) fils donnent \( 2^n \) adresses |
| **Bus de commande** (contrôle) | les signaux : lecture / écriture, demande d'interruption (INT) et accusé de réception (INTA), horloge… | |

> [!EXEMPLE] Taille du bus d'adresses
> Avec un bus d'adresses de 32 bits et une adresse par octet : \( 2^{32} \) octets = 4 Go adressables. C'est la limite des anciens systèmes 32 bits.

## 6. L'architecture de Von Neumann

Le sommaire du cours la cite sans lui consacrer de diapo : voici ce qu'il faut savoir. Décrite par John von Neumann en **1945**, c'est encore la base des ordinateurs actuels.

- **Programme enregistré** : les **instructions** et les **données** sont rangées **dans la même mémoire**, codées en binaire. Changer de programme, c'est simplement charger d'autres instructions en mémoire.
- **Quatre parties** : l'**UAL** (calcul), l'**unité de commande** (enchaînement des instructions), la **mémoire** (programme et données) et les **entrées-sorties**. UAL + unité de commande + registres = le processeur.
- **Exécution séquentielle** : les instructions s'exécutent l'une après l'autre, dans l'ordre donné par le **compteur ordinal**, sauf en cas de saut.
- Les composants communiquent par des **bus**.

```mermaid
flowchart TB
  subgraph CPU["Processeur (CPU)"]
    UC["Unité de commande<br/>CO, RI"]
    UAL["UAL<br/>registres, PSW"]
    UC <--> UAL
  end
  BUS["Bus : données, adresses, commande"]
  MEM["Mémoire centrale<br/>instructions ET données"]
  ES["Contrôleurs d'E/S (UE), DMA"]
  PER["Périphériques<br/>clavier, écran, SSD, imprimante"]
  CPU <--> BUS
  BUS <--> MEM
  BUS <--> ES
  ES <--> PER
```

> [!ATTENTION] Le « goulot de Von Neumann »
> Instructions et données passent par le **même chemin** entre la mémoire et le processeur : le bus devient un goulot d'étranglement. L'architecture **Harvard** sépare la mémoire des instructions et celle des données (microcontrôleurs, et caches L1 séparés dans les processeurs actuels).

## 7. Le système d'exploitation : définition et rôles

> [!DEFINITION] Système d'exploitation (SE)
> Ensemble de programmes qui réalisent l'**interface entre le matériel** de l'ordinateur **et les utilisateurs**. Il a deux objectifs principaux :
> 1. construire au-dessus du matériel une **machine virtuelle** plus facile d'emploi et plus conviviale ;
> 2. prendre en charge la **gestion** de plus en plus complexe des **ressources** et leur **partage**.

### Le SE partage la machine physique

Plusieurs programmes sont en mémoire centrale en même temps : pendant que le DMA fait une entrée-sortie pour l'un, le CPU calcule pour un autre. Le SE doit :

- **optimiser** l'utilisation des ressources pour maximiser les performances ;
- assurer l'**équité** d'accès aux ressources matérielles ;
- assurer que les accès sont **licites** : c'est la **protection** des ressources.

Le partage concerne surtout trois ressources :

| Ressource | Questions que se pose le SE |
|---|---|
| **Processeur** | parmi les programmes chargés en mémoire, lequel doit s'exécuter ? |
| **Mémoire centrale** | comment l'allouer ? comment avoir assez de place pour bien occuper le processeur ? comment empêcher un programme d'accéder à la zone d'un autre ? |
| **Périphériques** | dans quel ordre traiter les requêtes d'E/S pour optimiser les transferts ? |

Le SE **contrôle** l'exécution des programmes : il leur cède le processeur et doit pouvoir le **reprendre** correctement.

### Le SE construit une machine virtuelle

Le SE offre une **interface de haut niveau** : des **primitives** (appels système, commandes) qui cachent les caractéristiques du matériel. Exemple du cours : pour une sortie, l'utilisateur appelle toujours la même primitive `ECRIRE(données)`, **quel que soit le périphérique**. C'est la fonction de gestion des E/S du SE qui fait le lien avec le matériel (initialiser le DMA, gérer l'interruption…). De même, `Exécuter(programme)` cache le chargement en mémoire (pagination, segmentation).

### Les quatre grandes fonctions du SE

| Fonction | Ce qu'elle fait | Exemple (étude de cas, Q2.4) |
|---|---|---|
| **Gestion du processeur** | allouer le processeur aux programmes grâce à un **algorithme d'ordonnancement** (états élu, prêt, en attente d'E/S) | choisir B pour exécution |
| **Gestion de la mémoire** | allouer la mémoire centrale (pagination, segmentation), **mémoire virtuelle**, correspondance adresses virtuelles / physiques, partage et **protection mutuelle** | allouer une zone mémoire |
| **Gestion des entrées-sorties** | gérer l'accès aux périphériques : interruptions, scrutation, DMA, **pilotes** et contrôleurs | transmettre une commande au SSD |
| **Gestion des objets externes** | conserver les données sur mémoire de masse sous forme de **fichiers** : le **SGF** (système de gestion de fichiers) | retrouver un dossier enregistré |

> [!DEFINITION] Mémoire virtuelle
> La mémoire physique est souvent trop petite pour contenir tous les programmes. Avec la mémoire virtuelle, **seules les parties utiles** (code et données) d'un programme sont en mémoire centrale à un instant donné ; le reste attend sur le disque. Chaque programme manipule des **adresses virtuelles**, que le système traduit en adresses physiques.

Le noyau Linux est **monolithique** et se découpe en quatre fonctions proches : gestion des **processus** (un processus est l'image dynamique de l'exécution d'un programme), de la **mémoire**, des **fichiers** (le VFS, Virtual File System) et du **réseau**.

## 8. Les entrées-sorties : scrutation, interruptions, DMA

Un programme qui s'exécute fait soit du **calcul** (il utilise le CPU), soit des **entrées-sorties**. Trois façons de gérer une E/S, de la plus coûteuse pour le CPU à la plus efficace :

### Le mode programmé (scrutation)

Un seul programme en mémoire centrale ; c'est le **CPU** qui gère l'E/S en interrogeant l'UE en boucle (**scrutation**, polling) :

```text
Tant que toutes les données ne sont pas transférées
    Tant que UE non prête
        attendre
    fin tant que
    transférer donnée suivante dans RD
fin tant que
```

Le CPU fait de l'**attente active** : il est monopolisé et ne fait rien d'utile.

### Les interruptions

> [!DEFINITION] Interruption (IT)
> Signal qui **arrête le traitement courant du processeur** pour lui faire exécuter une **routine de traitement** (gestionnaire d'interruption), après quoi le programme interrompu reprend.

Pour une E/S : c'est **l'UE qui délivre une interruption** pour signaler qu'elle est prête. Le processeur **ne fait plus de scrutation** : entre deux interruptions, il peut faire autre chose. Une interruption **masquable** peut être temporairement ignorée (masquée) par le processeur ; une interruption **non masquable** non.

### Le DMA (Direct Memory Access)

Sur les machines actuelles, ce n'est pas le CPU qui fait les transferts : un **contrôleur spécialisé**, le **DMA** (accès direct à la mémoire), transfère les données entre le périphérique et la mémoire centrale **sans passer par le processeur**.

1. Le processeur **initialise** le DMA avec quatre paramètres, puis le lance.
2. Le DMA effectue l'entrée-sortie ; pendant ce temps, le processeur est libre (inactif s'il n'a rien d'autre à faire).
3. Le DMA signale la **fin** de l'E/S par **une interruption**.

| Paramètre | Signification | Étude de cas (Q3.2) |
|---|---|---|
| **nb** | nombre d'octets à transférer | 64 Ko = 65 536 octets |
| **@m** | adresse du premier octet en mémoire centrale | 0x00400000 |
| **@p** | adresse (identifiant) du périphérique | 0x30 (contrôleur du SSD) |
| **sens** | lecture (périphérique → mémoire) ou écriture (mémoire → périphérique) | lecture du SSD vers la RAM |

> [!ASTUCE]
> Les quatre paramètres du DMA répondent à « **combien**, **où en mémoire**, **quel périphérique**, **dans quel sens** ? » : nb, @m, @p, sens.

> [!ATTENTION] Le nom exact
> DMA = **Direct Memory Access**. Une diapo écrit « Direct Access Memory » : c'est une coquille.

### Monoprogrammation contre multiprogrammation

- **Monoprogrammation** : un seul programme utilisateur en mémoire. Quand A attend son E/S, le CPU n'a **rien d'autre** à faire : il reste inactif. Le cours conclut : « on peut faire mieux ! ».
- **Multiprogrammation** : plusieurs programmes en mémoire. Quand A se bloque sur une E/S, le SE donne le processeur à B. Pendant que le **DMA travaille pour A**, le **CPU exécute B** : c'est du **vrai parallélisme** CPU / DMA.

> [!EXEMPLE] Chronogramme de l'étude de cas (Q3.3)
> A calcule de 0 à 2 ms puis lance une lecture SSD par DMA (2 → 8 ms) ; la routine de fin d'E/S occupe le CPU de 8 à 9 ms.
>
> | Ressource | 0–2 ms | 2–8 ms | 8–9 ms | 9–12 ms |
> |---|---|---|---|---|
> | CPU, monoprogrammation | A | **inactif** (A bloqué) | routine d'IT | A |
> | CPU, multiprogrammation | A | **B** | routine d'IT | B |
> | DMA | inactif | transfert pour A | inactif | inactif |
>
> Taux d'occupation du CPU sur 12 ms : **6/12 = 50 %** en monoprogrammation, **12/12 = 100 %** en multiprogrammation. Parallélisme CPU / DMA : de 2 à 8 ms, en multiprogrammation seulement.

### Le chemin d'une lecture `read()`

```mermaid
flowchart TB
  R["Programme : read()"] --> P["Procédure d'E/S du SE<br/>construit la requête"]
  P --> D["Pilote : envoie la commande<br/>au contrôleur"]
  P -.-> S["Le programme est suspendu<br/>(bloqué)"]
  D --> C["Contrôleur / DMA<br/>fait le transfert"]
  C --> IT["Fin du transfert :<br/>interruption"]
  IT --> F["Le SE complète l'opération<br/>et réveille le programme"]
```

## 9. Prise en compte d'une interruption, pas à pas

Chaque interruption a un **numéro** (vecteur). La **table des vecteurs d'interruptions**, placée en mémoire centrale au démarrage (son adresse est gardée dans un registre du processeur), donne pour chaque numéro l'**adresse du gestionnaire** à exécuter.

Séquence du cours (programme B en cours, interruption de fin de DMA pour A) :

1. Le programme **B** a le processeur ; **CO** contient l'adresse de sa prochaine instruction (1002).
2. Une **interruption est levée** par un périphérique (ici l'IRQ 3, fin d'E/S DMA pour le compte de A).
3. Le contenu de **CO est sauvegardé** (pour reprendre B plus tard). Le numéro de l'interruption permet de trouver l'adresse du gestionnaire dans la **table des vecteurs**.
4. **CO est chargé** avec l'adresse du gestionnaire (0017), qui s'exécute.
5. À la fin (instruction **RTI**, retour d'interruption), **CO est rechargé** avec l'adresse sauvegardée (1002).
6. Le programme **B reprend** son exécution, comme si de rien n'était.

> [!PROF] Suivre le compteur ordinal
> Le cours déroule cette séquence avec les valeurs du CO (1002 → 0017 → 1002), et l'étude de cas la reprend avec 0x1008 → 0x2400 → 0x1008. À l'examen, sache dire **à chaque étape** ce que contient CO : la valeur sauvegardée, la valeur chargée depuis la table des vecteurs, la valeur restaurée.

L'annexe du cours précise ce que fait l'**unité de commande** avant chaque nouvelle instruction : si une interruption i est arrivée, elle lit l'entrée i de la table des vecteurs, **vérifie que la source est autorisée**, puis **passe en mode superviseur** si nécessaire et **change de pile** (pile noyau).

> [!EXEMPLE] Avec les valeurs de l'étude de cas (partie 4)
> B vient de finir une instruction, CO = 0x1008. Le DMA signale la fin de la lecture de A, sur le vecteur **0x23**, dont le gestionnaire est en **0x2400**.
> - CO sauvegardé : **0x1008** ;
> - CO chargé au début du traitement : **0x2400** ;
> - CO restauré si B reprend : **0x1008**.

> [!ATTENTION] Traiter l'interruption n'est pas choisir le prochain processus
> La routine d'interruption se contente de **réagir à l'événement** : la lecture de A est finie, donc A passe de **bloqué** à **prêt**. Qui obtient ensuite le processeur (A ou B), c'est l'**ordonnanceur** qui le décide, selon sa politique. Prêt ne veut pas dire élu.

> [!DEFINITION] Contrôleur d'interruptions (annexe Linux du cours)
> Les périphériques envoient leurs demandes (IRQ) à un **contrôleur d'interruptions** (deux circuits 8259A en cascade sur le schéma : IRQ 0 à 15), qui prévient le processeur (signal INT) et lui transmet le numéro. **Plusieurs périphériques peuvent partager le même IRQ.**

## 10. Appels système, commandes et modes d'exécution

### Appel système, commande, interpréteur

Le SE offre ses services par des **routines système**, qui sont les points d'entrée de ses fonctionnalités. Un programme utilisateur les atteint de deux façons :

- par un **appel système** : une fonction appelée depuis un programme (`open()`, `read()`, `chdir()`…) ;
- par une **commande** du langage de commandes, tapée par l'utilisateur (`cd`, `ls`…).

> [!DEFINITION] Interpréteur de commandes
> Outil de **niveau utilisateur** qui accepte les commandes de l'utilisateur, les **analyse** et lance l'exécution de la routine système associée. Exemples : le **shell** sous Linux, **cmd** sous Windows.

Les routines système s'exécutent en **mode privilégié** (mode superviseur).

### Mode utilisateur et mode superviseur

| | **Mode utilisateur** | **Mode superviseur** (noyau, privilégié) |
|---|---|---|
| Qui ? | le code des programmes utilisateurs | le code du SE (routines système, gestionnaires d'interruptions et d'exceptions) |
| Droits | restreints : pas d'instruction privilégiée, pas d'accès direct au matériel ni à la mémoire des autres | tous les droits |

Le mode courant est indiqué par un bit du **PSW**. Cette séparation est la base de la **protection** : un programme ne peut pas toucher au matériel ou au noyau autrement qu'en passant par les points d'entrée contrôlés du SE.

### La commutation de contexte (passage utilisateur → superviseur)

Exemple : `fd = open("fichier", ...)` dans un programme.

1. **Sauvegarde du contexte utilisateur** : CO et registre d'état (PSW) sur la **pile noyau**.
2. **Chargement d'un contexte noyau** : CO ← adresse de la fonction du noyau (ici `sys_open`), PSW ← mode superviseur.
3. À la fin de la fonction système, **restauration du contexte utilisateur** (CO et PSW sauvegardés) : retour en mode utilisateur et reprise **juste après l'appel**.

> [!ATTENTION] Commutation de contexte ≠ changement de processus
> Lors d'un appel système, c'est **le même processus** qui continue, simplement en mode superviseur, pour exécuter du code du noyau à sa place. On ne change de processus que si l'appel est **bloquant** (par exemple un `read()` qui attend le SSD) et que l'**ordonnanceur** élit alors un autre processus.

### Les trois causes de passage en mode superviseur

| | **Appel système** | **Exception** (trappe) | **Interruption matérielle** (IRQ) |
|---|---|---|---|
| Origine | le **programme**, volontairement (`read()`, `open()`) | le **processeur**, qui rencontre une opération illicite pendant l'instruction en cours | un **périphérique** ou contrôleur (fin de DMA, touche clavier) |
| Quand ? | prévu : demande **explicite** | lié à l'instruction fautive, involontaire | **asynchrone** : n'importe quand, sans lien avec l'instruction en cours |
| Suite | la routine système s'exécute puis on revient au programme | le gestionnaire envoie un **signal** au processus fautif, qui est en général **arrêté** | le programme est stoppé, la routine d'interruption s'exécute, puis on reprend ce programme (ou un autre, si l'ordonnanceur le décide) |
| Exemples | `read()`, `chdir()` | division par 0, instruction interdite, accès mémoire interdit | fin de transfert DMA, frappe clavier |

Les trois gestionnaires s'exécutent en **mode superviseur**.

### Les vecteurs sous Linux

Sous Linux (sur PC), chaque interruption, matérielle ou logicielle, est identifiée par un entier de **8 bits** : le **vecteur**, de **0 à 255**.

| Vecteurs | Usage |
|---|---|
| 0 à 31 | **exceptions** du processeur (et l'interruption non masquable) |
| 32 à 47 | **interruptions masquables** des périphériques (IRQ) |
| 48 à 255 | autres usages, notamment les trappes logicielles |
| **128 = 0x80** | les **appels système** |

La table des vecteurs (`idt_table`, 256 entrées) est placée en mémoire centrale au démarrage ; chaque entrée contient l'adresse du gestionnaire correspondant.

> [!ATTENTION] Deux imprécisions de la diapo
> - La diapo écrit « 0 < INT < 31 », « 32 < INT < 47 »… : les bornes sont **incluses** (0 à 31, 32 à 47, 48 à 255).
> - `idt_table` est la **table des vecteurs d'interruptions**, pas « la table des appels système ». L'entrée 0x80 mène au gestionnaire des appels système, qui choisit ensuite la bonne fonction du noyau d'après le **numéro de l'appel**.

> [!EXEMPLE] Une exception : la division par zéro
> `i = i / j;` avec j = 0 → **trappe 0** → passage en mode superviseur, sauvegarde des registres, `do_divide_error()` envoie un **signal** (SIGFPE) au processus fautif, restitution des registres. Par défaut, le signal **arrête** le processus. Autres trappes citées par le cours : débordement (4), instruction interdite (6), accès mémoire interdit (le cours indique 10 ; sur les processeurs x86 actuels, une violation mémoire déclenche en fait l'exception 13 ou 14). Retiens surtout : **une trappe = un numéro + un gestionnaire**.

## 11. Méthode pour les calculs

> [!RETENIR] Les formules utiles
> - **Capacités** (convention du cours) : on monte d'une unité en **divisant par 1024**, on descend en **multipliant par 1024**. 8 Go = 8 × 1024 = **8192 Mo**.
> - **Fréquence** : nombre de tops par seconde, en puissances de 10. 2 GHz = \( 2 \times 10^9 \) tops/s.
> - **Durée d'un cycle** : \( T = 1/f \). À 2 GHz : 0,5 ns.
> - **Nombre de cycles pendant une durée** : \( N = f \times t \). En 1 ms à 2 GHz : \( 2 \times 10^6 \) cycles.
> - **Zone mémoire** de l'indice a à l'indice b **inclus** : **b − a + 1** blocs.
> - **Taux d'occupation du CPU** = temps où le CPU travaille (programmes **et** routines du SE) ÷ durée observée.
> - **Débit** = quantité ÷ temps ; **temps de transfert** = quantité ÷ débit.
> - **Bus d'adresses** de n bits : \( 2^n \) adresses.

> [!ATTENTION] Les pièges classiques
> - **Oublier le +1** sur un intervalle inclus : de 1024 à 3071, il y a 2048 blocs, pas 2047.
> - **Bits et octets** : les débits réseau et USB sont en **bits** par seconde (b minuscule : Mbit/s, Mb/s), les tailles en **octets**. 480 Mbit/s = 480 / 8 = **60 Mo/s** (en Mo de \( 10^6 \) octets).
> - **Mélanger les conventions** : 1024 pour les capacités mémoire, 1000 pour les fréquences et les débits.
> - **Oublier la routine d'interruption** dans le taux d'occupation du CPU quand l'énoncé dit « routine comprise ».
> - **Hexadécimal** : 0x10 = 16, 0x400 = 1024, 0x10000 = 65 536 = 64 Ko. La dernière adresse d'une zone = adresse de début + taille − 1.

> [!EXEMPLE] Deux calculs de l'étude de cas
> - Zone de A : de 1024 à 3071 Mo → 3071 − 1024 + 1 = **2048 Mo** = 2 Go.
> - DMA : 64 Ko lus à partir de 0x00400000 → nb = 64 × 1024 = **65 536 octets** = 0x10000 ; dernier octet écrit en 0x00400000 + 0x10000 − 1 = **0x0040FFFF**.

## 12. L'essentiel

> [!RETENIR]
> - **Trois couches** : logiciels utilisateurs (3), système d'exploitation (2), matériel (1). Le SE est l'interface entre les deux autres.
> - **Calculer / stocker / communiquer** → processeur / mémoires / périphériques, reliés par les **bus** (données, adresses, commande).
> - **Processeur** : unité de commande + UAL + registres. **CO** = adresse de la prochaine instruction, **RI** = instruction en cours, **PSW** = état et mode. Cycle **chercher – décoder – exécuter**, puis test des interruptions.
> - **Horloge** : fréquence en Hz (puissances de 10) ; tops ≠ instructions.
> - **Mémoires** : RAM **volatile** (mémoire de travail) ; mémoire de masse **non volatile** (disque, SSD). Hiérarchie : registres, cache, RAM, SSD, disque. **1 Ko = 1024 octets** dans ce cours.
> - **Von Neumann** : programme et données dans la **même mémoire**, exécution séquentielle guidée par le CO.
> - **SE** : machine virtuelle + gestion et partage des ressources (optimiser, équité, **protection**). Quatre fonctions : **processeur, mémoire, E/S, fichiers**.
> - **E/S** : scrutation (le CPU attend activement) → **interruption** (l'UE prévient) → **DMA** (nb, @m, @p, sens ; une IT à la fin).
> - **Multiprogrammation** : le CPU exécute B pendant que le DMA travaille pour A → vrai parallélisme, meilleur taux d'occupation.
> - **Interruption** : entre deux instructions, sauvegarde CO (et PSW), CO ← adresse lue dans la **table des vecteurs**, routine en mode superviseur, **RTI** restaure CO.
> - **Mode superviseur** atteint par : **appel système** (volontaire), **exception** (opération illicite), **interruption matérielle** (périphérique). Linux : vecteurs 0–255, appels système en **0x80**.
