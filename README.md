# Le Village de Noël

Un Secret Santa en **boosters de cartes à collectionner**. Le soir du tirage, chacun passe sur le PC à tour de rôle :

1. il choisit sa maison (son nom) dans la grande rue du village ;
2. il ouvre son booster ;
3. il découvre 5 cartes blagues, puis la 6ᵉ : la carte de l'habitant à qui il offre un cadeau ;
4. il maintient « J'ai retenu » pour revenir au village : les fenêtres de sa maison restent allumées.

Univers « Village de Noël » : une maquette de village en papier découpé, un soir de décembre. Le ciel est imprimé en aplats, des plans de papier se superposent (montagnes, hameau et son église, forêt de sapins, congères) et bougent légèrement avec la souris, la neige tombe. Chaque participant a sa maison à colombages dans la grande rue, avec son nom sur une planche plantée dans la neige.

Le but est de rigoler, pas de spéculer : il n'y a **pas de rareté**. Il y a seulement deux sortes de cartes.

- **Les cartes** : les blagues, sur des souvenirs, des objets ou des personnages de la famille. Ce sont de vraies cartes à collectionner : cadre épais, nom en gothique d'enseigne, fenêtre d'illustration cintrée, bandeau de catégorie, pouvoir, statistiques et, si tu veux, une blague écrite à la main. Chaque carte a un **décor** au choix, qui donne le fond de l'illustration et la couleur du cadre :
  - à la maison (papier peint, lambris, tapis) ;
  - la forêt ;
  - une fenêtre givrée ;
  - la boulangerie (pain d'épices glacé).
- **Les habitants** : une carte par participant, au design « full art » inspiré des illustrations rares des cartes Pokémon. L'illustration couvre toute la carte dans un mince cadre rouge, avec la neige et la couronne. On y voit le village de nuit en plusieurs plans qui se décalent quand on incline la carte (effet diorama), la **maison de la personne** (la même que dans la grande rue) et son personnage devant, sous un holo en ondes et des paillettes. Si tu ajoutes une photo à sa carte dans l'Atelier, elle remplace la scène en plein cadre.

Le dos des cartes montre une maison du village : pendant l'ouverture, celle du participant et son nom. Elle s'allume fenêtre après fenêtre juste avant la carte de l'habitant.

Le booster est un vrai sachet de cartes : pellicule métallisée qui reflète la lumière, bords pincés et froissés sous les soudures dentelées, logo, badge « 6 cartes », étiquette au nom du participant et sa maison imprimée au centre. Il flotte doucement et s'incline avec la souris. Les sons sont rares et doux : papier, porte qui se ferme, petites clochettes.

## Démarrer

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Pour la soirée, tu peux lancer la version optimisée :

```bash
pnpm build && pnpm start
```

Clique ensuite sur l'icône ⛶ (en bas à droite) pour passer en **mode soirée** (plein écran).

## 1. Les participants et les exclusions

Tout se passe dans **`src/config/participants.ts`** :

```ts
export const PARTICIPANTS = defineParticipants([
  { id: "lea", name: "Léa", exclusions: ["tom"] }, // Léa ne peut pas tirer Tom
  { id: "tom", name: "Tom", exclusions: ["lea"] }, // …et inversement
  { id: "max", name: "Max" },
]);
```

- `id` : minuscules, chiffres et tirets. Il apparaît dans l'URL.
- `exclusions` : les personnes que ce participant **ne peut pas** tirer. Les exclusions sont à sens unique : pour un couple, chacun liste l'autre. Une faute de frappe dans un id est une erreur TypeScript.
- Le nombre de personnes peut être **pair ou impair** : chacun offre exactement un cadeau et en reçoit exactement un.
- Si les exclusions rendent le tirage impossible, l'accueil l'explique (par exemple « Max n'a aucun destinataire possible »).

Le tirage est **uniforme** parmi toutes les répartitions valides. Il utilise `crypto.getRandomValues` et est testé sur 10 000 tirages.

## 2. Les réglages du jeu

Dans **`src/config/game.ts`** :

| Réglage | Rôle |
|---|---|
| `adminCode` | Code de la mairie, l'accès organisateur (par défaut `2512`) |
| `recallHoldMs` | Durée d'appui pour revoir la carte d'un habitant depuis la mairie |
| `title`, `edition` | Textes du titre et de l'édition |

Composition d'un booster :

| Carte | Contenu |
|---|---|
| 1 à 5 | 5 cartes blagues différentes |
| 6 | La carte de **l'habitant** à qui tu offres un cadeau |

Pas de chance ni de malchance : le tirage pioche d'abord les cartes **les moins sorties de la soirée**, pour que chacun découvre des blagues différentes. Avec 6 participants, il sort 30 cartes : plus le deck en compte, moins il y a de répétitions.

## 3. Les cartes : l'Atelier `/editor`

Lance `pnpm dev`, puis ouvre **http://localhost:3000/editor**. L'Atelier permet :

- de créer, modifier et supprimer des cartes, avec un **aperçu en direct** de la carte telle qu'elle sortira de la pochette ;
- de **glisser une photo** : elle est convertie automatiquement en WebP 900 px dans `public/cards/`, et un clic sur la photo place le point focal ;
- d'écrire le nom, la catégorie, le pouvoir, la blague (facultative) et jusqu'à 3 statistiques ;
- de choisir le **type** (carte blague ou habitant) et, pour une carte blague, son **décor** ;
- de lier chaque carte d'**habitant** à un participant : c'est la carte qui révèle cette personne ;
- de surveiller la **santé du deck**, qui signale les participants sans carte, un deck trop petit, etc.

D'autres détails utiles :

- `⌘S` / `Ctrl+S` enregistre.
- Tout est écrit dans **`content/cards.json`** et **`public/cards/`**. Pense à committer ces fichiers.
- L'Atelier n'existe qu'en développement : en production, `/editor` renvoie une 404.

Pour repartir des cartes d'exemple :

```bash
pnpm seed --force   # ⚠︎ écrase content/cards.json
```

## 4. Le soir du tirage

- **Accueil** : chacun clique sur sa maison et confirme ; les portes se referment, puis s'ouvrent sur sa pochette. Une maison déjà illuminée est verrouillée.
- **Le booster** : on tire la languette le long des pointillés, sous la soudure du haut (ou on appuie sur Entrée). Ensuite :
  - un **premier clic** retourne la 1ʳᵉ carte ;
  - chaque **clic suivant** range la carte dans son emplacement en bas, et la suivante **se retourne toute seule** ;
  - avant la carte de l'habitant, la maison dessinée au dos s'allume fenêtre après fenêtre, pendant que la nuit tombe sur le village ;
  - sous chaque carte s'affichent son nom et sa catégorie, avec une gommette « Nouvelle ! » si personne ne l'a encore tirée ce soir-là ;
  - à la fin, une étiquette cadeau indique « De : toi / Pour : … » ;
  - Espace, Entrée et → font la même chose qu'un clic.
- **Rafraîchir ne fait rien perdre** : le tirage, les pochettes et la carte en cours sont sauvegardés dans le `localStorage` du navigateur. Ces données sont encodées pour éviter un spoil accidentel dans les devtools.

### La mairie (accès secret)

Pour les ouvrir, tape le **Konami code** (↑ ↑ ↓ ↓ ← → ← → B A) n'importe où, ou **maintiens 3 secondes** le titre de l'accueil. Entre ensuite le code. Tu peux alors :

- **voir la progression**, sans jamais voir les paires ;
- **revoir** la carte d'habitant de quelqu'un qui a oublié : un écran « Rappel pour… » s'affiche et la personne maintient la carte ;
- **réinitialiser le tirage** (maintenir 2 s) : nouvelle répartition, toutes les maisons s'éteignent et les pochettes sont de nouveau fermées.

Si tu modifies la liste des participants après le tirage, l'accueil te demande de réinitialiser.

### La vitrine `/collection`

Elle montre toutes les cartes puis tous les habitants, avec une vue agrandie (← → pour naviguer, Espace pour retourner la carte). Une gommette indique combien de fois chaque carte a été tirée pendant la soirée. Le lien apparaît sur l'accueil une fois que toutes les maisons sont illuminées.

## Technique

- **Next.js 16** (App Router, Turbopack, Cache Components, Partial Prefetching, React Compiler, typed routes) et **React 19.3**.
- **Tailwind CSS 4** : les tokens de la DA sont dans `src/app/globals.css`, le décor, les maisons, les étiquettes et les portes dans `src/styles/village.css`, les cartes dans `src/styles/card.css` (décors d'illustration dans `src/components/card/ArtScene.tsx`) et le booster dans `src/styles/pack.css`.
- Le décor et les maisons sont des SVG calculés une fois (`src/components/village/`) : `scenery.ts` pour les plans du paysage, `House.tsx` pour les maisons à colombages (8 modèles, réutilisés si vous êtes plus nombreux).
- Trois polices : Grenze Gotisch (enseignes, titres, noms des cartes), Grenze (texte) et Kalam (écriture au feutre des étiquettes).
- **Motion** pour les animations d'interface. La neige et les confettis utilisent Canvas 2D. Les sons sont synthétisés en Web Audio, sans fichier.
- **Zod** valide les cartes (au build) et l'état sauvegardé.
- Toutes les pages sont prérendues en statique. Le jeu tourne entièrement dans le navigateur.

```bash
pnpm test        # tirage + composition des boosters + validité du deck
pnpm lint        # Biome
pnpm typecheck
pnpm build
```

Arborescence utile :

```
src/config/        participants et réglages
content/cards.json le deck
public/cards/      les photos
src/lib/draw.ts    l'algorithme de tirage
src/lib/booster.ts la composition des boosters
src/lib/game-store.ts  l'état sauvegardé (localStorage)
src/components/    village (décor, maisons), accueil, booster, cartes, collection, atelier, mairie
```
