Ce chapitre suit le chemin historique refait en TP (session 2) : de l'impératif pur avec `goto` jusqu'à la fonction récursive. C'est aussi la base de l'**exercice noté sh(x) sur 5 points**.

## 1. Le paradigme impératif

> [!DEFINITION] Paradigme impératif
> Le paradigme **originel et le plus ancien**. Un programme est une suite d'opérations élémentaires exécutées directement par le processeur. On décrit **comment** faire, pas à pas, en modifiant l'**état** de la mémoire.

| Instruction de base | Rôle | Exemple C# |
|---|---|---|
| **Assignation** | Enregistrer un résultat en mémoire pour un usage ultérieur. Tout calcul complexe se termine par une assignation. | `res = res * n;` |
| **Branchement conditionnel** | Exécuter un bloc seulement si une condition est vraie ; sinon on continue après le bloc. | `if (n < 2) ...` |
| **Branchement sans condition** | Transférer l'exécution ailleurs : le saut `goto` et les appels de sous-programmes. | `goto Start;` |
| **Bouclage** | Répéter un bloc un nombre défini de fois ou jusqu'à une condition. C'est un **branchement conditionnel + un saut**. | `for`, `while` |

### Factorielle en impératif pur (TP exercice 1)

\( n! = 1 \times 2 \times \dots \times n \), par exemple \( 5! = 120 \).

```csharp
int n = 5, res = 1;          // res = 1 : élément neutre de la multiplication
Start:                        // étiquette (label)
    if (n < 2) goto End;      // branchement conditionnel : test de sortie
    res *= n--;               // assignation : res = res * n, puis n = n - 1
    goto Start;               // branchement sans condition
End:
    Console.WriteLine(res);   // 120
```

> [!ATTENTION]
> Le code de départ du support initialise `Res = 0`. Avec 0, la multiplication donne toujours 0 : il faut **`Res = 1`**, comme dans la solution.

Ce code est une boucle construite « à la main » avec un test et deux sauts : c'est ce que fait réellement le processeur. Avec beaucoup de `goto`, le flux part dans tous les sens : c'est le **code spaghetti**.

## 2. Le paradigme procédural

> [!DEFINITION] Paradigme procédural
> Découpage du code en **procédures** (routines, sous-routines, fonctions) contenant une série d'étapes. Une procédure peut être appelée à n'importe quel moment, par une autre procédure ou **par elle-même** (récursivité).

> [!ATTENTION]
> Une « fonction » procédurale (un bloc d'instructions qui peut modifier des choses) **n'est pas** une fonction au sens de la programmation fonctionnelle, qui repose sur les fonctions mathématiques sans effet de bord.

**Avantages** : réutiliser le même code sans le retaper ; suivre plus facilement le programme (plus de `GOTO`/`JUMP`, donc pas de code spaghetti) ; code plus **modulaire** et structuré.

### Portée des variables

La **portée** d'une variable est la zone du code où elle est visible : **locale** (dans une fonction), **interne à un module**, ou **globale** (tout le programme ; en C#, un champ `static` de la classe). La portée empêche une procédure d'accéder aux variables locales d'une autre : pas de collision de noms, donc des modules indépendants.

> [!PROF]
> La variable `res` déclarée dans `Factorielle()` n'est pas la même que la variable `res` du `Main()` : même nom, mais deux variables différentes, chacune vit dans sa fonction.

### Passage de paramètres : par valeur ou par référence

| | Par valeur | Par référence |
|---|---|---|
| Ce qu'on passe | Une **copie** du contenu | L'**adresse** du contenu |
| Modification dans la fonction | N'affecte pas l'original | Modifie l'original |
| Coût | Recopie (1 Go passé par valeur = 1 Go de plus) | Juste une adresse (4 octets en 32 bits, 8 en 64 bits) |
| Syntaxe C# | `void F(int a)` | `void F(ref int a)`, appel `F(ref x)` |

```csharp
static void EchangeValeur(int a, int b)   { int t = a; a = b; b = t; }
static void Echange(ref int a, ref int b) { int t = a; a = b; b = t; }

int x = 1, y = 2;
EchangeValeur(x, y);    // x=1 y=2 : la fonction a travaillé sur des copies
Echange(ref x, ref y);  // x=2 y=1 : les vraies variables sont échangées
```

> [!ASTUCE]
> `ref` = « je te prête **ma** variable » ; sans `ref` = « je te donne une **photocopie** ». Le mot-clé `ref` s'écrit **à la déclaration ET à l'appel**. Il existe aussi `out` : comme `ref`, mais la fonction est obligée d'affecter le paramètre (utile pour renvoyer plusieurs résultats).

## 3. Le paradigme structuré

> [!DEFINITION] Programmation structurée
> Sous-ensemble de la programmation impérative et procédurale, apparu **vers 1970**. Célèbre pour la **suppression de l'instruction `goto`** (ou sa limitation à des cas exceptionnels, aujourd'hui traités par les **exceptions**).

Les règles :
1. Organisation **hiérarchique** simple du code.
2. Structures de contrôle `while`, `repeat`, `for`, `if … then … else` : débogage beaucoup plus facile.
3. Modules, fonctions, procédures ne dépassant guère **60 lignes**, pour les avoir en entier sous les yeux.
4. **Limiter les variables globales** pour éviter les **effets de bord**.
5. Variables **locales** et arguments passés **explicitement** en paramètre (par valeur ou par référence).

> [!DEFINITION] Effet de bord
> Une fonction a un effet de bord quand elle modifie quelque chose **en dehors d'elle-même** : variable globale, paramètre passé par référence, fichier, écran. Les effets de bord rendent le code difficile à comprendre et à tester.

### La boucle `for` n'est qu'un `goto` déguisé

```csharp
for (res = 1; n > 1; n--)   // (1) init ; (2) condition ; (3) pas
    res *= n;               // (4) corps
```

| Partie du `for` | Équivalent en `goto` |
|---|---|
| (1) initialisation, une seule fois | affectation avant l'étiquette |
| (2) condition testée **avant** chaque tour | `if (!(condition)) goto Fin;` |
| (4) corps puis (3) pas | instructions puis `goto Debut;` |

### Factorielle structurée et procédurale (TP exercices 2 et 3)

```csharp
static int Factorielle(int n)   // type de retour, nom, paramètre
{
    int res;                    // variable locale
    for (res = 1; n > 1; n--)
        res *= n;
    return res;                 // une fonction non void renvoie toujours une valeur
}

int n = 5;
int res = Factorielle(n);       // res = 120 ; n vaut toujours 5 (passage par valeur)
```

> [!PROF]
> La fonction se déclare au même niveau que `Main` (dans la classe), avant ou après, l'ordre n'a pas d'importance en C#. On peut la ranger dans un module à part (un fichier de fonctions mathématiques) : c'est la modularité.

## 4. La récursivité et la pile d'appels

> [!DEFINITION] Fonction récursive
> Une fonction qui **s'appelle elle-même** sur un problème plus petit. Elle comporte toujours un **cas d'arrêt** (cas de base) et un **appel récursif** qui s'en rapproche.

```csharp
static long FactRec(int n)
{
    if (n <= 1) return 1;          // cas d'arrêt
    return n * FactRec(n - 1);     // appel récursif
}
```

À chaque appel, le processeur empile un **cadre** (paramètres, variables locales, adresse de retour) sur la **pile d'appels**. Les calculs se font au **dépilement** :

```text
FactRec(3)              empile n=3, attend FactRec(2)
  FactRec(2)            empile n=2, attend FactRec(1)
    FactRec(1) = 1      cas d'arrêt : on commence à dépiler
  FactRec(2) = 2 * 1 = 2
FactRec(3) = 3 * 2 = 6
```

> [!ATTENTION]
> Sans cas d'arrêt (ou avec un cas d'arrêt jamais atteint), la pile se remplit jusqu'au **débordement de pile** (`StackOverflowException`) et le programme plante.

| Style | Avantage | Inconvénient |
|---|---|---|
| `goto` | Proche de la machine | Illisible dès que le code grossit |
| Boucle | Lisible, mémoire constante | Moins naturel pour une définition récursive |
| Récursif | Colle à la définition mathématique | Chaque appel consomme de la pile |

## 5. Types et dépassement de capacité

| Type C# | Taille | Plage / précision | Plus grande factorielle exacte |
|---|---|---|---|
| `int` | 32 bits | environ ±2,1 milliards | 12! = 479 001 600 |
| `long` | 64 bits | environ ±9,2 × 10¹⁸ | 20! |
| `float` | 32 bits | environ 7 chiffres significatifs | |
| `double` | 64 bits | environ 15-16 chiffres significatifs | à préférer pour les calculs |

> [!ATTENTION]
> En C#, un dépassement d'`int` **ne provoque pas d'erreur par défaut** : la valeur « boucle ». Testé : 13! en `int` donne **1 932 053 504** au lieu de 6 227 020 800 ; 21! en `long` donne un nombre **négatif**. Le bloc `checked { … }` force une `OverflowException`. Pour sh(x), où l'on calcule \( (2n+1)! \), la factorielle doit donc être en **`double`**.

Deux autres pièges de calcul :
- **Division entière** : `7 / 2` vaut `3` et `1 / 6` vaut `0`. Il suffit qu'un opérande soit réel (`7 / 2.0`) pour obtenir 3,5.
- **`^` n'est pas la puissance** en C# mais le OU exclusif bit à bit : `3 ^ 2` vaut **1**. On écrit `x * x` ou `Math.Pow(x, 2)`.

## 6. TP Math2d : structures et passage par référence

Exercices 4 à 6 : un module `Math2d.cs` avec des **structures** (`struct Point`, `Cercle`, `Vecteur`, `Matrice`) et des fonctions qui les reçoivent **par référence**. Une `struct` regroupe plusieurs champs ; elle est copiée à chaque affectation ou passage par valeur, d'où l'intérêt de `ref` pour les grosses structures.

```csharp
struct Point  { public double X, Y; }
struct Cercle { public Point Centre; public double Rayon; }

static double Surface(ref Cercle c)  { return Math.PI * c.Rayon * c.Rayon; }
static double Distance(Point a, Point b)
{
    double dx = b.X - a.X, dy = b.Y - a.Y;
    return Math.Sqrt(dx * dx + dy * dy);       // Pythagore
}
// Produit matriciel : res[i,j] = somme sur k de a[i,k] * b[k,j]
// condition : nb colonnes de A = nb lignes de B ; résultat (lignes A) x (colonnes B)
```

> [!ATTENTION]
> Erreurs dans les solutions du support : `(p2.X - p1.X) ^ 2` ne compile pas sur des `double` (et `^` n'est pas la puissance) ; `Math.sqrt` s'écrit `Math.Sqrt` ; `void addVecteur(Vecteur, v1, v2)` doit être `(ref Vecteur res, ref Vecteur v1, ref Vecteur v2)` ; `bool bRes = = …` a un `=` en trop ; dans la multiplication de matrices, `_m1.data[i, _m2.n + k] + _m2.data[k, _m2.n + j]` doit être `a[i, k] * b[k, j]`.

## 7. L'exercice noté : sh(x) en trois versions

$$ \mathrm{sh}(x) = \sum_{n=0}^{\infty} \frac{x^{2n+1}}{(2n+1)!} = x + \frac{x^3}{3!} + \frac{x^5}{5!} + \frac{x^7}{7!} + \cdots $$

Prototype imposé : `double sh(double _x, int _n);` On choisit (et on l'écrit en commentaire) que `_n` est le **rang du dernier terme** : on somme les termes \( k = 0 \) à \( k = n \).

> [!ASTUCE]
> Inutile de recalculer puissance et factorielle à chaque terme. Le terme de rang \( k \) se déduit du précédent : \( t_k = t_{k-1} \times \frac{x^2}{(2k)(2k+1)} \), avec \( t_0 = x \).

Les trois versions ci-dessous sont des **alternatives** : elles ont le même prototype, on ne peut donc pas les mettre dans la même classe (en TP, nommez-les `shGoto`, `shBoucle`, `shRec`).

```csharp
// 1) Sans boucle : affectations, tests, sauts
static double sh(double _x, int _n) {
    double terme = _x, somme = 0.0;
    int k = 0;
Debut:
    if (k > _n) goto Fin;
    somme = somme + terme;
    k = k + 1;
    terme = terme * _x * _x / ((2 * k) * (2 * k + 1));
    goto Debut;
Fin:
    return somme;
}

// 2) Avec une boucle
static double sh(double _x, int _n) {
    double terme = _x, somme = 0.0;
    for (int k = 0; k <= _n; k++) {
        somme += terme;
        terme *= _x * _x / ((2 * k + 2) * (2 * k + 3));
    }
    return somme;
}

// 3) Récursif : sh(x, n) = sh(x, n-1) + x^(2n+1) / (2n+1)!
static double sh(double _x, int _n) {
    if (_n == 0) return _x;                                  // cas d'arrêt
    return sh(_x, _n - 1) + Math.Pow(_x, 2 * _n + 1) / Fact(2 * _n + 1);
}
static double Fact(int p) { return (p <= 1) ? 1.0 : p * Fact(p - 1); }
```

Vérifié par exécution : avec \( n = 15 \), les trois versions donnent les mêmes valeurs que `Math.Sinh` (par exemple 1,1752011936 pour \( x = 1 \)). La correction détaillée et le barème probable sont dans le chapitre « Préparer l'examen ».

> [!RETENIR]
> - **Impératif** : 4 instructions de base (assignation, branchement conditionnel, saut, boucle) ; une boucle = un test + un saut.
> - **Procédural** : procédures réutilisables, **portée** des variables, passage **par valeur** (copie) ou **par référence** (`ref`, adresse).
> - **Structuré** : plus de `goto`, structures de contrôle, fonctions courtes (≈ 60 lignes), pas de variables globales, pas d'effets de bord.
> - **Récursif** : cas d'arrêt + appel sur un problème plus petit ; chaque appel occupe la pile.
> - **Pièges** : `res = 1` pour un produit, dépassement silencieux d'`int`, division entière, `^` = XOR.
> - **sh(x)** : même prototype, trois styles ; astuce du terme suivant \( \times x^2 / ((2k)(2k+1)) \).
