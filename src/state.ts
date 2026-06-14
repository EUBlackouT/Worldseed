import type { GameState } from "./types";

export const SAVE_KEY = "worldseed-atelier-save";
export const SAVE_VERSION = 10;
/** Older versions we can migrate by merging over fresh defaults. */
const COMPATIBLE_VERSIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export function defaultState(): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    resources: {
      spark: 0, dew: 0, ember: 0, echo: 0,
      lumen: 0, prism: 0, rime: 0, filament: 0,
      radiance: 0, emberfrost: 0, dreamglass: 0,
      stardust: 0,
    },
    lifetime: {
      spark: 0, dew: 0, ember: 0, echo: 0,
      lumen: 0, prism: 0, rime: 0, filament: 0,
      radiance: 0, emberfrost: 0, dreamglass: 0,
      stardust: 0,
      clicks: 0, crits: 0, events: 0, offlineSeconds: 0,
      bestRunSpark: 0,
      confluences: 0, goldenSeeds: 0, petalsCaught: 0,
    },
    run: { spark: 0, startedAt: now },
    upgrades: {},
    relics: {},
    workings: {},
    starChart: [],
    rituals: {},
    quirkPools: {},
    staticCharge: 0,
    lastTouchAt: Date.now(),
    biomes: {
      verdant: { unlocked: true, level: 1 },
      glassreef: { unlocked: false, level: 0 },
      emberclock: { unlocked: false, level: 0 },
      moonmoth: { unlocked: false, level: 0 },
      thunderbloom: { unlocked: false, level: 0 },
      singularity: { unlocked: false, level: 0 },
      crystalline: { unlocked: false, level: 0 },
      frostfire: { unlocked: false, level: 0 },
      loom: { unlocked: false, level: 0 },
      kilncradle: { unlocked: false, level: 0 },
      mirrormere: { unlocked: false, level: 0 },
      sunspire: { unlocked: false, level: 0 },
      mistweald: { unlocked: false, level: 0 },
      moonshroud: { unlocked: false, level: 0 },
      veilheart: { unlocked: false, level: 0 },
      sparkwell: { unlocked: false, level: 0 },
      dewgrasp: { unlocked: false, level: 0 },
      aurora_throne: { unlocked: false, level: 0 },
    },
    achievements: [],
    attunement: null,
    attunement2: null,
    trials: [],
    activeTrial: null,
    trialTarget: 0,
    trialStart: 0,
    germinations: 0,
    blessings: {},
    omen: null,
    omenRerolled: false,
    runGift: null,
    runMandate: null,
    mandateBaseline: null,
    mandateComplete: false,
    lettersSeen: [],
    seedbook: [],
    visitor: null,
    lastOfflineReturnAt: 0,
    autoRitual: false,
    ascensions: 0,
    playtimeSec: 0,
    startedAt: now,
    lastSeen: now,
    buffs: [],
    nextEventAt: 0,
    flags: {},
    settings: { sfx: true, ambient: true, sfxVol: 0.8, ambVol: 0.7 },
  };
}

// When resetting/importing we must reload without the unload autosave
// clobbering the freshly written (or wiped) save.
let saveLocked = false;

export function lockSaves(): void {
  saveLocked = true;
}

export function saveState(s: GameState): void {
  if (saveLocked) return;
  s.lastSeen = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // storage full or unavailable; non-fatal
  }
}

export function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!COMPATIBLE_VERSIONS.includes(parsed.version)) return null;
    // Merge over defaults so new fields added in updates get sane values.
    const base = defaultState();
    const merged: GameState = {
      ...base,
      ...parsed,
      version: SAVE_VERSION,
      resources: { ...base.resources, ...parsed.resources },
      lifetime: { ...base.lifetime, ...parsed.lifetime },
      run: { ...base.run, ...parsed.run },
      biomes: { ...base.biomes, ...parsed.biomes },
      workings: { ...base.workings, ...parsed.workings },
      rituals: { ...base.rituals, ...parsed.rituals },
      quirkPools: { ...base.quirkPools, ...parsed.quirkPools },
      settings: { ...base.settings, ...parsed.settings },
      flags: { ...base.flags, ...parsed.flags },
    };
    // Pre-v6 saves tracked only held Stardust; seed the lifetime counter from it
    // so the passive bonus carries over unchanged.
    merged.lifetime.stardust = Math.max(merged.lifetime.stardust, merged.resources.stardust);
    // Pre-v7 saves never recorded a best run; the current run is the best known.
    merged.lifetime.bestRunSpark = Math.max(merged.lifetime.bestRunSpark, merged.run.spark);
    merged.blessings = { ...parsed.blessings };
    // A save that germinated before the Grove existed gets its seedling honored.
    if (merged.flags.germinated && merged.germinations === 0) {
      merged.germinations = 1;
      merged.blessings.worlds = (merged.blessings.worlds ?? 0) + 1;
    }
    return merged;
  } catch {
    return null;
  }
}

export function wipeSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function exportSave(s: GameState): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(s))));
}

export function importSave(encoded: string): GameState | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(encoded.trim())))) as GameState;
    if (typeof parsed.version !== "number") return null;
    localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
    return loadState();
  } catch {
    return null;
  }
}
