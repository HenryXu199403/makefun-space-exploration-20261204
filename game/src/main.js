// The entry point: keyboard state, the fixed-step loop, the two views, and the ?shot= hook that
// hands a scene to the same rules. Nothing here decides game state; it only turns keys into thrust.
import { RUN_SECONDS, STEP } from './config.js';
import { createGame, launch, nextErrand, resetGame, stepGame } from './game.js';
import { createRenderer } from './render/renderer.js';
import { stageShot } from './shots.js';
import { surveyShare } from './world.js';

const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const UP = new Set(['KeyW', 'ArrowUp']);
const DOWN = new Set(['KeyS', 'ArrowDown']);
const HELD = [LEFT, RIGHT, UP, DOWN];

function createInput() {
  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (HELD.some((keys) => keys.has(event.code))) {
      held.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (HELD.some((keys) => keys.has(event.code))) {
      held.delete(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => held.clear());
  return {
    thrust() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        if (LEFT.has(code)) x -= 1;
        else if (RIGHT.has(code)) x += 1;
        else if (UP.has(code)) y -= 1;
        else if (DOWN.has(code)) y += 1;
      }
      const length = Math.hypot(x, y);
      return length > 1 ? { x: x / length, y: y / length } : { x, y };
    },
  };
}

function start() {
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const verdict = document.getElementById('verdict');
  const game = createGame(1);
  const renderer = createRenderer(canvas);
  const input = createInput();

  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) {
    stageShot(shot, game);
    game.frozen = true;
    // A finished scene writes its verdict now, not on the first frame, so a headless run can wait
    // for the end-sheet text before it takes the picture.
    if (verdict && (game.screen === 'won' || game.screen === 'lost') && game.grade) {
      verdict.textContent = `GRADE ${game.grade.letter} · GRADE POINTS ${game.grade.points} · RUN SCORE ${game.score}`;
    }
  }

  const restart = () => {
    resetGame(game, game.seed);
    launch(game);
  };

  window.addEventListener('keydown', (event) => {
    if (game.screen === 'title') {
      launch(game);
      return;
    }
    if (game.screen === 'won' || game.screen === 'lost') {
      restart();
      return;
    }
    if (event.code === 'KeyM') game.view = game.view === 'ship' ? 'chart' : 'ship';
  });
  window.addEventListener('pointerdown', () => {
    if (game.screen === 'title') launch(game);
    else if (game.screen === 'won' || game.screen === 'lost') restart();
  });

  let last = performance.now();
  let carry = 0;
  let announced = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!game.frozen) {
      carry += elapsed;
      while (carry >= STEP) {
        game.routeTarget = nextErrand(game);
        stepGame(game, STEP, game.screen === 'play' ? input.thrust() : { x: 0, y: 0 });
        carry -= STEP;
      }
    }
    renderer.draw(game);
    if (verdict && (game.screen === 'won' || game.screen === 'lost') && !verdict.textContent && game.grade) {
      verdict.textContent = `GRADE ${game.grade.letter} · GRADE POINTS ${game.grade.points} · RUN SCORE ${game.score}`;
    }

    if (now - announced > 700) {
      announced = now;
      const share = surveyShare(game.world);
      const lit = game.world.beacons.filter((beacon) => beacon.lit).length;
      const remaining = Math.max(0, RUN_SECONDS - game.clock);
      const errand = nextErrand(game);
      status.textContent =
        game.screen === 'play'
          ? `Ember ${game.ember}. Time left ${remaining.toFixed(0)} seconds. Beacons lit ${lit} of 4. Bodies surveyed ${share.surveyed} of ${share.total}. ${errand ? `Next: ${errand.name}.` : 'The gate is open.'}`
          : game.screen === 'title'
            ? 'Emberwake: a chart of the Cinder Reach. Press any key to launch.'
            : `Sweep closed, grade ${game.grade?.letter ?? 'C'}. Press any key to fly again.`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();