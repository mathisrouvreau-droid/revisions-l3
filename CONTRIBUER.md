# Ajouter ou modifier du contenu

Le site n'a **aucune étape de build** : on modifie des fichiers texte, on pousse sur GitHub, c'est en ligne.

```
revisions-l3/
├── index.html
├── assets/              ← le moteur du site (CSS + JS), pas besoin d'y toucher pour ajouter du contenu
├── content/
│   ├── matieres.json    ← la liste de toutes les matières (UE) du planning
│   ├── 7a/
│   │   ├── matiere.json ← chapitres, flashcards, quiz, exercices de la matière 7A
│   │   └── *.md         ← une fiche de cours par chapitre (Markdown)
│   └── 7b/ ...
└── ressources/          ← PDF, code, bases de données, images à télécharger
```

## 1. Rendre une matière « disponible »

Dans `content/matieres.json`, passer `"contenu": true` sur la matière, puis créer le dossier `content/<id>/` avec un `matiere.json`.

## 2. Format de `content/<id>/matiere.json`

```json
{
  "id": "7a",
  "intro": "Une ou deux phrases qui présentent la matière (Markdown autorisé).",
  "examen": "Ce qu'on sait de l'examen (format, barème, conseils). Markdown autorisé.",
  "ressources": [
    { "titre": "Session 1 : présentation des paradigmes", "fichier": "ressources/7a/session-1-presentation-paradigmes.pdf", "type": "cours" }
  ],
  "chapitres": [
    {
      "id": "intro",
      "titre": "Introduction aux paradigmes",
      "resume": "Une phrase qui dit ce qu'on apprend dans ce chapitre.",
      "seances": "Session 1",
      "fiche": "01-intro.md",
      "ressources": ["ressources/7a/session-1-presentation-paradigmes.pdf"],
      "flashcards": [
        { "q": "Question (Markdown)", "r": "Réponse (Markdown)" }
      ],
      "quiz": [
        {
          "q": "Énoncé de la question (Markdown)",
          "choix": ["Réponse A", "Réponse B", "Réponse C", "Réponse D"],
          "bonne": 1,
          "explication": "Pourquoi B est juste et pourquoi les autres sont fausses (Markdown)."
        }
      ],
      "exercices": [
        {
          "titre": "Factorielle récursive",
          "niveau": 1,
          "enonce": "Énoncé (Markdown)",
          "correction": "Correction détaillée (Markdown)"
        },
        {
          "type": "sql",
          "titre": "Les 10 villes les plus peuplées",
          "niveau": 1,
          "enonce": "Afficher le nom et la population 2012 des 10 villes les plus peuplées.",
          "correction": "SELECT ville_nom, ville_population_2012\nFROM villes_france_free\nORDER BY ville_population_2012 DESC\nLIMIT 10;"
        }
      ]
    }
  ]
}
```

- `type` d'une ressource : `devoir`, `cours`, `exercice`, `corrige`, `synthese`, `code`, `outil`, `donnees`. Une ressource `devoir` (la fiche à relire avant le devoir) apparaît aussi dans la page « Fiches devoir » du menu, sous son UE.
- `bonne` est l'index (à partir de 0) de la bonne réponse dans `choix`. L'ordre des choix est mélangé à l'affichage, donc pas besoin de varier la position soi-même.
- `niveau` d'un exercice : 1 (facile), 2 (moyen), 3 (difficile, niveau examen).
- Un exercice `"type": "sql"` s'exécute dans le navigateur sur la base `ressources/7b/france.db` : la correction est une requête SQL, le site compare le résultat de l'étudiant à celui de la correction.
- Dans une chaîne JSON : retour à la ligne = `\n`, guillemet = `\"`, antislash = `\\`.

## 3. Format des fiches (`*.md`)

Markdown classique (titres `##` et `###`, listes, tableaux, **gras**, `code`) avec quelques extras :

**Encadrés**

```markdown
> [!RETENIR]
> L'essentiel à savoir par cœur.

> [!DEFINITION] Clé primaire
> Attribut (ou groupe d'attributs) qui identifie chaque ligne de façon unique.
```

Types disponibles : `RETENIR`, `DEFINITION`, `ASTUCE` (moyen mnémotechnique), `ATTENTION` (piège classique), `EXEMPLE`, `PROF` (ce que le prof a dit / attend à l'examen).

**Code** avec coloration : ` ```csharp `, ` ```sql `, ` ```lisp `, ` ```text `.

**Diagrammes** (MCD, classes UML, schémas) avec [Mermaid](https://mermaid.js.org) :

````markdown
```mermaid
classDiagram
  Batiment <|-- Hopital
  Batiment : +String Nom
  Batiment : +getSurface() double
```
````

**Maths** (KaTeX) : `\( x^2 \)` dans une phrase, `$$ ... $$` sur sa propre ligne pour une formule centrée.

**Images** : `![Légende](ressources/7b/img/mon-image.png)` (chemin depuis la racine du site).

## 4. Tester en local

Le site charge ses fichiers avec `fetch`, il faut donc un petit serveur (ouvrir `index.html` en double-clic ne marche pas) :

```bash
node tools/serve.mjs
```

(ou `python3 -m http.server 8000`), puis ouvrir http://localhost:8000.

Avant de pousser, vérifier que le contenu est valide (JSON, index des bonnes réponses, fichiers référencés) :

```bash
node tools/check.mjs
```
