Premier volet de la POO (sessions 3 et 4) : ce qu'est un objet, comment on écrit une classe en C# et comment on protège ses données. Le fil rouge est la classe **`Matrice`**, obtenue en transformant la structure du TP Math2d.

## 1. Du module à l'objet

La POO est issue de l'impératif, du structuré et du procédural.

- **Simula** puis **Smalltalk 72 et 80** posent les concepts de base : objet, messages, encapsulation, polymorphisme, héritage, redéfinition.
- À partir de **1980** : effervescence des langages objets (Objective C, **C++** « C with classes », Eiffel, Common Lisp Object System).
- Années **1990** : âge d'or, la POO s'étend partout (Java, C#, Python, PHP…).

> [!DEFINITION] Objet
> Un objet représente un **concept, une idée ou une entité du monde physique** (une voiture, une personne, une page de livre). On lui donne des **attributs** qui le caractérisent et des **méthodes** pour agir dessus.

> [!PROF]
> Dans le TP Math2d, on avait une structure `Cercle` et des fonctions `Surface(Cercle)`, `Perimetre(Cercle)`. L'étape suivante est naturelle : mettre ces fonctions **dans** le type. On n'appelle plus `Surface(c)`, on demande au cercle `c.Surface()` : appeler une méthode d'un objet, c'est **lui envoyer un message**.

## 2. Classe et instance

> [!DEFINITION] Classe et instance
> La **classe** est le **type** (le moule) : elle décrit les attributs et les méthodes. Une **instance** (un objet) est une variable de ce type, créée avec `new`.

| Classe `Etudiant` | Instance 1 | Instance 2 |
|---|---|---|
| `Nom : string` | Dupont | Bon |
| `Prenom : string` | Laurent | Jean |
| `DateNaissance : Date` | 13/04/2002 | 05/01/1980 |
| `Display()`, `Age()` | mêmes méthodes | mêmes méthodes |

> [!PROF]
> La classe est le moule, l'instance est une **zone mémoire**. Une variable objet contient en fait une **adresse** vers cette zone. Tant qu'on n'a pas fait `new`, aucune zone n'est créée : la variable vaut `null`.

```csharp
Rectangle r = new Rectangle(3, 4);  // new : réserve la zone et appelle le constructeur
Rectangle r2 = r;                   // copie de l'ADRESSE : r et r2 désignent le même objet
Rectangle r3 = null;                // aucune zone mémoire
```

## 3. Encapsulation et visibilité

> [!DEFINITION] Encapsulation
> Un objet possède **ses propres attributs et ses propres méthodes** : il encapsule ses données et son comportement et devient une **« boîte noire »** pour les autres objets.

| Mot-clé | Qui y accède | Protection |
|---|---|---|
| `public` | Tout le monde | La plus faible |
| `protected` | La classe et ses **classes filles** (lié à l'héritage) | Intermédiaire |
| `private` | Uniquement les méthodes de la classe elle-même | La plus forte |

En C#, un membre sans modificateur est `private`.

> [!ASTUCE]
> En UML : `+` public (ouvert à tous), `-` private (fermé), `#` protected (réservé à la « famille » : la classe et ses filles). Du plus ouvert au plus fermé : **+ # -**.

## 4. Les attributs

Syntaxe : `[visibilité] type nom [= valeur par défaut];`

| Sorte | Mot-clé | Principe |
|---|---|---|
| Variable d'**instance** | aucun | Chaque objet a **sa propre** copie |
| Variable de **classe** | `static` | **Une seule** valeur partagée par toutes les instances |
| **Constante** | `const` (C#), `final` (Java) | Valeur non modifiable pendant l'exécution |

```csharp
class Compteur
{
    public static int Total = 0;   // partagé par toutes les instances
    public int Valeur = 0;         // propre à chaque instance
    public Compteur() { Total++; Valeur++; }
}
// Après 3 new Compteur() : Compteur.Total vaut 3, mais chaque objet a Valeur = 1
```

> [!PROF]
> Une variable `static` = **une seule zone mémoire commune** : si une instance la modifie, toutes voient la nouvelle valeur. Une méthode `static` s'appelle sans créer d'instance (`Classe.Methode()`) et ne peut utiliser que des membres `static`.

> [!ATTENTION]
> L'exemple du support `final double pi = 3.14;` est du **Java**. En C#, on écrit `const double PI = 3.14;` (ou `readonly` pour une valeur fixée dans le constructeur).

## 5. Les méthodes

Syntaxe : `[visibilité] typeRetour nom(arguments) { … }`. Une méthode qui ne renvoie rien est de type **`void`** ; toutes les autres doivent contenir un **`return`** sur chaque chemin (sinon erreur de compilation). On peut appeler une méthode sans utiliser sa valeur de retour.

> [!PROF]
> Choisir des types de retour logiques : `Age()` renvoie un `int`, jamais une `string` ; `toString()` renvoie une `string` ; une date se stocke dans un `DateTime`.

## 6. Constructeurs et destructeur

> [!DEFINITION] Constructeur
> Méthode appelée **à l'instanciation** (`new`). Elle porte **le nom de la classe** et **n'a pas de type de retour**. On peut en écrire plusieurs avec des paramètres différents (**surcharge**).

```csharp
public MaClasse() { }                              // constructeur simple
public MaClasse() { nombre = 5; }                  // initialisation fixe (par défaut)
public MaClasse(int valeur) { nombre = valeur; }   // avec paramètres
public MaClasse(int v, string s) : this(v) { … }   // réutilise un autre constructeur
```

> [!ATTENTION]
> Dès qu'on écrit un constructeur **avec paramètres**, le constructeur **par défaut** (sans paramètre) **disparaît** : `new Rectangle()` provoque alors une erreur de compilation. Si on en a besoin, il faut le réécrire.

> [!DEFINITION] Destructeur
> Méthode appelée **automatiquement** à la destruction de l'objet. En C# : `~MaClasse() { }` ; en Java : `finalize()`. En C#, c'est le **ramasse-miettes** (garbage collector) qui décide du moment : on ne sait pas exactement quand il s'exécute. Les destructeurs des classes mères sont appelés automatiquement jusqu'à `Object`.

> [!PROF]
> Un destructeur sert à **libérer ce que l'objet a réservé** : un serveur TCP qui libère son port, un objet qui supprime ses fichiers temporaires, un `Mutex` à fermer. S'il n'y a rien à libérer, inutile de l'écrire à l'examen.

## 7. Accesseurs et propriétés

Les attributs `private` ne sont lus ou modifiés que par des méthodes `public` de la classe : les **accesseurs**, `get…` en lecture, `set…` en écriture. C# simplifie avec les **propriétés**. Trois écritures équivalentes :

```csharp
// 1. Accesseurs « à la Java »
private int n = 0;
public int getN() { return n; }
public void setN(int val) { n = val; }

// 2. Propriété complète (value = la valeur affectée)
private int n = 0;
public int N { get { return n; } set { n = value; } }

// 3. Propriété automatique
public int N { get; set; } = 0;
```

```csharp
public int m { get; } = 0;                  // lecture seule : affectable seulement dans le constructeur
public double Solde { get; private set; }   // lecture publique, écriture interne
```

> [!ATTENTION]
> La troisième forme du support (`public get { return n; }` sans nom de propriété) n'est pas du C# valide : la propriété doit être déclarée avec un type et un nom, `public int N { get {…} set {…} }`.

> [!PROF]
> Pourquoi un accesseur plutôt qu'un attribut `public` ? Parce que le `set` peut faire **plus qu'une affectation** : vérifier la valeur, ou, pour un serveur, relancer l'écoute quand on change le port.

## 8. Surcharge : méthodes, opérateurs, indexeur

> [!DEFINITION] Surcharge (overload)
> Plusieurs méthodes de **même nom** dans la même classe, avec des **paramètres différents** (nombre ou types). Le compilateur choisit selon les arguments.

Le TP `Matrice` utilise trois formes de surcharge :

```csharp
internal class Matrice
{
    public int m { get; } = 0;          // lignes (lecture seule)
    public int n { get; } = 0;          // colonnes (lecture seule)
    private double[,] data;             // données encapsulées

    public Matrice(int _m, int _n, bool _bInit = true) { … }
    public Matrice(double[,] _data)                        // surcharge du constructeur
    {
        m = _data.GetUpperBound(0) + 1;                    // dernier indice + 1 = nb de lignes
        n = _data.GetUpperBound(1) + 1;
        data = new double[m, n];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                data[i, j] = _data[i, j];
    }

    public bool setData(int _m, int _n, double _val)       // indices utilisateur de 1 à m
    {
        if ((_m > 0) && (_m <= m) && (_n > 0) && (_n <= n)) {
            data[_m - 1, _n - 1] = _val;                   // -1 : les tableaux C# commencent à 0
            return true;
        }
        return false;
    }

    public double this[int _m, int _n]                     // indexeur : m1[1, 3] = 5.0;
    {
        get { return ((_m > 0) && (_m <= m) && (_n > 0) && (_n <= n)) ? data[_m - 1, _n - 1] : 0.0; }
        set { if ((_m > 0) && (_m <= m) && (_n > 0) && (_n <= n)) data[_m - 1, _n - 1] = value; }
    }

    public static Matrice operator *(Matrice _m1, Matrice _m2)   // surcharge d'opérateur
    {
        if (_m1.n != _m2.m)
            throw new IndexOutOfRangeException("Error dimension for Matrice *");
        Matrice mRes = new Matrice(_m1.m, _m2.n, false);
        for (int i = 0; i < _m1.m; i++)
            for (int j = 0; j < _m2.n; j++) {
                mRes.data[i, j] = 0.0;
                for (int k = 0; k < _m1.n; k++)
                    mRes.data[i, j] += _m1.data[i, k] * _m2.data[k, j];
            }
        return mRes;
    }
}
```

Avec m1 = {{1, 2, 3}, {4, 5, 6}} et m2 = {{7, 8}, {9, -1}, {-2, -3}}, `m1 * m2` affiche (vérifié) `m1*m2={{19, -3},{61, 9}}`.

> [!ATTENTION]
> Erreurs du support à ne pas recopier : la première version de `operator *` écrit `if (_m1.n == _m2.m); {` : le `;` termine le `if`, le bloc s'exécute **toujours** (le compilateur avertit « Possible mistaken empty statement »). Dans `setData(double[,])`, le test `_data.GetLowerBound(1) == n-1` doit être `GetUpperBound(1)` (la borne basse vaut toujours 0).

| Étape du TP | Notion illustrée |
|---|---|
| `m`, `n` en `{ get; }` | propriété en lecture seule |
| `data` privé + `setData` qui vérifie les bornes | encapsulation |
| `Matrice(int, int, bool _bInit = true)` | constructeur, paramètre par défaut |
| `~Matrice() { data = null; }` | destructeur (aide le ramasse-miettes) |
| `toString("m1")` | méthode d'affichage |
| `operator *`, `this[,]` | surcharge d'opérateur, indexeur |
| `Matrice(double[,])`, `setData(double[,])` | surcharge de constructeur et de méthode |
| `throw new IndexOutOfRangeException` | exceptions (chapitre suivant) |

## 9. Représenter une classe en UML

Une boîte en trois parties : **nom**, **attributs**, **méthodes**, avec les symboles de visibilité. Le formalisme UML donne un outil de conception commun et permet parfois de générer le code.

```mermaid
classDiagram
  class Matrice {
    +int m
    +int n
    -double[,] data
    +Matrice(int _m, int _n, bool _bInit)
    +Matrice(double[,] _data)
    +setData(int _m, int _n, double _val) bool
    +toString(string _strPrefix) string
  }
```

> [!RETENIR]
> - **Classe** = type (moule) ; **instance** = objet créé par `new`, la variable contient son **adresse**.
> - **Encapsulation** : `private` (classe seule) > `protected` (classe + filles) > `public` (tous).
> - `static` = **une seule** valeur partagée ; `const` = constante.
> - **Constructeur** : nom de la classe, pas de type de retour ; le constructeur par défaut disparaît dès qu'on en écrit un avec paramètres.
> - **Destructeur** `~Classe()` : libérer des ressources ; appelé par le ramasse-miettes.
> - **Propriétés** `{ get; set; }` : accès contrôlé aux attributs privés.
> - **Surcharge** = même nom, paramètres différents (méthodes, constructeurs, opérateurs, indexeur).
