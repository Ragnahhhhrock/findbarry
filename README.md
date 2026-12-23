# Find Barry

A mobile-first hidden-character game. Spot Barry in a busy isometric crowd before the clock runs out.

Part of [30 Products 30 Days](https://30products30days.com).

## Status

Playable prototype: one scene (the park) over three rounds of rising difficulty.

## Run it

```
npm install
npm run dev
```

`npm run build` type-checks and writes the site to `dist/`.
`npm run deploy` publishes to Cloudflare at findbarry.30products30days.com, and needs a signed-in Wrangler.

## Where things are

| File | What it holds |
|---|---|
| `src/levels.ts` | Difficulty settings for each round |
| `src/palettes.ts` | The three colour palettes |
| `src/park.ts` | The park scene and the isometric drawing helpers |
| `src/person.ts` | Character looks, including lookalikes and fake Barrys |
| `src/world.ts` | Crowd movement, ducks and birds |
| `src/camera.ts` | Pinch, pan, wheel zoom and taps |
| `src/audio.ts` | Generated lo-fi music and sound effects |
