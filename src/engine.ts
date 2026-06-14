import upgradesData from "./data/upgrades.json";
import biomesData from "./data/biomes.json";
import relicsData from "./data/relics.json";
import achievementsData from "./data/achievements.json";
import eventsData from "./data/events.json";
import attunementsData from "./data/attunements.json";
import starchartData from "./data/starchart.json";
import ritualsData from "./data/rituals.json";
import trialsData from "./data/trials.json";
import confluencesData from "./data/confluences.json";
import omensData from "./data/omens.json";
import runGiftsData from "./data/run_gifts.json";
import runMandatesData from "./data/run_mandates.json";
import specimensData from "./data/specimens.json";
import lettersData from "./data/letters.json";
import economy from "./data/economy.json";
import type {
  AchievementDef,
  AttunementBonuses,
  AttunementDef,
  BiomeDef,
  ClickResult,
  ConfluenceDef,
  ConstellationId,
  CrownClickResult,
  Derived,
  EventDef,
  GameState,
  Goal,
  LetterDef,
  OfflineSummary,
  OmenDef,
  RunGiftDef,
  RunMandateDef,
  RelicDef,
  ResourceKey,
  RitualDef,
  SpecimenDef,
  StarChartNodeDef,
  TrialDef,
  UpgradeDef,
  UpgradeCategory,
  VeilClickResult,
  WorkingDef,
} from "./types";

// ---------------------------------------------------------------------------
// Data tables
// ---------------------------------------------------------------------------

function flattenUpgrades(): UpgradeDef[] {
  const out: UpgradeDef[] = [];
  const raw = upgradesData as Record<string, Omit<UpgradeDef, "category">[]>;
  for (const cat of Object.keys(raw)) {
    for (const u of raw[cat]) {
      out.push({ ...u, category: cat as UpgradeCategory } as UpgradeDef);
    }
  }
  return out;
}

export const UPGRADES: UpgradeDef[] = flattenUpgrades();
export const UPGRADE_BY_ID = new Map(UPGRADES.map((u) => [u.id, u]));
export const BIOMES = biomesData as BiomeDef[];
export const BIOME_BY_ID = new Map(BIOMES.map((b) => [b.id, b]));
export const RELICS = relicsData as RelicDef[];
export const ACHIEVEMENTS = achievementsData as AchievementDef[];
export const EVENTS = eventsData as EventDef[];
export const ATTUNEMENTS = attunementsData as AttunementDef[];
export const STAR_CHART = starchartData as StarChartNodeDef[];
export const RITUALS = ritualsData as RitualDef[];
export const TRIALS = trialsData as TrialDef[];
export const CONFLUENCES = confluencesData as ConfluenceDef[];
export const OMENS = omensData as OmenDef[];
export const RUN_GIFTS = runGiftsData as RunGiftDef[];
export const RUN_MANDATES = runMandatesData as RunMandateDef[];
export const SPECIMENS = specimensData as SpecimenDef[];
export const LETTERS = lettersData as LetterDef[];
export const ECON = economy;

const BIOME_LEVEL_COST: Record<string, { res: ResourceKey; base: number }> = {
  verdant: { res: "spark", base: 140 },
  glassreef: { res: "dew", base: 14 },
  emberclock: { res: "ember", base: 11 },
  moonmoth: { res: "echo", base: 7 },
  thunderbloom: { res: "ember", base: 20 },
  singularity: { res: "echo", base: 28 },
  crystalline: { res: "lumen", base: 200 },
  frostfire: { res: "prism", base: 40 },
  loom: { res: "rime", base: 65 },
  kilncradle: { res: "radiance", base: 650 },
  mirrormere: { res: "emberfrost", base: 55 },
  sunspire: { res: "dreamglass", base: 80 },
  mistweald: { res: "lumen", base: 160 },
  moonshroud: { res: "prism", base: 58 },
  veilheart: { res: "filament", base: 110 },
  sparkwell: { res: "radiance", base: 450 },
  dewgrasp: { res: "dreamglass", base: 48 },
  aurora_throne: { res: "radiance", base: 1000 },
};

export function biomeConstellation(id: string): ConstellationId {
  return BIOME_BY_ID.get(id)?.constellation ?? "hearth";
}

/** Which garden an upgrade belongs to (cross-graft specials follow their biome). */
export function upgradeConstellation(u: UpgradeDef): ConstellationId {
  if (u.constellation) return u.constellation;
  if (u.category === "veil") return "veil";
  if (u.category === "crown") return "crown";
  if (u.category === "special" && u.requiresBiome) return biomeConstellation(u.requiresBiome);
  return "hearth";
}

export const CONSTELLATION_LABELS: Record<ConstellationId, string> = {
  hearth: "The Hearth Nebula",
  veil: "Beyond the Veil",
  crown: "The Crown of Dawn",
};

export function upgradeCategoriesFor(seed: ConstellationId): string[] {
  if (seed === "hearth") return ["sproutlings", "click", "idle", "biome", "special"];
  if (seed === "veil") return ["veil", "special"];
  return ["crown"];
}

export function biomesForConstellation(seed: ConstellationId): BiomeDef[] {
  return BIOMES.filter((b) => (b.constellation ?? "hearth") === seed);
}

/**
 * How many visible branches each seed's tree has earned: every purchase in
 * that constellation grows the corresponding tree (see tree.ts / render.ts).
 */
export function growthPointsFor(s: GameState, constellation: ConstellationId): number {
  let n = 0;
  for (const [id, v] of Object.entries(s.upgrades)) {
    const def = UPGRADE_BY_ID.get(id);
    const c = def?.constellation ?? "hearth";
    if (c === constellation) n += v;
  }
  if (constellation === "hearth") {
    for (const v of Object.values(s.relics)) n += v * 2;
  }
  for (const [id, b] of Object.entries(s.biomes)) {
    if (biomeConstellation(id) === constellation) n += b.level;
  }
  return n;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function milestoneMult(level: number): number {
  let m = 1;
  for (const t of ECON.milestoneLevels) if (level >= t) m *= 2;
  return m;
}

export function nextMilestone(level: number): number | null {
  for (const t of ECON.milestoneLevels) if (level < t) return t;
  return null;
}

function lvl(s: GameState, id: string): number {
  return s.upgrades[id] ?? 0;
}

function rlvl(s: GameState, id: string): number {
  return s.relics[id] ?? 0;
}

function wlvl(s: GameState, biomeId: string, workingId: string): number {
  return s.workings[`${biomeId}.${workingId}`] ?? 0;
}

/** Combined Working multipliers for one world: production, grow-cost, fusion-drain. */
function workingMults(s: GameState, b: BiomeDef): { prod: number; thrift: number; fusion: number } {
  let prod = 1;
  let thrift = 1;
  let fusion = 1;
  if (b.workings) {
    for (const w of b.workings) {
      const l = wlvl(s, b.id, w.id);
      if (l === 0) continue;
      if (w.effect === "prod") prod += w.baseEffect * l;
      else if (w.effect === "thrift") thrift -= w.baseEffect * l;
      else if (w.effect === "fusion") fusion -= w.baseEffect * l;
    }
  }
  return { prod, thrift: Math.max(thrift, 0.5), fusion: Math.max(fusion, 0.4) };
}

function blvl(s: GameState, id: string): number {
  const b = s.biomes[id];
  return b && b.unlocked ? b.level : 0;
}

export function unlockedBiomeCount(s: GameState): number {
  return Object.values(s.biomes).filter((b) => b.unlocked).length;
}

/**
 * Strongest live buff of a given effect. Max (not first) so a fused
 * Confluence buff always wins over a weaker parent that survived it.
 */
function buffValue(s: GameState, effect: string): number | null {
  const now = Date.now();
  let v: number | null = null;
  for (const b of s.buffs) {
    if (b.effect === effect && b.endsAt > now) v = v === null ? b.value : Math.max(v, b.value);
  }
  return v;
}

interface AchBonuses {
  clickPower: number;
  globalMult: number;
  idleMult: number;
  resourceMult: number;
  stardustBonus: number;
  eventBonus: number;
  critChance: number;
  offlineEff: number;
}

function achievementBonuses(s: GameState): AchBonuses {
  const agg: AchBonuses = {
    clickPower: 0, globalMult: 0, idleMult: 0, resourceMult: 0,
    stardustBonus: 0, eventBonus: 0, critChance: 0, offlineEff: 0,
  };
  const earned = new Set(s.achievements);
  for (const a of ACHIEVEMENTS) {
    if (a.bonus && earned.has(a.id)) {
      const key = a.bonus.type as keyof AchBonuses;
      if (key in agg) agg[key] += a.bonus.value;
    }
  }
  return agg;
}

// ---------------------------------------------------------------------------
// World quirks — each world's one living mechanic
// ---------------------------------------------------------------------------

/** Deterministic per-world phase offset so the surges don't all sync up. */
function quirkOffset(id: string, period: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % period;
}

/** Total effect of this world's quirk-bending Working (units per quirk kind). */
export function quirkWorkingBonus(s: GameState, b: BiomeDef): number {
  const w = b.workings?.find((x) => x.effect === "quirk");
  return w ? w.baseEffect * wlvl(s, b.id, w.id) : 0;
}

/**
 * Cycle/bloom quirks run on a deterministic wall clock — no state needed,
 * and the rhythm survives reloads. The quirk Working stretches the surge.
 */
export function cycleInfo(
  s: GameState | null, b: BiomeDef, now = Date.now(),
): { active: boolean; secLeft: number } | null {
  const q = b.quirk;
  if (!q || (q.kind !== "cycle" && q.kind !== "bloom")) return null;
  const period = q.periodSec ?? 120;
  const active = Math.min((q.activeSec ?? 10) + (s ? quirkWorkingBonus(s, b) : 0), period - 5);
  const t = (Math.floor(now / 1000) + quirkOffset(b.id, period)) % period;
  return t < active
    ? { active: true, secLeft: Math.ceil(active - t) }
    : { active: false, secLeft: period - t };
}

/**
 * How cycle quirks and stillness enter a derived pass:
 * - "live": whatever is true this instant (the normal game loop)
 * - "avg": cycle surges contribute their time-average — used for offline
 *   windows so a surge at the moment you return can't pay (or rob) hours
 * - "calm": surges and stillness count as inactive — used to price rituals
 *   so their cost doesn't flicker with every White-Hot
 */
export type QuirkMode = "live" | "avg" | "calm";

/** Production multiplier from a world's cycle quirk under the given mode. */
function quirkCycleMult(s: GameState, b: BiomeDef, mode: QuirkMode = "live"): number {
  const q = b.quirk;
  if (q?.kind !== "cycle") return 1;
  const mult = q.mult ?? 1;
  if (mode === "calm") return 1;
  if (mode === "avg") {
    const period = q.periodSec ?? 120;
    const active = Math.min((q.activeSec ?? 10) + quirkWorkingBonus(s, b), period - 5);
    return (active * mult + (period - active)) / period;
  }
  return cycleInfo(s, b)?.active ? mult : 1;
}

/** Seed-click multiplier from the Verdant Cradle's Bloom Cycle. */
export function bloomClickMult(s: GameState): number {
  const b = BIOME_BY_ID.get("verdant")!;
  if (b.quirk?.kind !== "bloom" || !s.biomes.verdant?.unlocked) return 1;
  return cycleInfo(s, b)?.active ? (b.quirk.mult ?? 1) : 1;
}

/** The Quiet: leave all seeds untouched and the Singularity boosts everything. */
export function stillnessInfo(s: GameState, now = Date.now()): {
  unlocked: boolean; active: boolean; mult: number; waitLeftSec: number;
} {
  const b = BIOME_BY_ID.get("singularity")!;
  const q = b.quirk;
  if (!q || q.kind !== "stillness" || !s.biomes.singularity?.unlocked) {
    return { unlocked: false, active: false, mult: 1, waitLeftSec: 0 };
  }
  const idleSec = q.idleSec ?? 45;
  const sinceSec = (now - s.lastTouchAt) / 1000;
  const mult = 1 + (q.mult ?? 0.15) + blvl(s, "singularity") * 0.003 + quirkWorkingBonus(s, b);
  return {
    unlocked: true,
    active: sinceSec >= idleSec,
    mult,
    waitLeftSec: Math.max(0, idleSec - sinceSec),
  };
}

/** Current rate of one resource (used by pools and ritual pricing). */
function resourceRate(d: Derived, res: ResourceKey): number {
  const rates: Partial<Record<ResourceKey, number>> = {
    spark: d.sparkPerSec, dew: d.dewPerSec, ember: d.emberPerSec, echo: d.echoPerSec,
    lumen: d.lumenPerSec, prism: d.prismPerSec, rime: d.rimePerSec, filament: d.filamentPerSec,
    radiance: d.radiancePerSec, emberfrost: d.emberfrostPerSec, dreamglass: d.dreamglassPerSec,
  };
  return rates[res] ?? 0;
}

/** What a pool quirk has banked right now. Lazily starts the clock on first look. */
export function poolInfo(
  s: GameState, d: Derived, b: BiomeDef, now = Date.now(),
): { res: ResourceKey; amount: number; frac: number; bankedSec: number } | null {
  const q = b.quirk;
  if (!q || q.kind !== "pool" || !s.biomes[b.id]?.unlocked) return null;
  if (s.quirkPools[b.id] === undefined) s.quirkPools[b.id] = now;
  const res = Object.keys(b.baseProduction)[0] as ResourceKey;
  // The quirk Working deepens the pool — and a deeper pool fills faster too.
  const cap = (q.capSec ?? 300) * (1 + quirkWorkingBonus(s, b));
  const fillRatio = cap / (q.fillSec ?? cap * 3);
  const bankedSec = Math.min(((now - s.quirkPools[b.id]) / 1000) * fillRatio, cap);
  return { res, amount: bankedSec * resourceRate(d, res), frac: bankedSec / cap, bankedSec };
}

/** Clicks Thunderbloom needs for a discharge, after its Capacitor Working. */
export function chargeClicksNeeded(s: GameState): number {
  const b = BIOME_BY_ID.get("thunderbloom")!;
  return Math.max(30, Math.round((b.quirk?.clicksNeeded ?? 80) - quirkWorkingBonus(s, b)));
}

export function collectPool(
  s: GameState, d: Derived, b: BiomeDef,
): { res: ResourceKey; amount: number } | null {
  const info = poolInfo(s, d, b);
  if (!info || info.amount <= 0) return null;
  s.resources[info.res] += info.amount;
  s.lifetime[info.res] += info.amount;
  s.quirkPools[b.id] = Date.now();
  return { res: info.res, amount: info.amount };
}

// ---------------------------------------------------------------------------
// Derived stats — the whole economy in one pass
// ---------------------------------------------------------------------------

/**
 * Stardust's passive bonus counts grains linearly up to a knee, then
 * logarithmically. Without the taper, more production → bigger ascensions →
 * more Stardust → more production closes into a runaway exponential (the
 * 12h simulation reached trillions of Stardust). The log tail keeps every
 * ascension worthwhile while the long game leans on the Star Chart, Veil and
 * Crown instead of one number feeding itself.
 */
export const STARDUST_SOFTCAP = 500;
export function effectiveStardust(lifetime: number): number {
  if (lifetime <= STARDUST_SOFTCAP) return lifetime;
  return STARDUST_SOFTCAP * (1 + Math.log(lifetime / STARDUST_SOFTCAP));
}

/**
 * Combined attunement bonuses. Normally one path; the Twin Soul (final Trial
 * reward) lets a second hum alongside it — multipliers multiply, additive
 * bonuses add.
 */
export function attunementBonuses(s: GameState): AttunementBonuses {
  const defs = [s.attunement, s.attunement2]
    .map((id) => (id ? ATTUNEMENTS.find((a) => a.id === id)?.bonuses : undefined))
    .filter((b): b is AttunementBonuses => b !== undefined);
  if (defs.length === 0) return {};
  if (defs.length === 1) return defs[0];
  const [a, b] = defs;
  return {
    clickMult: (a.clickMult ?? 1) * (b.clickMult ?? 1),
    critDamageMult: (a.critDamageMult ?? 1) * (b.critDamageMult ?? 1),
    idleMult: (a.idleMult ?? 1) * (b.idleMult ?? 1),
    offlineCapMult: (a.offlineCapMult ?? 1) * (b.offlineCapMult ?? 1),
    eventMult: (a.eventMult ?? 1) * (b.eventMult ?? 1),
    sproutlingMult: (a.sproutlingMult ?? 1) * (b.sproutlingMult ?? 1),
    critChanceBonus: (a.critChanceBonus ?? 0) + (b.critChanceBonus ?? 0),
    costReduction: (a.costReduction ?? 0) + (b.costReduction ?? 0),
    veilMult: (a.veilMult ?? 1) * (b.veilMult ?? 1),
    crownMult: (a.crownMult ?? 1) * (b.crownMult ?? 1),
    fusionEff: (a.fusionEff ?? 1) * (b.fusionEff ?? 1),
  };
}

export function getDerived(s: GameState, quirkMode: QuirkMode = "live"): Derived {
  const att = attunementBonuses(s);
  const ach = achievementBonuses(s);
  const chart = new Set(s.starChart);
  // An active Trial bends the Hearth's rules until its goal is met.
  const trialMods = activeTrialDef(s)?.mods ?? {};
  // This run's Omen colors the sky: one boon, one bane, rolled at Ascension.
  const omen = omenDef(s)?.mods ?? {};

  // The passive bonus counts all Stardust ever forged, so spending it on the
  // Star Chart never weakens the garden.
  const stardustMult = 1 + effectiveStardust(s.lifetime.stardust) * ECON.stardustProductionBonus;
  // The Deep Sky compounds at +5% per depth and flows everywhere chartProd
  // does — as do the Grove's Blooms of Worlds, one per germinated seedling.
  // Chart-wide production: the Deep Sky compounds, the Grove blesses, and
  // every cataloged Seedbook specimen adds +0.5% — all flow everywhere.
  const chartProd = (chart.has("drift_tireless") ? 1.2 : 1) * Math.pow(1.05, chartLevel(s, "deep_sky")) *
    Math.pow(1.25, blessingLevel(s, "worlds")) * (1 + s.seedbook.length * 0.005);
  const chartTouch = chart.has("hand_touch") ? 1.25 : 1;
  const ascSynergy = 1 + rlvl(s, "singularity_shard") * 0.05 * s.ascensions;
  const biomeSynergy = 1 + lvl(s, "echo_attunement") * 0.05 * unlockedBiomeCount(s);
  // Veil and Crown worlds feed power back into the Hearth — every garden needs the others.
  const prismLight = 1 + blvl(s, "crystalline") * 0.02;
  const mistGlow = 1 + blvl(s, "mistweald") * 0.015;
  const prismGraft = 1 + lvl(s, "prismatic_graft") * 0.25;
  const twinforge = 1 + blvl(s, "kilncradle") * 0.03 + blvl(s, "sparkwell") * 0.02;
  const crownGrowth = 1 + lvl(s, "crown_of_growth") * 0.2 + lvl(s, "aurora_halo") * 0.12;
  const mirrorlight = 1 + blvl(s, "mirrormere") * 0.03 + blvl(s, "dewgrasp") * 0.02;
  const attVeil = att.veilMult ?? 1;
  const attCrown = att.crownMult ?? 1;
  // The Quiet: the Singularity hums while no seed is touched, lifting everything.
  const stillMult = quirkMode === "calm"
    ? 1
    : (() => { const st = stillnessInfo(s); return st.active ? st.mult : 1; })();
  const globalMult =
    (1 + rlvl(s, "seed_casing") * 0.05) * (1 + ach.globalMult) * stardustMult * ascSynergy * biomeSynergy *
    prismLight * prismGraft * twinforge * crownGrowth * chartProd * stillMult * gardenCommunionMult(s);
  const resourceMult = (1 + rlvl(s, "resonance_crystal") * 0.03) * (1 + ach.resourceMult);
  const autoMult = buffValue(s, "automationMult") ?? 1;

  // --- click power ---
  let clickBase = ECON.baseClickPower;
  for (const u of UPGRADES) {
    if (u.category === "click") clickBase += u.baseEffect * lvl(s, u.id) * milestoneMult(lvl(s, u.id));
  }
  const emberSynLvl = lvl(s, "ember_injection");
  const emberSyn = 1 + Math.min(emberSynLvl * 0.5, s.resources.ember * 0.002 * emberSynLvl);
  const rimeTemper = 1 + blvl(s, "frostfire") * 0.02;
  const rimeRoots = 1 + lvl(s, "rimewoven_roots") * 0.4;
  const clickPower =
    clickBase * (1 + blvl(s, "verdant") * 0.02) * (att.clickMult ?? 1) * (1 + ach.clickPower) * globalMult *
    emberSyn * rimeTemper * rimeRoots * mirrorlight * chartTouch * (buffValue(s, "clickMult") ?? 1) *
    bloomClickMult(s) * Math.pow(1.5, blessingLevel(s, "hand")) * (trialMods.clickMult ?? 1) *
    (omen.clickMult ?? 1);

  // --- crits ---
  let critChance = 0;
  if (s.biomes.thunderbloom?.unlocked) critChance += ECON.critBaseChance + blvl(s, "thunderbloom") * 0.01;
  critChance += lvl(s, "storm_conductor") * 0.02 + (att.critChanceBonus ?? 0) + ach.critChance + (buffValue(s, "critChance") ?? 0);
  if (chart.has("hand_storm")) critChance += 0.10;
  critChance += omen.critChanceAdd ?? 0;
  critChance = Math.min(critChance, 0.75);
  const critMult = ECON.critBaseMultiplier * (att.critDamageMult ?? 1);

  // --- biome production ---
  const biomeProd: Record<ResourceKey, number> = {
    spark: 0, dew: 0, ember: 0, echo: 0, lumen: 0, prism: 0, rime: 0, filament: 0,
    radiance: 0, emberfrost: 0, dreamglass: 0, stardust: 0,
  };
  for (const b of BIOMES) {
    const st = s.biomes[b.id];
    if (!st || !st.unlocked) continue;
    const wm = workingMults(s, b).prod * quirkCycleMult(s, b, quirkMode);
    for (const [res, base] of Object.entries(b.baseProduction)) {
      biomeProd[res as ResourceKey] += (base as number) * st.level * wm;
    }
  }

  // --- spark per second ---
  let idleSpark = 0;
  for (const u of UPGRADES) {
    if (u.category === "idle") idleSpark += u.baseEffect * lvl(s, u.id) * milestoneMult(lvl(s, u.id));
  }
  const sproutCount = lvl(s, "sproutling");
  const sproutSyn = Math.min(1 + lvl(s, "deep_roots") * 0.01 * sproutCount, 3);
  const sproutSpark =
    sproutCount * 0.3 * milestoneMult(sproutCount) * (att.sproutlingMult ?? 1) *
    (1 + rlvl(s, "gardeners_bell") * 0.1) * sproutSyn;
  const dewSynLvl = lvl(s, "dew_bloom");
  const dewSyn = 1 + Math.min(dewSynLvl * 1.0, s.resources.dew * 0.002 * dewSynLvl);
  const dynamoLvl = rlvl(s, "ember_dynamo");
  const dynamo = 1 + Math.min(dynamoLvl * 0.6, s.resources.ember * 0.001 * dynamoLvl);
  const idleMultTotal = (att.idleMult ?? 1) * (1 + ach.idleMult);
  const trialProd = (trialMods.prodMult ?? 1) * (omen.prodMult ?? 1);
  const sparkPerSec =
    (idleSpark + sproutSpark + biomeProd.spark) * idleMultTotal * globalMult * resourceMult * dewSyn * dynamo *
    autoMult * trialProd;

  // --- secondary resources (Omens can tilt individual streams) ---
  const secMult = resourceMult * globalMult * autoMult * trialProd;
  const dewPerSec =
    (biomeProd.dew + lvl(s, "lagoon_currents") * 0.5 + lvl(s, "root_garden") * 0.04) * secMult *
    (buffValue(s, "dewMult") ?? 1) * (omen.dewMult ?? 1);
  const emberPerSec = (biomeProd.ember + lvl(s, "forge_bellows") * 0.3) * secMult * (omen.emberMult ?? 1);
  const echoPerSec = (biomeProd.echo + lvl(s, "moth_archive") * 0.2) * secMult * (omen.echoMult ?? 1);

  // --- costs ---
  let costFactor =
    (1 - Math.min(blvl(s, "emberclock") * 0.01, 0.3)) *
    (1 - (att.costReduction ?? 0)) *
    (1 - rlvl(s, "moth_dust_vial") * 0.02) *
    (1 - (buffValue(s, "costDiscount") ?? 0));
  costFactor = Math.max(costFactor, 0.35);
  // Trial of Thorns taxes upgrades; the Gardener's Bargain (its reward) parts them.
  costFactor *= (trialMods.costMult ?? 1) * (trialRewardOwned(s, "bargain") ? 0.9 : 1) *
    (omen.costMult ?? 1);

  // --- offline ---
  // The Grove's Blooms of Tides push the offline ceiling past its normal cap.
  const tides = blessingLevel(s, "tides");
  const offlineEff = Math.min(
    ECON.offlineEfficiency + rlvl(s, "star_chart") * 0.1 + ach.offlineEff + blvl(s, "glassreef") * 0.01 +
      (chart.has("drift_dream") ? 0.10 : 0) + tides * 0.01 + (omen.offlineEffAdd ?? 0),
    Math.min(0.95 + tides * 0.01, 1),
  );
  const offlineCapSec =
    ECON.offlineCapHours * 3600 * (att.offlineCapMult ?? 1) + rlvl(s, "rootbound_hourglass") * 7200 +
    (chart.has("drift_watch") ? 7200 : 0) + tides * 7200;

  // --- prestige & events ---
  const stardustGainMult =
    (1 + rlvl(s, "void_tuning_fork") * 0.08) * (1 + ach.stardustBonus) *
    (1 + lvl(s, "singularity_lens") * 0.05) * (1 + blvl(s, "singularity") * 0.05) *
    (1 + blvl(s, "loom") * 0.04) *     (1 + lvl(s, "filament_dressing") * 0.2) *
    (1 + lvl(s, "dreamglass_chorus") * 0.25) * (1 + blvl(s, "sunspire") * 0.06) *
    (1 + blvl(s, "veilheart") * 0.05) * (1 + blvl(s, "aurora_throne") * 0.08) *
    (chart.has("drift_gravity") ? 1.25 : 1) * Math.pow(1.2, blessingLevel(s, "stars")) *
    (omen.stardustGainMult ?? 1) * (runGiftDef(s)?.stardustRunMult ?? 1);
  const eventIntervalMult = (1 / (1 + rlvl(s, "echo_lens") * 0.08)) * (chart.has("hand_call") ? 0.8 : 1) *
    (trialMods.eventIntervalMult ?? 1) * (omen.eventIntervalMult ?? 1);
  const eventRewardMult = (att.eventMult ?? 1) * (1 + ach.eventBonus) * (chart.has("hand_comet") ? 1.5 : 1);

  // --- the Veiled Bloom: a parallel economy beyond the first constellation ---
  // Lumen comes from touching the second seed and from Veil upgrades; the
  // three Veil worlds produce Prism, Rime and Filament. Stardust empowers
  // both gardens, and Frostfire's cold flame tempers Lumen touches too.
  const veilMult =
    (1 + lvl(s, "veilward_synergy") * 0.1) * stardustMult * (1 + ach.globalMult) * twinforge * crownGrowth *
    chartProd * mistGlow * attVeil * (buffValue(s, "veilMult") ?? 1) * stillMult;
  let lumenClickBase = ECON.veil.baseLumenClick;
  let lumenIdle = 0;
  for (const u of UPGRADES) {
    if (u.category !== "veil") continue;
    const l = lvl(s, u.id);
    if (l === 0) continue;
    if (u.effectType === "lumenClick") lumenClickBase += u.baseEffect * l * milestoneMult(l);
    else if (u.effectType === "lumenPerSec") lumenIdle += u.baseEffect * l * milestoneMult(l);
  }
  if (s.flags.veilUnlocked) lumenIdle += 0.28;
  const lumenPerClick = lumenClickBase * rimeTemper * veilMult * mirrorlight * chartTouch;
  const lumenPerSec = lumenIdle * veilMult;
  const prismPerSec = biomeProd.prism * veilMult;
  const rimePerSec = biomeProd.rime * veilMult;
  const filamentPerSec = biomeProd.filament * veilMult;

  // --- the Crown of Dawn: the fusion constellation ---
  // Crown worlds are engines: they drink from Hearth and Veil stocks and fuse
  // them into Emberfrost, Dreamglass and pure Radiance. The actual consumption
  // happens in tick(), scaled down smoothly when the inputs run dry.
  const crownMult =
    (1 + lvl(s, "solar_engine") * 0.4) * stardustMult * (1 + ach.globalMult) * chartProd *
    attCrown * (buffValue(s, "crownMult") ?? 1) * stillMult;
  let radianceClickBase = ECON.crown.baseRadianceClick;
  let radianceIdle = 0;
  for (const u of UPGRADES) {
    if (u.category !== "crown") continue;
    const l = lvl(s, u.id);
    if (l === 0) continue;
    if (u.effectType === "radianceClick") radianceClickBase += u.baseEffect * l * milestoneMult(l);
    else if (u.effectType === "radiancePerSec") radianceIdle += u.baseEffect * l * milestoneMult(l);
  }
  if (s.flags.crownUnlocked) radianceIdle += 0.18;
  const radiancePerClick = radianceClickBase * rimeTemper * mirrorlight * crownMult * chartTouch;
  const fusionDrain: Partial<Record<ResourceKey, number>> = {};
  const fusionEngines: Derived["fusionEngines"] = [];
  // Fusion Overdrive: engines run free of charge; Rite of Dawnfire boosts output.
  const fusionFree = (buffValue(s, "fusionFree") ?? 0) > 0;
  const fusionBoost = (att.fusionEff ?? 1) * (buffValue(s, "fusionBoost") ?? 1);
  for (const b of BIOMES) {
    if (!b.fusionInputs) continue;
    const level = blvl(s, b.id);
    if (level === 0) continue;
    const wm = workingMults(s, b);
    const inputs: Partial<Record<ResourceKey, number>> = {};
    for (const [res, rate] of Object.entries(b.fusionInputs)) {
      const drain = fusionFree ? 0 : (rate as number) * level * wm.fusion;
      inputs[res as ResourceKey] = drain;
      fusionDrain[res as ResourceKey] = (fusionDrain[res as ResourceKey] ?? 0) + drain;
    }
    const [outRes, outBase] = Object.entries(b.baseProduction)[0] as [ResourceKey, number];
    fusionEngines.push({
      biome: b.id,
      output: outRes,
      outPerSec: outBase * level * wm.prod * crownMult * fusionBoost,
      inputs,
    });
  }
  const radiancePerSec = radianceIdle * crownMult;
  const emberfrostPerSec = biomeProd.emberfrost * crownMult;
  const dreamglassPerSec = biomeProd.dreamglass * crownMult;

  const petalLv = lvl(s, "petal_drift");
  const petalWellLv = lvl(s, "petal_well");
  // The grown tree always sheds a little fruit on its own; Petal Drift amplifies
  // the fall and its worth. Baseline keeps the collect-the-fruit loop alive from
  // the very first sprouting, before any upgrade is bought.
  const treeGrown = s.lifetime.spark >= 400;
  const petalActive = petalLv > 0 || treeGrown;
  const petalCatchSpark = petalActive
    ? Math.max(clickPower * (0.045 + petalLv * 0.04), 4 + petalLv * 4)
    : 0;
  const petalCatchDew = petalActive && s.biomes.glassreef?.unlocked ? petalWellLv * 0.45 : 0;
  const petalCatchEmber = petalActive && s.biomes.emberclock?.unlocked ? petalWellLv * 0.12 : 0;
  const petalCatchEcho =
    petalActive && s.biomes.moonmoth?.unlocked ? lvl(s, "moon_echo") * 0.15 : 0;

  return {
    clickPower,
    critChance,
    critMult,
    twinChance: Math.min(lvl(s, "twin_seed") * 0.1, 0.5),
    clickDew: rlvl(s, "dewdrop_prism") * 0.02 * resourceMult + lvl(s, "morning_mist") * 0.18,
    clickIdleFraction: lvl(s, "sunlit_canopy") * 1.5,
    sparkPerSec,
    dewPerSec,
    emberPerSec,
    echoPerSec,
    lumenPerClick,
    lumenPerSec,
    prismPerSec,
    rimePerSec,
    filamentPerSec,
    radiancePerClick,
    radiancePerSec,
    emberfrostPerSec,
    dreamglassPerSec,
    fusionDrain,
    fusionEngines,
    costFactor,
    offlineEff,
    offlineCapSec,
    stardustGainMult,
    globalMult,
    eventIntervalMult,
    eventRewardMult,
    sproutCount,
    petalSpawnPerSec: petalActive ? 0.1 + petalLv * 0.07 : 0,
    petalClickChance: petalActive ? 0.07 + petalLv * 0.035 : 0,
    petalCatchSpark,
    petalCatchDew,
    petalCatchEmber,
    petalCatchEcho,
  };
}

// ---------------------------------------------------------------------------
// Tick & click
// ---------------------------------------------------------------------------

function gainSpark(s: GameState, amount: number): void {
  s.resources.spark += amount;
  s.lifetime.spark += amount;
  s.run.spark += amount;
  checkMandateComplete(s);
}

export function tick(s: GameState, d: Derived, dt: number): void {
  gainSpark(s, d.sparkPerSec * dt);
  s.resources.dew += d.dewPerSec * dt;
  s.lifetime.dew += d.dewPerSec * dt;
  s.resources.ember += d.emberPerSec * dt;
  s.lifetime.ember += d.emberPerSec * dt;
  s.resources.echo += d.echoPerSec * dt;
  s.lifetime.echo += d.echoPerSec * dt;
  if (s.flags.veilUnlocked) {
    s.resources.lumen += d.lumenPerSec * dt;
    s.lifetime.lumen += d.lumenPerSec * dt;
    s.resources.prism += d.prismPerSec * dt;
    s.lifetime.prism += d.prismPerSec * dt;
    s.resources.rime += d.rimePerSec * dt;
    s.lifetime.rime += d.rimePerSec * dt;
    s.resources.filament += d.filamentPerSec * dt;
    s.lifetime.filament += d.filamentPerSec * dt;
  }
  if (s.flags.crownUnlocked) {
    s.resources.radiance += d.radiancePerSec * dt;
    s.lifetime.radiance += d.radiancePerSec * dt;
    runFusion(s, d, dt, 1);
  }
  s.playtimeSec += dt;
  const now = Date.now();
  if (s.buffs.length > 0) s.buffs = s.buffs.filter((b) => b.endsAt > now);
  // The Tideward (Trial of Stillness reward): brimming pools gather themselves.
  if (trialRewardOwned(s, "tideward")) {
    for (const b of BIOMES) {
      if (b.quirk?.kind !== "pool") continue;
      const p = poolInfo(s, d, b);
      if (p && p.frac >= 1) collectPool(s, d, b);
    }
  }
}

/**
 * Crown fusion engines: drink Hearth/Veil stocks, produce fused resources.
 * When inputs run low the engine throttles smoothly instead of stalling.
 * Returns the amounts produced (for the offline summary).
 */
function runFusion(s: GameState, d: Derived, dt: number, eff: number): Partial<Record<ResourceKey, number>> {
  const produced: Partial<Record<ResourceKey, number>> = {};
  for (const eng of d.fusionEngines) {
    let frac = 1;
    for (const [res, rate] of Object.entries(eng.inputs)) {
      const need = (rate as number) * dt;
      if (need > 0) frac = Math.min(frac, s.resources[res as ResourceKey] / need);
    }
    frac = Math.max(0, Math.min(frac, 1));
    if (frac <= 0) continue;
    for (const [res, rate] of Object.entries(eng.inputs)) {
      s.resources[res as ResourceKey] -= (rate as number) * dt * frac;
    }
    const out = eng.outPerSec * dt * frac * eff;
    s.resources[eng.output] += out;
    (s.lifetime as unknown as Record<string, number>)[eng.output] += out;
    produced[eng.output] = (produced[eng.output] ?? 0) + out;
  }
  return produced;
}

export interface FusionEngineStatus {
  biome: string;
  output: ResourceKey;
  /** 0..1 — how hard the engine can currently run given stocks + inflow. */
  frac: number;
  /** Output per second at the current throttle. */
  outPerSec: number;
  /** sustain: how well this single input keeps up (capped at 1) — the lowest one bottlenecks the engine. */
  inputs: { res: ResourceKey; max: number; effective: number; sustain: number }[];
}

/**
 * Current effective state of each Crown fusion engine, for display: when an
 * input stock is empty the engine throttles to whatever the inflow sustains,
 * so the UI should show the *effective* drain, not the maximum.
 */
export function fusionStatus(s: GameState, d: Derived): FusionEngineStatus[] {
  const inflow: Partial<Record<ResourceKey, number>> = {
    spark: d.sparkPerSec, dew: d.dewPerSec, ember: d.emberPerSec, echo: d.echoPerSec,
    lumen: d.lumenPerSec, prism: d.prismPerSec, rime: d.rimePerSec, filament: d.filamentPerSec,
  };
  return d.fusionEngines.map((eng) => {
    const sustains: Partial<Record<ResourceKey, number>> = {};
    let frac = 1;
    for (const [res, rate] of Object.entries(eng.inputs)) {
      const drain = rate as number;
      if (drain <= 0) continue;
      // sustainable over the next second: existing stock plus production
      const avail = s.resources[res as ResourceKey] + (inflow[res as ResourceKey] ?? 0);
      const sustain = Math.max(0, Math.min(avail / drain, 1));
      sustains[res as ResourceKey] = sustain;
      frac = Math.min(frac, sustain);
    }
    frac = Math.max(0, Math.min(frac, 1));
    return {
      biome: eng.biome,
      output: eng.output,
      frac,
      outPerSec: eng.outPerSec * frac,
      inputs: Object.entries(eng.inputs).map(([res, rate]) => ({
        res: res as ResourceKey,
        max: rate as number,
        effective: (rate as number) * frac,
        sustain: sustains[res as ResourceKey] ?? 1,
      })),
    };
  });
}

export function clickSeed(s: GameState, d: Derived, comboMult: number): ClickResult {
  s.lastTouchAt = Date.now();
  let amount = d.clickPower * comboMult;
  const crit = Math.random() < d.critChance;
  let burst = 0;
  if (crit) {
    amount *= d.critMult;
    s.lifetime.crits++;
    const burstLvl = rlvl(s, "stormheart_core");
    if (burstLvl > 0) {
      burst = d.sparkPerSec * 5 * burstLvl;
      amount += burst;
    }
  }
  const twin = Math.random() < d.twinChance;
  if (twin) amount *= 2;
  // Sunlit Canopy: each touch also draws on the whole garden's light.
  if (d.clickIdleFraction > 0) amount += d.sparkPerSec * d.clickIdleFraction;
  gainSpark(s, amount);
  let dew = 0;
  if (d.clickDew > 0) {
    dew = d.clickDew;
    s.resources.dew += dew;
    s.lifetime.dew += dew;
  }
  s.lifetime.clicks++;
  checkMandateComplete(s);
  // Thunderbloom's Static Charge: every touch charges the peaks; at full
  // charge a lightning burst lands and crits storm for a few seconds.
  let staticBurst: number | undefined;
  const tb = BIOME_BY_ID.get("thunderbloom")!;
  if (tb.quirk?.kind === "charge" && s.biomes.thunderbloom?.unlocked) {
    s.staticCharge++;
    if (s.staticCharge >= chargeClicksNeeded(s)) {
      s.staticCharge = 0;
      staticBurst = d.clickPower * (tb.quirk.burstClicks ?? 40);
      gainSpark(s, staticBurst);
      s.buffs.push({
        id: "static_discharge",
        name: "Static Discharge",
        effect: "critChance",
        value: 1,
        endsAt: Date.now() + (tb.quirk.burstSec ?? 5) * 1000,
      });
    }
  }
  return { spark: amount, dew, crit, twin, burst, staticBurst };
}

/** Rewards for catching a falling petal (Petal Drift / Lagoon Petals). */
export function catchGardenPetal(
  s: GameState,
  d: Derived,
): { spark: number; dew: number; ember: number; echo: number } {
  if (d.petalCatchSpark <= 0) return { spark: 0, dew: 0, ember: 0, echo: 0 };
  const spark = d.petalCatchSpark * (0.85 + Math.random() * 0.3);
  gainSpark(s, spark);
  let dew = 0;
  let ember = 0;
  let echo = 0;
  if (d.petalCatchDew > 0) {
    dew = d.petalCatchDew * (0.8 + Math.random() * 0.4);
    s.resources.dew += dew;
    s.lifetime.dew += dew;
  }
  if (d.petalCatchEmber > 0) {
    ember = d.petalCatchEmber * (0.8 + Math.random() * 0.4);
    s.resources.ember += ember;
    s.lifetime.ember += ember;
  }
  if (d.petalCatchEcho > 0) {
    echo = d.petalCatchEcho * (0.7 + Math.random() * 0.5);
    s.resources.echo += echo;
    s.lifetime.echo += echo;
  }
  s.lifetime.petalsCaught++;
  return { spark, dew, ember, echo };
}

/** Which petal palette the garden is on (drives canvas color). */
export function petalVisualKind(s: GameState): "pink" | "cyan" | "gold" | "ember" {
  if (s.biomes.emberclock?.unlocked && lvl(s, "petal_well") > 0) return "ember";
  if (s.biomes.glassreef?.unlocked && lvl(s, "petal_well") > 0) return "cyan";
  if (lvl(s, "lantern_wisp") > 0) return "gold";
  return "pink";
}

/** Distinct kinds of living things currently in the dome (max 8). Drives Verdant Communion. */
export function gardenCommunionKinds(s: GameState): number {
  let k = 0;
  if ((s.upgrades.sproutling ?? 0) > 0) k++;
  if ((s.upgrades.moss_familiar ?? 0) > 0) k++;
  if ((s.upgrades.dew_collector ?? 0) > 0) k++;
  if ((s.upgrades.spore_drifter ?? 0) > 0) k++;
  if ((s.upgrades.lantern_wisp ?? 0) > 0) k++;
  if ((s.upgrades.petal_drift ?? 0) > 0) k++;
  if ((s.upgrades.spirit_attendant ?? 0) > 0) k++;
  if ((s.upgrades.root_garden ?? 0) > 0) k++;
  return k;
}

/** Verdant Communion: a diverse, living garden multiplies all Hearth production. */
export function gardenCommunionMult(s: GameState): number {
  const lv = lvl(s, "verdant_communion");
  if (lv === 0) return 1;
  return 1 + gardenCommunionKinds(s) * 0.03 * lv;
}

// ---------------------------------------------------------------------------
// The Three Eras — the spine of the journey: a bud on an asteroid grows into a
// sky-tree, and finally into Yggdrasil among the galaxies. Era is permanent
// (driven by lifetime Spark) so it never regresses on Ascension.
// ---------------------------------------------------------------------------

export type WorldEra = 1 | 2 | 3;

/** Lifetime-Spark thresholds where the world ascends to the next era. */
export const ERA_AT: Record<2 | 3, number> = { 2: 250_000, 3: 50_000_000 };

export interface EraInfo {
  era: WorldEra;
  key: "asteroid" | "skyreach" | "yggdrasil";
  name: string;
  tagline: string;
}

export const ERA_INFO: Record<WorldEra, EraInfo> = {
  1: { era: 1, key: "asteroid", name: "Asteroid Bud", tagline: "A seed clings to a drifting stone, drinking its ores." },
  2: { era: 2, key: "skyreach", name: "Skyreach", tagline: "The tree has risen into open sky, its boughs combing the winds." },
  3: { era: 3, key: "yggdrasil", name: "Yggdrasil", tagline: "A world-tree spans the void; its fruit are galaxies." },
};

let devEraOverride: number | null = null;
try {
  const p = new URLSearchParams(location.search);
  if (p.has("dev") && p.has("era")) devEraOverride = Number(p.get("era"));
} catch {
  /* non-browser context */
}

/** The current era (1/2/3), permanent across runs. */
export function worldEra(s: GameState): WorldEra {
  if (devEraOverride === 1 || devEraOverride === 2 || devEraOverride === 3) return devEraOverride;
  const lt = s.lifetime.spark;
  if (lt >= ERA_AT[3]) return 3;
  if (lt >= ERA_AT[2]) return 2;
  return 1;
}

/**
 * A continuous era value in [1, 3] for smooth visual blending between
 * environments. Uses log-scaled lifetime Spark so the transition eases in
 * over the last stretch before each threshold rather than snapping.
 */
export function eraFloat(s: GameState): number {
  if (devEraOverride && devEraOverride >= 1 && devEraOverride <= 3) return devEraOverride;
  const lt = Math.max(s.lifetime.spark, 1);
  const blend = (lo: number, hi: number): number => {
    const a = Math.log10(lo);
    const b = Math.log10(hi);
    return Math.max(0, Math.min(1, (Math.log10(lt) - a) / (b - a)));
  };
  if (lt >= ERA_AT[3]) return 3;
  if (lt >= ERA_AT[2]) return 2 + blend(ERA_AT[2], ERA_AT[3]);
  return 1 + blend(ERA_AT[2] / 40, ERA_AT[2]);
}

/** Progress (0..1) toward the next era, for UI. Era 3 returns 1. */
export function eraProgress(s: GameState): number {
  const e = worldEra(s);
  if (e === 3) return 1;
  return eraFloat(s) - e;
}

/** How lush the ground garden looks — drives flower count and moss spread. */
export function gardenVisualDepth(s: GameState): number {
  let d = 0;
  d += s.upgrades.moss_familiar ?? 0;
  d += s.upgrades.dew_collector ?? 0;
  d += Math.floor((s.upgrades.spore_drifter ?? 0) / 2);
  d += Math.floor((s.upgrades.lantern_wisp ?? 0) / 2);
  d += (s.upgrades.root_garden ?? 0) * 3;
  d += s.upgrades.sproutling ?? 0;
  d += (s.upgrades.petal_drift ?? 0) * 2;
  return d;
}

/** Touching the Veiled Bloom releases Lumen instead of Spark. Crits carry over. */
export function clickVeil(s: GameState, d: Derived): VeilClickResult {
  s.lastTouchAt = Date.now();
  let amount = d.lumenPerClick;
  const crit = Math.random() < d.critChance;
  if (crit) {
    amount *= d.critMult;
    s.lifetime.crits++;
  }
  s.resources.lumen += amount;
  s.lifetime.lumen += amount;
  s.lifetime.clicks++;
  return { lumen: amount, crit };
}

/** Touching the Crown of Dawn releases Radiance. */
export function clickCrown(s: GameState, d: Derived): CrownClickResult {
  s.lastTouchAt = Date.now();
  let amount = d.radiancePerClick;
  const crit = Math.random() < d.critChance;
  if (crit) {
    amount *= d.critMult;
    s.lifetime.crits++;
  }
  s.resources.radiance += amount;
  s.lifetime.radiance += amount;
  s.lifetime.clicks++;
  return { radiance: amount, crit };
}

// ---------------------------------------------------------------------------
// Upgrades
// ---------------------------------------------------------------------------

export function upgradeCost(s: GameState, d: Derived, def: UpgradeDef): number {
  const level = lvl(s, def.id);
  return def.baseCost * Math.pow(def.costMult, level) * d.costFactor;
}

export function upgradeVisible(s: GameState, def: UpgradeDef): boolean {
  if (def.requiresBiome && !s.biomes[def.requiresBiome]?.unlocked) return false;
  if (def.constellation === "veil") {
    return s.flags.veilUnlocked === true && s.lifetime.lumen >= def.unlockAt;
  }
  if (def.constellation === "crown") {
    return s.flags.crownUnlocked === true && s.lifetime.radiance >= def.unlockAt;
  }
  return s.run.spark >= def.unlockAt;
}

export function upgradeMaxed(s: GameState, def: UpgradeDef): boolean {
  return def.maxLevel !== undefined && lvl(s, def.id) >= def.maxLevel;
}

export function buyUpgrade(s: GameState, d: Derived, def: UpgradeDef): boolean {
  if (upgradeMaxed(s, def)) return false;
  const cost = upgradeCost(s, d, def);
  if (s.resources[def.costResource] < cost) return false;
  s.resources[def.costResource] -= cost;
  s.upgrades[def.id] = lvl(s, def.id) + 1;
  checkMandateComplete(s);
  return true;
}

/** Total cost of the next `count` levels (geometric series from the current level). */
export function bulkUpgradeCost(s: GameState, d: Derived, def: UpgradeDef, count: number): number {
  const level = lvl(s, def.id);
  const first = def.baseCost * Math.pow(def.costMult, level) * d.costFactor;
  if (def.costMult === 1) return first * count;
  return first * (Math.pow(def.costMult, count) - 1) / (def.costMult - 1);
}

/** How many levels the player can afford right now (capped by maxLevel and 1000). */
export function maxAffordable(s: GameState, d: Derived, def: UpgradeDef): number {
  const level = lvl(s, def.id);
  const cap = def.maxLevel !== undefined ? def.maxLevel - level : 1000;
  if (cap <= 0) return 0;
  const budget = s.resources[def.costResource];
  const first = def.baseCost * Math.pow(def.costMult, level) * d.costFactor;
  if (budget < first) return 0;
  if (def.costMult === 1) return Math.min(Math.floor(budget / first), cap);
  // largest n with first*(m^n - 1)/(m - 1) <= budget
  const n = Math.floor(Math.log(budget * (def.costMult - 1) / first + 1) / Math.log(def.costMult));
  return Math.max(0, Math.min(n, cap));
}

/** Buys up to `count` levels in one transaction; returns how many were bought. */
export function buyUpgradeBulk(s: GameState, d: Derived, def: UpgradeDef, count: number): number {
  const n = Math.min(count, maxAffordable(s, d, def));
  if (n <= 0) return 0;
  const cost = bulkUpgradeCost(s, d, def, n);
  s.resources[def.costResource] -= cost;
  s.upgrades[def.id] = lvl(s, def.id) + n;
  return n;
}

// ---------------------------------------------------------------------------
// Relics
// ---------------------------------------------------------------------------

export function relicResearchThreshold(s: GameState, r: RelicDef): number {
  const reduce = Math.max(1 - blvl(s, "moonmoth") * 0.03, 0.4);
  return r.researchAt * reduce;
}

export function relicDiscovered(s: GameState, r: RelicDef): boolean {
  return s.lifetime.echo >= relicResearchThreshold(s, r) || (s.relics[r.id] ?? 0) > 0;
}

export function relicCost(s: GameState, d: Derived, r: RelicDef): number {
  return r.baseCost * Math.pow(r.costMult, rlvl(s, r.id)) * d.costFactor;
}

export function buyRelic(s: GameState, d: Derived, r: RelicDef): boolean {
  if (rlvl(s, r.id) >= r.maxLevel) return false;
  if (!relicDiscovered(s, r)) return false;
  const cost = relicCost(s, d, r);
  if (s.resources[r.costResource] < cost) return false;
  s.resources[r.costResource] -= cost;
  s.relics[r.id] = rlvl(s, r.id) + 1;
  return true;
}

// ---------------------------------------------------------------------------
// Biomes
// ---------------------------------------------------------------------------

export interface ReqPart {
  label: string;
  current: number;
  needed: number;
}

export function biomeRequirementParts(s: GameState, b: BiomeDef): ReqPart[] {
  const req = b.unlockRequirement;
  const parts: ReqPart[] = [];
  switch (req.type) {
    case "default":
      break;
    case "totalSpark":
      parts.push({ label: "Spark earned", current: s.run.spark, needed: req.amount ?? 0 });
      break;
    case "sproutlings":
      parts.push({ label: "Sproutlings", current: lvl(s, "sproutling"), needed: req.amount ?? 0 });
      if (req.spark) parts.push({ label: "Spark earned", current: s.run.spark, needed: req.spark });
      break;
    case "dew":
    case "ember":
    case "echo":
    case "prism":
    case "rime":
    case "filament":
    case "emberfrost":
    case "dreamglass":
      parts.push({ label: req.type.charAt(0).toUpperCase() + req.type.slice(1), current: s.resources[req.type as ResourceKey], needed: req.amount ?? 0 });
      if (req.spark) parts.push({ label: "Spark earned", current: s.run.spark, needed: req.spark });
      if (req.lumen) parts.push({ label: "Lumen gathered", current: s.lifetime.lumen, needed: req.lumen });
      if (req.radiance) parts.push({ label: "Radiance gathered", current: s.lifetime.radiance, needed: req.radiance });
      break;
    case "lumenGathered":
      parts.push({ label: "Lumen gathered", current: s.lifetime.lumen, needed: req.amount ?? 0 });
      break;
    case "radianceGathered":
      parts.push({ label: "Radiance gathered", current: s.lifetime.radiance, needed: req.amount ?? 0 });
      break;
    case "emberfrostGathered":
      parts.push({ label: "Emberfrost gathered", current: s.lifetime.emberfrost, needed: req.amount ?? 0 });
      if (req.radiance) parts.push({ label: "Radiance gathered", current: s.lifetime.radiance, needed: req.radiance });
      break;
    case "dreamglassGathered":
      parts.push({ label: "Dreamglass gathered", current: s.lifetime.dreamglass, needed: req.amount ?? 0 });
      if (req.radiance) parts.push({ label: "Radiance gathered", current: s.lifetime.radiance, needed: req.radiance });
      break;
  }
  return parts;
}

export function biomeRequirementMet(s: GameState, b: BiomeDef): boolean {
  return biomeRequirementParts(s, b).every((p) => p.current >= p.needed);
}

export function canAffordBiomeUnlock(s: GameState, b: BiomeDef): boolean {
  if (!b.unlockCost) return true;
  return Object.entries(b.unlockCost).every(([res, amt]) => s.resources[res as ResourceKey] >= (amt as number));
}

export function unlockBiome(s: GameState, b: BiomeDef): boolean {
  const st = s.biomes[b.id];
  if (!st || st.unlocked) return false;
  if (!biomeRequirementMet(s, b) || !canAffordBiomeUnlock(s, b)) return false;
  if (b.unlockCost) {
    for (const [res, amt] of Object.entries(b.unlockCost)) {
      s.resources[res as ResourceKey] -= amt as number;
    }
  }
  st.unlocked = true;
  st.level = 1;
  checkMandateComplete(s);
  if (b.id === "glassreef" && (Date.now() - s.run.startedAt) / 1000 < 240) {
    s.flags.speedBiome = true;
  }
  return true;
}

export function biomeLevelCost(s: GameState, b: BiomeDef): { res: ResourceKey; amount: number } {
  const cfg = BIOME_LEVEL_COST[b.id];
  const level = s.biomes[b.id]?.level ?? 1;
  return { res: cfg.res, amount: cfg.base * Math.pow(1.5, level - 1) * workingMults(s, b).thrift };
}

// ---------------------------------------------------------------------------
// Workings — per-world upgrades bought inside the world detail view
// ---------------------------------------------------------------------------

export function workingLevel(s: GameState, b: BiomeDef, w: WorkingDef): number {
  return wlvl(s, b.id, w.id);
}

/** This world's production multiplier from its Workings (for display). */
export function biomeProdMult(s: GameState, b: BiomeDef): number {
  return workingMults(s, b).prod;
}

// ---------------------------------------------------------------------------
// The Star Chart — permanent Stardust spending tree
// ---------------------------------------------------------------------------

export function chartBought(s: GameState, id: string): boolean {
  return s.starChart.includes(id);
}

/** Times a node has been charted (repeatable nodes appear multiple times). */
export function chartLevel(s: GameState, id: string): number {
  let n = 0;
  for (const owned of s.starChart) if (owned === id) n++;
  return n;
}

/** Current price — repeatable nodes grow by repeatCostMult each charting. */
export function chartCost(s: GameState, node: StarChartNodeDef): number {
  if (!node.repeatCostMult) return node.cost;
  return Math.ceil(node.cost * Math.pow(node.repeatCostMult, chartLevel(s, node.id)));
}

/** A node can be bought once its predecessors are owned (repeatables: always again). */
export function chartAvailable(s: GameState, node: StarChartNodeDef): boolean {
  if (!node.repeatCostMult && chartBought(s, node.id)) return false;
  if (node.requires && !chartBought(s, node.requires)) return false;
  if (node.requiresAll && !node.requiresAll.every((id) => chartBought(s, id))) return false;
  return true;
}

/**
 * "Run start" nodes also apply immediately when bought mid-run, so the gift
 * is never deferred to the next Ascension.
 */
function applyChartStarts(s: GameState): void {
  const has = (id: string) => s.starChart.includes(id);
  if (has("dawn_soil")) {
    s.upgrades["sproutling"] = Math.max(s.upgrades["sproutling"] ?? 0, 2);
  }
  if (has("dawn_lagoon")) {
    const b = s.biomes.glassreef;
    b.unlocked = true;
    b.level = Math.max(b.level, 1);
  }
  if (has("dawn_cradle")) {
    s.biomes.verdant.level = Math.max(s.biomes.verdant.level, 5);
  }
  if (has("dawn_forge")) {
    const b = s.biomes.emberclock;
    b.unlocked = true;
    b.level = Math.max(b.level, 1);
  }
}

export function buyChartNode(s: GameState, node: StarChartNodeDef): boolean {
  if (!chartAvailable(s, node)) return false;
  const cost = chartCost(s, node);
  if (s.resources.stardust < cost) return false;
  s.resources.stardust -= cost;
  s.starChart.push(node.id);
  applyChartStarts(s);
  return true;
}

// ---------------------------------------------------------------------------
// Trials of the Gardener — challenge Ascensions with mechanic rewards
// ---------------------------------------------------------------------------

export function trialDone(s: GameState, id: string): boolean {
  return s.trials.includes(id);
}

/** The reward mechanics are keyed by reward id ("tideward", "foreman", ...). */
export function trialRewardOwned(s: GameState, rewardId: string): boolean {
  const t = TRIALS.find((x) => x.reward.id === rewardId);
  return t ? trialDone(s, t.id) : false;
}

export function activeTrialDef(s: GameState): TrialDef | null {
  return s.activeTrial ? TRIALS.find((t) => t.id === s.activeTrial) ?? null : null;
}

/** Trials open after the Veil is crossed and unlock strictly in order. */
export function trialAvailable(s: GameState, t: TrialDef): boolean {
  if (!s.flags.veilUnlocked || trialDone(s, t.id)) return false;
  const idx = TRIALS.indexOf(t);
  return idx === 0 || trialDone(s, TRIALS[idx - 1].id);
}

export function trialsUnlocked(s: GameState): boolean {
  return s.flags.veilUnlocked === true;
}

/**
 * Ascend into a Trial: a normal World Ascension whose next run plays under
 * the trial's bent rules. The Spark goal self-scales from the player's best
 * run, captured NOW (before the reset), so trials stay challenging at every
 * stage of the game.
 */
export function ascendIntoTrial(s: GameState, d: Derived, t: TrialDef): number {
  if (!trialAvailable(s, t) || !canAscend(s, d)) return 0;
  const gain = ascend(s, d);
  s.activeTrial = t.id;
  // Trials bend the rules enough on their own — no Omen, gift, or mandate.
  s.omen = null;
  s.runGift = null;
  s.runMandate = null;
  s.mandateBaseline = null;
  s.mandateComplete = false;
  if (t.goal.type === "runSpark") {
    s.trialTarget = Math.max(t.goal.floor, s.lifetime.bestRunSpark * t.goal.fracOfBest);
    s.trialStart = 0;
  } else if (t.goal.type === "events") {
    s.trialTarget = t.goal.count;
    s.trialStart = s.lifetime.events;
  } else {
    s.trialTarget = t.goal.worlds;
    s.trialStart = 0;
  }
  return gain;
}

export function trialGoalInfo(s: GameState): { label: string; current: number; target: number; frac: number } | null {
  const t = activeTrialDef(s);
  if (!t) return null;
  if (t.goal.type === "runSpark") {
    return {
      label: "Spark earned this run",
      current: s.run.spark,
      target: s.trialTarget,
      frac: Math.min(s.run.spark / Math.max(s.trialTarget, 1), 1),
    };
  }
  if (t.goal.type === "events") {
    const cur = s.lifetime.events - s.trialStart;
    return {
      label: "Bloom Events caught",
      current: cur,
      target: s.trialTarget,
      frac: Math.min(cur / Math.max(s.trialTarget, 1), 1),
    };
  }
  const lv = t.goal.level;
  const cur = BIOMES.filter((b) => b.constellation !== "veil" && b.constellation !== "crown" &&
    s.biomes[b.id]?.unlocked && s.biomes[b.id].level >= lv).length;
  return {
    label: `Worlds at level ${lv}`,
    current: cur,
    target: s.trialTarget,
    frac: Math.min(cur / Math.max(s.trialTarget, 1), 1),
  };
}

/** Call periodically; returns the completed trial once, when its goal is met. */
export function checkTrialComplete(s: GameState): TrialDef | null {
  const t = activeTrialDef(s);
  if (!t) return null;
  const info = trialGoalInfo(s);
  if (!info || info.frac < 1) return null;
  s.trials.push(t.id);
  s.activeTrial = null;
  return t;
}

/** Give up: the run continues as a normal run, no reward, no penalty. */
export function abandonTrial(s: GameState): void {
  s.activeTrial = null;
}

// ---------------------------------------------------------------------------
// The Clockroot Steward — gentle auto-buyer for the automation attunement
// ---------------------------------------------------------------------------

/** The Steward only spends "spare change": upgrades cheaper than this share of the stockpile. */
export const STEWARD_SPEND_FRACTION = 0.1;

/** Whether the Steward can serve at all (Clockroot path, or the Foreman trial reward). */
export function stewardUnlocked(s: GameState): boolean {
  return s.attunement === "clockroot" || s.attunement2 === "clockroot" || trialRewardOwned(s, "foreman");
}

export function stewardActive(s: GameState): boolean {
  return stewardUnlocked(s) && s.flags.stewardOn === true;
}

/**
 * Buy up to `maxBuys` upgrades whose next level costs at most 10% of the
 * current stockpile of its resource — cheapest share first, so the Steward
 * never drains savings the player is banking for a big purchase.
 */
export function stewardTick(s: GameState, d: Derived, maxBuys = 3): string[] {
  const bought: string[] = [];
  for (let i = 0; i < maxBuys; i++) {
    let best: UpgradeDef | null = null;
    let bestShare = STEWARD_SPEND_FRACTION;
    for (const u of UPGRADES) {
      if (!upgradeVisible(s, u) || upgradeMaxed(s, u)) continue;
      const stock = s.resources[u.costResource];
      if (stock <= 0) continue;
      const share = upgradeCost(s, d, u) / stock;
      if (share <= bestShare) { best = u; bestShare = share; }
    }
    if (!best || !buyUpgrade(s, d, best)) break;
    bought.push(best.name);
  }
  return bought;
}

// ---------------------------------------------------------------------------
// Rituals — player-triggered buffs on cooldowns, paid from stockpiles
// ---------------------------------------------------------------------------

export function ritualUnlocked(s: GameState, r: RitualDef): boolean {
  if (r.requiresTrial && !trialDone(s, r.requiresTrial)) return false;
  return !r.requiresBiome || (s.biomes[r.requiresBiome]?.unlocked ?? false);
}

/**
 * Cost scales with production so rituals stay a real decision forever — but
 * it is priced against the CALM rate (no surges, no stillness), so the number
 * on the pill doesn't jump around with every White-Hot cycle.
 */
export function ritualCost(s: GameState, r: RitualDef): { res: ResourceKey; amount: number } {
  const calm = getDerived(s, "calm");
  const amount = Math.max(r.cost.min, resourceRate(calm, r.cost.res) * r.cost.seconds);
  return { res: r.cost.res, amount };
}

/** Milliseconds until this ritual can be cast again (0 when ready). */
export function ritualCooldownLeft(s: GameState, r: RitualDef): number {
  return Math.max(0, (s.rituals[r.id] ?? 0) - Date.now());
}

export function castRitual(s: GameState, r: RitualDef): boolean {
  if (activeTrialDef(s)?.mods.noRituals) return false;
  if (!ritualUnlocked(s, r) || ritualCooldownLeft(s, r) > 0) return false;
  const cost = ritualCost(s, r);
  if (s.resources[cost.res] < cost.amount) return false;
  s.resources[cost.res] -= cost.amount;
  if (r.effect.type === "summonEvent") {
    // The Storm Bell: no buff — the next Bloom Event arrives immediately.
    s.nextEventAt = Date.now();
  } else {
    s.buffs.push({
      id: `ritual_${r.id}`,
      name: r.name,
      effect: r.effect.type,
      value: r.effect.value,
      endsAt: Date.now() + r.duration * 1000,
    });
  }
  s.rituals[r.id] = Date.now() + r.cooldownSec * 1000;
  return true;
}

export function workingCost(s: GameState, b: BiomeDef, w: WorkingDef): number {
  return w.baseCost * Math.pow(w.costMult, wlvl(s, b.id, w.id));
}

export function buyWorking(s: GameState, b: BiomeDef, w: WorkingDef): boolean {
  const level = wlvl(s, b.id, w.id);
  if (level >= w.maxLevel) return false;
  const cost = workingCost(s, b, w);
  if (s.resources[w.costResource] < cost) return false;
  s.resources[w.costResource] -= cost;
  s.workings[`${b.id}.${w.id}`] = level + 1;
  return true;
}

/** Current bonus text for a Working at a given level, e.g. "+30% production". */
export function workingEffectLabel(w: WorkingDef, level: number, b?: BiomeDef): string {
  if (w.effect === "quirk") {
    const v = w.baseEffect * level;
    const kind = b?.quirk?.kind;
    if (kind === "cycle" || kind === "bloom") return `+${v}s surge length`;
    if (kind === "pool") return `+${Math.round(v * 100)}% pool depth & fill speed`;
    if (kind === "charge") return `\u2212${v} clicks to discharge`;
    return `+${Math.round(v * 100)}% stillness bonus`;
  }
  const pct = Math.round(w.baseEffect * level * 100);
  if (w.effect === "prod") return `+${pct}% production`;
  if (w.effect === "thrift") return `\u2212${pct}% grow cost`;
  return `\u2212${pct}% fusion drain`;
}

export function levelBiome(s: GameState, b: BiomeDef): boolean {
  const st = s.biomes[b.id];
  if (!st || !st.unlocked || st.level >= b.maxLevel) return false;
  const cost = biomeLevelCost(s, b);
  if (s.resources[cost.res] < cost.amount) return false;
  s.resources[cost.res] -= cost.amount;
  st.level++;
  return true;
}

// ---------------------------------------------------------------------------
// Prestige — World Ascension
// ---------------------------------------------------------------------------

export function stardustPotential(s: GameState, d: Derived): number {
  const base = Math.floor(Math.sqrt(s.run.spark / ECON.prestigeDivisor) * d.stardustGainMult);
  const bonus = mandateStardustBonusPct(s);
  return Math.floor(base * (1 + bonus));
}

export function mandateStardustBonusPct(s: GameState): number {
  if (!s.mandateComplete || !s.runMandate) return 0;
  return runMandateDef(s)?.bonusStardustPct ?? 0;
}

export function canAscend(s: GameState, d: Derived): boolean {
  return stardustPotential(s, d) >= ECON.minAscensionStardust;
}

export function ascend(s: GameState, d: Derived): number {
  const gain = stardustPotential(s, d);
  if (gain < ECON.minAscensionStardust) return 0;
  // The Veiled Bloom and the Crown of Dawn lie beyond the ascending universe:
  // their worlds, upgrades and resources persist, making each new Hearth run
  // bloom faster — prestige is a loop, not a loss.
  s.resources = {
    spark: 0, dew: 0, ember: 0, echo: 0,
    lumen: s.resources.lumen, prism: s.resources.prism,
    rime: s.resources.rime, filament: s.resources.filament,
    radiance: s.resources.radiance, emberfrost: s.resources.emberfrost,
    dreamglass: s.resources.dreamglass,
    stardust: s.resources.stardust + gain,
  };
  s.lifetime.stardust += gain;
  const keptUpgrades: Record<string, number> = {};
  for (const [id, level] of Object.entries(s.upgrades)) {
    const c = UPGRADE_BY_ID.get(id)?.constellation;
    if (c === "veil" || c === "crown") keptUpgrades[id] = level;
  }
  s.upgrades = keptUpgrades;
  s.relics = {};
  for (const id of Object.keys(s.biomes)) {
    if (biomeConstellation(id) !== "hearth") continue;
    s.biomes[id] = id === "verdant" ? { unlocked: true, level: 1 } : { unlocked: false, level: 0 };
  }
  // Hearth Workings reset with their worlds; Veil and Crown Workings persist.
  for (const key of Object.keys(s.workings)) {
    if (biomeConstellation(key.split(".")[0]) === "hearth") delete s.workings[key];
  }
  // Hearth quirks reset too: pools empty, the peaks lose their charge.
  for (const id of Object.keys(s.quirkPools)) {
    if (biomeConstellation(id) === "hearth") delete s.quirkPools[id];
  }
  s.staticCharge = 0;
  // The Star Chart's run-start gifts shape the newborn universe.
  applyChartStarts(s);
  s.buffs = [];
  s.attunement = null;
  s.attunement2 = null;
  // The finished run sets the bar future Trials must measure against;
  // an unfinished Trial simply dissolves with the universe.
  s.lifetime.bestRunSpark = Math.max(s.lifetime.bestRunSpark, s.run.spark);
  s.activeTrial = null;
  s.ascensions++;
  s.run = { spark: 0, startedAt: Date.now() };
  s.nextEventAt = Date.now() + 60_000;
  rollRunVariety(s);
  return gain;
}

// ---------------------------------------------------------------------------
// Crossing the Veil — unlocking the second constellation
// ---------------------------------------------------------------------------

export function veilRequirementParts(s: GameState): ReqPart[] {
  return [
    { label: "World Ascensions", current: s.ascensions, needed: ECON.veil.requireAscensions },
    { label: "Lifetime Spark", current: s.lifetime.spark, needed: ECON.veil.requireLifetimeSpark },
  ];
}

export function veilRequirementMet(s: GameState): boolean {
  return veilRequirementParts(s).every((p) => p.current >= p.needed);
}

export function canAffordVeil(s: GameState): boolean {
  return Object.entries(ECON.veil.cost).every(
    ([res, amt]) => s.resources[res as ResourceKey] >= (amt as number),
  );
}

export function unlockVeil(s: GameState): boolean {
  if (s.flags.veilUnlocked) return false;
  if (!veilRequirementMet(s) || !canAffordVeil(s)) return false;
  for (const [res, amt] of Object.entries(ECON.veil.cost)) {
    s.resources[res as ResourceKey] -= amt as number;
  }
  s.flags.veilUnlocked = true;
  // Bootstrap: the shy bud leaks its first light so idle gardeners aren't stuck
  // waiting for touches before they can awaken Crystalline Hollows.
  s.resources.lumen += 150;
  s.lifetime.lumen += 150;
  return true;
}

// ---------------------------------------------------------------------------
// The Crown of Dawn — the hidden third constellation
// ---------------------------------------------------------------------------

/** The Crown stays completely invisible until both gardens show real strength. */
export function crownTeaserVisible(s: GameState): boolean {
  if (s.flags.crownUnlocked) return true;
  return (
    s.flags.veilUnlocked === true &&
    (s.ascensions >= ECON.crown.teaserAscensions || s.lifetime.lumen >= ECON.crown.teaserLifetimeLumen)
  );
}

export function crownRequirementParts(s: GameState): ReqPart[] {
  return [
    { label: "World Ascensions", current: s.ascensions, needed: ECON.crown.requireAscensions },
    { label: "Lifetime Spark", current: s.lifetime.spark, needed: ECON.crown.requireLifetimeSpark },
    { label: "Lifetime Lumen", current: s.lifetime.lumen, needed: ECON.crown.requireLifetimeLumen },
  ];
}

export function crownRequirementMet(s: GameState): boolean {
  return crownRequirementParts(s).every((p) => p.current >= p.needed);
}

export function canAffordCrown(s: GameState): boolean {
  return Object.entries(ECON.crown.cost).every(
    ([res, amt]) => s.resources[res as ResourceKey] >= (amt as number),
  );
}

export function unlockCrown(s: GameState): boolean {
  if (s.flags.crownUnlocked) return false;
  if (!s.flags.veilUnlocked) return false;
  if (!crownRequirementMet(s) || !canAffordCrown(s)) return false;
  for (const [res, amt] of Object.entries(ECON.crown.cost)) {
    s.resources[res as ResourceKey] -= amt as number;
  }
  s.flags.crownUnlocked = true;
  // Bootstrap: dawn pools at the third seed even before fusion engines spin up.
  s.resources.radiance += 350;
  s.lifetime.radiance += 350;
  return true;
}

// ---------------------------------------------------------------------------
// The Germination & the Grove — the game's ending becomes its outermost loop
// ---------------------------------------------------------------------------

/**
 * The final work, repeatable: pour everything the three constellations can
 * make into a new Worldseed and let it go. Each germinated seedling joins the
 * Grove and carries a Blessing the player chooses; repeat Worldseeds scale
 * 4× once then 2.5× per seed after that. Nothing ever resets — the Grove is
 * what the whole long tail (Deep Sky depths, world-level caps, fusion
 * throughput) is FOR.
 */
export interface BlessingDef {
  id: string;
  name: string;
  desc: string;
  /** Per-seedling multiplier/bonus, applied in getDerived. */
  glyph: string;
}

export const BLESSINGS: BlessingDef[] = [
  { id: "worlds", name: "Bloom of Worlds", desc: "+25% to ALL production, compounding.", glyph: "\u2740" },
  { id: "hand", name: "Bloom of the Hand", desc: "+50% click power on every seed, compounding.", glyph: "\u273F" },
  { id: "stars", name: "Bloom of Stars", desc: "+20% Stardust from every Ascension, compounding.", glyph: "\u2726" },
  { id: "tides", name: "Bloom of Tides", desc: "+2h offline cap and +1% offline efficiency per seedling.", glyph: "\u2766" },
];

export function blessingLevel(s: GameState, id: string): number {
  return s.blessings[id] ?? 0;
}

const GERMINATION_BASE: Partial<Record<ResourceKey, number>> = {
  spark: 1.5e13,
  dew: 3e9,
  ember: 3e9,
  echo: 3e9,
  lumen: 3e8,
  prism: 1.5e7,
  rime: 1.5e7,
  filament: 1.5e7,
  radiance: 7.5e6,
  emberfrost: 1.5e6,
  dreamglass: 1.5e6,
  stardust: 150000,
};

/** First repeat is 4×; each Grove seed after that is 2.5× (smoother long tail). */
export function germinationCost(s: GameState): Partial<Record<ResourceKey, number>> {
  let mult = 1;
  for (let i = 0; i < s.germinations; i++) mult *= i === 0 ? 4 : 2.5;
  const out: Partial<Record<ResourceKey, number>> = {};
  for (const [res, amt] of Object.entries(GERMINATION_BASE)) {
    out[res as ResourceKey] = (amt as number) * mult;
  }
  return out;
}

/** Visible (as a tease) once the first Trial is complete. */
export function germinationVisible(s: GameState): boolean {
  return s.germinations > 0 || s.trials.length >= 1;
}

export function germinationParts(s: GameState): ReqPart[] {
  return [
    { label: "Trials completed", current: s.trials.length, needed: TRIALS.length },
    { label: "Worlds awakened", current: unlockedBiomeCount(s), needed: BIOMES.length },
    { label: "Deep Sky depth", current: chartLevel(s, "deep_sky"), needed: 5 },
  ];
}

export function germinationRequirementMet(s: GameState): boolean {
  return germinationParts(s).every((p) => p.current >= p.needed);
}

export function canAffordGermination(s: GameState): boolean {
  return Object.entries(germinationCost(s)).every(
    ([res, amt]) => s.resources[res as ResourceKey] >= (amt as number),
  );
}

export function germinate(s: GameState, blessingId: string): boolean {
  if (!BLESSINGS.some((b) => b.id === blessingId)) return false;
  if (!germinationRequirementMet(s) || !canAffordGermination(s)) return false;
  for (const [res, amt] of Object.entries(germinationCost(s))) {
    s.resources[res as ResourceKey] -= amt as number;
  }
  s.germinations++;
  s.blessings[blessingId] = (s.blessings[blessingId] ?? 0) + 1;
  s.flags.germinated = true; // the ending has been seen
  return true;
}

// ---------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------

export function achievementMet(s: GameState, a: AchievementDef): boolean {
  const c = a.condition;
  switch (c.type) {
    case "clicks": return s.lifetime.clicks >= (c.amount ?? 0);
    case "totalSpark": return s.lifetime.spark >= (c.amount ?? 0);
    case "sproutlings": return lvl(s, "sproutling") >= (c.amount ?? 0);
    case "biomes": return unlockedBiomeCount(s) >= (c.amount ?? 0);
    case "ascensions": return s.ascensions >= (c.amount ?? 0);
    case "events": return s.lifetime.events >= (c.amount ?? 0);
    case "crits": return s.lifetime.crits >= (c.amount ?? 0);
    case "offlineSeconds": return s.lifetime.offlineSeconds >= (c.amount ?? 0);
    case "speedBiome": return s.flags.speedBiome === true;
    case "veil": return s.flags.veilUnlocked === true;
    case "crown": return s.flags.crownUnlocked === true;
    case "trials": return s.trials.length >= (c.amount ?? 0);
    case "germinated": return s.flags.germinated === true;
    case "germinations": return s.germinations >= (c.amount ?? 0);
    case "confluences": return s.lifetime.confluences >= (c.amount ?? 0);
    case "goldenSeeds": return s.lifetime.goldenSeeds >= (c.amount ?? 0);
    case "seedbook": return s.seedbook.length >= (c.amount ?? 0);
    case "letters": return arrivedLetters(s).length >= (c.amount ?? 0);
    case "deepSky": return chartLevel(s, "deep_sky") >= (c.amount ?? 0);
    case "worldLevelTotal": return totalWorldLevels(s) >= (c.amount ?? 0);
    case "resource": return s.resources[c.resource as ResourceKey] >= (c.amount ?? 0);
    case "lifetimeResource":
      return ((s.lifetime as unknown as Record<string, number>)[c.resource ?? ""] ?? 0) >= (c.amount ?? 0);
    default: return false;
  }
}

/** Sum of every world's level across all three constellations. */
export function totalWorldLevels(s: GameState): number {
  let sum = 0;
  for (const b of Object.values(s.biomes)) if (b.unlocked) sum += b.level;
  return sum;
}

/** 0..1 progress toward an achievement, for the achievements tab bars. */
export function achievementProgress(s: GameState, a: AchievementDef): number {
  if (achievementMet(s, a)) return 1;
  const c = a.condition;
  const ratio = (cur: number): number => Math.max(0, Math.min(cur / Math.max(c.amount ?? 1, 1), 1));
  switch (c.type) {
    case "clicks": return ratio(s.lifetime.clicks);
    case "totalSpark": return ratio(s.lifetime.spark);
    case "sproutlings": return ratio(lvl(s, "sproutling"));
    case "biomes": return ratio(unlockedBiomeCount(s));
    case "ascensions": return ratio(s.ascensions);
    case "events": return ratio(s.lifetime.events);
    case "crits": return ratio(s.lifetime.crits);
    case "offlineSeconds": return ratio(s.lifetime.offlineSeconds);
    case "resource": return ratio(s.resources[c.resource as ResourceKey] ?? 0);
    case "lifetimeResource": return ratio((s.lifetime as unknown as Record<string, number>)[c.resource ?? ""] ?? 0);
    case "trials": return ratio(s.trials.length);
    case "germinations": return ratio(s.germinations);
    case "confluences": return ratio(s.lifetime.confluences);
    case "goldenSeeds": return ratio(s.lifetime.goldenSeeds);
    case "seedbook": return ratio(s.seedbook.length);
    case "letters": return ratio(arrivedLetters(s).length);
    case "deepSky": return ratio(chartLevel(s, "deep_sky"));
    case "worldLevelTotal": return ratio(totalWorldLevels(s));
    default: return 0; // boolean flags (speedBiome / veil / crown / germinated) have no partial progress
  }
}

export function checkAchievements(s: GameState): AchievementDef[] {
  const earned = new Set(s.achievements);
  const fresh: AchievementDef[] = [];
  for (const a of ACHIEVEMENTS) {
    if (!earned.has(a.id) && achievementMet(s, a)) {
      s.achievements.push(a.id);
      fresh.push(a);
    }
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// Bloom Events
// ---------------------------------------------------------------------------

export function eventsUnlocked(s: GameState): boolean {
  if (activeTrialDef(s)?.mods.noEvents) return false;
  return s.run.spark >= ECON.eventUnlockRunSpark;
}

export function pickEvent(s: GameState): EventDef | null {
  const eligible = EVENTS.filter((e) => !e.requiresBiome || s.biomes[e.requiresBiome]?.unlocked);
  if (eligible.length === 0) return null;
  const total = eligible.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const e of eligible) {
    roll -= e.weight;
    if (roll <= 0) return e;
  }
  return eligible[eligible.length - 1];
}

export function scheduleNextEvent(s: GameState, d: Derived, firstTime: boolean): void {
  const min = firstTime ? 45 : ECON.eventMinIntervalSec;
  const max = firstTime ? 90 : ECON.eventMaxIntervalSec;
  const sec = (min + Math.random() * (max - min)) * d.eventIntervalMult;
  s.nextEventAt = Date.now() + sec * 1000;
}

/** `frac` < 1 pays a partial reward (the Night Warden catches missed stars at half value). */
export function fallingStarReward(s: GameState, d: Derived, frac = 1): number {
  const reward = (d.sparkPerSec * 45 + d.clickPower * 60) * d.eventRewardMult * frac;
  const amount = Math.max(reward, 50);
  gainSpark(s, amount);
  s.lifetime.events++;
  checkMandateComplete(s);
  return amount;
}

// ---------------------------------------------------------------------------
// Confluences — two Bloom Events fuse into one stronger, named super-event
// ---------------------------------------------------------------------------
//
// HOW IT WORKS (also explained in the Handbook):
// - When a buff event lands while another event buff is still live, the pair
//   is looked up in confluences.json.
// - Named pair: BOTH parent buffs are consumed and replaced by the fused
//   buff(s) — strictly better than the sum of the parents.
// - Unnamed pair: the parents stay and a small generic "Resonance" bonus
//   (+50% all production) joins them, so every overlap feels rewarding.
// - Catching a Falling Star during Thunder Bloom is the special case
//   "Starstorm": the star splits into extra stars (handled in the UI).
// - The Storm Bell ritual summons an event instantly, making it the tool for
//   engineering confluences on purpose.

/** Generic-overlap bonus when no named Confluence matches. */
export const RESONANCE = { name: "Resonance", mult: 1.5, durationSec: 25 };

export interface ConfluenceResult {
  /** The named Confluence that fired, or null for a generic Resonance. */
  def: ConfluenceDef | null;
  /** Name of the event the new one fused with (for the announcement). */
  partner: string;
}

/**
 * Called by the UI right after a buff event lands. Checks for a live partner
 * event and fuses if possible. Returns what happened, or null for no overlap.
 */
export function tryConfluence(s: GameState, newEventId: string): ConfluenceResult | null {
  const now = Date.now();
  const eventIds = new Set(EVENTS.map((e) => e.id));
  const partner = s.buffs.find((b) => b.endsAt > now && b.id !== newEventId && eventIds.has(b.id));
  if (!partner) return null;
  const def = CONFLUENCES.find(
    (c) =>
      (c.pair[0] === newEventId && c.pair[1] === partner.id) ||
      (c.pair[1] === newEventId && c.pair[0] === partner.id),
  );
  if (def) {
    // Named fusion: both parents are consumed, the fused buff(s) replace them.
    s.buffs = s.buffs.filter((b) => b.id !== partner.id && b.id !== newEventId);
    def.effects.forEach((eff, i) => {
      s.buffs.push({
        id: `${def.id}_${i}`,
        name: def.name,
        effect: eff.type,
        value: eff.value,
        endsAt: now + def.duration * 1000,
      });
    });
    s.lifetime.confluences++;
    return { def, partner: partner.name };
  }
  // Generic overlap: parents stay, Resonance joins them (never stacks itself).
  if (s.buffs.some((b) => b.id === "resonance" && b.endsAt > now)) return null;
  s.buffs.push({
    id: "resonance",
    name: RESONANCE.name,
    effect: "automationMult",
    value: RESONANCE.mult,
    endsAt: now + RESONANCE.durationSec * 1000,
  });
  s.lifetime.confluences++;
  return { def: null, partner: partner.name };
}

/** Starstorm: a Falling Star caught while Thunder Bloom crackles splits into this many extra stars. */
export const STARSTORM_SPLIT = 4;

export function thunderBloomActive(s: GameState): boolean {
  const now = Date.now();
  return s.buffs.some((b) => b.id === "thunder_bloom" && b.endsAt > now);
}

// ---------------------------------------------------------------------------
// Run variety — Omens, Spark Gifts, and Mandates
// ---------------------------------------------------------------------------
//
// Each post-Ascension run (from the 2nd run onward) rolls three layers:
// - Spark Gift: a random starter boon (resources, sproutling, early bloom…)
// - Omen: one boon + one bane that tints production for the whole run
// - Mandate: an optional challenge — finish it before Ascending for bonus Stardust
// Every 5th Ascension, a Grand Omen may roll instead of a regular one.
// Trial runs skip all three — Trials bend the rules enough already.

export function omenDef(s: GameState): OmenDef | null {
  if (!s.omen) return null;
  return OMENS.find((o) => o.id === s.omen) ?? null;
}

export function runGiftDef(s: GameState): RunGiftDef | null {
  if (!s.runGift) return null;
  return RUN_GIFTS.find((g) => g.id === s.runGift) ?? null;
}

export function runMandateDef(s: GameState): RunMandateDef | null {
  if (!s.runMandate) return null;
  return RUN_MANDATES.find((m) => m.id === s.runMandate) ?? null;
}

/** Run modifiers begin once the player has Ascended at least once. */
export function runVarietyUnlocked(s: GameState): boolean {
  return s.ascensions >= 1;
}

export function omensUnlocked(s: GameState): boolean {
  return runVarietyUnlocked(s);
}

function omenPool(s: GameState, excludeId: string | null): OmenDef[] {
  const grand = s.ascensions > 0 && s.ascensions % 5 === 0;
  return OMENS.filter((o) => o.id !== excludeId && !!o.grand === grand);
}

/** Roll a fresh Omen for a new run (never the one just lived under). */
export function rollOmen(s: GameState): void {
  if (!omensUnlocked(s)) { s.omen = null; return; }
  let pool = omenPool(s, s.omen);
  if (pool.length === 0) pool = OMENS.filter((o) => o.id !== s.omen);
  s.omen = pool[Math.floor(Math.random() * pool.length)].id;
  s.omenRerolled = false;
}

function rollRunGift(s: GameState): void {
  if (!runVarietyUnlocked(s)) { s.runGift = null; return; }
  const pool = RUN_GIFTS.filter((g) => g.id !== s.runGift);
  s.runGift = pool[Math.floor(Math.random() * pool.length)].id;
}

function rollRunMandate(s: GameState): void {
  if (!runVarietyUnlocked(s)) {
    s.runMandate = null;
    s.mandateBaseline = null;
    s.mandateComplete = false;
    return;
  }
  const pool = RUN_MANDATES.filter((m) => m.id !== s.runMandate);
  s.runMandate = pool[Math.floor(Math.random() * pool.length)].id;
  s.mandateBaseline = {
    clicks: s.lifetime.clicks,
    events: s.lifetime.events,
    upgradeLevels: totalUpgradeLevels(s),
  };
  s.mandateComplete = false;
}

function totalUpgradeLevels(s: GameState): number {
  return Object.values(s.upgrades).reduce((sum, lv) => sum + lv, 0);
}

function hearthWorldsUnlocked(s: GameState): number {
  return BIOMES.filter((b) => b.constellation === "hearth" && s.biomes[b.id]?.unlocked).length;
}

function applyRunGift(s: GameState): void {
  const g = runGiftDef(s);
  if (!g) return;
  if (g.spark) {
    s.resources.spark += g.spark;
    s.lifetime.spark += g.spark;
    s.run.spark += g.spark;
  }
  if (g.dew) { s.resources.dew += g.dew; s.lifetime.dew += g.dew; }
  if (g.ember) { s.resources.ember += g.ember; s.lifetime.ember += g.ember; }
  if (g.echo) { s.resources.echo += g.echo; s.lifetime.echo += g.echo; }
  if (g.sproutling) {
    s.upgrades.sproutling = Math.max(s.upgrades.sproutling ?? 0, g.sproutling);
  }
  if (g.upgrade) {
    s.upgrades[g.upgrade] = Math.max(s.upgrades[g.upgrade] ?? 0, 1);
  }
  if (g.verdantLevel) {
    s.biomes.verdant.level = Math.max(s.biomes.verdant.level, g.verdantLevel);
  }
  if (g.earlyBloom) {
    s.nextEventAt = Date.now() + 30_000;
  }
  if (g.critBuffSec && g.critBuffAdd) {
    s.buffs.push({
      id: "gift_lucky_dawn",
      name: "Lucky Dawn",
      effect: "critChance",
      value: g.critBuffAdd,
      endsAt: Date.now() + g.critBuffSec * 1000,
    });
  }
}

/** Roll Omen + gift + mandate and apply the gift at run start. */
function rollRunVariety(s: GameState): void {
  rollOmen(s);
  rollRunGift(s);
  rollRunMandate(s);
  applyRunGift(s);
}

export function mandateProgress(s: GameState): {
  current: number; goal: number; frac: number; label: string;
} | null {
  const m = runMandateDef(s);
  if (!m || !s.mandateBaseline) return null;
  const base = s.mandateBaseline;
  switch (m.type) {
    case "clicks": {
      const cur = s.lifetime.clicks - base.clicks;
      return { current: cur, goal: m.goal, frac: Math.min(cur / m.goal, 1), label: "Worldseed clicks" };
    }
    case "runSpark":
      return { current: s.run.spark, goal: m.goal, frac: Math.min(s.run.spark / m.goal, 1), label: "Spark this run" };
    case "runEvents": {
      const cur = s.lifetime.events - base.events;
      return { current: cur, goal: m.goal, frac: Math.min(cur / m.goal, 1), label: "Bloom Events" };
    }
    case "runUpgrades": {
      const cur = totalUpgradeLevels(s) - base.upgradeLevels;
      return { current: cur, goal: m.goal, frac: Math.min(cur / m.goal, 1), label: "Upgrade levels bought" };
    }
    case "biomeUnlock": {
      const cur = s.biomes[m.biome ?? ""]?.unlocked ? 1 : 0;
      return { current: cur, goal: 1, frac: cur, label: "World awakened" };
    }
    case "hearthWorlds": {
      const cur = hearthWorldsUnlocked(s);
      return { current: cur, goal: m.goal, frac: Math.min(cur / m.goal, 1), label: "Hearth worlds awakened" };
    }
    default:
      return null;
  }
}

export function checkMandateComplete(s: GameState): void {
  if (s.mandateComplete || !s.runMandate) return;
  const p = mandateProgress(s);
  if (p && p.current >= p.goal) s.mandateComplete = true;
}

export function canRerollOmen(s: GameState): boolean {
  return s.omen !== null && !s.omenRerolled && chartBought(s, "dawn_augur");
}

export function rerollOmen(s: GameState): OmenDef | null {
  if (!canRerollOmen(s)) return null;
  let pool = omenPool(s, s.omen);
  if (pool.length === 0) pool = OMENS.filter((o) => o.id !== s.omen);
  s.omen = pool[Math.floor(Math.random() * pool.length)].id;
  s.omenRerolled = true;
  return omenDef(s);
}

// ---------------------------------------------------------------------------
// The Seedbook — rare specimens that visit the world dioramas
// ---------------------------------------------------------------------------
//
// HOW IT WORKS:
// - Each world hosts 2 rare specimens (data/specimens.json). Every specimen
//   states its appearance condition in plain words, always visible in the
//   Seedbook (Worlds tab).
// - While a specimen's condition holds, it has a chance to visit its world's
//   diorama (about once per 2.5 minutes of the condition holding). Visits
//   last 75 seconds; one visitor at a time, announced with a toast.
// - Click the visitor on the world card to catalog it. Cataloged specimens
//   are permanent (they survive Ascension and Germination) and each grants
//   +0.5% to ALL production.
// - No FOMO: specimens you miss simply return whenever the condition holds.

export const SPECIMEN_BY_ID = new Map(SPECIMENS.map((sp) => [sp.id, sp]));
const VISIT_CHANCE_PER_SEC = 1 / 150;
const VISIT_DURATION_SEC = 75;

/** Does this specimen's plain-words condition hold right now? */
export function specimenConditionMet(s: GameState, d: Derived, sp: SpecimenDef): boolean {
  const b = BIOME_BY_ID.get(sp.world);
  if (!b || !s.biomes[sp.world]?.unlocked) return false;
  const now = Date.now();
  switch (sp.cond.type) {
    case "worldLevel": return s.biomes[sp.world].level >= sp.cond.min;
    case "event": {
      const id = sp.cond.eventId;
      return s.buffs.some((x) => x.id === id && x.endsAt > now);
    }
    case "anyEvent": {
      const eventIds = new Set(EVENTS.map((e) => e.id));
      return s.buffs.some((x) => eventIds.has(x.id) && x.endsAt > now);
    }
    case "ritual": return s.buffs.some((x) => x.id.startsWith("ritual_") && x.endsAt > now);
    case "surge": return cycleInfo(s, b)?.active ?? false;
    case "poolFull": {
      const pool = poolInfo(s, d, b);
      return pool !== null && pool.frac >= sp.cond.frac;
    }
    case "stillness": return stillnessInfo(s).active;
    case "charge": return s.staticCharge / chargeClicksNeeded(s) >= sp.cond.frac;
    case "fusionRunning": {
      const engine = d.fusionEngines.find((e) => e.biome === sp.world);
      if (!engine) return false;
      // running = every input still has stock to draw from
      return Object.keys(engine.inputs).every((res) => s.resources[res as ResourceKey] > 1);
    }
    case "afterAscension":
      return s.ascensions > 0 && (now - s.run.startedAt) / 1000 <= sp.cond.withinSec;
    case "offlineReturn":
      return s.lastOfflineReturnAt > 0 && (now - s.lastOfflineReturnAt) / 1000 <= sp.cond.withinSec;
  }
}

/**
 * Once-per-second spawn roll. Returns the specimen that just arrived (so the
 * UI can announce it), or null. Only one visitor exists at a time.
 */
export function visitorTick(s: GameState, d: Derived): SpecimenDef | null {
  const now = Date.now();
  if (s.visitor) {
    if (s.visitor.until > now) return null;
    s.visitor = null; // the visitor slipped away, no penalty — it will return
  }
  const caught = new Set(s.seedbook);
  for (const sp of SPECIMENS) {
    if (caught.has(sp.id)) continue;
    if (!specimenConditionMet(s, d, sp)) continue;
    if (Math.random() < VISIT_CHANCE_PER_SEC) {
      s.visitor = { id: sp.id, until: now + VISIT_DURATION_SEC * 1000 };
      return sp;
    }
  }
  return null;
}

/** The current visitor, if it is still present. */
export function currentVisitor(s: GameState): SpecimenDef | null {
  if (!s.visitor || s.visitor.until <= Date.now()) return null;
  return SPECIMEN_BY_ID.get(s.visitor.id) ?? null;
}

/** Catalog the current visitor into the Seedbook. */
export function catchVisitor(s: GameState): SpecimenDef | null {
  const sp = currentVisitor(s);
  if (!sp) return null;
  s.visitor = null;
  if (!s.seedbook.includes(sp.id)) s.seedbook.push(sp.id);
  return sp;
}

// ---------------------------------------------------------------------------
// Letters from the Worlds — a short note at every growth tier (Lv 10/25/40)
// ---------------------------------------------------------------------------
//
// The same thresholds where the orbiting orbs visually flourish. Letters are
// announced one at a time (never a spam burst) and collected in the Handbook.

/** All letters whose worlds have reached their level (readable in the Handbook). */
export function arrivedLetters(s: GameState): LetterDef[] {
  return LETTERS.filter((l) => (s.biomes[l.world]?.unlocked ?? false) && s.biomes[l.world].level >= l.atLevel);
}

/** The next arrived-but-unannounced letter, or null. */
export function nextUnseenLetter(s: GameState): LetterDef | null {
  const seen = new Set(s.lettersSeen);
  return arrivedLetters(s).find((l) => !seen.has(l.id)) ?? null;
}

// ---------------------------------------------------------------------------
// Deep Sky milestones — automation as a reward for going deeper
// ---------------------------------------------------------------------------
//
// The Deep Sky's compounding +5% per depth now passes two named milestones.
// Each removes a friction the player has personally felt for hours.

export const DEEPSKY_MILESTONES = [
  {
    id: "bellkeeper",
    depth: 8,
    name: "The Bellkeeper",
    desc: "Rituals cast themselves the moment they are ready (toggle in the ritual bar; the Storm Bell stays yours to ring).",
  },
  {
    id: "nightwarden",
    depth: 12,
    name: "The Night Warden",
    desc: "Falling Stars you miss are caught for you at half value.",
  },
] as const;

export function deepSkyMilestone(s: GameState, id: "bellkeeper" | "nightwarden"): boolean {
  const m = DEEPSKY_MILESTONES.find((x) => x.id === id)!;
  return chartLevel(s, "deep_sky") >= m.depth;
}

/**
 * The Bellkeeper: casts every ready, affordable ritual except the Storm Bell
 * (summoning events stays a deliberate, combo-engineering act). Returns the
 * names cast so the UI can report quietly.
 */
export function autoRitualTick(s: GameState, d: Derived): string[] {
  void d;
  if (!s.autoRitual || !deepSkyMilestone(s, "bellkeeper")) return [];
  if (activeTrialDef(s)?.mods.noRituals) return [];
  const cast: string[] = [];
  for (const r of RITUALS) {
    if (r.effect.type === "summonEvent") continue;
    if (!ritualUnlocked(s, r) || ritualCooldownLeft(s, r) > 0) continue;
    const cost = ritualCost(s, r);
    if (s.resources[cost.res] < cost.amount) continue;
    if (castRitual(s, r)) cast.push(r.name);
  }
  return cast;
}

// ---------------------------------------------------------------------------
// Golden Seedfall — a rare click jackpot
// ---------------------------------------------------------------------------
//
// Roughly 1 in 400 Worldseed clicks sheds a golden seed that tumbles down the
// dome. Catch it within a few seconds for a Falling-Star-class Spark burst
// plus a short guaranteed-crit window. Pure sparkle for active play.

export const GOLDEN_SEED_CHANCE = 1 / 400;
export const GOLDEN_SEED_CATCH_SEC = 4;
const GOLDEN_CRIT_SEC = 6;

export function goldenSeedReward(s: GameState, d: Derived): number {
  const amount = Math.max((d.sparkPerSec * 60 + d.clickPower * 90) * d.eventRewardMult, 75);
  gainSpark(s, amount);
  s.lifetime.goldenSeeds++;
  s.buffs.push({
    id: "golden_resonance",
    name: "Golden Resonance",
    effect: "critChance",
    value: 1,
    endsAt: Date.now() + GOLDEN_CRIT_SEC * 1000,
  });
  return amount;
}

// ---------------------------------------------------------------------------
// Offline progress
// ---------------------------------------------------------------------------

export function applyOffline(s: GameState): OfflineSummary | null {
  const now = Date.now();
  const awaySec = (now - s.lastSeen) / 1000;
  if (awaySec < 60) return null;
  // "avg" mode: cycle surges pay their time-average over the away window, so
  // returning mid-White-Hot neither triples nor zeroes hours of Ember. The
  // Quiet (stillness) DOES apply in full — absence is what it rewards — and
  // the summary calls it out.
  const d = getDerived(s, "avg");
  const counted = Math.min(awaySec, d.offlineCapSec);
  const eff = d.offlineEff;
  const gains: OfflineSummary["gains"] = {};
  const spark = d.sparkPerSec * counted * eff;
  if (spark > 0) { gainSpark(s, spark); gains.spark = spark; }
  const dewBonus = 1 + (s.upgrades.stellar_irrigation ?? 0) * 0.25;
  const dew = d.dewPerSec * counted * eff * dewBonus;
  if (dew > 0) { s.resources.dew += dew; s.lifetime.dew += dew; gains.dew = dew; }
  const ember = d.emberPerSec * counted * eff;
  if (ember > 0) { s.resources.ember += ember; s.lifetime.ember += ember; gains.ember = ember; }
  const echo = d.echoPerSec * counted * eff;
  if (echo > 0) { s.resources.echo += echo; s.lifetime.echo += echo; gains.echo = echo; }
  if (s.flags.veilUnlocked) {
    const veilGains: [ResourceKey, number][] = [
      ["lumen", d.lumenPerSec], ["prism", d.prismPerSec],
      ["rime", d.rimePerSec], ["filament", d.filamentPerSec],
    ];
    for (const [res, rate] of veilGains) {
      const amt = rate * counted * eff;
      if (amt > 0) {
        s.resources[res] += amt;
        (s.lifetime as unknown as Record<string, number>)[res] += amt;
        gains[res] = amt;
      }
    }
  }
  if (s.flags.crownUnlocked) {
    const rad = d.radiancePerSec * counted * eff;
    if (rad > 0) {
      s.resources.radiance += rad;
      s.lifetime.radiance += rad;
      gains.radiance = rad;
    }
    // fusion engines keep working offline, limited by whatever stocks remain
    const fused = runFusion(s, d, counted, eff);
    for (const [res, amt] of Object.entries(fused)) {
      if ((amt as number) > 0.01) {
        gains[res as ResourceKey] = (gains[res as ResourceKey] ?? 0) + (amt as number);
      }
    }
  }
  s.lifetime.offlineSeconds += counted;
  s.buffs = [];
  // A real absence (30min+) marks the return window for offline-return specimens.
  if (awaySec >= 1800) s.lastOfflineReturnAt = now;
  const still = stillnessInfo(s, now);
  return {
    awaySec,
    countedSec: counted,
    capped: awaySec > d.offlineCapSec,
    efficiency: eff,
    gains,
    quietMult: still.unlocked && still.active ? still.mult : undefined,
  };
}

// ---------------------------------------------------------------------------
// Goal guidance
// ---------------------------------------------------------------------------

export function getGoals(s: GameState, d: Derived): Goal[] {
  const goals: Goal[] = [];

  // 0. An active Trial outranks everything — it's why this run exists
  const trial = activeTrialDef(s);
  if (trial) {
    const info = trialGoalInfo(s);
    if (info) {
      goals.push({
        label: `${trial.name}: ${info.label}`,
        hint: `${Math.floor(info.current).toLocaleString()} / ${Math.floor(info.target).toLocaleString()}`,
        progress: info.frac,
      });
    }
  }

  // 1. Best upgrade to chase: highest progress < 1, else "affordable now"
  let bestDef: UpgradeDef | null = null;
  let bestProgress = -1;
  let anyAffordable = false;
  for (const u of UPGRADES) {
    if (!upgradeVisible(s, u) || upgradeMaxed(s, u)) continue;
    const cost = upgradeCost(s, d, u);
    const progress = s.resources[u.costResource] / cost;
    if (progress >= 1) { anyAffordable = true; continue; }
    if (progress > bestProgress) { bestProgress = progress; bestDef = u; }
  }
  if (anyAffordable) {
    goals.push({ label: "Upgrade available!", hint: "Check the Upgrades panel", progress: 1 });
  } else if (bestDef) {
    goals.push({
      label: `Buy ${bestDef.name}`,
      hint: `${bestDef.costResource}`,
      progress: Math.min(bestProgress, 1),
    });
  }

  // 2. Next locked biome (later constellations only count once crossed)
  for (const b of BIOMES) {
    if (s.biomes[b.id]?.unlocked) continue;
    if (b.constellation === "veil" && !s.flags.veilUnlocked) continue;
    if (b.constellation === "crown" && !s.flags.crownUnlocked) continue;
    const parts = biomeRequirementParts(s, b);
    const progress = parts.length === 0 ? 1 : Math.min(...parts.map((p) => Math.min(p.current / Math.max(p.needed, 1), 1)));
    goals.push({ label: `Awaken ${b.name}`, hint: parts.map((p) => p.label).join(" + "), progress });
    break;
  }

  // 2b. The Veil itself, once the first ascension proves the player ready
  if (!s.flags.veilUnlocked && s.ascensions >= ECON.veil.requireAscensions) {
    const parts = veilRequirementParts(s);
    const progress = Math.min(...parts.map((p) => Math.min(p.current / Math.max(p.needed, 1), 1)));
    goals.push({
      label: veilRequirementMet(s) ? "Cross the Veil!" : "Approach the Veil",
      hint: "A second constellation waits",
      progress,
    });
  }

  // 2c. The Crown of Dawn, once both gardens hum in resonance
  if (!s.flags.crownUnlocked && crownTeaserVisible(s)) {
    const parts = crownRequirementParts(s);
    const progress = Math.min(...parts.map((p) => Math.min(p.current / Math.max(p.needed, 1), 1)));
    goals.push({
      label: crownRequirementMet(s) ? "Claim the Crown of Dawn!" : "Approach the Dawn",
      hint: "Where both gardens meet",
      progress,
    });
  }

  // 2d. a starving fusion engine is the Crown's loudest problem — surface it
  if (s.flags.crownUnlocked) {
    const starving = fusionStatus(s, d).filter((e) => e.frac < 0.6);
    if (starving.length > 0) {
      const worst = starving.reduce((a, b) => (a.frac < b.frac ? a : b));
      const name = BIOME_BY_ID.get(worst.biome)?.name ?? worst.biome;
      const bottleneck = worst.inputs.reduce((a, b) => (a.sustain < b.sustain ? a : b));
      goals.push({
        label: `Feed ${name}`,
        hint: `${bottleneck.res} runs dry \u2014 grow its source world`,
        progress: worst.frac,
      });
    }
  }

  // 2e. a full pool is free resources waiting to be collected
  for (const b of BIOMES) {
    if (b.quirk?.kind !== "pool") continue;
    const pool = poolInfo(s, d, b);
    if (pool && pool.frac >= 0.8) {
      goals.push({
        label: `Collect the ${b.quirk.name}`,
        hint: `${b.name} holds ${Math.round(pool.frac * 100)}% \u2014 open its card`,
        progress: pool.frac,
      });
      break; // one pool goal at a time keeps the list calm
    }
  }

  // 3. Attunement choice
  if (!s.attunement && s.run.spark >= ECON.attunementUnlockRunSpark) {
    goals.push({ label: "Choose an Attunement", hint: "Shape your build path", progress: 1 });
  }

  // 4. An affordable Star Chart node is waiting
  if (s.ascensions > 0) {
    const next = STAR_CHART.find((n) => chartAvailable(s, n) && s.resources.stardust >= chartCost(s, n));
    if (next) {
      goals.push({
        label: `Chart "${next.name}"`,
        hint: "Spend Stardust in the Ascension tab",
        progress: 1,
      });
    }
  }

  // 5. Ascension
  const target = ECON.prestigeDivisor * Math.pow(ECON.minAscensionStardust / Math.max(d.stardustGainMult, 0.01), 2);
  if (s.run.spark >= target * 0.05) {
    goals.push({
      label: canAscend(s, d) ? `Ascend for ${stardustPotential(s, d)} Stardust` : "Build toward World Ascension",
      hint: "The Quiet Singularity calls",
      progress: Math.min(s.run.spark / target, 1),
    });
  }

  // 6. The Grove: once the ending is seen, the next seedling is the horizon.
  // Progress tracks the bottleneck resource so the player knows what to push.
  if (s.flags.germinated && germinationRequirementMet(s)) {
    let frac = 1;
    for (const [res, amt] of Object.entries(germinationCost(s))) {
      frac = Math.min(frac, s.resources[res as ResourceKey] / (amt as number));
    }
    goals.push({
      label: `Raise Worldseed #${s.germinations + 1} for the Grove`,
      hint: "The Germination, Ascension tab",
      progress: Math.min(frac, 1),
    });
  }

  return goals.slice(0, 3);
}

/** Rough estimate of whether the player leans active or idle. */
export function buildLeaning(d: Derived): string {
  const clickRate = d.clickPower * 3; // assume ~3 clicks/sec when active
  if (d.sparkPerSec < 0.1 && clickRate < 1) return "Just sprouting";
  if (clickRate > d.sparkPerSec * 2) return "Click-focused";
  if (d.sparkPerSec > clickRate * 2) return "Idle-focused";
  return "Balanced";
}
