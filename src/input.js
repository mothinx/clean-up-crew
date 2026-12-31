// On lit la position physique des touches (event.code) : ZQSD sur AZERTY et WASD sur QWERTY
// sont les mêmes touches, et 1, 2, 3 marchent sans Maj.
const MOVES = {
  KeyW: [0, 1], ArrowUp: [0, 1],
  KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const SENSITIVITY = 0.0022;

export class Input {
  /** `active` : fonction qui dit si la partie est en cours. */
  constructor({ active, onLook, onCrouch, onJump, onSelectTool, onCycleTool, onInteract }) {
    this.keys = new Set();
    this.using = false;

    addEventListener('keydown', (event) => {
      if (!active()) return;
      const digit = /^(?:Digit|Numpad)([123])$/.exec(event.code);
      if (digit) onSelectTool(Number(digit[1]) - 1);
      if (event.code === 'KeyE' && !event.repeat) onInteract();
      if (event.code === 'KeyC' && !event.repeat) onCrouch();
      if (event.code === 'Space' && !event.repeat) onJump();
      if (event.code in MOVES || event.code === 'Space') event.preventDefault();
      this.keys.add(event.code);
    });
    addEventListener('keyup', (event) => this.keys.delete(event.code));
    addEventListener('mousedown', (event) => {
      if (active() && event.button === 0) this.using = true;
    });
    addEventListener('mouseup', (event) => {
      if (event.button === 0) this.using = false;
    });
    addEventListener('mousemove', (event) => {
      if (active()) onLook(event.movementX * SENSITIVITY, event.movementY * SENSITIVITY);
    });
    addEventListener('wheel', (event) => {
      if (active() && event.deltaY) onCycleTool(Math.sign(event.deltaY));
    }, { passive: true });
    addEventListener('blur', () => this.release());
  }

  release() {
    this.keys.clear();
    this.using = false;
  }

  get running() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  /** Direction voulue : x vers la droite, y vers l'avant, de longueur 0 ou 1. */
  get direction() {
    let x = 0;
    let y = 0;
    for (const key of this.keys) {
      x += MOVES[key]?.[0] ?? 0;
      y += MOVES[key]?.[1] ?? 0;
    }
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }
}
