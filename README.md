# Révisions L3 Info

Site de révision entre étudiants de la **Licence L3 Informatique générale** (CNAM · ESUPEC, 2026-2027).

**En ligne : https://mathisrouvreau-droid.github.io/revisions-l3/**

Pour chaque matière du planning :

- **Fiches de cours** claires, avec encadrés « à retenir », pièges classiques, schémas et code ;
- **Flashcards** avec répétition espacée (les cartes ratées reviennent plus souvent) ;
- **Quiz** QCM corrigés et expliqués ;
- **Exercices** avec correction, dont des exercices **SQL exécutables dans le navigateur** ;
- les **supports de cours** (PDF, code, bases de données) à télécharger ;
- le **calendrier des examens** avec compte à rebours.

La progression (cartes maîtrisées, scores aux quiz) est enregistrée dans le navigateur de chacun ; rien n'est envoyé sur un serveur.

## Lancer le site en local

```bash
node tools/serve.mjs
```

Puis ouvrir http://localhost:8000. (Ou `python3 -m http.server 8000` depuis ce dossier.)

## Mise en ligne (GitHub Pages)

Le site est publié par GitHub Pages depuis la branche `main`, dossier `/ (root)` (**Settings → Pages**). Aucune étape de build : chaque `git push` sur `main` met le site à jour en une ou deux minutes.

## Ajouter du contenu

Tout est expliqué dans [CONTRIBUER.md](CONTRIBUER.md) : une fiche = un fichier Markdown, les flashcards / quiz / exercices sont dans un fichier JSON par matière.

## Technique

HTML/CSS/JavaScript sans framework ni build. Bibliothèques chargées depuis un CDN : [marked](https://marked.js.org) (Markdown), [highlight.js](https://highlightjs.org) (coloration du code), [Mermaid](https://mermaid.js.org) (diagrammes), [KaTeX](https://katex.org) (maths), [sql.js](https://sql.js.org) (SQLite dans le navigateur).
