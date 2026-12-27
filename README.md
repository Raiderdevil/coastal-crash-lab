# Coastal Crash Lab

A self-contained procedural driving prototype built with Vite, TypeScript and Three.js. It uses the WebGPU renderer when available and falls back to WebGL2.

## Run
```bash
npm install
npm run dev
```
Open the local URL shown by Vite. For a production build:
```bash
npm run build
npm run preview
```

## Controls
- W / Up: throttle
- S / Down: brake
- A/D or arrows: steer
- Space: handbrake
- C: chase / bumper / cockpit camera
- V: show soft-body beam cage
- R: reset
- M: toggle manual-mode flag

## Current prototype scope
- Procedural 4.2 km coastal terrain strip, road spline, guardrail posts, instanced trees and procedural cloud puffs.
- WebGPU-first renderer with WebGL2 fallback, ACES tone mapping, shadows and physically based materials.
- Custom node-and-beam chassis solver with impact impulses and a visible damage cage; body shell responds to deformation.
- Lightweight speed, steering, suspension approximation, RPM, boost, automatic gear selection, wet/gravel grip scaling and telemetry.
- Procedural engine oscillator via Web Audio.

## Important limitations
This is a playable vertical slice, not a Forza/BeamNG-equivalent simulator. The current chassis is a compact node/beam approximation and does not yet implement validated finite-element panel tearing, full Pacejka tire dynamics, true four-corner suspension geometry, ABS/TCS controllers, detachable doors, volumetric ray-marched clouds, SSR/ray-marched puddles, temporal motion blur, GTAO, windshield droplets, skid-mark persistence or detailed cockpit gauges. The road and environment are procedural; no external art assets are required. WebGPU support depends on the browser/device and the WebGL2 fallback is used otherwise.
