Ce chapitre rassemble ce qu'on sait de l'épreuve, une méthode, et les deux **exercices notés** distribués par le prof (sh(x) sur 5 points, Bâtiments sur 7 points), avec une copie modèle et un barème probable.

## 1. Ce qu'on sait de l'épreuve

- **Date** : vendredi **15 janvier 2027**, le matin (planning prévisionnel, susceptible de changer).
- **Exercices notés connus** : programmation itérative / structurée / récursive avec **sh(x)** (5 points) et POO **Bâtiments** (7 points). Le reste du barème n'est pas connu : prévoir des questions de cours (définitions des paradigmes) et une question de **concurrence**.
- Le code est en **C#**. Si l'épreuve se fait sur papier (le plus probable), la syntaxe doit être juste sans l'aide de l'IDE : entraîne-toi à écrire sans compilateur.

> [!PROF]
> « **Déclarer** » ou « **définir** » une classe = écrire la classe avec ses attributs et les **signatures** des méthodes, sans le code à l'intérieur. « **Implémenter** » = écrire le code des méthodes. Ne pas faire l'un quand on demande l'autre. Choisir des types logiques (`int` pour un âge, `double` pour une surface, `DateTime` pour une date). Un exercice type a été corrigé en classe avec des classes abstraites `Vehicule`/`Voiture`/`Moto` : liste de véhicules, puis comptage des portes par introspection.

## 2. Méthode

1. **Lire tout le sujet** et repérer les mots imposés : prototype (`double sh(double _x, int _n)`), noms de classes et d'attributs du schéma UML. Les reprendre **à l'identique**.
2. **Écrire une hypothèse** quand l'énoncé est ambigu (« `_n` = rang du dernier terme »).
3. **Commenter** brièvement : cas d'arrêt, rôle d'une étiquette, pourquoi `double`.
4. **Vérifier à la main** sur un petit cas (\( n = 1 \), une liste de 2 objets).
5. Relire les pièges : `;` après un `if`, `return` manquant, `override` oublié, `ReleaseMutex()` oublié.

## 3. Sujet type 1 : sh(x) (5 points)

$$ \mathrm{sh}(x) = \sum_{n=0}^{\infty} \frac{x^{2n+1}}{(2n+1)!} = x + \frac{x^3}{3!} + \frac{x^5}{5!} + \frac{x^7}{7!} + \cdots $$

1) Sans boucle (affectations, tests, sauts, étiquettes). 2) Avec une boucle. 3) Récursif. Même prototype `double sh(double _x, int _n);`.

| Question | Barème probable | Ce qui est attendu |
|---|---|---|
| 1. `goto` | 2 pts | aucune boucle, étiquettes + `if` + `goto`, somme juste |
| 2. boucle | 1 pt | `for`/`while` correct, mêmes résultats |
| 3. récursif | 2 pts | cas d'arrêt explicite + appel sur `_n - 1` |

*Barème estimé à partir des 5 points annoncés, pas communiqué par le prof.*

### Copie modèle

```csharp
// Hypothèse : _n est le rang du dernier terme, on somme les termes k = 0 .. _n.
// Terme de rang k : t(k) = x^(2k+1) / (2k+1)!  et  t(k) = t(k-1) * x² / ((2k)(2k+1))

// ---- 1) Itératif sans boucle
double sh(double _x, int _n)
{
    double terme = _x;          // t(0) = x
    double somme = 0.0;
    int k = 0;
Debut:
    if (k > _n) goto Fin;       // condition de sortie
    somme = somme + terme;
    k = k + 1;
    terme = terme * _x * _x / ((2 * k) * (2 * k + 1));   // terme suivant
    goto Debut;
Fin:
    return somme;
}

// ---- 2) Avec une boucle
double sh(double _x, int _n)
{
    double terme = _x, somme = 0.0;
    for (int k = 0; k <= _n; k++)
    {
        somme += terme;
        terme *= _x * _x / ((2 * k + 2) * (2 * k + 3));
    }
    return somme;
}

// ---- 3) Récursif : sh(x, n) = sh(x, n-1) + x^(2n+1) / (2n+1)!
double sh(double _x, int _n)
{
    if (_n == 0) return _x;                     // cas d'arrêt : seul le terme x
    return sh(_x, _n - 1) + Math.Pow(_x, 2 * _n + 1) / Fact(2 * _n + 1);
}
double Fact(int p)                              // en double : un int déborde dès 13!
{
    if (p <= 1) return 1.0;
    return p * Fact(p - 1);
}
```

**Vérification** (exécutée) : `sh(1, 0)` = 1 ; `sh(1, 1)` = 1 + 1/6 ≈ 1,166667 ; `sh(1, 3)` ≈ 1,175198 (vraie valeur 1,175201). Avec \( n = 15 \), les trois versions égalent `Math.Sinh` à \( 10^{-10} \) près pour toutes les valeurs testées (\( x \) de −3 à 5).

> [!ATTENTION]
> - En question 1, **aucune boucle**, même cachée : si tu calcules puissance et factorielle séparément, fais-le aussi avec des `goto` (pas d'appel à une fonction contenant un `for`).
> - Factorielle en `int` : fausse dès 13!, donc dès le terme de rang 6. Utiliser `double`.
> - `(2 * k + 2) * (2 * k + 3)` est un `int`, mais `terme * _x * _x` est un `double` : la division est bien réelle. En revanche `1 / ((2*k+2)*(2*k+3))` vaudrait **0** (division entière).
> - `x ^ 2` ne calcule pas un carré en C#.
> - Si tu comprends `_n` comme « nombre de termes », c'est acceptable à condition de l'écrire : la boucle devient `k < _n` ; en récursif, le cas d'arrêt devient `_n == 1` et le terme ajouté \( x^{2n-1}/(2n-1)! \).

## 4. Sujet type 2 : Bâtiments (7 points)

```mermaid
classDiagram
  Batiment <|-- Hopital
  Batiment <|-- HLM
  Hopital <|-- H_Universitaire
  Hopital <|-- H_Univ_Specialise
  Hopital <|-- H_Specialise
  class Batiment {
    <<abstract>>
    +String Nom
    +getSurface() double
  }
  class Hopital {
    <<abstract>>
  }
  class HLM {
    <<abstract>>
  }
  class H_Universitaire {
    +int NbServices
    +getSurface() double
  }
  class H_Univ_Specialise {
    +int NbServices
    +int NbSpecialites
    +getSurface() double
  }
  class H_Specialise {
    +int NbSpecialites
    +getSurface() double
  }
```

> [!ATTENTION]
> L'énoncé dit « les classes en gris (Véhicule/Voiture/Moto) sont abstraites » : c'est un copier-coller de l'exercice Véhicules. Sur ce schéma, les classes grises sont **Batiment, Hopital et HLM**.

| Question | Barème probable |
|---|---|
| 1. Déclarer les classes (abstract, héritage, attributs, signatures) | 1,5 pt |
| 2. `Main` + liste de 6 hôpitaux | 1 pt |
| 3. `getSurface()` (230 m² par service, 190 m² par spécialité) | 1 pt |
| 4. Surface totale (polymorphisme) | 1 pt |
| 5. Surface des bâtiments à spécialités par introspection | 1,5 pt |
| 6. Modèle avec héritage multiple | 1 pt |

*Barème estimé, pas communiqué par le prof.*

### Questions 1 et 3 : déclaration puis implémentation

```csharp
abstract class Batiment
{
    public string Nom { get; set; }
    public Batiment(string nom) { Nom = nom; }
    public abstract double getSurface();          // abstraite : pas de corps
}

abstract class Hopital : Batiment
{
    public const double SURFACE_SERVICE = 230.0;     // m² par service
    public const double SURFACE_SPECIALITE = 190.0;  // m² par spécialité
    public Hopital(string nom) : base(nom) { }
}

abstract class HLM : Batiment
{
    public HLM(string nom) : base(nom) { }
}

class H_Universitaire : Hopital
{
    public int NbServices { get; set; }
    public H_Universitaire(string nom, int nbServices) : base(nom) { NbServices = nbServices; }
    public override double getSurface() { return NbServices * SURFACE_SERVICE; }
}

class H_Univ_Specialise : Hopital
{
    public int NbServices { get; set; }
    public int NbSpecialites { get; set; }
    public H_Univ_Specialise(string nom, int nbServices, int nbSpecialites) : base(nom)
    {
        NbServices = nbServices;
        NbSpecialites = nbSpecialites;
    }
    public override double getSurface()
    {
        return NbServices * SURFACE_SERVICE + NbSpecialites * SURFACE_SPECIALITE;
    }
}

class H_Specialise : Hopital
{
    public int NbSpecialites { get; set; }
    public H_Specialise(string nom, int nbSpecialites) : base(nom) { NbSpecialites = nbSpecialites; }
    public override double getSurface() { return NbSpecialites * SURFACE_SPECIALITE; }
}
```

Pour la question 1 seule (« sans implémenter »), les méthodes concrètes s'écrivent avec un corps minimal, par exemple `public override double getSurface() { return 0.0; }`, puis on les complète en question 3.

### Questions 2, 4 et 5

```csharp
static double SurfaceTotale(List<Batiment> lst)          // Q4 : polymorphisme
{
    double total = 0.0;
    foreach (Batiment b in lst)
        total += b.getSurface();                         // chaque objet appelle SA version
    return total;
}

static double SurfaceSpecialites(List<Batiment> lst)     // Q5 : introspection
{
    double total = 0.0;
    foreach (Batiment b in lst)
    {
        string nomClasse = b.GetType().Name;
        if (nomClasse == "H_Specialise" || nomClasse == "H_Univ_Specialise")
            total += b.getSurface();
    }
    return total;
}

static void Main()                                       // Q2
{
    List<Batiment> lstBatiments = new List<Batiment>();
    lstBatiments.Add(new H_Universitaire("CHU Nord", 12));
    lstBatiments.Add(new H_Universitaire("CHU Sud", 8));
    lstBatiments.Add(new H_Univ_Specialise("CHU Cardio", 6, 4));
    lstBatiments.Add(new H_Univ_Specialise("CHU Neuro", 10, 3));
    lstBatiments.Add(new H_Specialise("Clinique Ophtalmo", 5));
    lstBatiments.Add(new H_Specialise("Institut Cancer", 7));

    Console.WriteLine("Surface totale : " + SurfaceTotale(lstBatiments));             // 11890
    Console.WriteLine("Surface à spécialités : " + SurfaceSpecialites(lstBatiments)); // 7290
}
```

Résultats vérifiés : 2760 + 1840 + 2140 + 2870 + 950 + 1330 = **11 890 m²** ; bâtiments à spécialités : 2140 + 2870 + 950 + 1330 = **7 290 m²**.

> [!ASTUCE]
> Q5 se lit de deux façons : surface **totale** des bâtiments qui ont des spécialités (7 290 m²) ou seulement la **part** des spécialités, \( 190 \times \) NbSpecialites (19 × 190 = 3 610 m²). Annonce ton interprétation. Variante d'introspection sans écrire les noms de classes : `b.GetType().GetProperty("NbSpecialites") != null`.

### Question 6 : avec l'héritage multiple

`H_Univ_Specialise` cumule les caractéristiques des deux autres. Avec l'héritage multiple, il hériterait de `H_Universitaire` **et** de `H_Specialise` : plus besoin de redéclarer `NbServices` et `NbSpecialites`, et `getSurface()` additionnerait les deux surfaces.

```mermaid
classDiagram
  Batiment <|-- Hopital
  Hopital <|-- H_Universitaire
  Hopital <|-- H_Specialise
  H_Universitaire <|-- H_Univ_Specialise
  H_Specialise <|-- H_Univ_Specialise
```

On obtient un **losange** : `H_Univ_Specialise` hérite deux fois de `Hopital` et de `Nom`, et les deux mères définissent `getSurface()`. C'est le problème qui explique l'absence d'héritage multiple en C# : on y répond avec des **interfaces** (`IUniversitaire`, `ISpecialise`) que `H_Univ_Specialise` implémente toutes les deux, la question 5 devenant `if (b is ISpecialise)`.

## 5. Question type : protéger un accès concurrent

« Plusieurs threads appellent `AddMyTask` : protégez l'accès à la liste. »

```csharp
private List<MyTask> lst = new List<MyTask>();
private Mutex mut = new Mutex();

public bool AddMyTask(MyTask _task)
{
    bool bRes = false;
    if (mut.WaitOne())            // 1. prendre la ressource
    {
        lst.Add(_task);           // 2. section critique
        bRes = true;
        mut.ReleaseMutex();       // 3. TOUJOURS libérer
    }
    return bRes;
}
// Équivalent avec lock : lock (_lock) { lst.Add(_task); }
```

## 6. Pièges fréquents

| Piège | Bonne pratique |
|---|---|
| `res = 0` avant un produit | `res = 1` |
| Factorielle en `int` | `double` (ou `long` jusqu'à 20!) |
| `x ^ 2` | `x * x` ou `Math.Pow(x, 2)` |
| `if (cond);` | jamais de `;` après le `if` |
| Récursion sans cas d'arrêt | écrire le cas d'arrêt **en premier** |
| Oublier `override` | sinon la méthode masque celle de la mère |
| Instancier une classe abstraite | interdit : `new Batiment()` ne compile pas |
| Constructeur par défaut disparu | le réécrire si on en a besoin |
| `GetType().Name == "Collaborateur"` | exclut les filles ; `is` les inclut |
| `WaitOne()` sans `ReleaseMutex()` | tous les autres threads bloqués |
| Confondre surcharge et redéfinition | surcharge = paramètres différents ; redéfinition = même signature dans la fille |
| Notation de Lisp | préfixée (polonaise), pas « inversée » |

> [!RETENIR]
> - Examen le **vendredi 15 janvier 2027 au matin** ; sujets connus : **sh(x)** (5 pts) et **Bâtiments** (7 pts).
> - **Déclarer** = signatures ; **implémenter** = code des méthodes.
> - sh(x) : `goto` / boucle / récursif avec le **même prototype** ; astuce du terme suivant ; factorielle en `double`.
> - Bâtiments : `abstract`, `: base(nom)`, `override getSurface()`, `List<Batiment>`, `GetType().Name`, losange pour l'héritage multiple.
> - Concurrence : `WaitOne()` → section critique → `ReleaseMutex()`.
