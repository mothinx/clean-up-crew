---
paths:
  - "src/contracts/**"
  - "src/tips/**"
  - "src/balance.js"
  - "src/progress.js"
  - "src/money.*"
---

# Contrats et argent

Julien veut pouvoir ajuster les montants et ajouter des sortes de travail sans toucher au code existant. Une nouveauté = un fichier et une ligne dans une liste. Si un ajout oblige à écrire `if (sorte === …)` dans le tableau des contrats, la paie ou `job.js`, c'est l'interface qu'il faut étendre.

| Pour | Où |
| --- | --- |
| Changer ce que rapporte une tache ou un détritus | [src/balance.js](../../src/balance.js) |
| Changer la prime, le client ou le contenu d'un contrat | Son fichier dans `src/contracts/` |
| Ajouter un contrat | Un fichier, une ligne dans `CONTRACTS` ([index.js](../../src/contracts/index.js)) |
| Ajouter une sorte de travail (réparer, peindre…) | Un fichier, une ligne dans `TASKS` ([tasks/index.js](../../src/contracts/tasks/index.js)) et son système dans `src/main.js` |
| Rendre une tache tenace | `tough(niveau, tache)` dans le fichier du contrat ; le tableau annonce tout seul l'upgrade demandé |
| Ajouter une prime à la paie | Une règle dans [bonuses.js](../../src/contracts/bonuses.js) |
| Donner une demande à un client, ou changer son pourboire | Le champ `wishes` du contrat : { text, tip, granted } |
| Inventer une nouvelle sorte de demande | Une fonction dans [rules.js](../../src/tips/rules.js) |
| Faire parler un client autrement quand on revient | Le champ `visits` du contrat, un élément par retour |
| Réagir à un gain ou à la fin d'un contrat (son, effet, ville) | `job.onComplete(…)` ou `job.onFinish(…)` dans `src/main.js` |
| Payer un gain hors contrat (objet rare…) | `job.earnExtra(texte, montant)` : payé tout de suite, avec sa ligne dans le bilan |
| Ajouter une condition de déblocage | Une fonction dans [requirements.js](../../src/contracts/requirements.js) |

- Le jeu est détendu : une demande oubliée ne retire jamais d'argent et ne s'affiche pas comme un échec.
- `npm test` vérifie que les taches et les détritus de chaque contrat sont bien placés, sauf par rapport aux portes et aux fenêtres : regarder chaque tache posée sur une maison.
- L'écran de paie (`summary.js`) est séparé des règles, et le tableau qui propose les contrats est dans la base (`src/base/contractDoor.js`) : le reste ne touche pas à la page.
- [src/progress.js](../../src/progress.js) est seul à lire et écrire la sauvegarde. Elle contient les identifiants des contrats et des améliorations : ne jamais les renommer.
- La mesure `?perf` joue le contrat `moyen` : la garder stable pour comparer les versions.
