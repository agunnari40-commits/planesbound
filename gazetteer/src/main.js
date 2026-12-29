import { createGame } from './game.js';

const canvas = document.querySelector('#view');
const root = document.querySelector('#app');

async function boot() {
  let game;
  try {
    game = await createGame(canvas, root);
  } catch (error) {
    const letter = document.querySelector('.letter');
    if (letter) {
      letter.textContent = 'The isle could not start a WebGPU or WebGL 2 renderer in this browser.';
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
}

boot();
