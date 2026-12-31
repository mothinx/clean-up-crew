// Sons du jeu. Origine et licence de chaque fichier : CREDITS.md.
// Un son : url du fichier et level, son niveau entre 0 et 1. Ceux des outils sont dans src/tools/.
const CITY = { url: new URL('./sounds/city.mp3', import.meta.url), level: 0.35 };
const FADE = 0.05; // Constante de temps des fondus, en secondes : évite les clics.
const DEFAULT_VOLUME = 0.7;
const STORAGE_KEY = 'clean-up-crew-volume';

export function parseVolume(text) {
  const value = text === null || text === '' ? NaN : Number(text);
  return value >= 0 && value <= 1 ? value : DEFAULT_VOLUME;
}

function readVolume() {
  try {
    return parseVolume(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_VOLUME; // Stockage bloqué par le navigateur.
  }
}

/** Ambiance de ville et bruit de l'outil. Un son absent ou illisible n'empêche jamais de jouer. */
export class Sounds {
  #context = null;
  #master = null;
  #loops = new Map();
  #action = null;
  #playing = false;
  volume = readVolume();

  /** `actions` : sons des actions du joueur, chargés avec l'ambiance. */
  constructor(actions) {
    this.actions = actions;
  }

  /** À appeler depuis un clic : le navigateur refuse le son avant une action du joueur. */
  start() {
    if (this.#context) {
      this.#context.resume().catch(() => {});
      return;
    }
    try {
      this.#context = new AudioContext();
    } catch (error) {
      console.warn('Le son est indisponible.', error);
      return;
    }
    this.#master = this.#context.createGain();
    this.#master.gain.value = 0;
    this.#master.connect(this.#context.destination);
    this.#fadeMaster();
    for (const sound of [CITY, ...this.actions]) {
      this.#load(sound).catch((error) => console.warn(`Son non chargé : ${sound.url}`, error));
    }
  }

  async #load(sound) {
    const response = await fetch(sound.url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await this.#context.decodeAudioData(await response.arrayBuffer());
    this.#loops.set(sound, { buffer });
    if (sound === CITY || sound === this.#action) this.#play(sound);
  }

  // Une boucle repart du début à chaque fois : le bruit suit aussitôt le clic.
  #play(sound) {
    const loop = this.#loops.get(sound);
    if (!loop) return; // Aucun son, ou pas encore chargé : #load le lancera.
    loop.gain = this.#context.createGain();
    loop.gain.gain.value = 0;
    loop.gain.connect(this.#master);
    loop.source = this.#context.createBufferSource();
    loop.source.buffer = loop.buffer;
    loop.source.loop = true;
    loop.source.connect(loop.gain);
    loop.source.start();
    this.#fade(loop.gain, sound.level);
  }

  #stop(sound) {
    const loop = this.#loops.get(sound);
    if (!loop?.source) return;
    this.#fade(loop.gain, 0);
    loop.source.stop(this.#context.currentTime + FADE * 8);
    loop.source = null;
  }

  #fade(gain, value) {
    gain.gain.setTargetAtTime(value, this.#context.currentTime, FADE);
  }

  #fadeMaster() {
    if (this.#master) this.#fade(this.#master, this.#playing ? this.volume : 0);
  }

  /** Silence dans les menus. */
  setPlaying(playing) {
    this.#playing = playing;
    if (!playing) this.setAction(null);
    this.#fadeMaster();
  }

  /** Son de l'action en cours, ou null. Appelée à chaque frame, n'agit que sur un changement. */
  setAction(sound) {
    if (sound === this.#action) return;
    this.#stop(this.#action);
    this.#action = sound;
    this.#play(sound);
  }

  setVolume(volume) {
    this.volume = volume;
    this.#fadeMaster();
    try {
      localStorage.setItem(STORAGE_KEY, volume);
    } catch {
      // Stockage bloqué : le réglage vaut pour cette partie.
    }
  }
}
