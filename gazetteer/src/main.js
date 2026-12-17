import { createGame } from './game.js';

const canvas = document.querySelector('#view');
const root = document.querySelector('#app');

let game;
try {
  game = createGame(canvas, root);
} catch (error) {
  const letter = document.querySelector('.letter');
  if (letter) {
    letter.textContent = 'WebGL did not start, so the isle cannot be drawn in this browser.';
  }
  throw error;
}

window.__gazetteer = game;
window.addEventListener('resize', () => game.resize());

const loop = (now) => {
  game.tick(now);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
