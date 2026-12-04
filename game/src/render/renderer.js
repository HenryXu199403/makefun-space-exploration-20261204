// The frame: fit the 1024x640 interface to the window, pick the camera for the flight view or the
// whole-reach chart view, then draw the chart, the skiff, its labels and the interface in that order.
// Every screenshot is this same path, so a staged ?shot= scene renders exactly like a played frame.
import { VIEW, WORLD } from '../config.js';
import { chartLabels, drawChart } from './chart.js';
import { drawSkiff } from './skiff.js';
import { drawChartHud, drawHud, drawSummarySheet, drawTitleScreen } from './hud.js';
import { drawEffects, drawHeatVignette } from './fx.js';
import { text } from './ink.js';

const CHART_ZOOM = 0.344;
const CHART_CENTER = { x: WORLD.width / 2, y: WORLD.height / 2, sx: VIEW.width / 2, sy: 326 };

/** The camera for this frame: the skiff-centred flight view, or the whole chart in cosmo view. */
export function cameraFor(game) {
  if (game.view === 'chart') return { ...CHART_CENTER, zoom: CHART_ZOOM };
  const zoom = game.zoom ?? 1;
  const halfW = VIEW.width / (2 * zoom);
  const halfH = VIEW.height / (2 * zoom);
  return {
    x: Math.min(Math.max(game.ship.x, halfW), WORLD.width - halfW),
    y: Math.min(Math.max(game.ship.y, halfH), WORLD.height - halfH),
    sx: VIEW.width / 2,
    sy: VIEW.height / 2,
    zoom,
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    draw(game) {
      const cam = cameraFor(game);
      const project = (wx, wy) => ({
        x: (wx - cam.x) * cam.zoom + cam.sx,
        y: (wy - cam.y) * cam.zoom + cam.sy,
      });
      game.project = project;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#04060c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, VIEW.height);
      ctx.clip();

      // World layer: chart, hazards and skiff in chart units.
      ctx.save();
      ctx.translate(cam.sx, cam.sy);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);
      drawChart(ctx, game, { route: game.screen === 'play' ? game.routeTarget : null });
      drawSkiff(ctx, game.ship, game);
      drawEffects(ctx, game);
      ctx.restore();

      // Names are always set at screen size, so the zoomed-out chart still reads. In the flight
      // view they are kept to the part of the chart no panel covers, so nothing prints through a
      // panel.
      const clear =
        game.zoom !== 1
          ? () => false
          : game.view === 'ship'
            ? (point) => point.x > 272 && point.x < 762 && point.y > 66 && point.y < 464
            : () => true;
      for (const label of chartLabels(game)) {
        const point = project(label.x, label.y);
        if (point.x < -60 || point.x > VIEW.width + 60 || point.y < 0 || point.y > VIEW.height) continue;
        if (!clear(point)) continue;
        text(ctx, label.text, point.x, point.y, { size: 15, color: label.color, align: 'center' });
      }

      // Interface.
      if (game.screen === 'play') {
        if (game.view === 'chart') drawChartHud(ctx, game);
        else drawHud(ctx, game);
      } else if (game.screen === 'title') {
        drawHud(ctx, game);
        drawTitleScreen(ctx, game);
      } else {
        drawHud(ctx, game);
        drawSummarySheet(ctx, game);
      }

      drawHeatVignette(ctx, game);

      // A soft vignette keeps the eye on the chart.
      const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.4, VIEW.width / 2, VIEW.height / 2, VIEW.height * 1.05);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.restore();
    },
  };
}