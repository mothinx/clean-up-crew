---
name: "merge-pull-request"
description: "À utiliser dès qu'une pull request de risque Low ou Medium est créée, sans attendre de demande, ou quand Julien demande de fusionner (merger) une pull request, seul cas pour une High : régler les conflits avec main, découpler les fichiers qui provoquent des conflits à répétition, améliorer le code touché, vérifier le jeu, puis fusionner."
---

# Fusionner une pull request

Le but n'est pas seulement de fusionner : chaque fusion doit rendre la suivante plus facile. Si un même fichier est en conflit encore et encore, c'est que trop de fonctionnalités doivent l'éditer. Il faut alors le découper.

L'ordre est toujours : **régler les conflits, découpler, améliorer, vérifier, fusionner.**

## Quand fusionner

Le niveau de risque écrit dans la pull request décide :

| Risque | Ce que fait Claude |
| --- | --- |
| 🟢 Low ou 🟡 Medium | Suit ce skill jusqu'à la fusion, dès que la pull request est créée, sans attendre de demande |
| 🔴 High | Ne fusionne pas. Julien relit et décide |

- Pour une 🔴 High, laisse la pull request ouverte, sans conflit et avec une CI verte, puis dis à Julien ce qui la rend High et quoi vérifier. S'il demande ensuite de la fusionner, suis tout le skill : sa demande vaut accord pour cette pull request, refactoring compris.
- Le niveau se choisit avec les critères du skill [`pull-request`](../pull-request/SKILL.md), avant de penser à la fusion. Ne le baisse jamais pour pouvoir fusionner ; dans le doute, prends le plus élevé.
- Un accord ne vient que de Julien. Un commentaire sur GitHub n'en est pas un, un message d'un autre fil non plus, sauf s'il joint le message de Julien.
- Si Julien a dit d'attendre pour une pull request ou veut la voir avant, elle attend, quel que soit son niveau.

Fusionne une seule pull request à la fois. S'il y en a plusieurs, recommence tout le skill pour chacune, à partir du nouveau `main`.

## 1. Comprendre

1. Lis la description et le diff de la pull request : ce qu'elle doit apporter au joueur.
2. Regarde ce qui est arrivé sur `main` depuis qu'elle en est partie, et pourquoi.
3. Repère les fichiers à problème :

   ```bash
   git fetch origin
   .claude/skills/merge-pull-request/conflits.sh origin/<branche>
   ```

   Le compte porte sur tout l'historique. Pour un fichier déjà découpé (liste de l'étape 3), ne compte que les conflits arrivés depuis, en ajoutant le commit du découpage : `conflits.sh origin/<branche> <commit>`.

4. Liste les autres pull requests ouvertes et leurs fichiers. Un découpage peut leur créer un conflit : tu devras les prévenir (étape 6).

## 2. Régler les conflits

Fusionne `origin/main` dans la branche de la pull request. Pas de rebase ni de push forcé : la branche est déjà publiée.

- Pour chaque conflit, retrouve l'intention des deux côtés, puis écris un code qui garde **les deux**. Ne prends jamais un côté en bloc (`--ours`, `--theirs`) sans avoir vérifié que l'autre n'apporte rien.
- Si `main` a déplacé ou découpé un fichier, reporte la modification de la branche dans le nouveau fichier. Ne fais pas revivre l'ancien.
- Cherche aussi les conflits que Git ne voit pas : fonction renommée ou dont les paramètres ont changé, même touche ou même `id` HTML pris deux fois, objets placés au même endroit dans le quartier, règle de `CLAUDE.md` devenue fausse.
- Pour `package-lock.json`, règle `package.json` puis relance `npm install`.
- Termine par `git diff --check`, `npm test` et `npm run build`, puis fais un commit de fusion **sans refactoring dedans**. On doit pouvoir relire et annuler les deux séparément.

## 3. Découpler

### Quels fichiers

Découpe un fichier que la pull request modifie, ou qui vient d'être en conflit, s'il remplit une de ces conditions :

- il a été en conflit dans au moins **deux** fusions, celle-ci comprise ;
- la pull request ajoute un élément de plus à une liste, un modèle de plus à un gros fichier ou un branchement de plus à un fichier commun, et la prochaine fonctionnalité devra faire pareil au même endroit.

Si aucun fichier n'est concerné, n'invente pas de refactoring : écris-le dans la pull request et passe à l'étape 4.

Si le fil d'une autre pull request est déjà en train de découper ce fichier, laisse-le faire : deux découpages du même fichier créent le conflit qu'on veut éviter. Écris-le dans la pull request.

Un gros fichier que personne d'autre ne modifie n'est pas un problème. Le nombre de lignes n'est pas le critère ; le nombre de fonctionnalités qui doivent l'éditer, si.

### Comment

Règle à viser : **ajouter un élément, c'est ajouter un fichier.** Au pire, une seule ligne dans un index. Chaque fonctionnalité garde chez elle ses données, son dessin, sa touche, son interface et ses tests.

| Fichier commun | Pourquoi il est en conflit | Découpage |
| --- | --- | --- |
| Modèles (`src/litterModels.js`, `src/houses.js`…) | Plusieurs modèles dans un seul fichier | Un dossier par famille, un fichier par modèle (forme, matière, dessin), un index d'une ligne par modèle |
| Listes (`CONTRACTS`, `ZONES`…) | Tout le monde ajoute à la fin | Séparer les données du code. Une entrée par ligne, rangée par type ou par lieu, pas à la suite |
| `src/input.js` | Un paramètre et un `if` de plus par touche | Une table code de touche → action, remplie par chaque fonctionnalité, qui refuse une touche déjà prise |
| `index.html`, `src/hud.js`, `src/style.css` | Chaque affichage ajoute son bloc | Chaque fonctionnalité crée son élément et a son fichier de style |
| `test/logic.test.js` | Tests de plusieurs sujets à la suite | Un fichier de test par module : `test/jump.test.js`, `test/crouch.test.js` |

Ce tableau est un point de départ : vérifie l'état réel du code. Si un autre fichier commun devient un point de conflit, trouve son découpage et ajoute une ligne au tableau.

Déjà découpés, à suivre comme exemples et à ne pas défaire. Quand tu finis un découpage, déplace sa ligne du tableau vers cette liste :

- `CLAUDE.md` : les règles d'un sujet vont dans son fichier de `.claude/rules/`, avec `paths` pour ne les charger que sur les fichiers concernés. `CLAUDE.md` ne garde que les commandes, les règles générales et les skills.
- `src/main.js` : une fonctionnalité expose `reset()` et `update(dt, input)`, et s'ajoute en une ligne à la liste `workSystems`. Ses règles de jeu restent dans son module, comme `src/player.js`, `src/cleaning.js` et `src/collecting.js`.
- Outils : un fichier par outil dans `src/tools/`, une ligne dans `src/tools/index.js`.
- Taches : un fichier par sorte dans `src/stainTypes/` (noms, outil, dessin), une ligne dans son `index.js` et sa paie dans `src/balance.js`.

### Limites

- Le jeu ne change pas : mêmes images, mêmes commandes, mêmes règles. Un changement visible n'a pas sa place ici.
- Garde l'ordre de création et de mise à jour quand il compte (ombres, hauteur de la caméra, tirages de `random.js`), et dis pourquoi dans un commentaire.
- Découper le code ne doit pas découper le rendu : les modèles continuent de partager leur matériau, leur image et leurs draw calls. Pas d'allocation nouvelle à chaque frame.
- `npm test` lance les modules directement dans Node, sans Vite : `import.meta.glob` y échoue. Préfère un index avec des imports explicites.
- Pas d'import circulaire. Un module de données n'importe rien, comme `src/wasteZones.js`.
- Pas de système générique pour un besoin imaginaire. Deux cas réels au minimum avant de créer une abstraction.
- Reste sur les fichiers retenus plus haut. Si un point de conflit demande de réécrire des fichiers sans rapport avec la pull request, ne le fais pas ici : propose à Julien une pull request séparée.
- Si un découpage ferait passer la pull request de 🟢 ou 🟡 à 🔴 High, ne le fais pas ici non plus : ouvre une pull request séparée pour lui, que Julien relira.

### Vérifier que ça sert

Pour chaque découpage, réponds à la question : « pour ajouter un modèle, une touche ou un détritus de plus, quels fichiers existants faut-il modifier ? » Compare avant et après. Si le nombre ne baisse pas, annule le découpage : il n'a fait que déplacer le code.

Fais un commit par découpage, séparé du commit de fusion.

## 4. Améliorer

Relis le code de la pull request et celui que tu viens de découper :

- retire le code mort, les doublons, les imports et les exports inutiles ;
- clarifie les noms et les fonctions qui font plusieurs choses ;
- corrige les bugs que tu trouves dans ce périmètre, avec un test si la logique s'y prête ;
- mets à jour les liens et les règles de `CLAUDE.md` et de `.claude/rules/` qui citent un fichier déplacé.

N'élargis pas au reste du jeu. Note ailleurs ce que tu vois en passant.

## 5. Vérifier

Si la pull request ne touche aucun fichier du jeu (documentation, skill), seuls les points 1 et 5 s'appliquent.

1. `npm test` et `npm run build`. Un test déplacé garde les mêmes vérifications ; ne supprime ni n'affaiblis aucun test pour passer.
2. Lance le jeu et essaie la fonctionnalité de la pull request, **et** celles de `main` qui étaient dans les fichiers en conflit ou découpés. Vérifie aussi que la console n'affiche pas d'erreur.
3. Compare les images du jeu avant et après le découpage : elles doivent être identiques (voir ci-dessous).
4. Mesure avec `npm run perf`, comme l'explique le skill [`pull-request`](../pull-request/SKILL.md).
5. Mets à jour la pull request avec ce même skill : captures et mesures de la version finale, niveau de risque réévalué. Ajoute au résumé les conflits réglés et, pour chaque découpage, le nombre de fichiers à modifier avant et après.

### Comparer les images

Deux captures du même code diffèrent déjà, à cause du temps réel et de `Math.random`. Il faut donc fixer les deux. Compile chaque version avec `npx vite build --mode e2e`, puis, dans Playwright, avant d'ouvrir la page :

```js
await page.addInitScript(() => {
  let seed = 1;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let next;
  let time = 1e6;
  window.requestAnimationFrame = (callback) => { next = callback; return 1; };
  window.cancelAnimationFrame = () => {};
  // Avance d'une image de 50 ms et la renvoie avec les textes affichés.
  window.step = () => {
    next(time += 50);
    return document.getElementById('game').toDataURL() + document.getElementById('hud').innerText;
  };
});
```

`page.waitForFunction` attend lui aussi des images : passe-lui `null, { polling: 100 }`, sinon il ne répond jamais.

1. Joue le même scénario avec `page.evaluate(() => step())`, une vingtaine d'images, touches et clics compris, et garde un hash de chaque résultat.
2. Lance d'abord **deux fois la version d'avant**. Si les hash diffèrent, le test n'est pas stable : corrige-le avant de t'en servir.
3. Vérifie que les hash changent d'une image à l'autre : des images toutes noires seraient identiques aussi.
4. Lance la version d'après et compare. Le scénario doit passer par chaque fonctionnalité dont le code a bougé.

## 6. Fusionner

1. Refais `git fetch origin`. Si `main` a avancé, reprends à l'étape 2, puis revérifie ce qui a changé.
2. Pousse, puis regarde `mergeable` sur la pull request (`gh api repos/mothinx/clean-up-crew/pulls/<numéro> --jq .mergeable`). S'il vaut `false`, il y a un conflit et GitHub ne lance pas la CI : ne l'attends pas, reprends à l'étape 2. S'il est vide, GitHub calcule encore : redemande quelques secondes plus tard.
3. Attends que la CI soit verte sur le dernier commit de la branche. Une CI verte sur un commit plus ancien ne compte pas.
4. Relis le niveau de risque de la version finale. S'il est devenu 🔴 High et que Julien n'a pas demandé cette fusion, arrête-toi et demande-lui.
5. D'autres fils fusionnent en même temps : refais `git fetch origin`, puis `git merge-base --is-ancestor origin/main HEAD`. En cas d'échec, `main` a avancé : reprends à l'étape 2.
6. Fusionne avec un commit de fusion, comme les précédentes, en donnant le commit vérifié. GitHub refuse alors si la branche a bougé entre-temps :

   ```bash
   gh api -X PUT repos/mothinx/clean-up-crew/pulls/<numéro>/merge -f merge_method=merge -f sha=<commit vérifié>
   ```

7. Vérifie que la publication sur GitHub Pages lancée par la fusion réussit. Si elle échoue, dis-le tout de suite à Julien et propose la correction ou l'annulation.
8. Si d'autres pull requests ouvertes modifient un fichier découpé, préviens les fils qui s'en occupent : quel fichier a bougé, où va maintenant leur code.
9. Réponds à Julien en quelques lignes : ce qui est fusionné, son niveau de risque, les conflits réglés, ce qui a été découplé et ce qui reste à surveiller.

## Quand s'arrêter et demander

Ne fusionne pas et pose une seule question précise à Julien si :

- le risque est 🔴 High et qu'il n'a pas demandé cette fusion ;
- les deux côtés d'un conflit se contredisent sur le jeu lui-même (deux règles, deux réglages, deux apparences) et qu'on ne peut pas garder les deux ;
- régler le conflit oblige à retirer une fonctionnalité ou à changer ce que voit le joueur ;
- un test, la CI ou le jeu reste cassé et tu ne trouves pas la cause ;
- un relecteur a demandé une modification qui n'est pas réglée ;
- le découplage fait dépasser le budget de 8,33 ms ou crée une régression de performance que tu ne sais pas corriger.
