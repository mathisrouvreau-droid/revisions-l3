Second volet de la POO (sessions 3 et 4) : ce qui fait la puissance de l'objet. Fil rouge : `Personne` → `Collaborateur` → `Stagiaire`. Ce chapitre prépare directement l'**exercice noté Bâtiments (7 points)**.

## 1. L'héritage

> [!DEFINITION] Héritage
> Une **classe fille** (sous-classe) reprend tout ce que contient sa **classe mère** (super-classe) et la **spécialise** en ajoutant ou redéfinissant des membres. On met dans la mère ce qui est **commun** pour ne pas dupliquer le code.

En C#, l'héritage s'écrit avec `:` : `class Chien : Animal { … }`. L'héritage est **transitif** : `Caniche` hérite de `Chien` qui hérite d'`Animal`, donc `Caniche` hérite aussi d'`Animal`. **Toutes les classes héritent implicitement de `Object`** (d'où `ToString()`, `GetType()`…).

```mermaid
classDiagram
  Animal <|-- Chien
  Animal <|-- Chat
  Animal <|-- Oiseau
  Chien <|-- Teckel
  Chien <|-- Labrador
  Chien <|-- Caniche
```

> [!ASTUCE]
> La flèche UML d'héritage (triangle creux) **pointe vers la mère**. Lis-la « **est un** » : un Teckel *est un* Chien, qui *est un* Animal.

### Constructeurs et héritage

Une fille appelle le constructeur de sa mère avec **`base(…)`** ; le constructeur de la mère s'exécute **en premier**.

```csharp
class Mere  { public Mere()  { Console.Write("Mere "); } }
class Fille : Mere { public Fille() : base() { Console.Write("Fille "); } }

new Fille();   // affiche : Mere Fille
```

> [!PROF]
> Si vous copiez-collez du code, c'est que la conception est mauvaise : **remontez la méthode commune dans la classe mère**. Avant de coder dans `Labrador`, demandez-vous si la méthode n'a pas sa place dans `Chien`.

## 2. Le polymorphisme

> [!DEFINITION] Polymorphisme
> Issu de l'héritage, il permet de **manipuler des objets sans connaître exactement leur type**, grâce à la **compatibilité** d'une classe mère avec ses filles et à la **redéfinition** des méthodes dans les filles. Au sens large : fournir **une interface unique** à des entités de types différents.

Une variable de type `Animal` peut contenir un `Chat`, un `Chien`, un `Labrador` ; une `List<Animal>` peut mélanger tous ces objets.

> [!PROF]
> Le polymorphisme marche **dans un seul sens** : une `List<Animal>` accepte des `Chien`, `Chat`, `Oiseau`. L'inverse est faux : une `List<Chien>` refuse un `Oiseau`.

### Redéfinition : `virtual` / `override` / `base`

```csharp
abstract class Animal {
    public string Nom { get; set; }
    public Animal(string nom) { Nom = nom; }
    public abstract string Crier();                     // pas de corps
    public virtual string Presenter() { return "Je suis " + Nom + " et je fais " + Crier(); }
}
class Chien : Animal {
    public Chien(string nom) : base(nom) { }
    public override string Crier() { return "Wouf"; }
}
class Chat : Animal {
    public Chat(string nom) : base(nom) { }
    public override string Crier() { return "Miaou"; }
    public override string Presenter() { return base.Presenter() + " (et je ronronne)"; }
}

List<Animal> zoo = new List<Animal> { new Chien("Rex"), new Chat("Felix") };
foreach (Animal a in zoo)
    Console.WriteLine(a.Presenter());
// Je suis Rex et je fais Wouf
// Je suis Felix et je fais Miaou (et je ronronne)
```

- `virtual` (dans la mère) : la méthode **peut** être redéfinie.
- `override` (dans la fille) : la méthode **redéfinit** celle de la mère ; à l'exécution, c'est la version de **l'objet réel** qui est appelée.
- `base.Methode()` : appeler la version de la mère, pour la **compléter** plutôt que tout réécrire.

> [!ATTENTION]
> Sans `virtual`/`override`, la méthode de la fille **masque** celle de la mère (avertissement du compilateur, mot-clé `new`) : appelée à travers une variable de type mère, c'est la version de la **mère** qui s'exécute. Testé : `A a = new B(); a.Nom();` appelle `A.Nom()` si `B.Nom()` est déclarée `new`.

| | Surcharge (overload) | Redéfinition (override) |
|---|---|---|
| Où | Dans la même classe | Dans une classe fille |
| Signature | **Différente** (paramètres) | **Identique** |
| Choix de la version | À la **compilation** (selon les arguments) | À l'**exécution** (selon l'objet réel) |
| Mots-clés C# | aucun | `virtual` + `override` |

### Généricité

La **généricité** (polymorphisme paramétrique) permet d'écrire un code valable pour n'importe quel type, précisé entre chevrons : `List<string>`, `List<Personne>`. L'exemple Java du support `List<String> l = new ArrayList<String>();` en est une illustration.

## 3. Le piège du TP : paramètre par défaut et `virtual`

Le TP définit `public virtual string toString(string _strPrefixe = "Personne")`, redéfinie dans `Collaborateur` avec `= "Collaborateur"`. Or **la valeur par défaut d'un paramètre est choisie à la compilation**, selon le **type déclaré** de la variable :

```csharp
Personne p = new Collaborateur { Nom = "Bon" };
p.toString();   // exécute Collaborateur.toString… avec le préfixe "Personne" !
p.ToString();   // "Collaborateur :Bon …" grâce au ToString() redéfini dans Collaborateur
```

C'est pour cela que le prof fait redéfinir **dans chaque classe** `public override string ToString() { return toString(); }` : à l'intérieur de `Collaborateur`, l'appel `toString()` prend le bon préfixe. Testé : sans ce `ToString()` dans `Stagiaire`, un stagiaire s'affiche avec le préfixe « Collaborateur ».

## 4. Classes abstraites et interfaces

> [!DEFINITION] Classe abstraite
> Classe déclarée `abstract` qu'on **ne peut pas instancier** (`new Batiment(…)` est interdit). Elle sert de base commune. Elle peut contenir des **méthodes abstraites** (signature sans corps) que toute fille concrète **doit** redéfinir avec `override`.

```csharp
abstract class Batiment {
    public string Nom { get; set; }
    public abstract double getSurface();       // pas de corps, se termine par ;
}
class H_Specialise : Batiment {
    public int NbSpecialites { get; set; }
    public override double getSurface() { return NbSpecialites * 190.0; }
}
```

> [!DEFINITION] Interface
> Un **contrat** : une liste de méthodes ou propriétés sans implémentation (`interface IAssurable { double Prime(); }`). Une classe peut **implémenter plusieurs interfaces** mais n'hérite que d'**une seule classe**.

| | Classe abstraite | Interface |
|---|---|---|
| Instanciable | Non | Non |
| Contient | Attributs, méthodes concrètes et abstraites | Signatures (contrat) |
| Combien par classe | **Une seule** mère | **Plusieurs** |
| Lien | « est un » | « sait faire » |

### L'héritage multiple

Une classe qui a **deux mères**. **C++** le propose ; **C#, Java, Ada, Objective-C, Ruby, Swift, Visual Basic** ne le proposent pas directement.

> [!PROF]
> Il pose problème quand les deux mères ont une méthode **de même nom** (laquelle appeler ?) ou pour savoir **quel constructeur** appeler. D'où son absence en C# et Java, qui le remplacent par les **interfaces**.

```mermaid
classDiagram
  A <|-- B
  A <|-- C
  B <|-- D
  C <|-- D
```

Le **losange** ci-dessus : `D` hérite deux fois de `A`, par `B` et par `C`. Si `B` et `C` redéfinissent la même méthode, `D` ne sait pas laquelle prendre.

## 5. Les exceptions

> [!DEFINITION] Exception
> Un **signal** qui indique qu'un **événement anormal** est survenu. Un objet la **lève** (`throw`), un autre la **saisit** (`catch`) pour la traiter, ce qui permet au programme de **continuer**. On sépare ainsi l'exécution normale du traitement des erreurs.

```csharp
try {
    // instructions surveillées
} catch (DivideByZeroException e) {   // du plus précis…
    // traitement ; throw; relance la même exception
} catch (Exception e) {               // …au plus général (attrape tout)
    Console.WriteLine(e.Message);
} finally {
    // facultatif : exécuté dans TOUS les cas (fermer un fichier, une connexion)
}
```

Lever : `throw new IndexOutOfRangeException("Error dimension for Matrice *");`. Créer la sienne : une classe qui **hérite d'`Exception`** et appelle `base(message)`, comme `MatriceDimensionException` du support.

```csharp
static int Diviser(int a, int b) {
    try { Console.Write("try "); return a / b; }
    catch (DivideByZeroException) { Console.Write("catch "); return -1; }
    finally { Console.Write("finally "); }
}
// Diviser(10, 2) affiche "try finally " et renvoie 5
// Diviser(10, 0) affiche "try catch finally " et renvoie -1
```

> [!PROF]
> Un programme comme un serveur web ne doit pas « tomber » pour une erreur (disque plein, division par zéro). `catch (Exception e)` attrape **toutes** les exceptions car c'est la classe la plus générale. `finally` sert à fermer ce qui doit l'être, erreur ou pas.

## 6. L'introspection

> [!DEFINITION] Introspection (réflexion)
> La capacité d'un programme à **examiner ses propres objets pendant l'exécution** : de quelle classe est cet objet ? Quelle est sa mère ? Quelles propriétés possède-t-il ?

`GetType()`, hérité d'`Object`, renvoie la classe réelle ; `.Name` donne son nom en `string`. Le TP calcule la masse salariale d'une `List<Personne>` :

```csharp
double masse = 0.0;
foreach (Personne item in lstEffectifs) {
    Console.WriteLine(item.ToString() + " / classe : " + item.GetType().Name);
    if (item.GetType().Name != "Personne") {          // Collaborateur ou Stagiaire
        Collaborateur c = (Collaborateur)item;        // transtypage (cast)
        masse += c.Remuneration;
    }
}
// Masse salariale (vérifiée) : 30000 + 38000 + 10000 = 78000
```

| Outil C# | Rôle |
|---|---|
| `obj.GetType().Name` | nom de la classe **exacte** de l'objet |
| `obj.GetType().BaseType.Name` | nom de sa classe mère |
| `obj is Collaborateur c` | vrai si l'objet **est un** Collaborateur **ou une fille** ; `c` est alors utilisable |
| `obj as Collaborateur` | transtypage qui renvoie `null` en cas d'échec (au lieu d'une exception) |
| `obj.GetType().GetProperty("NbSpecialites")` | réflexion : la propriété existe-t-elle ? |

> [!ATTENTION]
> `GetType().Name == "Collaborateur"` est **faux** pour un `Stagiaire` (sa classe exacte est `Stagiaire`) : testé, la masse tombe à 68000. `is Collaborateur` inclut les filles. Et un transtypage impossible `(Collaborateur)unePersonne` lève une `InvalidCastException`.

## 7. UML : héritage et association

```mermaid
classDiagram
  Personne <|-- Collaborateur
  Collaborateur <|-- Stagiaire
  Personne --> Adresse : adresse
  class Personne {
    +string Nom
    +string Prenom
    +DateTime DateNaissance
    +toString(string _strPrefixe) string
    +Age() int
  }
  class Collaborateur {
    +string Poste
    +DateTime DateEmbauche
    +DateTime DateDepart
    +double Remuneration
    +Anciennete() double
    +Present() bool
  }
  class Stagiaire {
    +string Ecole
  }
  class Adresse {
    +string Ville
  }
```

Flèche à triangle creux = **héritage** ; flèche simple = **association** (un attribut de `Personne` est un objet `Adresse`). Une fille ne répète pas les attributs de sa mère dans le diagramme.

> [!ATTENTION]
> Dans le support : une version de `Collaborateur.toString` affiche `DateNaissance` après « Embauché le » (d'où la capture où la date d'embauche égale la date de naissance), et la « Solution 1 » écrit `c.DateNaissance` au lieu de `s.DateNaissance` pour le stagiaire.

> [!RETENIR]
> - **Héritage** `class Fille : Mere` : la fille reprend et spécialise ; toutes les classes héritent d'`Object` ; `base(…)` appelle le constructeur de la mère (exécuté en premier).
> - **Polymorphisme** : une variable de type mère contient une fille ; `virtual` + `override` = la version de l'**objet réel** s'exécute ; `base.M()` complète la version mère.
> - **Surcharge** (même nom, paramètres différents, compilation) ≠ **redéfinition** (même signature, exécution).
> - **Abstraite** : non instanciable, méthodes `abstract` à redéfinir. **Interface** : contrat, plusieurs par classe.
> - **Héritage multiple** : C++ oui ; C#/Java non (losange, conflits de noms) → interfaces.
> - **Exceptions** : `try` / `catch` (du précis au général) / `finally` (toujours) ; `throw new …`.
> - **Introspection** : `GetType().Name` (classe exacte), `is` (inclut les filles).
