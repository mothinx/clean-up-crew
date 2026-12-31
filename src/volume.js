import './volume.css';

/** Réglage du volume, placé dans le menu au-dessus du bouton Jouer. */
export function createVolumeControl(sounds) {
  const slider = document.createElement('input');
  Object.assign(slider, { id: 'volume', type: 'range', min: 0, max: 1, step: 0.05, value: sounds.volume });
  slider.addEventListener('input', () => sounds.setVolume(slider.valueAsNumber));
  const label = document.createElement('label');
  label.id = 'sound';
  label.append('Volume du son', slider);
  document.getElementById('play').before(label);
}
