# Find Barry

A mobile-first hidden-character game. Spot Barry in a busy isometric crowd before the clock runs out.

Part of [30 Products 30 Days](https://30products30days.com).

## Status

Twenty-six rounds, each in a different place and time: from a park, a zoo and a ski slope to the Stone Age,
Ancient Rome, a pirate port and a moon base. Some rounds have several real Barrys, and all of them must be found.

The spotting rule: Barry has a yellow bucket hat, a teal jumper and a moustache (in the past and the future, whatever yellow hat and teal top suit the time). Nobody else has all three.
When he is in disguise he changes the hat or the jumper, and keeps the moustache and the other item. In those
rounds nobody else pairs a moustache with either one.

## Run it

```
npm install
npm run dev:api   # the shared scoreboard, in a second terminal (run npm run build once first)
npm run dev
```

`npm run build` type-checks and writes the site to `dist/`.
`npm run deploy` publishes to Cloudflare at findbarry.30products30days.com, and needs a signed-in Wrangler.

Google Analytics needs `VITE_GA_ID` in `.env.production.local` (see `.env.example`). It only runs on the live site.

## Where things are

| File | What it holds |
|---|---|
| `src/levels.ts` | Difficulty settings for each round |
| `src/palettes.ts` | The Picnic colour palette |
| `src/scenes/` | One file for each place, with shared drawing helpers in `kit.ts` |
| `src/points.ts`, `src/scores.ts` | Scoring, and the link to the shared scoreboard |
| `worker/` | The scoreboard: high scores and the number of times Barry has been found |
| `src/person.ts` | Character looks, including lookalikes, fakes and disguises |
| `src/world.ts` | Crowd movement, animals and distractions |
| `src/tutorial.ts`, `src/tutorial.css` | The animated "How to play" steps |
| `src/camera.ts` | Pinch, pan, wheel zoom and taps |
| `src/analytics.ts` | Google Analytics loader and game events |
| `src/audio.ts` | Generated lo-fi music and sound effects |
| `promo/` | The portrait and wide promo videos, and the script that films them from the game's own scenes (`promo/render.mjs`) |
