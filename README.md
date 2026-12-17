# ASTRA — Explore the Unknown

Immersive astronomy web experience: React, React Three Fiber, GSAP, Tailwind CSS.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview
```

## Pages

| Route | Section | Highlights |
|---|---|---|
| `/` | Cosmic Home | Procedural ringed planet, flowing star field, nebula shader, mouse parallax, warp transition |
| `/solar-system` | Solar System | 8 planets on animated orbits, click / keys 1–8 / ← → to select, camera flight + follow, NASA data panel |
| `/deep-space` | Deep Space | GSAP camera voyage: Andromeda, Orion Nebula, Pleiades, Betelgeuse, Omega Centauri |
| `/cosmic-lab` | Cosmic Lab | Galaxy generator (palette, density, arms, twist, chaos, speed, nebula, luminosity…), PNG export |
| `/cosmic-facts` | Cosmic Facts | Editorial scroll story, SVG charts with tooltips + table view, animated black hole |
| `/about` | About | Philosophy, artistic aim, technology, scientific sources |

## Structure

```
src/
  context/Experience.jsx   motion / quality settings, cinematic page transitions
  components/              Nav, SpaceCanvas (adaptive WebGL stage), charts, loader…
  three/                   Starfield, Planet, Sun, Galaxy, Nebula, BlackHole, procedural textures
  data/                    planets & deep-space datasets (sourced)
  pages/                   the six sections (code-split)
```

## Accessibility & performance

- **Motion toggle** — follows `prefers-reduced-motion`; when off, animations stop and frames render on demand.
- **Quality toggle** — Lite mode (fewer particles, smaller textures, lower DPR). Turned on automatically on low-end devices or when the frame rate drops.
- **Keyboard** — skip link, focus styles, every 3D interaction mirrored by buttons and shortcuts.
- **No WebGL** — static CSS star field fallback.
- Every texture is generated procedurally (zero image downloads); each page loads lazily.

## Blender assets

Planets are self-contained components (`src/three/Planet.jsx`). To use Blender models, export GLB files to `public/models/` and swap the sphere mesh for drei's `useGLTF`.
