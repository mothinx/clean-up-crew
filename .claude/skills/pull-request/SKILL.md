---
name: "pull-request"
description: "À utiliser dès qu'une tâche de code est terminée et qu'il faut créer ou mettre à jour une pull request : résumé, captures avant/après, risque, sécurité et performance."
---

# Créer une pull request

Une fois la tâche accomplie, ouvre une pull request vers `main` en suivant ces règles. Ne la fusionne pas toi-même, sauf demande explicite.

## Avant de l'ouvrir

1. Relis tout le diff par rapport à `main` et retire ce qui n'appartient pas à la tâche.
2. Lance le build et les tests qui existent. Note ce qui échoue ou n'a pas été lancé.
3. Si le changement est visible par le joueur, prends les captures « avant » sur `main` et « après » sur la branche : même scène, même caméra, même résolution.
4. Mesure les performances sur `main`, puis sur la branche (voir Performance).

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
Scène, matériel, résolution, type de build, durée et nombre de mesures.

| Métrique | Avant | Après | Écart |
| --- | --- | --- | --- |
| FPS moyen | | | |
| Temps de frame p95 (ms) | | | |
| Mémoire max (Mo) | | | |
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

Entre deux niveaux, prends le plus élevé. Décris des problèmes concrets, pas « risque de bugs ».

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

- Mesure avant et après dans les mêmes conditions : même machine, même scène, même build, au moins 3 mesures, et donne la médiane.
- Pars des métriques du modèle, puis ajoute celles qui correspondent au changement : temps CPU et GPU par frame, draw calls, temps de physique ou d'IA, allocations, temps de chargement, taille du build, latence réseau.
- Signale clairement toute régression de plus de 5 % et explique-la.
- N'invente ni n'estime jamais un chiffre. Si la mesure est impossible, écris « Non mesuré », la raison et comment la faire.
- Si le changement ne peut pas affecter l'exécution du jeu, comme de la documentation, écris « Sans impact sur l'exécution » à la place du tableau.

## Après l'ouverture

Relis la pull request telle qu'elle s'affiche sur GitHub, puis donne son lien avec le niveau de risque et le point principal à vérifier. Si de nouveaux commits changent le comportement, mets à jour les sections concernées.