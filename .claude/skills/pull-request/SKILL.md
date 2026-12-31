---
name: "pull-request"
description: "À utiliser dès qu'une tâche de code est terminée et qu'il faut créer ou mettre à jour une pull request : résumé, captures avant/après, risque, sécurité et performance."
---

# Créer une pull request

Une fois la tâche accomplie, ouvre une pull request vers `main` en suivant ces règles. Le niveau de risque décide de la suite : 🟢 Low ou 🟡 Medium, tu la fusionnes toi-même ; 🔴 High, Julien la relit (voir [Après l'ouverture](#après-louverture)).

## Avant de l'ouvrir

1. Relis tout le diff par rapport à `main` et retire ce qui n'appartient pas à la tâche.
2. Lance le build et les tests qui existent. Note ce qui échoue ou n'a pas été lancé.
3. Si le changement est visible par le joueur, prends les captures « avant » sur `main` et « après » sur la branche : même scène, même caméra, même résolution.
4. Mesure la boucle de rendu avec `npm run perf` sur `main`, puis sur la branche (voir Performance).

## Titre

Court et concret : ce qui change, pas comment. Exemple : « Ajouter le double saut du joueur ».

## Description

Utilise ce modèle, dans cet ordre. Garde les lignes d'attribution exigées par le projet ou la session à leur place. Une section qui ne s'applique pas reste présente, avec une phrase qui dit pourquoi.

```markdown
## Résumé
Ce qui change et pourquoi, en 2 à 5 phrases ou puces.
Tests : ce qui a été lancé et le résultat.

## Captures d'écran
| Avant | Après |
| --- | --- |
| image | image |

## Risque : 🟢 Low | 🟡 Medium | 🔴 High
Ce qui pourrait mal se passer si cette pull request était fusionnée sur main sans review, les parties du jeu touchées et comment revenir en arrière.

## Sécurité
Les points à regarder en priorité, avec le fichier et la ligne.

## Performance
Mode : AVEC GPU | SANS GPU (rendu logiciel). Machine, carte graphique, résolution, nombre de mesures.
Verdict : tient | ne tient pas | non vérifié pour le budget de 8,33 ms par frame (120 FPS).

| Métrique | Avant | Après | Écart | Budget 120 FPS |
| --- | --- | --- | --- | --- |
| Boucle CPU, médiane (ms) | | | | 8,33 |
| Boucle CPU, p95 (ms) | | | | 8,33 |
| GPU, médiane (ms) | | | | 8,33 |
| GPU, p95 (ms) | | | | 8,33 |
| Draw calls par frame, max | | | | Sans objet |
```

## Captures d'écran

- Obligatoires si le changement est visible par le joueur : rendu, interface, animation, niveau.
- Pour un mouvement ou une animation, préfère un GIF ou une courte vidéo.
- Pour un élément nouveau, montre le même endroit sans lui dans « avant ».
- Vérifie que les images s'affichent dans la pull request.
- Si une capture est impossible, dis-le et explique pourquoi. Ne la remplace jamais par une image inventée.

## Niveau de risque

Choisis un seul niveau, garde son emoji de couleur dans le titre de la section (exemple : `## Risque : 🟢 Low`) et justifie-le :

- 🟢 **Low** : documentation, texte ou changement isolé, facile à annuler, sans effet sur le reste du jeu.
- 🟡 **Medium** : change une mécanique, une interface ou du code partagé ; un bug gênerait le joueur sans bloquer le jeu.
- 🔴 **High** : touche au moteur, à la boucle de jeu, aux sauvegardes, au réseau, aux dépendances majeures ou aux données ; peut faire planter le jeu ou perdre une progression.

Ce niveau décide si Julien relit la pull request avant la fusion : une Low ou une Medium part sur `main` sans relecture. Ne le baisse jamais pour pouvoir fusionner. Entre deux niveaux, prends le plus élevé. Décris des problèmes concrets, pas « risque de bugs ».

## Sécurité

Signale ce que le diff touche vraiment, par exemple :

- secrets, clés ou jetons dans le code ou l'historique ;
- dépendances ajoutées ou mises à jour ;
- données non fiables : saisies, fichiers de sauvegarde, mods, messages réseau ;
- comptes, permissions, données personnelles ;
- triche possible : score ou état du jeu décidé côté client ;
- scripts de build et CI.

Pour chaque point : où regarder, et quoi vérifier. S'il n'y a rien, écris ce que tu as contrôlé.

## Performance

L'objectif est 120 FPS : à chaque frame, la boucle de rendu a **8,33 ms** (1000 / 120). La mesure principale est le temps réellement passé dans cette boucle, en ms, jamais les FPS. Les FPS sont plafonnés par l'écran : ils ne montrent un ralentissement qu'une fois le budget déjà dépassé.

### Mesurer

Le test est dans le jeu ([src/perf.js](../../../src/perf.js)), chargé seulement avec `?perf` à la fin de l'adresse. Il rejoue un trajet fixe de 10 s de jeu, jet d'eau actif, après un passage d'échauffement non mesuré. Le trajet est toujours le même : les mesures d'une même machine se comparent.

- **Claude** : `npm run perf` compile le jeu, lance ce test dans Chrome et affiche le résultat ([scripts/measure-render-loop.mjs](../../../scripts/measure-render-loop.mjs)). Lance-le sur `main` puis sur la branche. Dans la sandbox, il fait 3 mesures dans une petite image : prends la médiane.
- **Julien** : ouvrir https://mothinx.github.io/clean-up-crew/?perf, une douzaine de secondes, rien à installer. Cette adresse montre `main`, donc seulement ce qui est déjà fusionné.
- **Boucle CPU** : durée de chaque appel de la boucle (logique du jeu et envoi des commandes de rendu).
- **GPU** : temps de calcul de la carte graphique pour la même frame. CPU et GPU travaillent en parallèle : chacun doit tenir dans 8,33 ms.
- « Entre deux frames » dépend de l'écran : ne l'utilise pas pour juger un changement.
- Si le changement touche une autre scène ou un autre outil, mesure-le aussi et dis comment.
- Ajoute les métriques propres au changement : mémoire, temps de chargement, taille du build, latence réseau.

### Avec ou sans GPU

Le résultat indique « logiciel, sans GPU » quand il n'y a pas de carte graphique. Écris toujours le mode, et ne compare jamais des chiffres venant de deux machines ou de deux modes.

- **Avec GPU** (ordinateur) : compare CPU et GPU au budget et donne le verdict.
- **Sans GPU** (sandbox cloud) : le processeur dessine l'image à la place de la carte graphique. Compare seulement avant et après : boucle CPU et draw calls. Écris « Non mesuré : pas de GPU » pour le GPU et le verdict « non vérifié ». Si le changement touche le rendu (shaders, ombres, textures, résolution), dis dans la pull request qu'il faudra le mesurer sur un ordinateur avec GPU.

Sur l'ordinateur de Julien, **un seul lancement** suffit : compare-le au budget et à la référence ci-dessous. Ne relance pas le jeu pour affiner les chiffres.

### Interpréter

- Le chronomètre est précis à 0,1 ms et les mesures varient d'une fois à l'autre. Signale une régression quand l'écart dépasse à la fois 0,2 ms et la variation entre les mesures, s'il y en a plusieurs, et explique-la.
- Signale toujours un p95 au-dessus de 8,33 ms avec GPU, et toute hausse des draw calls.
- N'invente ni n'estime jamais un chiffre. Si la mesure est impossible, écris « Non mesuré », la raison et comment la faire.
- Si le changement ne peut pas affecter l'exécution du jeu, comme de la documentation, écris « Sans impact sur l'exécution » à la place du tableau.

### Référence sur l'ordinateur de Julien

Mesurée le 31 décembre 2026 sur `main` (61ff50c), avec un script externe de même méthode et un trajet proche : Radeon RX 9070 XT, Ryzen 7 9800X3D, Windows 11, Chrome 159, 3440 × 1440, écran 120 Hz, marche dans la rue avec le jet d'eau, 3 mesures de 10 s.

| Métrique | Médiane, selon la mesure | p95, selon la mesure | Budget 120 FPS |
| --- | --- | --- | --- |
| Boucle CPU (ms) | 0,3 à 0,4 | 0,5 à 0,8 | 8,33 |
| Rendu GPU (ms) | 0,32 à 0,39 | 0,43 | 8,33 |

C'est un ordre de grandeur de la marge disponible. Il sert de repère pour une mesure sur cet ordinateur, jamais pour une mesure en sandbox.

## Après l'ouverture

1. Relis la pull request telle qu'elle s'affiche sur GitHub.
2. Selon le niveau de risque :
   - 🟢 **Low** ou 🟡 **Medium** : continue tout de suite avec le skill [`merge-pull-request`](../merge-pull-request/SKILL.md), jusqu'à la fusion, sans attendre de demande.
   - 🔴 **High** : ne fusionne pas. Donne à Julien le lien, ce qui rend la pull request High et le point principal à vérifier, puis attends sa décision.
3. Si de nouveaux commits changent le comportement, mets à jour les sections concernées, niveau de risque compris.