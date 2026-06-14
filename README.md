# Worldseed Atelier

A premium cozy-cosmic idle/clicker game. Tend a living Worldseed, grow eighteen miniature
animated worlds across **three constellations**, bend the economy with relics, and ascend
entire universes into Stardust.

The Worldseed itself is a **living procedural tree** (`src/tree.ts`): every upgrade,
relic and biome level you buy grows one more visible branch or blossom, branches sway,
sap-light flows from roots to tips, clicks pulse up the trunk, and the palette and
silhouette evolve through four stages within each run. Painted AI-generated assets
(brass terrarium dome, eighteen biome orbs, shop emblems, nebula backdrop — in `src/assets/`)
frame the scene, and orbiting world-orbs are clickable. All audio is synthesized with
WebAudio.

Deep in the late game you **Cross the Veil** and plant a second seed — the
**Veiled Bloom** — regrown from a tiny bud with its own currency (Lumen), its own
worlds (Prism, Rime, Filament), and two-way resource dependencies with the original
Hearth Nebula. The Veil survives Ascension, turning prestige into a true meta-loop.

And hidden beyond both gardens waits **the Crown of Dawn** — a third, mightier seed
whose worlds are **fusion engines**: they continuously drink resources from *both*
other constellations (Ember+Rime → Emberfrost, Echo+Prism → Dreamglass, Dew+Filament
→ Radiance) and feed their fused light back into everything. It stays completely
invisible until both gardens flourish.

No accounts, no ads, no predatory mechanics — designed as a paid Steam release.

![status](https://img.shields.io/badge/status-vertical%20slice-gold)

## Run it

```bash
npm install
npm run dev      # open http://localhost:5173
```

Production build:

```bash
npm run build    # outputs static files to dist/
npm run preview  # serve the production build locally
```

The game is a fully static web app — `dist/` can be wrapped with Electron or Tauri
for the Steam build (see `docs/design.md` → Steam Roadmap).

## Dev / balancing tools

Open `http://localhost:5173/?dev` for a 20× time-warp (for pacing playtests), or
`?dev&grant=50000` to seed resources. Add `&sandbox` to play on a copy of the save
without ever writing to disk (safe visual testing), `&veil` to unlock the second
constellation, and `&crown` to unlock the third (both with starter resources when
`&grant` is given). `window.WS.G` exposes live game state in the console. These
flags are invisible to normal players.

Headless checks (no browser needed):

```bash
npx tsx tools/smoke_quirks.ts        # 20 assertions over the Living World quirks
npx tsx tools/simulate.ts            # 12h balance sim, active + idle bots
npx tsx tools/simulate.ts active 4   # one strategy, custom hours
```

The simulator prints a milestone timeline (first upgrade → each world →
ascensions → Veil → Crown) plus an end-state summary, so pacing regressions
show up as data instead of feel.

## Desktop (Steam) wrapper

```bash
npm run build && npm run app   # Electron window, F11 = fullscreen
npm run dist:win               # NSIS installer + portable exe (electron-builder)
```

If packaging fails with `EBUSY`/`EPERM` on `win-unpacked` while an editor with a
file watcher has the project open, build to a folder outside the workspace:

```bash
npx electron-builder --win --publish never "-c.directories.output=$env:TEMP\worldseed-release"
```

Achievements call `window.steamBridge.unlockAchievement(id)` automatically.
To go live on Steam: `npm i steamworks.js`, drop a `steam_appid.txt` with your
app id next to `package.json` (or set `STEAM_APP_ID`), and map achievement ids
1:1 in Steamworks. Without Steam everything degrades silently.

## Controls

- Press the **"?" button** (top right) any time for the Gardener's Handbook —
  plain-words explanations of every system, with pages revealing as you progress.
- **Click the Worldseed** to release Spark.
- Buy upgrades, Sproutlings, and awaken worlds in the right panel.
- Catch **falling stars** and ride Bloom Event buffs (late-game events reach into
  the Veil and Crown, including zero-drain **Fusion Overdrive**).
- Cast **Rituals** (pill buttons under the buff bar): spend a stockpile of one
  resource for a timed boost, then wait out the cooldown. Costs scale with your
  production, so they stay a real decision forever.
- Choose an **Attunement** to shape your build (locked until next Ascension).
- **Ascend** in the Ascension panel once you can forge 5+ Stardust.
- Spend Stardust on **the Star Chart** (Ascension tab): permanent run-start gifts,
  idle/offline boons, and active-play boons. Spending never reduces your passive
  bonus — that counts all Stardust ever forged.
- Use the **Buy ×1 / ×10 / Max** toggle at the top of the Upgrades tab.
- Attune to the **Clockroot Engine** to unlock the **Steward** toggle there: it
  auto-buys upgrades costing under 10% of your stockpile (spare change only).
- **Click any awakened world** (its art, name, or orbiting orb) to visit it: a detail
  view with its big animated terrarium, fusion status, and its two unique **Workings**
  upgrades. Shift-click Grow buttons to level ×10.
- Watch each world's **quirk line**: collect banked pools (Tidepool, Moth Post,
  Patient Weave), ride production surges (White-Hot, Resonance, Deep Thaw, Bloom
  Cycle), charge Thunderbloom's lightning with clicks, or hold still 45s and let
  the Singularity's Quiet lift everything.
- After your first Ascension, **Cross the Veil** in the Worlds tab to plant the
  Veiled Bloom — switch between seeds above the terrarium.
- When both gardens thrive, watch the Worlds tab for a third light: **the Crown
  of Dawn**. Its fusion worlds drain Hearth and Veil stocks (red rates in the
  header) to forge Emberfrost, Dreamglass and Radiance.

## Project structure

```
src/
  data/          economy config: upgrades, biomes, relics, achievements, events, attunements
  engine.ts      all game math: production, costs, prestige, offline, goals
  state.ts       save/load (localStorage, versioned), export/import
  game.ts        global state singleton
  ui.ts          DOM interface: tabs, shop, toasts, modals, floats
  render.ts      procedural canvas art: three Worldseeds + 18 animated terrariums
  audio.ts       synthesized SFX + ambient pad (WebAudio)
  format.ts      large-number / time formatting
  main.ts        boot + game loops
docs/
  design.md      full design document, economy, monetization, Steam roadmap
```

## Saves

Autosaved to `localStorage` every 5 seconds and on tab close. Manual save,
clipboard export/import, and full reset live in **Settings**.
