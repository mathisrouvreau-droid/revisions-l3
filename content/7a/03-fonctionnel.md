La programmation fonctionnelle prend le contre-pied de l'impératif : plus d'affectation, plus de changement d'état, seulement des fonctions qui s'emboîtent. Le cours l'illustre avec **Lisp** (sessions 1 et 2 : factorielle et Fibonacci).

## 1. Définition

> [!DEFINITION] Programmation fonctionnelle
> Elle considère le calcul comme **l'évaluation de fonctions mathématiques** et **rejette le changement d'état et la mutation des données**. Elle souligne l'**application des fonctions**, alors que l'impératif met en avant les changements d'état.

Un **langage fonctionnel** est un langage dont la syntaxe et les caractéristiques encouragent ce style (Lisp, Scheme, Haskell, OCaml…).

## 2. Les caractéristiques à connaître

- **Pas d'opération d'affectation** : pas de `x = x + 1`.
- **Pas de machine à états** pour décrire le programme.
- Un programme est un **emboîtement de fonctions**, des « boîtes noires » imbriquées les unes dans les autres.
- Chaque fonction peut avoir **plusieurs paramètres mais une seule valeur de sortie** : elle n'introduit **pas d'effet de bord**.
- Un programme est une **application au sens mathématique** : un seul résultat pour chaque ensemble de valeurs en entrée.
- **Gros avantage** : les fonctions sans effet de bord sont **faciles à tester unitairement**.
- **Difficulté** : une façon de penser très différente, d'où la difficulté des programmeurs formés à l'impératif.

> [!PROF]
> L'**état** d'un objet, c'est l'ensemble des valeurs qu'il contient ; modifier une valeur = changer son état. Un objet **mutable** peut être modifié, un objet **immuable** ne le peut pas. Le fonctionnel refuse les changements d'état : il n'y a pas vraiment de « variables », seulement des valeurs calculées par des fonctions.

| | Impératif | Fonctionnel |
|---|---|---|
| Unité de base | Instruction | Fonction (expression) |
| Mémoire | Variables modifiées (état) | Valeurs immuables |
| Répétition | Boucles `for`, `while` | **Récursivité** |
| Résultat d'une fonction | Peut dépendre d'un contexte extérieur | Dépend **uniquement** des paramètres |
| Tests | Préparer un contexte | Mêmes entrées = même sortie |

## 3. Fonction pure ou impure

> [!DEFINITION] Fonction pure
> Une fonction dont le résultat ne dépend **que de ses paramètres** et qui ne modifie **rien** à l'extérieur (pas d'effet de bord). On peut remplacer un appel par son résultat sans changer le programme (**transparence référentielle**).

```csharp
static int total = 0;
static int AjoutePur(int a, int b) { return a + b; }        // pure
static int AjouteImpur(int a) { total += a; return total; } // modifie total

Console.WriteLine(AjoutePur(2, 3) + " " + AjoutePur(2, 3)); // 5 5
Console.WriteLine(AjouteImpur(5) + " " + AjouteImpur(5));   // 5 10 : même appel, résultats différents
```

C'est pour cela qu'une fonction pure se teste facilement : aucun contexte à préparer, aucun ordre d'appel à respecter.

## 4. Lisp

- Le **plus ancien langage fonctionnel**, créé en **1958 par John McCarthy**.
- Variantes : **Scheme**, **Common Lisp**. Le support dit qu'ils ne sont « pas ou peu typés » : plus précisément, on ne déclare pas les types, ils sont vérifiés à l'exécution (typage dynamique).
- Tout s'écrit sous forme de **listes entre parenthèses** : `(fonction arg1 arg2 …)`. Le code et les données ont la même forme.

### Notation préfixée

En Lisp, l'**opérateur est écrit avant** les opérandes, sans règle de priorité : `1 + 2 + 3 + 4` s'écrit `(+ 1 2 3 4)`.

> [!ATTENTION]
> Le support parle de « notation polonaise **inversée** » pour `(+ 1 2 3 4)`. En toute rigueur : opérateur **avant** = notation **polonaise** (préfixée, celle de Lisp) ; opérateur **après** = notation polonaise **inversée** (postfixée, NPI, celle des calculatrices HP). Si la question tombe, nomme la notation correctement et montre que tu connais les deux.

| Notation | Écriture de \( (1 - 5) \times 2 + 4 \) |
|---|---|
| Infixée (habituelle) | `(1 - 5) * 2 + 4` : parenthèses et priorités nécessaires |
| Préfixée (Lisp) | `(+ (* (- 1 5) 2) 4)` |
| Postfixée (NPI) | `1 5 - 2 * 4 +` |

**Évaluer une NPI avec une pile** : on lit de gauche à droite ; un nombre est empilé ; un opérateur dépile deux valeurs et empile le résultat.

```text
1  -> [1]
5  -> [1, 5]
-  -> [-4]
2  -> [-4, 2]
*  -> [-8]
4  -> [-8, 4]
+  -> [-4]        résultat : -4
```

> [!ASTUCE]
> **P**réfixée = l'o**P**érateur en **P**remier. **I**nversée = l'opérateur à la fin, comme on « **I**nverse » l'ordre habituel.

### Lire du Lisp

| Forme | Sens |
|---|---|
| `(defun nom (params) corps)` | définir une fonction |
| `(if test alors sinon)` | conditionnelle à deux branches |
| `(cond (test1 v1) (test2 v2) (t v3))` | conditionnelle à plusieurs branches ; `t` = « sinon » |
| `(- n 1)`, `(* a b)`, `(<= n 1)` | opérateur en premier |
| `'(1 2 3)` | une liste (le `'` empêche de l'évaluer) |
| `(car l)`, `(cdr l)`, `(null l)` | premier élément, reste de la liste, liste vide ? |

## 5. TP Lisp : factorielle et Fibonacci

### Factorielle (exercice 1)

```lisp
(defun factorial (n)
  "Calcule la factorielle de l'entier n."   ; chaîne de documentation
  (if (<= n 1)
      1                                     ; cas d'arrêt
      (* n (factorial (- n 1)))))           ; appel récursif

(factorial 5)   ; => 120
```

Trace : `(factorial 3)` = 3 × `(factorial 2)` = 3 × 2 × `(factorial 1)` = 3 × 2 × 1 = **6**. Pas de boucle, pas de variable modifiée : la **récursivité remplace la boucle**.

> [!PROF]
> La récursivité est pratique (code court, collé à la définition mathématique) mais dangereuse : sans cas d'arrêt correct, la fonction s'appelle à l'infini et le programme plante (débordement de pile).

### Suite de Fibonacci (exercice 2)

\( F(0) = 0 \), \( F(1) = 1 \), \( F(n) = F(n-1) + F(n-2) \) : 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55…

```lisp
; Version du support
(defun fibonacci (n)
  (cond ((eq n 0) 0)
        ((eq n 1) 1)
        ((+ (fibonacci (- n 1)) (fibonacci (- n 2))))))

; Version conseillée : = pour comparer des nombres, t pour le « sinon »
(defun fibonacci (n)
  (cond ((= n 0) 0)
        ((= n 1) 1)
        (t (+ (fibonacci (- n 1)) (fibonacci (- n 2))))))

(fibonacci 10)  ; => 55
```

La version du support fonctionne : une clause de `cond` réduite à un test renvoie la valeur du test, et en Lisp **seul `nil` est faux** (0 est vrai). Mais `t` rend le « sinon » explicite.

```text
fib(4)
├── fib(3)
│   ├── fib(2)
│   │   ├── fib(1) = 1
│   │   └── fib(0) = 0
│   └── fib(1) = 1
└── fib(2)
    ├── fib(1) = 1
    └── fib(0) = 0          => fib(4) = 3 (9 appels)
```

> [!ATTENTION]
> Sans état, on ne « garde » pas F(n−1) pour le réutiliser : `fib(2)` est calculé deux fois ci-dessus. Le nombre d'appels **explose** : testé en C#, `fib(30)` fait **2 692 537 appels**. La version impérative garde les deux derniers termes dans des variables et ne fait que n tours de boucle.

```csharp
static long FibIter(int n) {
    if (n < 2) return n;
    long r2 = 0, r1 = 1, res = 0;          // F(i-2) et F(i-1)
    for (int i = 2; i <= n; i++) {
        res = r1 + r2;                     // F(i) = F(i-1) + F(i-2)
        r2 = r1;                           // on décale l'état
        r1 = res;
    }
    return res;                            // FibIter(10) = 55
}
```

| | Récursif (fonctionnel) | Itératif (impératif) |
|---|---|---|
| État | Aucun | Variables `r1`, `r2` modifiées |
| Lisibilité | Colle à la définition | Plus de « mécanique » |
| Coût | Exponentiel (calculs répétés) | n tours de boucle |

### Parcourir une liste récursivement

```lisp
(defun somme-liste (l)
  (if (null l)
      0                                   ; liste vide : somme nulle
      (+ (car l) (somme-liste (cdr l))))) ; premier + somme du reste

(somme-liste '(1 2 3 4))   ; => 10
```

Le schéma « cas de la liste vide / traiter `car` puis rappeler sur `cdr` » est **le** schéma récursif type en Lisp.

## 6. Le fonctionnel dans les langages modernes

Les langages multi-paradigmes ont emprunté les idées du fonctionnel. En C# :

```csharp
Func<int, int> carre = x => x * x;                 // fonction anonyme (lambda)
Func<int, int, int> plus = (a, b) => a + b;
Console.WriteLine(carre(plus(1, 2)));              // 9

int[] t = { 1, 2, 3, 4, 5 };
var r = t.Where(x => x % 2 == 1).Select(x => x * x);   // filtrer puis transformer
Console.WriteLine(string.Join(",", r));                 // 1,9,25
Console.WriteLine(string.Join(",", t));                 // 1,2,3,4,5 : t n'a pas changé
```

Les fonctions sont des **valeurs** qu'on passe en paramètre (fonctions d'ordre supérieur), et `Where`/`Select` produisent une **nouvelle** séquence sans modifier l'original.

> [!RETENIR]
> - Fonctionnel = calcul par **évaluation de fonctions mathématiques**, **sans changement d'état** ni mutation.
> - Pas d'affectation, pas de machine à états, **une seule sortie** par fonction, **pas d'effet de bord** : faciles à **tester**.
> - **Lisp** : 1958, McCarthy ; variantes Scheme et Common Lisp ; notation **préfixée** `(+ 1 2 3 4)`.
> - Préfixée (polonaise) ≠ postfixée (polonaise **inversée**, NPI, évaluée avec une pile).
> - La **récursivité remplace la boucle** ; toujours un **cas d'arrêt**.
> - Fibonacci récursif naïf : coût exponentiel, car sans état on recalcule tout.
