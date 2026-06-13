# 🎸 Keyboard Hero

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-1.6-6E9F18?style=flat-square&logo=vitest)](https://vitest.dev/)
[![Tests](https://img.shields.io/badge/tests-120%20passing-brightgreen?style=flat-square)](./tests/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker)](./Dockerfile)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

> **Guitar Hero-style browser rhythm game — hit falling notes in sync with synthesized music using D F J K keys, with neon visuals, combo multipliers, particle explosions, and local high scores.**

---

## Problem Statement

Rhythm games are one of the most engaging game genres ever created — they sit at the intersection of music, reflexes, and flow state. Yet most rhythm game experiences are locked to consoles, proprietary hardware (guitar controllers, drum kits), or require large app downloads.

Keyboard Hero brings the full rhythm game experience to any browser tab. No downloads, no plugins, no hardware beyond the keyboard you already have. Open the link, press a key, and you're playing in seconds.

The game features synthesized music generated entirely via the Web Audio API — no audio files to download. Every note hit triggers a satisfying musical tone, and a pulsing metronome beat keeps the groove going. Three songs at four difficulty levels give beginners something learnable and experts something punishing.

---

## Features

- **4-lane falling notes** mapped to `D`, `F`, `J`, `K` keys — ergonomic home-row placement
- **3 original songs** across different BPMs: Neon Dawn (120 BPM), Cyber Rush (150 BPM), Void Breaker (180 BPM)
- **4 difficulty levels** per song (Easy → Expert) with algorithmically generated note charts
- **Precise timing windows**: Perfect (±55ms), Good (±130ms), Miss
- **Combo multiplier system**: 1× → 2× → 4× → 8× with animated counter
- **Particle explosion effects** on every hit — color-coded to the lane
- **Health bar** that drains on misses and recovers on perfects — fail state when empty
- **Grade system**: S (95%+ no miss), A, B, C, D, F based on score ratio
- **Synthesized audio**: hit tones, miss sounds, metronome beat — zero audio files needed
- **Local leaderboard** persisted in localStorage
- **Countdown intro** with audio cues before each song
- **Pause / resume** (ESC) and return to menu (Backspace)
- **Responsive canvas** scaling — plays on any screen size from 720p to 4K
- **Screen flash, beat pulse, vignette** — the screen reacts to your performance

---

## Tech Stack

| Technology | Purpose | Why Chosen |
|---|---|---|
| TypeScript 5.4 (strict) | Game logic, types | Catches bugs at compile time; strict mode ensures exhaustive typing |
| Vite 5 | Build + dev server | Fastest TypeScript bundler with HMR, zero config for TS |
| HTML5 Canvas 2D | All rendering | Frame-perfect control over every pixel; no DOM overhead |
| Web Audio API | Music synthesis | Synthesize tones at runtime, no audio file loading needed |
| Vitest 1.6 | Unit tests | Native Vite integration, fast execution, jsdom environment |
| Docker + nginx | Production serving | Multi-stage build → tiny nginx image, static file serving |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          Engine (Orchestrator)                   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ InputManager │  │ AudioEngine  │  │   ParticleSystem     │  │
│  │  (keyboard   │  │ (Web Audio   │  │  (burst/spray/       │  │
│  │   events)    │  │  oscillator) │  │   update/render)     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                     GameSession                           │   │
│  │  score · combo · maxCombo · health · notes[] · phase     │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Renderer   │  │  Leaderboard │  │       Songs          │  │
│  │  (Canvas 2D  │  │ (localStorage│  │  (note charts,       │  │
│  │  draw calls) │  │   CRUD)      │  │   BPM, metadata)     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                  │
│  Game Loop (requestAnimationFrame):                              │
│    update(dt, now) → checkInput → processHits → autoMiss        │
│    render(now)    → background → lanes → notes → HUD → FX      │
└─────────────────────────────────────────────────────────────────┘
```

**State machine phases:**
```
menu → countdown → playing ⇄ paused
                → results
                → failed
```

---

## Project Structure

```
keyboard-hero/
├── src/
│   ├── main.ts               # Entry point — creates Engine, starts loop
│   ├── leaderboard.ts        # localStorage read/write for high scores
│   ├── types/
│   │   └── index.ts          # All TypeScript interfaces and type aliases
│   └── game/
│       ├── constants.ts      # Canvas dimensions, timing windows, scoring config
│       ├── songs.ts          # Note chart data for all 3 songs × 4 difficulties
│       ├── scoring.ts        # Pure functions: combo mult, applyHit, grade, accuracy
│       ├── input.ts          # Keyboard event handling with flush() pattern
│       ├── audio.ts          # Web Audio API: hit tones, miss sound, metronome
│       ├── particles.ts      # Particle system: burst, spray, update, render
│       ├── renderer.ts       # All canvas draw calls: menu, game, HUD, results
│       └── engine.ts         # Game loop, state machine, hit detection, orchestration
├── tests/
│   ├── scoring.test.ts       # 23 tests — combo multiplier, scoring, grades, accuracy
│   ├── songs.test.ts         # 76 tests — all charts validated (beats, lanes, ordering)
│   ├── particles.test.ts     # 7 tests — particle system lifecycle
│   ├── leaderboard.test.ts   # 7 tests — localStorage CRUD with mocked storage
│   └── engine.test.ts        # 7 tests — session health, timing, difficulty scaling
├── index.html                # Single canvas + loading overlay
├── vite.config.ts            # Vite config with Vitest settings
├── tsconfig.json             # Strict TypeScript config
├── .eslintrc.js              # @typescript-eslint rules
├── .prettierrc               # Code formatting
├── nginx.conf                # Production nginx config with gzip + cache headers
├── Dockerfile                # Multi-stage: node build → nginx serve
├── docker-compose.yml        # Production: port 8080
└── docker-compose.dev.yml    # Dev with hot reload: port 3000
```

---

## Quick Start (Docker)

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-13-keyboard-hero.git
cd project-2026-06-13-keyboard-hero
cp .env.example .env
docker-compose up -d
```

Open **http://localhost:8080** — game loads instantly, no auth or signup required.

---

## Local Dev Setup

### Prerequisites
- Node.js 20+
- npm 9+

### Install
```bash
npm install
```

### Run Dev Server
```bash
npm run dev
# → http://localhost:3000 with hot module replacement
```

### Build for Production
```bash
npm run build
# → dist/ directory ready to serve
npm run preview
# → http://localhost:4173
```

### Run Tests
```bash
npm test           # run all 120 tests once
npm run test:watch # re-run on file changes
npm run coverage   # coverage report in coverage/
```

### Lint & Format
```bash
npm run lint        # check for issues
npm run lint:fix    # auto-fix issues
npm run format      # run Prettier
```

---

## Environment Variables

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| `PORT` | No | `4173` | Port for preview/production server | `8080` |
| `BASE_URL` | No | `/` | Base URL path for subpath hosting | `/games/` |

---

## How to Play

| Action | Key |
|---|---|
| Lane 1 | `D` |
| Lane 2 | `F` |
| Lane 3 | `J` |
| Lane 4 | `K` |
| Navigate menu | `↑` `↓` `←` `→` |
| Start song | `Enter` |
| Pause / Resume | `Escape` |
| Return to menu | `Backspace` |

**Scoring:**
- **Perfect** (±55ms): 300 pts × combo multiplier
- **Good** (±130ms): 100 pts × combo multiplier
- **Miss**: −8% health, combo reset

**Combo multipliers:** 1× (0–9) → 2× (10–24) → 4× (25–49) → 8× (50+)

**Grades:** S ≥ 95% (no misses), A ≥ 80%, B ≥ 65%, C ≥ 50%, D ≥ 35%, F < 35%

---

## API / Module Documentation

Since this is a single-page game (no HTTP API), key internal interfaces are documented below.

### `Engine` class
```typescript
new Engine(canvas: HTMLCanvasElement)  // construct with canvas element
engine.start()                          // begin game loop + audio init
engine.getLeaderboard(songId, diff)     // get top scores for a song
```

### `applyHit(session, result)` — `src/game/scoring.ts`
Mutates session: updates score, combo, maxCombo, health, and counters.

### `calculateGrade(perfects, goods, misses, total)` — `src/game/scoring.ts`
Pure function → returns `'S' | 'A' | 'B' | 'C' | 'D' | 'F'`.

### `ParticleSystem` — `src/game/particles.ts`
```typescript
ps.burst(x, y, color, count, speed)  // explosive outward burst
ps.spray(x, y, color, count)         // upward spray
ps.update(dt)                         // advance physics
ps.render(ctx)                        // draw all particles
```

### `addEntry(...)` / `getTopScores(songId, difficulty)` — `src/leaderboard.ts`
Persists to localStorage key `keyboard_hero_lb_v1`. Returns sorted array.

---

## Song Catalogue

| Song | Artist | BPM | Easy | Medium | Hard | Expert |
|---|---|---|---|---|---|---|
| Neon Dawn | Synthetix | 120 | 32 notes | ~90 notes | ~120 notes | ~192 notes |
| Cyber Rush | DataStream | 150 | ~30 notes | ~90 notes | ~120 notes | ~210 notes |
| Void Breaker | NullSpace | 180 | ~36 notes | ~99 notes | ~144 notes | ~288 notes |

Note charts are procedurally generated from repeating patterns with alternating variations every 4th repetition, ensuring musical variety throughout each song.

---

## Deployment

### Railway
```bash
# Connect GitHub repo to Railway
# Railway auto-detects Dockerfile and builds/deploys
# Set PORT env var in Railway dashboard
```

### Fly.io
```bash
fly launch --dockerfile Dockerfile
fly deploy
```

### DigitalOcean App Platform
Push to GitHub → connect repo in App Platform → select Dockerfile → deploy.

### VPS (nginx)
```bash
npm run build
rsync -avz dist/ user@your-server:/var/www/keyboard-hero/
# Configure nginx to serve /var/www/keyboard-hero as static files
```

---

## Design System

### Colors
| Role | Value | Usage |
|---|---|---|
| Background | `#08000f` | Canvas background |
| Lane 0 (D) | `#00e5ff` | Cyan — notes, particles, glow |
| Lane 1 (F) | `#ff00c8` | Magenta — notes, particles, glow |
| Lane 2 (J) | `#ffe600` | Yellow — notes, particles, glow |
| Lane 3 (K) | `#00ff88` | Green — notes, particles, glow |
| Perfect hit | `#ffd700` | Gold text feedback |
| Miss | `#ff2266` | Red text feedback |
| Health bar OK | `#00ff88` | Green |
| Health bar low | `#ff2266` | Red with pulsing glow |

### Typography
Monospace throughout — reinforces the "digital / machine" aesthetic. Font stack: system monospace (`monospace`).

### Design Trends Implemented

1. **Neon / Synthwave aesthetics** — All UI elements use vivid neon colors with `ctx.shadowBlur` glow effects. Notes and hit zones have multi-layer glow rendering on each frame.

2. **Particle micro-interactions** — Every note hit generates a burst of 14–28 particles in the lane's color. Milestone combos (10, 25, 50, 100) trigger full-screen particle explosions.

3. **Motion & animation** — Beat pulse causes background grid to brighten rhythmically. Combo counter bounces with `scale(1.4)` on each successful hit, decaying back to 1.0. Hit feedback text floats upward and fades over 600ms.

4. **Glassmorphism** — Menu song cards use `rgba(255,255,255,0.05)` fill + `rgba(255,255,255,0.12)` stroke to achieve a frosted glass look against the dark background.

5. **Gradient accents** — The "KEYBOARD HERO" title uses a three-stop linear gradient (cyan → magenta → yellow). Note bodies use vertical gradients for 3D depth. Health bar uses a dynamic gradient that shifts from green to red.

6. **Reactive UI** — Lane columns illuminate when keys are held. Hit zone circles glow and fill on keypress. Health bar glow intensity increases as health drops low (danger indication).

---

## Performance

- **60fps target**: All rendering on a single Canvas 2D context with no DOM updates
- **Particle budget**: Particles are spliced from array when life ≤ 0, keeping the array bounded
- **Note culling**: Only notes within approach window (-2 × NOTE_HEIGHT to CANVAS_HEIGHT) are drawn
- **Input flush pattern**: Key events accumulate in Sets; `flush()` is called once per frame to batch-process justPressed state
- **No audio files**: All sounds synthesized via OscillatorNode + GainNode, zero network requests after initial load
- **Bundle size**: 26.8 kB gzipped for the entire game

---

## Security

- No backend, no authentication, no user data transmitted anywhere
- localStorage only stores game scores (no PII)
- Static file serving via nginx with `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection` headers
- Dockerfile uses pinned Alpine base images and runs nginx as non-root

---

## Known Limitations

- **No MIDI input**: Only keyboard supported; Guitar Hero controllers not mapped
- **No audio files**: Music is synthesized tones only — not "real" songs with lyrics/melody
- **No multiplayer**: Single-player only; no networked leaderboard
- **localStorage leaderboard**: Scores are per-browser/device, not global
- **120 FPS cap**: requestAnimationFrame syncs to display refresh; no explicit cap
- **No hold notes**: All notes are tap notes; long press mechanics not implemented
- **Touch/mobile**: No touch input — requires physical keyboard

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make changes following the existing TypeScript strict patterns
4. Add or update tests to maintain 100% logic coverage
5. Run `npm run build && npm test && npm run lint` — all must pass
6. Open a PR with a description of what changed and why

### Coding Standards
- TypeScript strict mode — no `any`, no `!` non-null assertions without comment
- Pure functions for game logic (scoring, charts, leaderboard) — no side effects
- Canvas operations isolated in `Renderer` — engine code never touches `ctx` directly
- Tests for all pure functions; no tests required for rendering

---

## License

MIT — free to use, modify, and distribute. See LICENSE file.
