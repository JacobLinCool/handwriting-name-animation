# Handwriting Name Animation

A SvelteKit SPA that captures a handwritten signature and exports a replayable animated SVG.

## Tech stack

- SvelteKit + Svelte 5 Runes API
- TypeScript
- pnpm
- Tailwind CSS
- Vitest + Testing Library

## Features

- Handwriting canvas with pointer event capture (`PointerEvent` + `getCoalescedEvents`)
- Pressure-aware strokes (`event.pressure` with velocity fallback)
- Catmull-Rom smoothing + fixed-distance resampling
- 6 brush styles: fountain, brush pen, marker, pencil, chalk, neon
- Stroke-order SVG animation generation with per-stroke timing
- Self-contained SVG export (filters + masks + animation included)
- Undo / Redo / Clear / Replay controls
- Bilingual UI (`zh-TW` / `en`)
- Local persistence via `localStorage`

## Development

```bash
pnpm install
pnpm dev
```

## Quality checks

```bash
pnpm check
pnpm test
```

## Build (static SPA output)

```bash
pnpm build
pnpm preview
```

Build artifacts are generated into `build/` via `@sveltejs/adapter-static` with `fallback: 200.html`.
