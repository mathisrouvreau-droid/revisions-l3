# Le diagramme de cas d'utilisation (UML)

Dans les études de cas du cours (Médiathèque, Personnels, SigeanSud, Compagnie aérienne), le MCD est précédé d'un **diagramme de cas d'utilisation**. Il ne décrit pas les données, mais **ce que les utilisateurs font avec l'application**. Les deux se complètent : le cas d'utilisation dit *qui fait quoi*, le MCD dit *quelles données sont stockées*.

## 1. À quoi sert ce diagramme ?

> [!DEFINITION] Diagramme de cas d'utilisation
> Diagramme UML qui représente les **fonctionnalités** d'un système (les cas d'utilisation) du point de vue de ses **utilisateurs** (les acteurs). Il sert à recueillir et à valider les **besoins fonctionnels** avec le client, avant de concevoir.

Il répond à trois questions : **qui** utilise le système ? **pour faire quoi** ? et **où s'arrête** le système (ce qui est fait par le logiciel, ce qui est fait à côté) ?

| | Diagramme de cas d'utilisation | MCD |
|---|---|---|
| Décrit | des **actions** (fonctionnalités) | des **données** et leurs liens |
| Éléments | acteurs, cas, relations | entités, associations, cardinalités |
| Formulation | verbe à l'infinitif : « Enregistrer un emprunt » | nom : Emprunt, Adherent |
| Question | que doit permettre l'application ? | que doit-on mémoriser ? |

## 2. Les éléments du diagramme

> [!DEFINITION] Acteur
> **Rôle** joué par une entité **extérieure** au système qui interagit avec lui : un humain (bibliothécaire, adhérent) ou un autre système (banque, service de paiement). Dessin : un bonhomme. Un acteur est un **rôle**, pas une personne : une même personne peut jouer plusieurs rôles.

- **Acteur principal** : celui pour qui le cas d'utilisation produit un résultat (le bibliothécaire qui enregistre un emprunt). On le place en général à gauche.
- **Acteur secondaire** : sollicité par le système pour réaliser le cas (l'expert qui aide à identifier l'espèce d'un animal, une banque qui valide un paiement). On le place à droite.

> [!DEFINITION] Cas d'utilisation (use case)
> **Fonctionnalité** du système qui rend un service observable à un acteur. Dessin : un ovale, nommé par un **verbe à l'infinitif + complément** (« Enregistrer un adhérent », « Consulter les emprunts à rendre »).

> [!DEFINITION] Système (frontière)
> Rectangle qui contient les cas d'utilisation et porte le nom de l'application. Les acteurs sont **à l'extérieur**.

> [!DEFINITION] Association acteur – cas
> Trait plein entre un acteur et un cas d'utilisation : l'acteur **participe** à ce cas.

## 3. Les relations entre cas d'utilisation

| Relation | Sens | Flèche | Exemple |
|---|---|---|---|
| **«include»** | le cas de base **inclut toujours** l'autre : sous-fonction **obligatoire** | pointillé **du cas de base vers le cas inclus** | « Enregistrer un emprunt » «include» « Vérifier la validité de la carte » |
| **«extend»** | le cas d'extension **complète parfois** le cas de base, **sous condition** : comportement **facultatif** | pointillé **du cas d'extension vers le cas de base** | « Rattacher un adulte référent » «extend» « Enregistrer un adhérent » (seulement si l'adhérent est mineur) |
| **généralisation** | un cas ou un acteur est une **spécialisation** d'un autre | trait plein avec triangle vide vers le parent | « Payer par carte » est une sorte de « Payer » |

> [!ASTUCE]
> - **include = toujours** : on ne peut pas enregistrer un emprunt **sans** vérifier la carte. La flèche part de celui qui « a besoin » de l'autre.
> - **extend = parfois** (« si… », « éventuellement », « si cela est nécessaire ») : la flèche part de l'**option** et pointe vers le cas de base, comme une pièce qu'on vient greffer.
> - Moyen mnémotechnique : « j'**IN**clus ce dont j'ai **IN**dispensablement besoin ; l'**EX**tension est **EX**ceptionnelle ».

> [!ATTENTION]
> - Le sens des flèches est **inversé** entre include et extend : c'est l'erreur la plus fréquente.
> - On n'utilise pas include/extend pour décrire un **ordre chronologique** (« d'abord… puis… ») : le diagramme de cas d'utilisation n'est pas un algorithme.
> - Une action réalisée **hors du logiciel** n'est pas un cas d'utilisation : dans la médiathèque, « Contacter les adhérents » se fait par téléphone ; l'application fournit seulement la liste (« Consulter les emprunts à rendre »).
> - Pas de cas « Se connecter » ou « Gérer la base » s'il n'est pas demandé : on modélise les **besoins de l'énoncé**.

### Les points d'extension

Un cas étendu peut déclarer un **point d'extension** (l'endroit où l'extension se greffe) et une **condition** (« si l'adhérent est mineur »). Sur une copie, il suffit d'écrire la condition en note à côté de la flèche «extend».

## 4. Méthode pour construire le diagramme à partir d'un énoncé

1. **Repérer les acteurs** : qui utilise l'application ? Si l'énoncé n'en cite aucun (Personnels, Compagnie aérienne), on les **déduit du fonctionnement** (le service RH gère le personnel ; un agent enregistre les réservations).
2. **Lister les fonctionnalités** : chaque verbe d'action (« enregistrer les nouveaux livres », « consulter les emprunts non restitués ») devient un cas d'utilisation, au **niveau d'un objectif** de l'utilisateur (ni trop gros, ni un simple clic).
3. **Relier** chaque acteur à ses cas (traits pleins).
4. **Factoriser** les sous-fonctions obligatoires en «include», les options conditionnelles en «extend».
5. **Tracer la frontière** du système et la nommer.
6. **Vérifier** : chaque cas a au moins un acteur (directement ou via un include/extend) ; chaque fonctionnalité de l'énoncé est présente.

> [!ASTUCE]
> Les **contraintes de l'énoncé** donnent souvent des «include» : « pour qu'un animal occupe un enclos, il faut que l'enclos accepte son espèce » devient « Déplacer un animal » «include» « Vérifier que l'enclos accepte l'espèce ». Les tournures « si… », « dans ce cas… », « si cela est nécessaire » donnent des «extend».

## 5. Exemple : la médiathèque de Cholet

Le directeur veut gérer les livres, les adhérents et les emprunts ; les adhérents peuvent télécharger des livres numériques.

```mermaid
flowchart LR
  BIB["🧍 Bibliothécaire"]
  ADH["🧍 Adhérent"]
  subgraph SYS["Application de gestion du fonds documentaire"]
    UC1(["Enregistrer<br/>un livre"])
    UC2(["Enregistrer<br/>un adhérent"])
    UC3(["Rattacher un<br/>adulte référent"])
    UC4(["Émettre une<br/>carte de prêt"])
    UC5(["Renouveler la<br/>carte de prêt"])
    UC6(["Enregistrer<br/>un emprunt"])
    UC7(["Consulter les<br/>livres disponibles"])
    UC8(["Vérifier la<br/>validité de la carte"])
    UC9(["Enregistrer<br/>le retour"])
    UC10(["Mettre à jour l'état<br/>de l'exemplaire"])
    UC11(["Consulter les emprunts<br/>à rendre sous 2 jours"])
    UC12(["Rechercher un adhérent<br/>(multicritère)"])
    UC13(["Télécharger un<br/>livre numérique"])
  end
  BIB --- UC1
  BIB --- UC2
  BIB --- UC5
  BIB --- UC6
  BIB --- UC9
  BIB --- UC11
  BIB --- UC12
  ADH --- UC13
  UC2 -.->|"«include»"| UC4
  UC5 -.->|"«include»"| UC4
  UC6 -.->|"«include»"| UC7
  UC6 -.->|"«include»"| UC8
  UC3 -.->|"«extend»<br/>si mineur"| UC2
  UC10 -.->|"«extend»<br/>si nécessaire"| UC9
  classDef acteur fill:#ffffff,stroke:#555,color:#222
  classDef uc fill:#fff6d5,stroke:#b08900,color:#222
  class BIB,ADH acteur
  class UC1,UC2,UC3,UC4,UC5,UC6,UC7,UC8,UC9,UC10,UC11,UC12,UC13 uc
```

Justifications :

- **Deux acteurs** : le bibliothécaire (fonctionnalités 1 à 5 de la mission) et l'adhérent, qui télécharge lui-même un livre numérique.
- Enregistrer un adhérent et renouveler la carte **incluent** l'émission d'une carte (valable un an, il faut la réémettre).
- Enregistrer un emprunt **inclut** la consultation des livres disponibles et la vérification de la carte.
- Rattacher un adulte référent **étend** l'enregistrement d'un adhérent (seulement si mineur) ; mettre à jour l'état **étend** l'enregistrement du retour (« si cela est nécessaire »).

## 6. Du cas d'utilisation au MCD

| Dans le diagramme | Dans la base de données |
|---|---|
| « Gérer… », « Enregistrer… » | **création / modification** de données → entités et associations du MCD |
| « Consulter… », « Rechercher… » | **requêtes** `SELECT` (aucune donnée nouvelle) |
| « Vérifier que… » | **contrainte** : inclusion, `CHECK`, clé étrangère, trigger |
| acteur | souvent **pas** une entité ; il le devient seulement si l'on mémorise des informations sur lui (l'adhérent, oui ; le bibliothécaire, non dans ce sujet) |

> [!EXEMPLE] Description textuelle d'un cas
> Un cas d'utilisation peut être détaillé par une fiche : **nom** (Enregistrer un emprunt), **acteur** (bibliothécaire), **préconditions** (l'adhérent a une carte valide, l'exemplaire est disponible), **scénario nominal** (1. saisir le code adhérent ; 2. vérifier la carte ; 3. saisir le code de l'exemplaire ; 4. enregistrer l'emprunt avec la date du jour), **scénario alternatif** (carte expirée : proposer le renouvellement), **postcondition** (un emprunt sans date de retour existe).

> [!RETENIR]
> - Le diagramme de cas d'utilisation montre **qui** (acteurs) fait **quoi** (cas, verbes à l'infinitif) dans **quel système** (frontière).
> - Acteur = **rôle extérieur** (humain ou système) ; principal à gauche, secondaire à droite.
> - **«include»** = sous-fonction **toujours** exécutée, flèche du cas de base **vers** le cas inclus.
> - **«extend»** = complément **facultatif et conditionnel**, flèche de l'extension **vers** le cas de base.
> - Une action faite hors du logiciel n'est pas un cas d'utilisation.
> - « Enregistrer » → données du MCD ; « Consulter » → requêtes ; « Vérifier » → contraintes.
