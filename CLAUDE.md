# Clean Up Crew

Jeu vidéo en cours de développement : un jeu 3D à la première personne où l'on nettoie un quartier. Three.js, compilé avec Vite, sans moteur de jeu.

## Commandes

- `npm install`, puis `npm run dev` : jouer en local.
- `npm test` : tests de la logique (nettoyage, collisions, sol plat sous les taches).
- `npm run build` : version publiée, dans `dist/`.
- Mesurer les performances : ouvrir le jeu avec `?perf` (en ligne : https://mothinx.github.io/clean-up-crew/?perf), fenêtre au premier plan. Une mesure d'une dizaine de secondes sur un trajet fixe, puis les temps CPU et GPU par frame s'affichent, à comparer au budget de 8,33 ms (120 FPS). Un script lit le résultat dans `window.__perf`.
- `npm run perf` : compile le jeu, lance ce même test dans Chrome et affiche le résultat dans le terminal.

Chaque fusion sur `main` republie le jeu sur GitHub Pages ([deploy.yml](.github/workflows/deploy.yml)).

## Règles du code

Chaque sujet (outils, détritus, taches, ville, boucle de jeu) a ses règles dans un fichier de [.claude/rules/](.claude/rules/), chargé quand on touche aux fichiers concernés. Ajouter une règle là-bas, pas ici : seules les règles valables partout restent dans cette liste.

- Lire les touches avec `event.code` (position physique), jamais `event.key` : le jeu doit marcher en AZERTY et en QWERTY.
- Les textures sont dessinées par le code, sans fichier image.
- `npx vite build --mode e2e` expose `window.__game` pour piloter le jeu depuis un test ; la version publiée ne l'a pas.

## Skills du projet

Une fois une tâche terminée, enchaîner sans attendre de demande : ouvrir la pull request avec `pull-request`, puis, si son risque est 🟢 Low ou 🟡 Medium, la fusionner avec `merge-pull-request`. Seules les 🔴 High attendent la relecture de Julien.

- **`pull-request`** ([.claude/skills/pull-request/SKILL.md](.claude/skills/pull-request/SKILL.md))
  - **Quand l'utiliser** : dès qu'une tâche est terminée, avant de créer une pull request, et à chaque mise à jour d'une pull request ouverte.
  - **Pourquoi** : pour que chaque pull request permette de décider vite et sans surprise si elle peut aller sur `main`. Elle contient toujours un résumé, des captures avant/après si le changement est visible par le joueur, un niveau de risque (low, medium ou high), les points de sécurité à regarder et le temps de la boucle de rendu avant/après, comparé au budget de 120 FPS (8,33 ms).
- **`merge-pull-request`** ([.claude/skills/merge-pull-request/SKILL.md](.claude/skills/merge-pull-request/SKILL.md))
  - **Quand l'utiliser** : dès qu'une pull request de risque Low ou Medium est créée, ou quand Julien demande une fusion. Une pull request High n'est fusionnée que s'il le demande.
  - **Pourquoi** : pour que chaque fusion rende la suivante plus facile. Le skill règle les conflits, découpe les fichiers qui en provoquent à répétition (un modèle ou une fonctionnalité de plus = un fichier de plus), améliore le code touché, vérifie le jeu, puis fusionne.
