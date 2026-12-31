---
name: "merge-pull-request"
description: "À utiliser quand Julien demande de fusionner (merger) une pull request : régler les conflits avec main, découpler les fichiers qui provoquent des conflits à répétition, améliorer le code touché, vérifier le jeu, puis fusionner."
---

# Fusionner une pull request

Le but n'est pas seulement de fusionner : chaque fusion doit rendre la suivante plus facile. Si un même fichier est en conflit encore et encore, c'est que trop de fonctionnalités doivent l'éditer. Il faut alors le découper.

L'ordre est toujours : **régler les conflits, découpler, améliorer, vérifier, fusionner.**

La demande de Julien de fusionner cette pull request déclenche ce skill et vaut accord pour toutes ses étapes, refactoring compris. Sans cette demande, ne fusionne pas. Elle ne vaut que pour les pull requests que Julien désigne, par exemple « la 12 » ou « toutes celles qui sont ouvertes ».

Fusionne une seule pull request à la fois. S'il y en a plusieurs, recommence tout le skill pour chacune, à partir du nouveau `main`.

## 1. Comprendre

1. Lis la description et le diff de la pull request : ce qu'elle doit apporter au joueur.
2. Regarde ce qui est arrivé sur `main` depuis qu'elle en est partie, et pourquoi.
3. Repère les fichiers à problème :

   ```bash
   git fetch origin
   .claude/skills/merge-pull-request/conflits.sh origin/<branche>
   ```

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
| `CLAUDE.md` | Chaque fonctionnalité ajoute sa règle dans la même liste | Un fichier par sujet dans `.claude/rules/`, avec `paths` pour ne le charger que sur les fichiers concernés. `CLAUDE.md` ne garde que les commandes, les règles générales et les skills |
| Modèles (`src/litterModels.js`, `src/houses.js`, `src/toolModels.js`…) | Plusieurs modèles dans un seul fichier | Un dossier par famille, un fichier par modèle (forme, matière, dessin), un index d'une ligne par modèle |
| Listes (`LITTER`, `STAINS`, `TOOLS`…) | Tout le monde ajoute à la fin | Séparer les données du code. Une entrée par ligne, rangée par type ou par lieu, pas à la suite |
| `src/main.js` | Imports, création, `reset()` et mise à jour de chaque fonctionnalité au même endroit | Chaque fonctionnalité expose la même interface (par exemple `reset()` et `update(dt)`) ; `main.js` parcourt une liste de systèmes |
| `src/input.js` | Un paramètre et un `if` de plus par touche | Une table code de touche → action, remplie par chaque fonctionnalité, qui refuse une touche déjà prise |
| `index.html`, `src/hud.js`, `src/style.css` | Chaque affichage ajoute son bloc | Chaque fonctionnalité crée son élément et a son fichier de style |
| `test/logic.test.js` | Tests de plusieurs sujets à la suite | Un fichier de test par module : `test/jump.test.js`, `test/crouch.test.js` |

Ce tableau est un point de départ : vérifie l'état réel du code. Si un autre fichier commun devient un point de conflit, trouve son découpage et ajoute une ligne au tableau. Si un découpage est fait partout, retire sa ligne.

Exemple de règle dans `.claude/rules/litter.md` :

```markdown
---
paths:
  - "src/litter*.js"
  - "src/litter/**"
---

# Détritus

- Pour ajouter un détritus, …
```

### Limites

- Le jeu ne change pas : mêmes images, mêmes commandes, mêmes règles. Un changement visible n'a pas sa place ici.
- Garde l'ordre de création et de mise à jour quand il compte (ombres, hauteur de la caméra, tirages de `random.js`), et dis pourquoi dans un commentaire.
- Découper le code ne doit pas découper le rendu : les modèles continuent de partager leur matériau, leur image et leurs draw calls. Pas d'allocation nouvelle à chaque frame.
- `npm test` lance les modules directement dans Node, sans Vite : `import.meta.glob` y échoue. Préfère un index avec des imports explicites.
- Pas d'import circulaire. Un module de données n'importe rien, comme `src/wasteZones.js`.
- Pas de système générique pour un besoin imaginaire. Deux cas réels au minimum avant de créer une abstraction.
- Reste sur les fichiers retenus plus haut. Si un point de conflit demande de réécrire des fichiers sans rapport avec la pull request, ne le fais pas ici : propose à Julien une pull request séparée.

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
3. Compare une capture avant et après le découpage, même scène et même caméra : elle doit être identique.
4. Mesure avec `npm run perf`, comme l'explique le skill [`pull-request`](../pull-request/SKILL.md).
5. Mets à jour la pull request avec ce même skill : captures et mesures de la version finale, niveau de risque réévalué. Ajoute au résumé les conflits réglés et, pour chaque découpage, le nombre de fichiers à modifier avant et après.

## 6. Fusionner

1. Refais `git fetch origin`. Si `main` a avancé, reprends à l'étape 2, puis revérifie ce qui a changé.
2. Pousse, et attends que la CI soit verte sur le dernier commit de la branche. Une CI verte sur un commit plus ancien ne compte pas.
3. Fusionne avec un commit de fusion, comme les précédentes, en donnant le commit vérifié. GitHub refuse alors si la branche a bougé entre-temps :

   ```bash
   gh api -X PUT repos/mothinx/clean-up-crew/pulls/<numéro>/merge -f merge_method=merge -f sha=<commit vérifié>
   ```

4. Vérifie que la publication sur GitHub Pages lancée par la fusion réussit. Si elle échoue, dis-le tout de suite à Julien et propose la correction ou l'annulation.
5. Si d'autres pull requests ouvertes modifient un fichier découpé, préviens les fils qui s'en occupent : quel fichier a bougé, où va maintenant leur code.
6. Réponds à Julien en quelques lignes : ce qui est fusionné, les conflits réglés, ce qui a été découplé et ce qui reste à surveiller.

## Quand s'arrêter et demander

Ne fusionne pas et pose une seule question précise à Julien si :

- les deux côtés d'un conflit se contredisent sur le jeu lui-même (deux règles, deux réglages, deux apparences) et qu'on ne peut pas garder les deux ;
- régler le conflit oblige à retirer une fonctionnalité ou à changer ce que voit le joueur ;
- un test, la CI ou le jeu reste cassé et tu ne trouves pas la cause ;
- un relecteur a demandé une modification qui n'est pas réglée ;
- le découplage fait dépasser le budget de 8,33 ms ou crée une régression de performance que tu ne sais pas corriger.

Un niveau de risque 🔴 High ne suffit pas à s'arrêter : signale-le dans la réponse finale.
