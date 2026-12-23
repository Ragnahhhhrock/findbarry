/**
 * Films promo/index.html and writes the finished video.
 *
 *   npm install --no-save playwright-core @fontsource/nunito
 *   node promo/render.mjs out.mp4              the whole video (needs ffmpeg and Chrome)
 *   node promo/render.mjs stills/ 0 45 120     only these frames, as pictures
 *   node promo/render.mjs cover.jpg thumb      the thumbnail
 *
 * Add --wide for the 1920x1080 version. The usual size is 1080x1920.
 * CHROME sets the browser to use.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.PROMO_MODULES ? resolve(process.env.PROMO_MODULES, 'x.js') : import.meta.url);
const { chromium } = require('playwright-core');
const fonts = dirname(require.resolve('@fontsource/nunito/package.json'));
const wide = process.argv.includes('--wide');
const [out, ...only] = process.argv.slice(2).filter(a => a !== '--wide');
const WORKERS = 4;

const server = await createServer({
  root, configFile: false, logLevel: 'warn',
  server: { port: 5199, hmr: false, fs: { strict: false } },
  plugins: [{
    name: 'promo',
    transform(code, id) {
      // Bigger character art than the game needs, for the close-ups.
      if (id.endsWith('/src/atlas.ts')) return code.replace('const SCALE = 5;', 'const SCALE = 12;').replace('const PARTS =', 'export const PARTS =');
    },
    transformIndexHtml: html => html.replace('</head>', `<style>${[800, 900].map(w =>
      `@font-face{font-family:Nunito;font-weight:${w};src:url(/@fs${fonts}/files/nunito-latin-${w}-normal.woff2)}`).join('')}</style></head>`),
  }],
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined, channel: process.env.CHROME ? undefined : 'chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function openPage() {
  const page = await browser.newPage({ viewport: wide ? { width: 768, height: 432 } : { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
  page.on('pageerror', e => console.error(e));
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
  await page.goto('http://localhost:5199/promo/index.html' + (wide ? '?wide' : ''));
  await page.waitForFunction(() => window.promo, null, { timeout: 120000 });
  return page;
}
async function film(frames, dir) {
  const page = await openPage();
  for (const n of frames) {
    await page.evaluate(i => window.promo.frame(i), n);
    await page.screenshot({ path: join(dir, `${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 96 });
  }
  await page.close();
}

if (only[0] === 'thumb') {
  const page = await openPage();
  await page.evaluate(() => window.promo.thumb());
  await page.screenshot({ path: out, type: 'jpeg', quality: 93 });
} else if (only.length) {
  mkdirSync(out, { recursive: true });
  if (only[0] === 'scenes') {
    const page = await openPage();
    for (let i = 0; i < await page.evaluate(() => window.promo.shots.length); i++) {
      await page.evaluate(n => window.promo.stage(n), i);
      await page.screenshot({ path: join(out, `scene-${i}.jpg`), type: 'jpeg' });
    }
  } else await film(only.map(Number).sort((a, b) => a - b), out);
} else {
  const work = mkdtempSync(join(tmpdir(), 'barry-promo-'));
  const page = await openPage();
  const { frames, fps } = await page.evaluate(() => ({ frames: window.promo.frames, fps: window.promo.fps }));
  writeFileSync(join(work, 'sound.pcm'), Buffer.from(await page.evaluate(() => window.promo.soundtrack()), 'base64'));
  await page.close();
  const size = Math.ceil(frames / WORKERS);
  await Promise.all(Array.from({ length: WORKERS }, (_, w) =>
    film(Array.from({ length: size }, (_, i) => w * size + i).filter(n => n < frames), work)));
  const seconds = frames / fps;
  const { status } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(work, '%04d.jpg'),
    '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', join(work, 'sound.pcm'),
    // Phone speakers lose the deep bass, so trim it and lift the piano and drums.
    '-af', `highpass=f=50,bass=g=-5:f=140,treble=g=5:f=2200,acompressor=threshold=-30dB:ratio=3.5:attack=8:release=220:makeup=8dB,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,afade=t=out:st=${seconds - 0.7}:d=0.7`,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-c:a', 'aac', '-b:a', '192k', '-t', String(seconds), '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (status) process.exitCode = 1;
}
await browser.close();
await server.close();
