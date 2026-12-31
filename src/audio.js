// Sons du jeu. Origine et licence de chaque fichier : CREDITS.md.
const FILES = {
  city: new URL('./sounds/city.mp3', import.meta.url),
  washer: new URL('./sounds/washer.mp3', import.meta.url),
  broom: new URL('./sounds/broom.mp3', import.meta.url),
  mop: new URL('./sounds/mop.mp3', import.meta.url),
};
const LEVELS = { city: 0.35, washer: 0.5, broom: 0.7, mop: 0.7 };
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
  #loops = {};
  #tool = null;
  #playing = false;
  volume = readVolume();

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
    for (const name of Object.keys(FILES)) {
      this.#load(name).catch((error) => console.warn(`Son « ${name} » non chargé.`, error));
    }
  }

  async #load(name) {
    const response = await fetch(FILES[name]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await this.#context.decodeAudioData(await response.arrayBuffer());
    this.#loops[name] = { buffer };
    if (name === 'city' || name === this.#tool) this.#play(name);
  }

  // Une boucle repart du début à chaque fois : le bruit de l'outil suit aussitôt le clic.
  #play(name) {
    const loop = this.#loops[name];
    if (!loop) return; // Pas encore chargé : #load le lancera.
    loop.gain = this.#context.createGain();
    loop.gain.gain.value = 0;
    loop.gain.connect(this.#master);
    loop.source = this.#context.createBufferSource();
    loop.source.buffer = loop.buffer;
    loop.source.loop = true;
    loop.source.connect(loop.gain);
    loop.source.start();
    this.#fade(loop.gain, LEVELS[name]);
  }

  #stop(name) {
    const loop = this.#loops[name];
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
    if (!playing) this.setTool(null);
    this.#fadeMaster();
  }

  /** `id` : outil en train de nettoyer, ou null. Appelée à chaque frame, n'agit que sur un changement. */
  setTool(id) {
    if (id === this.#tool) return;
    this.#stop(this.#tool);
    this.#tool = id;
    this.#play(id);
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
