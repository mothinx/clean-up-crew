# Crédits des sons

Tous les sons du jeu sont sous licence [Creative Commons Zero 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr) (CC0) : utilisation libre et gratuite, même commerciale, sans obligation de citer l'auteur. Merci à eux quand même.

La licence a été lue sur la page de chaque son, à la date de téléchargement. Pour vérifier une origine, ouvrir la page du son : le titre, l'auteur et la licence y sont affichés.

| Fichier | Rôle dans le jeu | Titre d'origine | Auteur | Site | Page du son | Licence affichée | Téléchargé le |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `city.mp3` | Ambiance de ville | Small_City_Birds_Distant_Vehicles_Ambient.wav | gokalp_gonen | Freesound | https://freesound.org/people/gokalp_gonen/sounds/640600/ | Creative Commons 0 (CC0 1.0) | 2026-12-31 |
| `washer.mp3` | Nettoyeur haute pression | Pressure Washer | richwise | Freesound | https://freesound.org/people/richwise/sounds/580534/ | Creative Commons 0 (CC0 1.0) | 2026-12-31 |
| `broom.mp3` | Balai | Broom - Sweep, outdoor | Vrymaa | Freesound | https://freesound.org/people/Vrymaa/sounds/734668/ | Creative Commons 0 (CC0 1.0) | 2026-12-31 |
| `mop.mp3` | Serpillière | Swiffer Mopping Tile Floor.wav | blwuens | Freesound | https://freesound.org/people/blwuens/sounds/515158/ | Creative Commons 0 (CC0 1.0) | 2026-12-31 |

## Fichiers téléchargés et modifications

Les fichiers viennent de la version MP3 haute qualité que Freesound propose à l'écoute sur la page du son. Un extrait de chacun a été bouclé par un fondu, filtré dans les graves et ramené au même volume.

| Fichier | Fichier d'origine | Extrait gardé | Autre modification | SHA-256 du fichier d'origine |
| --- | --- | --- | --- | --- |
| `city.mp3` | https://cdn.freesound.org/previews/640/640600_4897512-hq.mp3 | 3 à 63 s | Aucune | `ef766cddb1ebe70abee8b3f0e165cce5573589cd64ed981cb61a7f2c66c8a84d` |
| `washer.mp3` | https://cdn.freesound.org/previews/580/580534_1481531-hq.mp3 | 30 à 40 s | Mono | `c734d96d3eae18880f428ad9a3cb9cadee3e5681555f1c598dca900dd36410d6` |
| `broom.mp3` | https://cdn.freesound.org/previews/734/734668_13973196-hq.mp3 | 0,1 à 4,25 s | Mono, accéléré 1,3 fois | `73babc2b4d89c437049872e4c517b5806a689bcd79070b75f7d8cb89a1e0ea21` |
| `mop.mp3` | https://cdn.freesound.org/previews/515/515158_7195972-hq.mp3 | 8 à 17,5 s | Mono | `d31d61e4a15d075ffca990f0ba66ffc943904578a18d8a4796b02656e2f14f82` |

## Ajouter un son

1. Ouvrir la page du son et vérifier qu'elle affiche bien CC0. Dans le doute, choisir un autre son.
2. Placer le fichier dans `src/sounds/`. Déclarer le son d'un outil dans le fichier de l'outil (`src/tools/`), un autre bruit de fond dans [src/audio.js](src/audio.js).
3. Compléter les deux tableaux ci-dessus. `npm test` échoue si un son n'est pas crédité.
