// Sons du jeu. Origine et licence de chaque fichier : CREDITS.md.
// Un son : url du fichier, level, son niveau entre 0 et 1, et pour un son bref, au besoin, delay, son retard en secondes.
// Ceux des outils sont dans src/tools/, ceux des récompenses dans src/rewards.js.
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

/** Ambiance de ville, bruit de l'outil et sons brefs. Un son absent ou illisible n'empêche jamais de jouer. */
export class Sounds {
  #context = null;
  #master = null; // Volume choisi par le joueur.
  #game = null; // Sons coupés dans les menus. Les sons brefs n'y passent pas.
  #loaded = new Map();
  #action = null;
  #playing = false;
  volume = readVolume();

  /** `sounds` : tous les sons à charger avec l'ambiance, en boucle ou brefs. */
  constructor(sounds) {
    this.sounds = sounds;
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
    this.#master.gain.value = this.volume;
    this.#master.connect(this.#context.destination);
    this.#game = this.#context.createGain();
    this.#game.gain.value = 0;
    this.#game.connect(this.#master);
    this.#fadeGame();
    for (const sound of [CITY, ...this.sounds]) {
      this.#load(sound).catch((error) => console.warn(`Son non chargé : ${sound.url}`, error));
    }
  }

  async #load(sound) {
    const response = await fetch(sound.url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await this.#context.decodeAudioData(await response.arrayBuffer());
    this.#loaded.set(sound, { buffer });
    if (sound === CITY || sound === this.#action) this.#play(sound);
  }

  // Une boucle repart du début à chaque fois : le bruit suit aussitôt le clic.
  #play(sound) {
    const loop = this.#loaded.get(sound);
    if (!loop) return; // Aucun son, ou pas encore chargé : #load le lancera.
    loop.gain = this.#context.createGain();
    loop.gain.gain.value = 0;
    loop.gain.connect(this.#game);
    loop.source = this.#context.createBufferSource();
    loop.source.buffer = loop.buffer;
    loop.source.loop = true;
    loop.source.connect(loop.gain);
    loop.source.start();
    this.#fade(loop.gain, sound.level);
  }

  #stop(sound) {
    const loop = this.#loaded.get(sound);
    if (!loop?.source) return;
    this.#fade(loop.gain, 0);
    loop.source.stop(this.#context.currentTime + FADE * 8);
    loop.source = null;
  }

  #fade(gain, value) {
    gain.gain.setTargetAtTime(value, this.#context.currentTime, FADE);
  }

  #fadeGame() {
    if (this.#game) this.#fade(this.#game, this.#playing ? 1 : 0);
  }

  /** Joue un son bref une fois, même dans un menu. Pas encore chargé, il est ignoré : en retard, il n'aurait plus de sens. */
  playOnce(sound) {
    const loaded = this.#loaded.get(sound);
    if (!loaded) return;
    const gain = this.#context.createGain();
    gain.gain.value = sound.level;
    gain.connect(this.#master);
    const source = this.#context.createBufferSource();
    source.buffer = loaded.buffer;
    source.connect(gain);
    source.start(this.#context.currentTime + (sound.delay ?? 0));
  }

  /** Coupe l'ambiance et l'outil dans les menus. */
  setPlaying(playing) {
    this.#playing = playing;
    if (!playing) this.setAction(null);
    this.#fadeGame();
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
    if (this.#master) this.#fade(this.#master, volume);
    try {
      localStorage.setItem(STORAGE_KEY, volume);
    } catch {
      // Stockage bloqué : le réglage vaut pour cette partie.
    }
  }
}
