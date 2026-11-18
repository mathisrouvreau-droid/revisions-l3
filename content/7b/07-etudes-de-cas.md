# Études de cas corrigées

Quatre sujets complets ont été travaillés : **Médiathèque de Cholet**, **Les personnels**, **SigeanSud** (parc animalier) et **Compagnie aérienne**. Chacun demande un MCD (et souvent un diagramme de cas d'utilisation), puis le MLD. Cette fiche donne la méthode d'examen et, pour chaque sujet, **ce qu'il fallait voir**. Les MCD complets, en schéma, sont dans les **exercices** de ce chapitre : essaie d'abord seul, sur papier.

## 1. La méthode d'examen, étape par étape

1. **Lire tout le sujet** sans rien écrire. Repérer ce qui est du **contexte** (présentation de l'entreprise, objectifs du parc) : il ne contient aucune donnée à stocker, mais sert au diagramme de cas d'utilisation.
2. **Surligner** le cahier des charges : noir = entités, bleu = attributs, vert = associations, rouge = contraintes.
3. **Brouillon rapide** : seulement les noms des entités et des associations, pour vérifier que tout s'articule.
4. **Cardinalités** : 0,n par défaut ; 1 en minimum seulement si l'énoncé l'impose ; max 1 si l'énoncé dit « un seul », « une seule », « dépend de ».
5. **Attributs** : atomiques, non calculés, chacun une seule fois, nommés `nomEntite` pour éviter les doublons.
6. **Contraintes** à la fin : 1,1(R), entités fictives, CIF, inclusions, exclusions, héritage.
7. **Règles de gestion** non dessinables : les écrire dans un encadré à côté du MCD.
8. **MLD** : appliquer les règles mécaniquement ; s'il « sonne faux » (clé bizarre, table en trop), revenir au MCD.

> [!PROF]
> Le MLD est présenté comme des points **quasi gratuits** : même si ton MCD n'est pas parfait, traduis-le proprement. Le professeur met 0,n par défaut, des entités fictives entre parenthèses pour les dates et saisons, des rôles sur les réflexives et des CIF « à la Looping ».

## 2. Les motifs qui reviennent d'un sujet à l'autre

| Motif dans l'énoncé | Modélisation | Où on l'a vu |
|---|---|---|
| l'œuvre / l'objet concret (« livre » et « exemplaire », « vol » et « départ ») | **deux entités** reliées en 1,1 / 1,n | Médiathèque, Compagnie (comme Vin / Bouteille) |
| « se répartissent en… », « est soit… soit… » avec des attributs propres | **héritage** XT (ou X) | Médiathèque (papier / numérique), Personnels, Compagnie (cabine / pilotage) |
| un X lié à un autre X (référent, chef, parrain) | **réflexive** avec rôles | Médiathèque (adulte référent), centre hospitalier, handball |
| « garder une trace », « à chaque fois », une date qui se répète | **ternaire avec entité fictive** (Date) | Médiathèque (téléchargement), SigeanSud (occupation, repas) |
| « identifié par rapport à… », « numéroté dans chaque… » | **identification relative 1,1(R)** | SigeanSud (animal dans son espèce), Compagnie (piste dans son aéroport) |
| « pour que… il faut que… », « doit obligatoirement être… » | **inclusion** | Personnels (3 inclusions), SigeanSud (2), Compagnie (commandant) |
| « ne peut pas être à la fois… » | **exclusion** X | Personnels (chef de projet / chef de service) |
| « jamais plus de 3 », « de 3 à 6 » | **cardinalité précise** | SigeanSud (0,3), Compagnie (3,6 et 2,3) |
| « valable un an », « durée de 1 mois », « âge » | **valeur calculée**, non stockée | Médiathèque, SigeanSud |
| « toutes les catégories sont utilisées », « on ne gère que les villes ayant un aéroport » | **minimum 1** (1,n) côté catégorie / ville | Personnels, Compagnie |

## 3. Médiathèque de Cholet

**Besoin** : gérer les livres (papier ou numérisés), les adhérents, les cartes de prêt, les emprunts et les téléchargements.

Ce qu'il fallait voir :

- **Livre** (l'œuvre : isbn, titre, dateParution, codeDewey) et **Exemplaire** (l'objet acheté : codeExemplaire, dateAchat) : « les nouveaux **exemplaires** sont enregistrés avec un code ».
- « Un livre va être un exemplaire papier… ou numérisé » : **héritage XT** Papier (etat) / Numerique (dateDebutAcces, dateFinAcces).
- « Pour un adhérent mineur… l'adulte référent » : **réflexive** sur Adherent, rôles `estRattacheA` (0,1) / `estReferentDe` (0,n).
- « La carte… valable un an à compter de sa date d'émission » : CartePret (numCarte, dateEmission) ; la fin de validité **se calcule**.
- **Emprunt** est une entité (il a un code) : 1,1 vers Adherent, 1,1 vers **Papier** (on n'emprunte pas un fichier). La date limite de retour = dateEmprunt + 1 mois, **non stockée** ; `dateRetour` (vide tant que le livre n'est pas rendu) est indispensable pour connaître les emprunts en cours.
- « Quand un adhérent télécharge… la date de chargement est enregistrée » : **ternaire** Telecharger (Adherent, Numerique, (DateChargement)), tout en 0,n.

MLD :

- Livre (**isbn**, titre, dateParution, codeDewey)
- Exemplaire (**codeExemplaire**, dateAchat, #isbn)
- Papier (**#codeExemplaire**, etat)
- Numerique (**#codeExemplaire**, dateDebutAcces, dateFinAcces)
- Adherent (**codeAdherent**, nomAdherent, prenomAdherent, adresseAdherent, telAdherent, mailAdherent, dateNaissance, dateAdhesion, #codeAdherent_referent)
- CartePret (**numCarte**, dateEmission, #codeAdherent)
- Emprunt (**codeEmprunt**, dateEmprunt, dateRetour, #codeAdherent, #codeExemplaire)
- Telecharger (**#codeAdherent, #codeExemplaire, dateChargement**)

> [!ATTENTION]
> « Contacter les adhérents » n'est **pas** un cas d'utilisation (l'appel se fait hors du logiciel) et « la durée du prêt est de 1 mois » n'est **pas** un attribut : c'est une règle de calcul.

## 4. Les personnels

**Besoin** : gérer les personnels (titulaires ou intérimaires), leurs catégories, services, projets, agences d'intérim, machines et stages. Sujet **très riche en contraintes**.

Ce qu'il fallait voir :

- « Ils se répartissent en titulaires et intérimaires » : **héritage XT** Personnel → Titulaire (dateEmbauche, salaireAnnuel) / Interimaire (tauxHoraire, typeContrat).
- Chaque association est accrochée à **la bonne entité** : la catégorie concerne tous les personnels (Personnel) ; services et projets, les titulaires ; agences, machines et stages, les intérimaires.
- « Toutes les catégories sont utilisées » : **1,n** côté Categorie.
- « Une même personne ne peut appartenir qu'à un seul service » : **1,1** côté Titulaire dans Rattacher.
- « Un service est dirigé par un personnel qui doit obligatoirement être membre de ce service » : association Diriger (Service 1,1 / Titulaire 0,1) + **inclusion** Diriger ⊆ Rattacher.
- « Chaque projet est dirigé par un chef… qui doit obligatoirement être un membre participant » : Piloter (Projet 1,1 / Titulaire 0,n, « chefs de plusieurs projets ») + **inclusion** Piloter ⊆ Participer.
- « … mais qui ne peut pas être chef d'un service » : **exclusion X** entre Diriger et Piloter, pivot Titulaire.
- Participer porte dateDebut, dateFin et prime.
- « Quand c'est le cas [machine], ils doivent obligatoirement participer à un stage » : **inclusion** Travailler ⊆ Suivre, sur le seul pivot Interimaire.

MLD :

- Categorie (**codeCategorie**, libelleCategorie)
- Personnel (**numPersonnel**, nomPersonnel, prenomPersonnel, adressePersonnel, cpPersonnel, localitePersonnel, telPersonnel, #codeCategorie)
- Titulaire (**#numPersonnel**, dateEmbauche, salaireAnnuel, #numService)
- Interimaire (**#numPersonnel**, tauxHoraire, typeContrat, #numAgence)
- Service (**numService**, nomService, #numPersonnel_chef)
- Projet (**codeProjet**, nomProjet, budget, #numPersonnel_chef)
- Participer (**#numPersonnel, #codeProjet**, dateDebut, dateFin, prime)
- Agence (**numAgence**, nomAgence, adresseAgence, cpAgence, localiteAgence, telAgence)
- Machine (**numMachine**, designation)
- Travailler (**#numPersonnel, #numMachine**)
- Stage (**numStage**, nomStage, duree)
- Suivre (**#numPersonnel, #numStage**)

## 5. SigeanSud (parc animalier)

**Besoin** : gérer les animaux, leurs espèces, les enclos et leurs objets, la nourriture et les soignants.

Ce qu'il fallait voir :

- « Un nom… qui sert à le repérer par rapport aux autres animaux **de son espèce** » : Animal identifié **relativement** à Espece, **1,1(R)** (TITI le canari et TITI le ouistiti). Un animal décédé n'est pas supprimé (dateDeces) : son nom reste pris.
- « Il faut connaître les espèces qui peuvent cohabiter » : **réflexive symétrique** Cohabiter sur Espece.
- « L'adéquation entre l'espèce et l'enclos » : Accepter (Enclos, Espece), 0,n / 0,n.
- « Garder une trace du passage d'un animal dans un lieu » : **ternaire** Occuper (Animal, Enclos, (DateEntree)) avec dateSortie ; CIF Animal + DateEntree → Enclos.
- « Pour qu'un animal… puisse occuper un enclos, il faut que cet enclos accepte… cette espèce » : **inclusion** vers Accepter.
- « Ne pas avoir dans la même catégorie des objets prêtés et achetés » : `estPrete` est un **attribut de CategorieObjet** ; Agrementer (Enclos, CategorieObjet) porte la quantité.
- Menu type **spécifique d'une espèce** (MenuType 1,1 / Espece 0,n) ; **ternaire** Repas (Animal, MenuType, (DateRepas)) avec quantiteDistribuee ; CIF Animal + DateRepas → MenuType ; **inclusion** : un animal ne reçoit que des menus de son espèce.
- « Spécialisés dans plusieurs espèces, mais jamais plus de 3 » : Specialiser, **0,3** côté Soignant.
- « Les animaux qui dépendent d'eux » : association Dependre (Soignant, Animal), facile à oublier.
- « L'âge de l'animal le plus âgé » : l'âge **se calcule** à partir de dateNaissance.

MLD :

- Espece (**idEspece**, nomEspece)
- Cohabiter (**#idEspece, #idEspece_1**)
- Enclos (**idEnclos**, nomEnclos, superficie)
- Accepter (**#idEnclos, #idEspece**)
- Animal (**#idEspece, nomBapteme**, dateNaissance, dateArrivee, dateDeces)
- Occuper (**#idEspece, #nomBapteme, dateEntree**, #idEnclos, dateSortie)
- CategorieObjet (**idCategorie**, libelleCategorie, estPrete)
- Agrementer (**#idEnclos, #idCategorie**, quantite)
- MenuType (**idMenu**, libelleMenu, quantiteRecommandee, #idEspece)
- Repas (**#idEspece, #nomBapteme, dateHeureRepas**, #idMenu, quantiteDistribuee)
- Soignant (**matricule**, nomSoignant, prenomSoignant, adresseSoignant, telSoignant)
- Specialiser (**#matricule, #idEspece**)
- Dependre (**#matricule, #idEspece, #nomBapteme**)

## 6. Compagnie aérienne

**Besoin** : le plus gros sujet (15 entités) : flotte, aéroports, liaisons, vols, escales, départs, équipages, réservations.

Ce qu'il fallait voir :

- « Suivant son type, il a un certain nombre de places » : les places dépendent du **type**, d'où une entité **TypeAvion** (codeType, libelleType, nbPlacesAffaire, nbPlacesNormale).
- « Un aéroport de départ et un aéroport d'arrivée » : **deux associations** Partir et Arriver entre Liaison et Aeroport (1,1 côté Liaison) ; « pas le même aéroport » = règle de gestion.
- « L'ensemble des pistes » d'un aéroport : Piste **1,1(R)** dans Aeroport.
- « On ne gère que les villes ayant un ou des aéroports » : **1,n** côté Ville.
- **Trois niveaux** : Vol (horaire récurrent : AF2621 du mardi) → Depart (le vol à une date précise, identifié par un numéro) → Reservation. Depart est une **entité** (il a son propre numéro), pas une ternaire Vol / Date.
- Escale : association **porteuse** entre Vol et Aeroport (numOrdre, heureArrivee, heureDepart, estTechnique). Un vol direct n'a aucune escale.
- Un départ utilise **un** avion et **un** équipage (1,1 côté Depart).
- Équipage formé pour un type d'avion (1,1 côté Equipage) ; PersonnelNavigant → Cabine / Pilotage en **héritage XT** (« exclusive ») ; compositions **3,6** et **2,3** côté Equipage ; le commandant : Commander (Equipage 1,1 / Pilotage 0,n) + **inclusion** dans ComposerPilotage.
- Reservation : 1,1 vers Depart et 1,1 vers Client (celui qui paie) ; Voyageur seulement si la réservation est pour d'autres : Inclure (Reservation **0,n** / Voyageur 1,n).

MLD :

- Ville (**numVille**, nomVille)
- Aeroport (**codeAeroport**, nomAeroport, #numVille)
- Piste (**#codeAeroport, numPiste**, longueur, orientation)
- Liaison (**numLiaison**, #codeAeroport_depart, #codeAeroport_arrivee)
- Vol (**numVol**, jourSemaine, heureDepartVol, heureArriveeVol, #numLiaison)
- Escale (**#numVol, #codeAeroport**, numOrdre, heureArriveeEsc, heureDepartEsc, estTechnique)
- TypeAvion (**codeType**, libelleType, nbPlacesAffaire, nbPlacesNormale)
- Avion (**idAvion**, nomAvion, nbHeuresVol, #codeType)
- Equipage (**numEquipage**, #codeType, #numPN_commandant)
- PersonnelNavigant (**numPN**, nomPN, prenomPN, dateEmbauchePN)
- Cabine (**#numPN**) et Pilotage (**#numPN**)
- ComposerCabine (**#numEquipage, #numPN**) et ComposerPilotage (**#numEquipage, #numPN**)
- Depart (**numDepart**, dateDepart, caracTechniques, planVol, meteo, #numVol, #idAvion, #numEquipage)
- Client (**numClient**, nomClient, prenomClient, adresseClient, cpClient, localiteClient, paysClient, telClient, refBancaires, dateNaissanceClient, numEmbarquement)
- Reservation (**numReservation**, dateReservation, montantAcompte, nbPlacesResaAffaire, nbPlacesResaNormale, estConfirmee, #numDepart, #numClient)
- Voyageur (**numVoyageur**, nomVoyageur, prenomVoyageur, dateNaissanceVoy)
- Inclure (**#numReservation, #numVoyageur**)

> [!ATTENTION]
> Les cardinalités 3,6 et 2,3, la règle « départ ≠ arrivée », « un seul départ par vol et par date » et « l'équipage est formé pour le type de l'avion » **ne se voient pas dans le MLD** : il faut les écrire à côté du MCD et les coder en SQL (`CHECK`, `UNIQUE (numVol, dateDepart)`, triggers).

> [!RETENIR]
> - Méthode : lire, surligner (noir / bleu / vert / rouge), brouillon des noms, cardinalités, attributs, contraintes, règles de gestion, MLD.
> - Motifs récurrents : œuvre / objet (Livre / Exemplaire, Vol / Départ), héritage XT, réflexive avec rôles, ternaire + entité fictive pour l'historique, 1,1(R) pour « dans son… », inclusion pour « doit obligatoirement », exclusion pour « ne peut pas à la fois ».
> - Toujours se demander si une donnée **se calcule** (âge, date limite, validité, total) : si oui, on ne la stocke pas.
> - Accrocher chaque association à **la bonne entité** (mère ou fille de l'héritage).
> - Ce qui ne se dessine pas s'écrit en règles de gestion, puis en SQL.
