Session 5 : plusieurs fils d'exécution travaillent en même temps et partagent des données. Le cours se concentre sur deux outils C# (`lock` et `Mutex`) et sur un modèle classique, le **pool de tâches**.

## 1. Principe

> [!DEFINITION] Programmation concurrente
> Style de programmation avec **plusieurs piles d'exécution** (threads, processus ou tâches), chacune matérialisée en machine par une pile d'exécution et un ensemble de données privées. Elle est née avec le **multi-tâche** et les applications **multi-thread**, pour résoudre deux problèmes : **l'accès concurrent aux données** et **l'accès concurrent aux ressources**.

La concurrence est indispensable pour interagir avec le **monde réel** (qui est concurrent) ou tirer parti de **plusieurs processeurs** (multi-cœurs, grappes).

> [!PROF]
> Exemple du cours : un robot sur une ligne de production piloté par deux systèmes. Ils ne doivent **jamais** le commander en même temps : on gère l'accès à la ressource par **exclusion mutuelle**, chacun son tour.

## 2. Processus et threads

| | Processus | Thread |
|---|---|---|
| C'est quoi | Un programme en cours d'exécution dans l'OS | Un fil d'exécution **à l'intérieur** d'un processus |
| Mémoire | **Strictement isolés** les uns des autres | **Partagent** la mémoire du processus |
| Coût de création | Élevé | Faible |
| Communication | Par l'OS (fichiers, réseau, mutex nommé…) | Directe, via les variables partagées |

> [!PROF]
> Le programme principal est lui aussi un thread. Sur un seul cœur, l'OS découpe le temps processeur en tranches attribuées à tour de rôle : on a l'impression que tout tourne en même temps. L'OS change de thread **quand il veut** : ce n'est pas du temps réel, et deux exécutions ne donnent pas le même entrelacement.

```csharp
using System.Threading;

Thread t = new Thread(new ThreadStart(MyWork));  // MyWork : méthode void sans paramètre
t.Name = "Thread1";                              // nom lisible dans Thread.CurrentThread.Name
t.Start();                                       // démarre en parallèle du Main
t.Join();                                        // le Main attend la fin de t
Thread.Sleep(1000);                              // pause du thread courant (en ms)
```

## 3. Concurrent ou parallèle ?

> [!DEFINITION] Distinction du cours
> La programmation **parallèle** s'intéresse à l'exécution de **processus différents** qui doivent être **synchronisés** ; la programmation **concurrente** s'intéresse au **partage des données et des ressources au sein d'un même processus**.

On rencontre aussi une autre façon de le dire : *concurrent* = plusieurs tâches en cours en même temps, éventuellement entrelacées sur un seul cœur ; *parallèle* = exécution réellement simultanée sur plusieurs cœurs. Les deux visions se rejoignent : dès qu'on partage quelque chose, il faut synchroniser. À l'examen, donne la définition du cours.

## 4. Le problème : section critique et condition de course

> [!DEFINITION] Section critique
> Portion de code qui accède à une ressource partagée et qui **ne doit être exécutée que par un seul thread à la fois**. On la protège par **exclusion mutuelle**.

> [!DEFINITION] Condition de course (race condition)
> Résultat qui dépend de l'ordre, imprévisible, dans lequel les threads s'entrelacent. Exemple : `compteur++` se fait en trois étapes (lire, ajouter 1, écrire) ; deux threads peuvent lire la même valeur et une incrémentation est perdue.

```csharp
static int compteur = 0;
static void Incremente() { for (int i = 0; i < 1000000; i++) compteur++; }
// Deux threads lancés puis attendus (Join) :
// sans protection : 1120567 lors d'un essai (résultat variable, presque jamais 2000000)
// avec lock       : toujours 2000000
```

Dans l'exercice `WriteX`/`WriteY` du cours, deux threads écrivent des paquets de 10 caractères : sans protection, les paquets sont **coupés en plein milieu** (`xxx---xx-----x…`).

## 5. Outil 1 : `lock`

```csharp
private Object _lock = new Object();     // objet verrou, privé, dans la classe

void DoWork(string _str)
{
    lock (_lock)                          // un seul thread à la fois dans ce bloc
    {
        for (int j = 0; j < 10; j++) Console.Write(_str);
    }                                     // l'accolade fermante libère le verrou
    Thread.Sleep(100);                    // hors section critique
}
```

Résultat : des paquets entiers de 10 caractères qui alternent, `xxxxxxxxxx----------xxxxxxxxxx…`. Le verrou est libéré **même si une exception survient** dans le bloc.

> [!PROF]
> Avec `lock`, le second thread reste bloqué à l'entrée tant que le premier n'a pas atteint l'accolade fermante.

## 6. Outil 2 : `Mutex` (MUTual EXclusion)

```csharp
Mutex mut = new Mutex();
if (mut.WaitOne(1000)) {          // attend au plus 1 s ; WaitOne() sans argument = attente infinie
    // … accès sécurisé à la ressource …
    mut.ReleaseMutex();           // libération : À NE JAMAIS OUBLIER
} else {
    // timeout : la ressource ne s'est pas libérée à temps
}
mut.Dispose();                    // quand on n'en a plus besoin (par exemple dans le destructeur)
```

> [!ATTENTION]
> Oublier `ReleaseMutex()` après un `WaitOne()` réussi bloque **tous** les autres threads (le prof l'a répété plusieurs fois). Pour être sûr de libérer même en cas d'exception, on place `ReleaseMutex()` dans un `finally`. Seul le thread qui possède le mutex peut le libérer (testé : `ApplicationException` sinon).

### Exercice des 5 threads

Cinq threads appellent `MyWork()`, qui attend le mutex (`WaitOne(2000)`), « travaille » 2 s (`Thread.Sleep(2000)`) puis libère :
- un premier thread obtient le mutex, **tous les autres attendent** ;
- à la libération, **un** des threads en attente le prend (pas forcément le suivant dans l'ordre de création : « après Thread1, c'est par exemple Thread3 ») ;
- les autres, qui attendent depuis 2 s, tombent en **timeout**.

Avec `WaitOne()` **sans argument**, tous les threads passent chacun leur tour, sans timeout.

## 7. `lock` ou `Mutex` ?

| | `lock` | `Mutex` |
|---|---|---|
| Portée | Threads d'un même processus | Plusieurs processus possibles (mutex **nommé**) |
| Nature | Mécanisme interne à .NET | Objet du **système d'exploitation** |
| Performances | Très rapide | Plus coûteux (appel système) |
| Timeout | Non directement | Oui, `WaitOne(ms)` |
| Réentrance | Oui | Oui |
| Abandon du propriétaire | Géré en interne | `AbandonedMutexException` |
| Usage type | Synchronisation interne | Synchronisation interprocessus |

> [!ASTUCE]
> Pour l'interprocessus, il faut un mutex **nommé** : `new Mutex(false, "MonAppli")`. Un `new Mutex()` sans nom reste local au processus. Réentrant = le thread qui détient déjà le verrou peut le reprendre sans se bloquer lui-même.

## 8. Autres notions à connaître

- **Sémaphore** : généralise le mutex à **N places**. `SemaphoreSlim sem = new SemaphoreSlim(2);` laisse entrer 2 threads à la fois (`sem.Wait()` / `sem.Release()`). Un mutex est un sémaphore à 1 place qui a un propriétaire.
- **Interblocage (deadlock)** : T1 détient A et attend B, pendant que T2 détient B et attend A ; plus personne n'avance. Parade classique : **toujours prendre les verrous dans le même ordre**, ou utiliser un timeout (`WaitOne(ms)`).
- **Famine** : un thread n'obtient jamais la ressource parce que d'autres passent toujours avant lui.
- **`Interlocked.Increment(ref x)`** : incrémentation atomique, sans verrou explicite.

```mermaid
flowchart LR
  T1["Thread 1"] -->|détient| A["Verrou A"]
  T1 -.->|attend| B["Verrou B"]
  T2["Thread 2"] -->|détient| B
  T2 -.->|attend| A
```

## 9. Le pool de tâches (producteur / consommateur)

Le **Main** (producteur) dépose des tâches dans une liste partagée ; **N threads** (consommateurs) les retirent et les traitent. La liste est la ressource critique : chaque accès est protégé.

```csharp
internal class MyTask {
    public double x1, x2, y1, y2;
    public int num { get; set; }
}

internal class MyPoolTask {
    private List<MyTask> lst = new List<MyTask>();
    private Mutex mut = new Mutex();

    ~MyPoolTask() { lst.Clear(); mut.Dispose(); }

    public bool AddMyTask(MyTask _task) {
        bool bRes = false;
        if (mut.WaitOne()) {           // attente de la ressource
            lst.Add(_task);            // section critique
            bRes = true;
            mut.ReleaseMutex();        // libération
        }
        return bRes;
    }

    public bool GetMyTask(ref MyTask _m) {
        bool bRes = false;
        if (mut.WaitOne(100)) {        // attente limitée à 100 ms
            if (lst.Count > 0) {
                _m = lst[0];
                lst.RemoveAt(0);
                bRes = true;
            }
            mut.ReleaseMutex();
        }
        return bRes;
    }
}

private static void MyWork() {         // boucle d'un consommateur
    MyTask m = new MyTask();
    while (true) {
        if (myPool.GetMyTask(ref m)) {
            if (m.num == -1) break;    // tâche sentinelle : on s'arrête
            Console.WriteLine("{0} Traitement de la tâche N°{1}", Thread.CurrentThread.Name, m.num);
            Thread.Sleep(1000);        // simulation du travail
        } else {
            Console.WriteLine("{0} No Job, time for tea ?", Thread.CurrentThread.Name);
            Thread.Sleep(1000);
        }
    }
}
```

Le `Main` lance N threads, attend, dépose 100 tâches, puis **une tâche sentinelle `num = -1` par thread** pour les arrêter proprement. Vérifié avec 4 threads : les 100 tâches sont traitées une fois chacune.

> [!ATTENTION]
> Dans la méthode `Count()` du support, la valeur lue sous mutex (`nRes`) n'est pas utilisée : le `return lst.Count;` relit la liste **hors** section critique. Il faut `return nRes;`.

> [!PROF]
> Une question d'examen possible : **protéger un accès concurrent**, typiquement `AddMyTask` du pool. Savoir écrire `WaitOne()` / `ReleaseMutex()` (ou `lock`) autour de l'accès à la liste.

**Application : la fractale de Mandelbrot.** Le thread principal place dans la liste toutes les portions d'image à calculer ; chaque thread en prend une, la calcule, puis passe à la suivante jusqu'à ce que la liste soit vide. On profite ainsi de tous les cœurs (8 threads dans la démo).

> [!RETENIR]
> - Concurrence = **plusieurs piles d'exécution** ; threads = mémoire **partagée**, processus = **isolés**.
> - Cours : **parallèle** = processus différents à synchroniser ; **concurrent** = partage de données/ressources dans un même processus.
> - **Section critique** : un seul thread à la fois → **exclusion mutuelle**.
> - `lock (obj) { … }` : simple, rapide, intra-processus, libéré à l'accolade.
> - `Mutex` : `WaitOne(timeout)` → travail → **`ReleaseMutex()`** → `Dispose()` ; objet système, interprocessus si nommé.
> - **Interblocage** : attente circulaire ; prendre les verrous toujours dans le même ordre.
> - **Pool de tâches** : liste protégée, N consommateurs, sentinelle `-1` pour arrêter.
