const veil = document.createElement('div');
veil.id = 'fade';
Object.assign(veil.style, { position: 'fixed', inset: 0, background: '#0b141c', opacity: 0, pointerEvents: 'none' });
document.getElementById('game').after(veil);

/** Ouvre sur un nouveau lieu depuis un écran noir. */
export function fadeIn() {
  veil.getAnimations().forEach((animation) => animation.cancel());
  veil.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
}
