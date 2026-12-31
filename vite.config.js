import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : le jeu marche à la racine comme sous /clean-up-crew/ sur GitHub Pages.
  base: './',
  // three.js pèse à lui seul plus que le seuil d'alerte par défaut (500 ko).
  build: { chunkSizeWarningLimit: 800 },
});
