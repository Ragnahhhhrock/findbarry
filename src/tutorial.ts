import { WRONG_TAP_PENALTY } from './levels';
import type { Palette } from './palettes';
import { barryLook, fakeLook, type Look, randomLook } from './person';
import { mulberry32 } from './rng';

/** Each step is a small looping scene. The motion itself lives in tutorial.css. */
export const STEPS = [
  { id: 'meet', title: 'This is Barry', text: 'Only he has all three: yellow bucket hat, teal jumper and moustache.' },
  { id: 'zoom', title: 'Look closer', text: 'Pinch or scroll to zoom. Drag to look around.' },
  { id: 'tap', title: 'Tap him', text: 'Spot Barry before the clock runs out.' },
  { id: 'wrong', title: 'Watch for fakes', text: `No moustache? Not Barry. A wrong tap costs ${WRONG_TAP_PENALTY} seconds.` },
] as const;

/** Where the crowd stands, as percentages of the scene. Barry and the fake have their own spots. */
const CROWD = [[9, 40], [25, 30], [41, 42], [60, 28], [91, 38], [14, 72], [33, 88], [84, 88], [95, 70], [53, 96]];
const BARRY = [70, 62], FAKE = [35, 64];

type Draw = (look: Look) => HTMLCanvasElement;

export function tutorialScene(step: number, palette: Palette, draw: Draw): HTMLElement {
  const { id } = STEPS[step];
  const scene = document.createElement('div');
  scene.className = `demo demo-${id}`;
  scene.setAttribute('aria-hidden', 'true');

  const stand = (parent: Element, look: Look, [x, y]: number[], name = '') => {
    const spot = document.createElement('div');
    spot.className = `who ${name}`;
    spot.style.cssText = `left:${x}%;top:${y}%;z-index:${Math.round(y)}`;
    spot.append(draw(look));
    parent.append(spot);
  };

  if (id === 'meet') {
    stand(scene, barryLook(palette), [50, 94], 'barry');
    scene.insertAdjacentHTML('beforeend', '<b class="tag t1">Hat</b><b class="tag t2">Moustache</b><b class="tag t3">Jumper</b>');
    return scene;
  }

  const crowd = document.createElement('div');
  crowd.className = 'crowd';
  crowd.innerHTML = '<i class="path"></i>';
  // The same seed each time, so the crowd stays put from one step to the next.
  const rng = mulberry32(12);
  for (const spot of CROWD) stand(crowd, { ...randomLook(rng, palette), balloon: null }, spot);
  stand(crowd, fakeLook(rng, palette), FAKE, 'fake');
  stand(crowd, barryLook(palette), BARRY, 'barry');
  scene.append(crowd);
  const overlay: Record<string, string> = {
    zoom: '<i class="finger f1"></i><i class="finger f2"></i>',
    tap: '<i class="finger f1"></i><b class="tag">Found him!</b>',
    wrong: `<i class="clock"><i></i></i><i class="finger f1"></i><b class="tag">−${WRONG_TAP_PENALTY}s</b>`,
  };
  scene.insertAdjacentHTML('beforeend', overlay[id]);
  return scene;
}
