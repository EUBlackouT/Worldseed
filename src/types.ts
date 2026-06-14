export type ResourceKey =
  | "spark" | "dew" | "ember" | "echo"
  | "lumen" | "prism" | "rime" | "filament"
  | "radiance" | "emberfrost" | "dreamglass"
  | "stardust";

/**
 * The three world-systems: the starting Hearth Nebula, the late-game Veiled
 * Bloom, and the endgame Crown of Dawn (hidden until both gardens flourish).
 */
export type ConstellationId = "hearth" | "veil" | "crown";

export type UpgradeCategory = "click" | "idle" | "biome" | "special" | "sproutlings" | "veil" | "crown";

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  baseCost: number;
  costResource: ResourceKey;
  costMult: number;
  baseEffect: number;
  effectType: string;
  /** Spark earned this run (hearth) or lifetime Lumen (veil) needed to reveal. */
  unlockAt: number;
  requiresBiome?: string;
  maxLevel?: number;
  category: UpgradeCategory;
  constellation?: ConstellationId;
}

export interface RelicDef {
  id: string;
  name: string;
  desc: string;
  costResource: ResourceKey;
  baseCost: number;
  costMult: number;
  maxLevel: number;
  researchAt: number;
  effectType: string;
  effect: number;
}

export interface BiomeTheme {
  primary: string;
  secondary: string;
  glow: string;
  accent: string;
}

/**
 * A Working is an upgrade unique to one world, bought inside that world's
 * detail view. Effects: "prod" (+X% this world's production per level),
 * "thrift" (−X% this world's Grow cost per level), "fusion" (−X% fusion
 * input drain per level — Crown worlds only).
 */
export interface WorkingDef {
  id: string;
  name: string;
  desc: string;
  /**
   * "prod" boosts production, "thrift" cuts Grow costs, "fusion" cuts engine
   * drain, "quirk" bends this world's living mechanic (longer surges, deeper
   * pools, cheaper charge, stronger stillness — units depend on quirk kind).
   */
  effect: "prod" | "thrift" | "fusion" | "quirk";
  baseEffect: number;
  baseCost: number;
  costResource: ResourceKey;
  costMult: number;
  maxLevel: number;
}

export interface BiomeDef {
  id: string;
  name: string;
  desc: string;
  theme: BiomeTheme;
  unlockRequirement: { type: string; amount?: number; spark?: number; lumen?: number; radiance?: number };
  baseProduction: Partial<Record<ResourceKey, number>>;
  specialEffect: string;
  specialPerLevel: number;
  maxLevel: number;
  unlockCost?: Partial<Record<ResourceKey, number>>;
  constellation?: ConstellationId;
  /**
   * Crown worlds are fusion engines: per second per level they consume these
   * inputs (drawn from Hearth + Veil stocks) to produce their baseProduction.
   * Production scales down smoothly when inputs run dry.
   */
  fusionInputs?: Partial<Record<ResourceKey, number>>;
  /** World-unique upgrades shown in the world detail view. */
  workings?: WorkingDef[];
  /** The world's one living mechanic (Crown worlds use fusion instead). */
  quirk?: QuirkDef;
}

/**
 * A permanent node on the Star Chart, bought with Stardust between (or during)
 * runs. Nodes never reset. Effects are keyed by id in the engine.
 */
export interface StarChartNodeDef {
  id: string;
  /** Branch: "dawn" (run starts), "drift" (idle/offline), "hand" (active play),
   * "deep" (the repeatable endgame sink below the three branches). */
  branch: "dawn" | "drift" | "hand" | "deep";
  name: string;
  desc: string;
  cost: number;
  requires?: string;
  /** Every listed node must be owned (used by the Deep Sky capstone). */
  requiresAll?: string[];
  /** Infinitely repeatable: each charting multiplies the cost by this. */
  repeatCostMult?: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  condition: {
    type: string;
    amount?: number;
    resource?: string;
    biome?: string;
    seconds?: number;
  };
  bonus: { type: string; value: number } | null;
}

export interface EventDef {
  id: string;
  name: string;
  desc: string;
  type: "click_challenge" | "buff";
  duration: number;
  reward?: { type: string; multiplier: number };
  effect?: { type: string; value: number };
  weight: number;
  requiresBiome?: string;
}

/**
 * A world's Quirk: its one living mechanic, so every terrarium plays
 * differently. Five archetypes:
 * - "cycle":     the world periodically surges (×mult production for activeSec
 *                out of every periodSec) on a deterministic clock.
 * - "bloom":     like cycle, but boosts seed clicks instead of production.
 * - "pool":      banks its resource between visits (collect up to capSec worth;
 *                fills over fillSec).
 * - "charge":    seed clicks build charge; at clicksNeeded it discharges a
 *                Spark burst (clickPower × burstClicks) + guaranteed crits.
 * - "stillness": leaving the seeds untouched for idleSec boosts ALL production.
 */
export interface QuirkDef {
  kind: "cycle" | "bloom" | "pool" | "charge" | "stillness";
  name: string;
  desc: string;
  periodSec?: number;
  activeSec?: number;
  mult?: number;
  capSec?: number;
  fillSec?: number;
  clicksNeeded?: number;
  burstClicks?: number;
  burstSec?: number;
  idleSec?: number;
}

/**
 * A Ritual: a player-triggered buff on a cooldown, paid in stockpiled
 * resources. Cost scales with current production so it stays meaningful.
 */
export interface RitualDef {
  id: string;
  name: string;
  desc: string;
  requiresBiome?: string;
  /** Unlocked by completing this Trial (e.g. the Storm Bell). */
  requiresTrial?: string;
  /** Pay `seconds` worth of current production of `res` (at least `min`). */
  cost: { res: ResourceKey; seconds: number; min: number };
  effect: { type: string; value: number };
  duration: number;
  cooldownSec: number;
}

/**
 * A Trial of the Gardener: a challenge Ascension. The player ascends INTO a
 * trial — the next Hearth run plays under bent rules until the goal is met.
 * Completing a trial permanently unlocks a MECHANIC (not just a number).
 * Trials unlock sequentially after the Veil is crossed.
 */
export interface TrialDef {
  id: string;
  name: string;
  desc: string;
  flavor: string;
  /** Rule bends while the trial is live (Hearth only — the Veil and Crown keep turning). */
  mods: {
    /** Multiplies Hearth passive production (Spark/Dew/Ember/Echo). */
    prodMult?: number;
    /** Multiplies Worldseed click power (0 = touches wake nothing). */
    clickMult?: number;
    /** Multiplies all upgrade costs. */
    costMult?: number;
    /** Multiplies the wait between Bloom Events (1/3 = three times as often). */
    eventIntervalMult?: number;
    /** No Bloom Events arrive during the trial. */
    noEvents?: boolean;
    /** Rituals cannot be cast during the trial. */
    noRituals?: boolean;
  };
  goal:
    | { type: "runSpark"; fracOfBest: number; floor: number }
    | { type: "worldLevels"; worlds: number; level: number }
    | { type: "events"; count: number };
  reward: { id: string; name: string; desc: string };
}

export interface AttunementBonuses {
  clickMult?: number;
  critDamageMult?: number;
  idleMult?: number;
  offlineCapMult?: number;
  critChanceBonus?: number;
  eventMult?: number;
  costReduction?: number;
  sproutlingMult?: number;
  veilMult?: number;
  crownMult?: number;
  fusionEff?: number;
}

export interface AttunementDef {
  id: string;
  name: string;
  desc: string;
  bonuses: AttunementBonuses;
}

export interface Buff {
  id: string;
  name: string;
  effect: string;
  value: number;
  endsAt: number;
}

/**
 * A Confluence: two Bloom Events caught overlapping fuse into one stronger,
 * named super-event. The parent buffs are consumed; the fused buff(s) replace
 * them. The Storm Bell ritual (summons an event instantly) is the player's
 * tool for engineering these on purpose.
 */
export interface ConfluenceDef {
  id: string;
  /** The two parent event ids, order-insensitive. */
  pair: [string, string];
  name: string;
  desc: string;
  /** Buffs the fusion grants (replacing the parents). */
  effects: { type: string; value: number }[];
  duration: number;
}

/**
 * An Omen: a small paired modifier (one boon, one bane) rolled for each
 * normal run from the second run onward. Omens bend which build is
 * strongest THIS run so mid-game runs stop feeling identical. Trial runs
 * never roll an Omen — Trials bend the rules enough on their own.
 */
export interface OmenDef {
  id: string;
  name: string;
  flavor: string;
  /** Plain-language summary shown in the UI, e.g. "Ember ×1.6 · Dew ×0.7". */
  summary: string;
  /** Every 5th run after the first Ascension, a Grand Omen may roll instead. */
  grand?: boolean;
  /** Multiplier/additive knobs applied in getDerived. All optional. */
  mods: {
    /** Multiplies ALL passive production. */
    prodMult?: number;
    /** Multiplies Worldseed click power. */
    clickMult?: number;
    /** Multiplies Dew production only. */
    dewMult?: number;
    /** Multiplies Ember production only. */
    emberMult?: number;
    /** Multiplies Echo production only. */
    echoMult?: number;
    /** Multiplies upgrade costs (below 1 = cheaper). */
    costMult?: number;
    /** Multiplies the wait between Bloom Events (below 1 = more often). */
    eventIntervalMult?: number;
    /** Added to critical click chance (0.1 = +10%). */
    critChanceAdd?: number;
    /** Added to offline efficiency (0.05 = +5%). */
    offlineEffAdd?: number;
    /** Multiplies Stardust earned on Ascension this run. */
    stardustGainMult?: number;
  };
}

/** A random starter boon rolled at the beginning of each post-Ascension run. */
export interface RunGiftDef {
  id: string;
  name: string;
  flavor: string;
  summary: string;
  spark?: number;
  dew?: number;
  ember?: number;
  echo?: number;
  sproutling?: number;
  upgrade?: string;
  earlyBloom?: boolean;
  critBuffSec?: number;
  critBuffAdd?: number;
  verdantLevel?: number;
  stardustRunMult?: number;
}

/** An optional run challenge — complete it before Ascending for bonus Stardust. */
export interface RunMandateDef {
  id: string;
  name: string;
  flavor: string;
  desc: string;
  type: "clicks" | "runSpark" | "runEvents" | "runUpgrades" | "biomeUnlock" | "hearthWorlds";
  goal: number;
  biome?: string;
  bonusStardustPct: number;
}

export interface MandateBaseline {
  clicks: number;
  events: number;
  upgradeLevels: number;
}

/**
 * A Seedbook specimen: a rare creature that visits a world's diorama while a
 * specific, plainly-stated condition holds. Click the visitor to catalog it.
 * Each cataloged specimen grants +0.5% to ALL production, forever.
 */
export interface SpecimenDef {
  id: string;
  /** The world this specimen visits. */
  world: string;
  name: string;
  /** Flavor line shown once caught. */
  desc: string;
  /** Plain-language appearance condition, always visible in the Seedbook. */
  how: string;
  /** Machine-readable condition, evaluated once per second. */
  cond:
    | { type: "worldLevel"; min: number }
    | { type: "event"; eventId: string }
    | { type: "anyEvent" }
    | { type: "ritual" }
    | { type: "surge" }          // the world's cycle/bloom quirk is in its active phase
    | { type: "poolFull"; frac: number }
    | { type: "stillness" }      // The Quiet is active
    | { type: "charge"; frac: number } // static charge at least this full
    | { type: "fusionRunning" }  // the world's fusion engine is producing
    | { type: "afterAscension"; withinSec: number }
    | { type: "offlineReturn"; withinSec: number };
}

/** A short letter a world writes when it reaches a growth tier (Lv 10/25/40). */
export interface LetterDef {
  id: string;
  world: string;
  /** World level that delivers this letter. */
  atLevel: number;
  text: string;
}

export interface BiomeState {
  unlocked: boolean;
  level: number;
}

export interface GameState {
  version: number;
  resources: Record<ResourceKey, number>;
  /** all-time stats, never reset */
  lifetime: {
    spark: number;
    dew: number;
    ember: number;
    echo: number;
    lumen: number;
    prism: number;
    rime: number;
    filament: number;
    radiance: number;
    emberfrost: number;
    dreamglass: number;
    /** All Stardust ever forged — drives the passive bonus so spending is guilt-free. */
    stardust: number;
    clicks: number;
    crits: number;
    events: number;
    offlineSeconds: number;
    /** Highest Spark earned in a single run — sets self-scaling Trial goals. */
    bestRunSpark: number;
    /** Confluences witnessed (two Bloom Events fused into one). */
    confluences: number;
    /** Golden seeds caught from the rare click jackpot. */
    goldenSeeds: number;
    /** Petals caught from the living garden. */
    petalsCaught: number;
  };
  /** per-ascension-run stats */
  run: { spark: number; startedAt: number };
  upgrades: Record<string, number>;
  relics: Record<string, number>;
  biomes: Record<string, BiomeState>;
  /** Per-world Working levels, keyed "biomeId.workingId". */
  workings: Record<string, number>;
  /** Star Chart node ids bought with Stardust. Permanent, survives Ascension. */
  starChart: string[];
  /** Ritual cooldowns: ritual id -> timestamp (ms) when it is ready again. */
  rituals: Record<string, number>;
  /** Pool quirks: biome id -> timestamp (ms) of last collect. */
  quirkPools: Record<string, number>;
  /** Thunderbloom's Static Charge: seed clicks since last discharge. */
  staticCharge: number;
  /** Last time any seed was touched (for the Singularity's stillness quirk). */
  lastTouchAt: number;
  achievements: string[];
  attunement: string | null;
  /** Second attunement — unlocked by the Twin Soul (final Trial reward). */
  attunement2: string | null;
  /** Completed Trial ids. Permanent; each carries a mechanic unlock. */
  trials: string[];
  /** The Trial this run was ascended into (null = normal run). */
  activeTrial: string | null;
  /** Numeric target captured when the Trial began (Spark target, etc.). */
  trialTarget: number;
  /** Snapshot of the tracked metric at Trial start (e.g. lifetime events). */
  trialStart: number;
  /** Worldseeds germinated and released into the Grove. Each escalates the next cost. */
  germinations: number;
  /** Blessing levels chosen at each Germination, keyed by blessing id. */
  blessings: Record<string, number>;
  /** This run's Omen (rolled each Ascension; null in Trials and the first run). */
  omen: string | null;
  /** Random starter gift for this run. */
  runGift: string | null;
  /** Optional challenge for bonus Stardust this Ascension. */
  runMandate: string | null;
  mandateBaseline: MandateBaseline | null;
  mandateComplete: boolean;
  /** The Augur's Lens allows one Omen reroll per run. */
  omenRerolled: boolean;
  /** Letters already delivered (toast shown; readable in the Handbook). */
  lettersSeen: string[];
  /** Cataloged Seedbook specimen ids. Each grants +0.5% to ALL production. */
  seedbook: string[];
  /** The rare visitor currently present in a world's diorama, if any. */
  visitor: { id: string; until: number } | null;
  /** Timestamp of the last offline return (for offline-return specimens). */
  lastOfflineReturnAt: number;
  /** Auto-cast rituals when ready (Deep Sky depth 8 milestone; player toggle). */
  autoRitual: boolean;
  ascensions: number;
  playtimeSec: number;
  startedAt: number;
  lastSeen: number;
  buffs: Buff[];
  nextEventAt: number;
  flags: Record<string, boolean>;
  settings: { sfx: boolean; ambient: boolean; sfxVol: number; ambVol: number };
}

export interface Derived {
  clickPower: number;
  critChance: number;
  critMult: number;
  twinChance: number;
  clickDew: number;
  /** Sunlit Canopy: each manual touch also grants this many seconds of Spark/s. */
  clickIdleFraction: number;
  sparkPerSec: number;
  dewPerSec: number;
  emberPerSec: number;
  echoPerSec: number;
  lumenPerClick: number;
  lumenPerSec: number;
  prismPerSec: number;
  rimePerSec: number;
  filamentPerSec: number;
  radiancePerClick: number;
  /** Idle Radiance from Crown upgrades (fusion engines add on top, see fusionEngines). */
  radiancePerSec: number;
  emberfrostPerSec: number;
  dreamglassPerSec: number;
  /** Max per-second fusion drain on Hearth/Veil stocks from Crown worlds. */
  fusionDrain: Partial<Record<ResourceKey, number>>;
  /** Per-world fusion engines: consume inputs/s, produce output/s (scaled by availability in tick). */
  fusionEngines: { biome: string; output: ResourceKey; outPerSec: number; inputs: Partial<Record<ResourceKey, number>> }[];
  costFactor: number;
  offlineEff: number;
  offlineCapSec: number;
  stardustGainMult: number;
  globalMult: number;
  eventIntervalMult: number;
  eventRewardMult: number;
  sproutCount: number;
  /** Falling petals — spawn rate, click proc, and catch rewards (Petal Drift upgrade). */
  petalSpawnPerSec: number;
  petalClickChance: number;
  petalCatchSpark: number;
  petalCatchDew: number;
  petalCatchEmber: number;
  petalCatchEcho: number;
}

export interface ClickResult {
  spark: number;
  dew: number;
  crit: boolean;
  twin: boolean;
  burst: number;
  /** Thunderbloom's Static Charge discharged on this click: bonus Spark. */
  staticBurst?: number;
}

export interface VeilClickResult {
  lumen: number;
  crit: boolean;
}

export interface CrownClickResult {
  radiance: number;
  crit: boolean;
}

export interface OfflineSummary {
  awaySec: number;
  countedSec: number;
  capped: boolean;
  efficiency: number;
  gains: Partial<Record<ResourceKey, number>>;
  /** The Quiet held while you were away — stillness multiplier that applied. */
  quietMult?: number;
}

export interface Goal {
  label: string;
  hint: string;
  progress: number;
}
