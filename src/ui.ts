// DOM UI layer: layout, tabs, header, goals, toasts, floats, modals, events.

import { G, refreshDerived } from "./game";
import {
  ATTUNEMENTS, BIOMES, ECON, RELICS, UPGRADES,
  ascend, biomeLevelCost, biomeRequirementMet, biomeRequirementParts,
  buildLeaning, buyRelic, buyUpgradeBulk, bulkUpgradeCost, canAffordBiomeUnlock, canAscend,
  fallingStarReward, getGoals, levelBiome, maxAffordable, nextMilestone,
  relicCost, relicDiscovered, relicResearchThreshold, stardustPotential,
  effectiveStardust, STARDUST_SOFTCAP,
  unlockBiome, unlockedBiomeCount, upgradeCost, upgradeMaxed, upgradeVisible,
  ACHIEVEMENTS, clickSeed, clickVeil, clickCrown,
  catchGardenPetal, gardenCommunionKinds, worldEra, ERA_INFO,
  canAffordVeil, unlockVeil, veilRequirementMet, veilRequirementParts,
  canAffordCrown, crownRequirementMet, crownRequirementParts, crownTeaserVisible, unlockCrown,
  achievementProgress, fusionStatus, BIOME_BY_ID,
  biomeProdMult, buyWorking, workingCost, workingEffectLabel, workingLevel,
  STAR_CHART, buyChartNode, chartAvailable, chartCost, chartLevel,
  RITUALS, castRitual, ritualCooldownLeft, ritualCost, ritualUnlocked,
  chargeClicksNeeded, collectPool, cycleInfo, poolInfo, stillnessInfo,
  stewardUnlocked,
  TRIALS, activeTrialDef, abandonTrial, ascendIntoTrial, trialAvailable, trialDone,
  trialGoalInfo, trialsUnlocked,
  BLESSINGS, blessingLevel, canAffordGermination, germinate, germinationCost,
  germinationParts, germinationRequirementMet, germinationVisible,
  CONFLUENCES, EVENTS, tryConfluence, thunderBloomActive, STARSTORM_SPLIT,
  omenDef, canRerollOmen, rerollOmen,
  runGiftDef, runMandateDef, mandateProgress, mandateStardustBonusPct, runVarietyUnlocked,
  SPECIMENS, currentVisitor, catchVisitor,
  LETTERS, arrivedLetters,
  DEEPSKY_MILESTONES, deepSkyMilestone,
  GOLDEN_SEED_CHANCE, GOLDEN_SEED_CATCH_SEC, goldenSeedReward,
  upgradeConstellation, upgradeCategoriesFor, biomesForConstellation, CONSTELLATION_LABELS,
} from "./engine";
import { fmt, fmtMult, fmtPct, fmtRate, fmtTime } from "./format";
import { SeedView, drawTerrarium, seedStageIndex, seedStageName, seedStageProgress, seedStageValue } from "./render";
import iconClickUrl from "./assets/icon_click.png";
import iconIdleUrl from "./assets/icon_idle.png";
import iconSynergyUrl from "./assets/icon_synergy.png";
import iconBiomeUrl from "./assets/icon_biome.png";
import iconRelicUrl from "./assets/icon_relic.png";
import iconSproutlingUrl from "./assets/icon_sproutling.png";
import iconVeilUrl from "./assets/icon_veil.png";
import iconCrownUrl from "./assets/icon_crown.png";
import { ambient, initAudio, sfx } from "./audio";
import { exportSave, importSave, lockSaves, saveState, wipeSave } from "./state";
import { buildChartMap, chartDetailHtml, updateChartMap } from "./chart-map";
import { bindTutorialUI, queueContextTutorial, replayIntroTutorial, tickTutorial } from "./tutorial";
import type { AchievementDef, BiomeDef, ConstellationId, EventDef, LetterDef, ResourceKey, RitualDef, SpecimenDef, TrialDef, UpgradeDef } from "./types";

// ---------------------------------------------------------------------------
// SVG resource icons
// ---------------------------------------------------------------------------

export const ICONS: Record<string, string> = {
  spark: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 L9.8 6.2 L15 8 L9.8 9.8 L8 15 L6.2 9.8 L1 8 L6.2 6.2 Z" fill="#e8c574"/></svg>`,
  dew: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1.5 C8 1.5 13 7.5 13 10.5 A5 5 0 0 1 3 10.5 C3 7.5 8 1.5 8 1.5 Z" fill="#48c9b0"/><circle cx="6.4" cy="10" r="1.2" fill="#d2f5ec" opacity="0.8"/></svg>`,
  ember: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 C10 4 13 6 13 10 A5 5 0 0 1 3 10 C3 8 4.5 6.5 5 5 C5.5 6.5 6.5 7 7 6.5 C7.5 6 7 3 8 1 Z" fill="#f0934e"/><path d="M8 8 C9 9.5 10.5 10 10.5 11.5 A2.5 2.5 0 0 1 5.5 11.5 C5.5 10 7 9.5 8 8 Z" fill="#f7dc6f"/></svg>`,
  echo: `<svg viewBox="0 0 16 16" fill="none"><path d="M11 1.5 A7 7 0 1 0 14.5 11 A5.5 5.5 0 0 1 11 1.5 Z" fill="#bb8fce"/><circle cx="12.4" cy="4.4" r="0.9" fill="#e8daef"/></svg>`,
  lumen: `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3.2" fill="#f4ecff"/><path d="M8 0.5 V3 M8 13 V15.5 M0.5 8 H3 M13 8 H15.5 M2.7 2.7 L4.5 4.5 M11.5 11.5 L13.3 13.3 M13.3 2.7 L11.5 4.5 M4.5 11.5 L2.7 13.3" stroke="#cbb3ff" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  prism: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 L13.5 6 L11.5 14.5 L4.5 14.5 L2.5 6 Z" fill="#9bdcff"/><path d="M8 1 L8 14.5 M2.5 6 L13.5 6" stroke="#e8fbff" stroke-width="0.9" opacity="0.85"/></svg>`,
  rime: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 C10 4 12.5 5.8 12.5 9.5 A4.5 4.5 0 0 1 3.5 9.5 C3.5 7.6 4.8 6.2 5.4 4.9 C5.9 6.2 6.8 6.6 7.2 6.1 C7.7 5.6 7.2 3 8 1 Z" fill="#7fd4ff"/><path d="M8 8.2 C9 9.5 10.2 9.9 10.2 11.3 A2.2 2.2 0 0 1 5.8 11.3 C5.8 9.9 7 9.5 8 8.2 Z" fill="#e8fbff"/></svg>`,
  filament: `<svg viewBox="0 0 16 16" fill="none"><path d="M3 13 C5 9 4 5 8 3 C12 1.5 13 5 11 7 C9 9 7 8 7 11 C7 13 9 13.6 11 12.6" stroke="#d6c9ff" stroke-width="1.5" stroke-linecap="round" fill="none"/><circle cx="3" cy="13" r="1.4" fill="#f1c40f"/><circle cx="11.6" cy="12.4" r="1.1" fill="#fff7d6"/></svg>`,
  radiance: `<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2.6" fill="#fff3cf"/><path d="M8 0.8 L9 5 L8 6 L7 5 Z M8 15.2 L9 11 L8 10 L7 11 Z M0.8 8 L5 7 L6 8 L5 9 Z M15.2 8 L11 7 L10 8 L11 9 Z" fill="#ffd76e"/><path d="M3.2 3.2 L6 6 M12.8 3.2 L10 6 M3.2 12.8 L6 10 M12.8 12.8 L10 10" stroke="#ffe9a8" stroke-width="1.1" stroke-linecap="round"/></svg>`,
  emberfrost: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 C9.8 3.8 12.5 5.6 12.5 9.4 A4.5 4.5 0 0 1 8 14 L8 1 Z" fill="#ff9646"/><path d="M8 1 C6.2 3.8 3.5 5.6 3.5 9.4 A4.5 4.5 0 0 0 8 14 L8 1 Z" fill="#7fd4ff"/><circle cx="8" cy="9.6" r="1.7" fill="#fff5dc"/></svg>`,
  dreamglass: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 1 L12 8 L8 15 L4 8 Z" fill="#cfe6ff"/><path d="M8 1 L12 8 L8 15" fill="#9bb8e8" opacity="0.65"/><path d="M8 1 L8 15 M4 8 L12 8" stroke="#f4f9ff" stroke-width="0.8" opacity="0.9"/></svg>`,
  stardust: `<svg viewBox="0 0 16 16" fill="none"><path d="M8 0.5 L9.3 5.4 L14.5 5.4 L10.3 8.5 L11.9 13.5 L8 10.5 L4.1 13.5 L5.7 8.5 L1.5 5.4 L6.7 5.4 Z" fill="#f8f4ff"/><circle cx="8" cy="8" r="1.6" fill="#e8c574"/></svg>`,
};

const RES_NAMES: Record<ResourceKey, string> = {
  spark: "Spark", dew: "Dew", ember: "Ember", echo: "Echo",
  lumen: "Lumen", prism: "Prism", rime: "Rime", filament: "Filament",
  radiance: "Radiance", emberfrost: "Emberfrost", dreamglass: "Dreamglass",
  stardust: "Stardust",
};

/** Plain-words tooltip for every resource: where it comes from, what it's for. */
const RES_HELP: Record<ResourceKey, string> = {
  spark: "Spark \u2014 the Hearth's life-light.\nMade by: touching the Hearth Seed, Sproutlings, Verdant Cradle.\nSpent on: most upgrades, Sproutlings, awakening Hearth worlds.",
  dew: "Dew \u2014 cool growth-water.\nMade by: Glassreef Lagoon.\nSpent on: growth upgrades, growing Glassreef.\nDrained by: the Sunspire's fusion engine (Crown).",
  ember: "Ember \u2014 forge-heat.\nMade by: Emberclock Foundry.\nSpent on: automation upgrades, growing worlds, the Rite of Emberwake.\nDrained by: the Kilncradle's fusion engine (Crown).",
  echo: "Echo \u2014 remembered moonlight.\nMade by: Moonmoth Library.\nSpent on: relic research, growing worlds, the Rite of Rootsong.\nDrained by: the Mirrormere's fusion engine (Crown).",
  lumen: "Lumen \u2014 the Veil's pale light.\nMade by: touching the Veiled Bloom, Crystalline Reaches.\nSpent on: Veil upgrades, awakening and growing Veil worlds.",
  prism: "Prism \u2014 refracted cold colour.\nMade by: Crystalline Reaches.\nSpent on: Veil upgrades, growing worlds, the Rite of Stillglass.\nDrained by: the Mirrormere's fusion engine (Crown).",
  rime: "Rime \u2014 burning frost.\nMade by: Frostfire Tundra.\nSpent on: Veil upgrades and growth.\nDrained by: the Kilncradle's fusion engine (Crown).",
  filament: "Filament \u2014 woven starlight.\nMade by: the Loom of Echoes.\nSpent on: late Veil upgrades and growth.\nDrained by: the Sunspire's fusion engine (Crown).",
  radiance: "Radiance \u2014 the Crown's dawn-light.\nMade by: touching the Crown of Dawn, the Sunspire's fusion.\nSpent on: Crown upgrades, awakening and growing Crown worlds.",
  emberfrost: "Emberfrost \u2014 fire and frost fused into one.\nMade by: the Kilncradle (consumes Ember + Rime).\nSpent on: growing Mirrormere, Crown Workings.",
  dreamglass: "Dreamglass \u2014 memory poured into glass.\nMade by: the Mirrormere (consumes Echo + Prism).\nSpent on: growing the Sunspire, the Rite of Dawnfire.",
  stardust: "Stardust \u2014 permanent prestige currency from World Ascension.\nEvery grain ever forged boosts ALL production forever \u2014 spending it on the Star Chart never lowers that bonus.\nBeyond 500 grains the boost tapers gently.",
};

function icon(res: string, size = 14): string {
  return `<span class="ricon" style="width:${size}px;height:${size}px">${ICONS[res] ?? ""}</span>`;
}

/** Show a one-time explainer toast the first moment a new system appears. */
function hintOnce(id: string, title: string, body: string): void {
  if (G.state.flags[`hint_${id}`]) return;
  G.state.flags[`hint_${id}`] = true;
  toast(title, body, "info");
}

/** Painted emblem art for each upgrade category — kills the wall-of-text feel. */
const CATEGORY_ICONS: Record<string, string> = {
  click: iconClickUrl,
  idle: iconIdleUrl,
  special: iconSynergyUrl,
  biome: iconBiomeUrl,
  sproutlings: iconSproutlingUrl,
  veil: iconVeilUrl,
  crown: iconCrownUrl,
};

const ATTUNE_ICONS: Record<string, string> = {
  gardener: iconClickUrl,
  grove: iconIdleUrl,
  storm: iconSynergyUrl,
  clockroot: iconSproutlingUrl,
  veilwalker: iconVeilUrl,
  dawnbearer: iconCrownUrl,
  triad: iconBiomeUrl,
};

const TRIAL_GLYPHS = ["\u2160", "\u2161", "\u2162", "\u2163", "\u2164"];

function emblemTile(src: string): string {
  return `<div class="shop-icon"><img src="${src}" alt="" draggable="false"></div>`;
}

/** Framed action button: verb label + cost slot (filled by update loops). */
function actionBtn(verb: string): string {
  return `<span class="btn-frame"><span class="btn-verb">${verb}</span><span class="btn-cost cost"></span></span>`;
}

function setBtnMaxed(btn: HTMLButtonElement, label = "Maxed"): void {
  btn.querySelector<HTMLElement>(".btn-verb")!.textContent = label;
  const cost = btn.querySelector<HTMLElement>(".btn-cost");
  if (cost) cost.innerHTML = "";
  btn.disabled = true;
}

function flashBtn(btn: HTMLElement): void {
  btn.classList.add("btn-flash");
  setTimeout(() => btn.classList.remove("btn-flash"), 480);
}

const MYSTERY_TILE = `<div class="shop-icon shop-icon-mystery"><span class="shop-mystery-glyph">\u2727</span></div>`;

const GARDEN_FOR_RES: Partial<Record<ResourceKey, ConstellationId>> = {
  spark: "hearth", dew: "hearth", ember: "hearth", echo: "hearth",
  lumen: "veil", prism: "veil", rime: "veil", filament: "veil",
  radiance: "crown", emberfrost: "crown", dreamglass: "crown",
};

const GARDEN_SHORT: Record<ConstellationId, string> = {
  hearth: "Hearth",
  veil: "Veil",
  crown: "Crown",
};

/** Which gardens contribute resources to a cost (for cross-garden awaken buttons). */
function costGardenHint(cost: Record<string, number> | undefined): string {
  if (!cost) return "";
  const gardens = new Set<ConstellationId>();
  for (const res of Object.keys(cost)) {
    const g = GARDEN_FOR_RES[res as ResourceKey];
    if (g) gardens.add(g);
  }
  if (gardens.size <= 1) return "";
  return [...gardens].map((g) => GARDEN_SHORT[g]).join(" \u00B7 ");
}

function worldsReadyCount(seed: ConstellationId): number {
  const s = G.state;
  return biomesForConstellation(seed).filter((b) => {
    const st = s.biomes[b.id];
    return !st?.unlocked && biomeRequirementMet(s, b) && canAffordBiomeUnlock(s, b);
  }).length;
}

function upgradeEffectTagline(def: UpgradeDef, _level: number): string {
  if (def.id === "petal_drift") return "Petals fall — click to catch bonus Spark";
  if (def.id === "petal_well") return "Caught petals also drip Dew (+ Ember at Foundry)";
  if (def.id === "root_garden") return `Ground blooms · +${fmtRate(def.baseEffect)} Dew/s`;
  if (def.id === "spirit_attendant") return "Wisps wander & auto-collect petals";
  if (def.id === "verdant_communion") {
    const kinds = gardenCommunionKinds(G.state);
    const lv = G.state.upgrades.verdant_communion ?? 0;
    return lv > 0
      ? `+${fmtPct(0.03 * lv * kinds)} all Hearth · ${kinds} kinds of life`
      : "+3%/lv all Hearth per kind of life in the dome";
  }
  if (def.id === "moon_echo") return `Caught petals whisper +${fmt(def.baseEffect)} Echo`;
  if (def.id === "morning_mist") return `+${fmt(def.baseEffect)} Dew per click`;
  if (def.id === "sunlit_canopy") {
    const secs = (G.state.upgrades.sunlit_canopy ?? 0) * 1.5;
    return secs > 0 ? `Each touch +${secs.toFixed(1)}s of Spark/s` : "Clicks scale with your Spark/s";
  }
  if (def.category === "click") return `+${fmt(def.baseEffect)} Spark per click`;
  if (def.category === "idle") return `+${fmtRate(def.baseEffect)} Spark/s · garden spirit`;
  if (def.category === "sproutlings") return `+${fmtRate(def.baseEffect)} Spark/s each`;
  if (def.effectType === "lumenClick") return `+${fmt(def.baseEffect)} Lumen per touch`;
  if (def.effectType === "lumenPerSec") return `+${fmtRate(def.baseEffect)} Lumen/s`;
  if (def.effectType === "radianceClick") return `+${fmt(def.baseEffect)} Radiance per touch`;
  if (def.effectType === "radiancePerSec") return `+${fmtRate(def.baseEffect)} Radiance/s`;
  if (def.effectType === "veilMult") return `+${fmtPct(def.baseEffect)} Veil production`;
  if (def.effectType === "crownMult") return `+${fmtPct(def.baseEffect)} Crown production`;
  if (def.effectType === "crownGrowth") return `+${fmtPct(def.baseEffect)} all gardens`;
  return def.desc.split(".")[0] ?? def.desc;
}

// ---------------------------------------------------------------------------
// Module state
// ---------------------------------------------------------------------------

let seedView: SeedView;
let seedCanvas: HTMLCanvasElement;
let comboEl: HTMLElement;
let activeTab = "upgrades";
let tabUpdater: (() => void) | null = null;
let tabSignature = "";
let worldsCanvases: { canvas: HTMLCanvasElement; biome: BiomeDef }[] = [];
let visibleTabIds: string[] = [];
let audioInited = false;
/** Last formatted chip values — used for bump animation when resources tick. */
const lastChipDisplay: Partial<Record<ResourceKey, string>> = {};

// world detail overlay (opened by clicking an orbiting orb or a world card)
let detailBiome: BiomeDef | null = null;
let detailCanvas: HTMLCanvasElement | null = null;
let detailUpdater: (() => void) | null = null;

// combo (transient, not saved)
let comboStacks = 0;
let lastClickAt = 0;

const $ = (id: string): HTMLElement => document.getElementById(id)!;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export function buildUI(): void {
  document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
    <header id="topbar">
      <div class="logo"><img class="logo-img" src="${iconBiomeUrl}" alt="" draggable="false"> Worldseed <em>Atelier</em></div>
      <div id="resources"></div>
      <button id="help-btn" title="The Gardener's Handbook \u2014 plain-words explanations of every system">?</button>
    </header>
    <main id="layout">
      <section id="seed-panel" class="panel">
        <div id="buffbar"></div>
        <div id="ritual-bar" class="hidden"></div>
        <div id="seed-switch" class="hidden">
          <button class="seed-switch-btn active" data-seed="hearth">\u2726 Hearth Seed</button>
          <button class="seed-switch-btn" data-seed="veil">\u273F Veiled Bloom</button>
          <button class="seed-switch-btn hidden" data-seed="crown">\u2655 Crown of Dawn</button>
        </div>
        <div id="seed-wrap">
          <canvas id="seed-canvas"></canvas>
          <div id="combo"></div>
          <i class="frame-corner fc-tl"></i><i class="frame-corner fc-tr"></i>
          <i class="frame-corner fc-bl"></i><i class="frame-corner fc-br"></i>
        </div>
        <div id="stage-line"></div>
        <div id="omen-line" class="hidden"></div>
        <div id="click-stats"></div>
        <div id="goals-box">
          <div class="box-title">Next Goals</div>
          <div id="goals"></div>
        </div>
      </section>
      <section id="side-panel" class="panel">
        <nav id="tabs"></nav>
        <div id="tab-content"></div>
      </section>
    </main>
    <div id="toasts"></div>
    <div id="float-layer"></div>
    <div id="modal-root"></div>
    <div id="detail-root"></div>
  `;

  seedCanvas = $("seed-canvas") as HTMLCanvasElement;
  seedView = new SeedView(seedCanvas);
  comboEl = $("combo");
  buildResourceChips();
  rebuildTabs(true);
  $("help-btn").addEventListener("click", () => { ensureAudio(); openHandbook(); });

  seedCanvas.addEventListener("pointerdown", onSeedClick);

  // clicking an orbiting world opens its detail view (or its card if locked)
  seedView.onOrbClick = (biomeId) => {
    const b = BIOME_BY_ID.get(biomeId);
    if (b && G.state.biomes[biomeId]?.unlocked) {
      openWorldDetail(b);
      return;
    }
    switchTab("worlds");
    requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>(`.world-card[data-biome="${biomeId}"]`);
      if (!card) return;
      card.scrollIntoView({ block: "center", behavior: "smooth" });
      card.classList.add("flash");
      setTimeout(() => card.classList.remove("flash"), 1700);
    });
  };

  // celebrate seed evolutions
  seedView.onStageChange = (name) => {
    sfx.unlock();
    toast("The Worldseed Evolves!", `It has grown into the ${name}.`, "ascend");
  };

  seedView.onSpiritCollect = (ev) => {
    const rect = seedCanvas.getBoundingClientRect();
    const cx = rect.left + ev.x;
    const cy = rect.top + ev.y;
    sfx.starCatch();
    seedView.burst(ev.x, ev.y, ev.bySpirit ? "#7ee8ff" : "#f4b8d9", 10, 1.2);
    floatText(cx, cy, `+${fmt(ev.spark)} Spark`, "float-num float-petal");
    if (ev.dew > 0) floatText(cx + 28, cy + 10, `+${ev.dew.toFixed(1)} Dew`, "float-num float-dew");
    if (ev.ember > 0) floatText(cx - 28, cy + 10, `+${ev.ember.toFixed(1)} Ember`, "float-num float-ember");
    if (ev.echo > 0) floatText(cx, cy - 18, `+${ev.echo.toFixed(2)} Echo`, "float-num float-echo");
    updateAll();
    saveState(G.state);
  };

  // switch between the Hearth seed and the Veiled Bloom
  document.querySelectorAll<HTMLButtonElement>(".seed-switch-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchSeed(btn.dataset.seed as ConstellationId));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWorldDetail();
  });

  bindTutorialUI({ switchTab });
}

function switchSeed(seed: ConstellationId): void {
  if (seed === "veil" && G.state.flags.veilUnlocked !== true) return;
  if (seed === "crown" && G.state.flags.crownUnlocked !== true) return;
  if (seedView.activeSeed === seed) return;
  seedView.activeSeed = seed;
  document.querySelectorAll<HTMLButtonElement>(".seed-switch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.seed === seed);
  });
  sfx.unlock();
  ambient.setMood(seed);
  updateClickStats();
  if (activeTab === "upgrades" || activeTab === "worlds") {
    tabSignature = "";
    mountActiveTab();
  }
}

function ensureAudio(): void {
  if (!audioInited) {
    audioInited = true;
    initAudio(G.state.settings.ambient, { sfx: G.state.settings.sfxVol, amb: G.state.settings.ambVol });
    sfx.enabled = G.state.settings.sfx;
  }
}

function onSeedClick(e: PointerEvent): void {
  ensureAudio();
  const orbId = seedView.hitOrb(e.offsetX, e.offsetY);
  if (orbId) {
    seedView.onOrbClick?.(orbId);
    return;
  }
  // Catch falling petals before they hit the ground (Petal Drift).
  const petalId = seedView.hitPetal(e.offsetX, e.offsetY);
  if (petalId !== null) {
    refreshDerived();
    const reward = catchGardenPetal(G.state, G.d);
    if (reward.spark <= 0) return;
    seedView.removePetal(petalId);
    sfx.starCatch();
    seedView.burst(e.offsetX, e.offsetY, "#f4b8d9", 14, 1.4);
    seedView.ring("#f4b8d9");
    let label = `+${fmt(reward.spark)} Spark`;
    floatText(e.clientX, e.clientY, label, "float-num float-petal");
    if (reward.dew > 0) {
      floatText(e.clientX + 28, e.clientY + 12, `+${reward.dew.toFixed(1)} Dew`, "float-num float-dew");
    }
    if (reward.ember > 0) {
      floatText(e.clientX - 28, e.clientY + 12, `+${reward.ember.toFixed(1)} Ember`, "float-num float-ember");
    }
    if (reward.echo > 0) {
      floatText(e.clientX, e.clientY - 16, `+${reward.echo.toFixed(2)} Echo`, "float-num float-echo");
    }
    updateAll();
    saveState(G.state);
    return;
  }
  if (seedView.activeSeed === "veil") {
    onVeilClick(e);
    return;
  }
  if (seedView.activeSeed === "crown") {
    onCrownClick(e);
    return;
  }
  const s = G.state;
  const now = performance.now();
  const comboOn = s.biomes.thunderbloom?.unlocked === true;
  if (comboOn && now - lastClickAt < ECON.comboWindowMs) {
    comboStacks = Math.min(comboStacks + 1, 50);
  } else {
    comboStacks = 0;
  }
  lastClickAt = now;
  const comboMult = comboOn ? 1 + Math.min(comboStacks * 0.04, ECON.comboMaxBonus) : 1;

  refreshDerived();
  const res = clickSeed(s, G.d, comboMult);
  sfx.click(res.crit);
  seedView.pulse();
  const color = res.crit ? "#f7dc6f" : res.twin ? "#bb8fce" : "#e8c574";
  seedView.burst(e.offsetX, e.offsetY, color, res.crit ? 24 : 8, res.crit ? 1.8 : 1);
  if (res.crit) seedView.ring("#f7dc6f");
  if (res.twin) seedView.ring("#bb8fce");

  let label = "+" + fmt(res.spark);
  let cls = "float-num";
  if (res.crit) { label += " CRIT!"; cls += " float-crit"; }
  if (res.twin) { label += " \u00D72"; cls += " float-twin"; }
  floatText(e.clientX, e.clientY, label, cls);
  if (res.dew > 0) {
    floatText(e.clientX + 30, e.clientY + 14, `+${res.dew.toFixed(2)} Dew`, "float-num float-dew");
  }
  if (res.staticBurst !== undefined) {
    sfx.starCatch();
    seedView.burst(e.offsetX, e.offsetY, "#f7dc6f", 40, 2.4);
    seedView.ring("#f7dc6f");
    floatText(e.clientX, e.clientY - 34, `\u26A1 Static Discharge! +${fmt(res.staticBurst)}`, "float-num float-crit");
    toast("Static Discharge!", "The peaks unload \u2014 bonus Spark, and every click crits for 5 seconds!", "event");
  }
  // Golden Seedfall: ~1 in 400 clicks sheds a golden seed down the dome.
  if (Math.random() < GOLDEN_SEED_CHANCE) spawnGoldenSeed();
  seedView.trySpawnPetalFromClick(G.state, G.d, e.offsetX, e.offsetY);
}

/** A golden seed tumbles down the dome; catch it in time for a jackpot. */
function spawnGoldenSeed(): void {
  if (document.querySelector(".golden-seed")) return; // one at a time
  const panel = $("seed-wrap");
  const seed = document.createElement("button");
  seed.className = "golden-seed";
  seed.title = "A golden seed! Catch it before it falls!";
  seed.innerHTML = `<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="6" ry="9" fill="#ffe9a8" stroke="#e8c574" stroke-width="1.5"/><path d="M12 3 C13 7 13 17 12 21" stroke="#e8c574" stroke-width="1" fill="none"/></svg>`;
  seed.style.left = `${15 + Math.random() * 60}%`;
  seed.style.animationDuration = `${GOLDEN_SEED_CATCH_SEC}s`;
  panel.appendChild(seed);
  sfx.event();
  hintOnce(
    "golden",
    "Golden Seedfall!",
    `A golden seed is tumbling down the dome \u2014 click it within ${GOLDEN_SEED_CATCH_SEC} seconds for a big Spark burst and 6 seconds of guaranteed crits. About 1 click in 400; missing one costs nothing.`,
  );
  const timeout = setTimeout(() => seed.remove(), GOLDEN_SEED_CATCH_SEC * 1000);
  seed.addEventListener("click", (e) => {
    clearTimeout(timeout);
    seed.remove();
    refreshDerived();
    const reward = goldenSeedReward(G.state, G.d);
    sfx.starCatch();
    seedView.burst(seedCanvas.clientWidth / 2, seedCanvas.clientHeight / 2, "#ffe9a8", 50, 2.6);
    seedView.ring("#ffe9a8");
    floatText(e.clientX, e.clientY, `\u2740 GOLDEN SEEDFALL! +${fmt(reward)}`, "float-num float-crit");
    toast("Golden Seedfall!", `+${fmt(reward)} Spark \u2014 and every click crits for 6 seconds!`, "ascend");
    refreshDerived();
  });
}

/** Touching the Veiled Bloom: Lumen instead of Spark, silver-violet feedback. */
function onVeilClick(e: PointerEvent): void {
  refreshDerived();
  const res = clickVeil(G.state, G.d);
  sfx.click(res.crit);
  seedView.pulse();
  const color = res.crit ? "#f4ecff" : "#cbb3ff";
  seedView.burst(e.offsetX, e.offsetY, color, res.crit ? 24 : 8, res.crit ? 1.8 : 1);
  if (res.crit) seedView.ring("#f4ecff");
  let label = `+${fmt(res.lumen)} Lumen`;
  let cls = "float-num float-lumen";
  if (res.crit) { label += " CRIT!"; cls += " float-crit"; }
  floatText(e.clientX, e.clientY, label, cls);
}

/** Touching the Crown of Dawn: Radiance, white-gold dawnlight feedback. */
function onCrownClick(e: PointerEvent): void {
  refreshDerived();
  const res = clickCrown(G.state, G.d);
  sfx.click(res.crit);
  seedView.pulse();
  const color = res.crit ? "#fffaf0" : "#ffe9a8";
  seedView.burst(e.offsetX, e.offsetY, color, res.crit ? 26 : 9, res.crit ? 1.9 : 1.1);
  if (res.crit) seedView.ring("#fff3cf");
  let label = `+${fmt(res.radiance)} Radiance`;
  let cls = "float-num float-radiance";
  if (res.crit) { label += " CRIT!"; cls += " float-crit"; }
  floatText(e.clientX, e.clientY, label, cls);
}

// ---------------------------------------------------------------------------
// Header resources
// ---------------------------------------------------------------------------

const chipEls: Partial<Record<ResourceKey, { root: HTMLElement; val: HTMLElement; rate: HTMLElement }>> = {};
const groupEls: Partial<Record<string, HTMLElement>> = {};

const RESOURCE_GROUPS: { id: string; label: string; resources: ResourceKey[] }[] = [
  { id: "hearth", label: "Hearth", resources: ["spark", "dew", "ember", "echo"] },
  { id: "veil", label: "Veil", resources: ["lumen", "prism", "rime", "filament"] },
  { id: "crown", label: "Crown", resources: ["radiance", "emberfrost", "dreamglass"] },
  { id: "prestige", label: "Forever", resources: ["stardust"] },
];

function buildResourceChips(): void {
  const wrap = $("resources");
  wrap.innerHTML = "";
  wrap.className = "resources-strip";
  for (const group of RESOURCE_GROUPS) {
    const gEl = document.createElement("div");
    gEl.className = `res-group res-group-${group.id}`;
    gEl.innerHTML = `<span class="res-group-label">${group.label}</span>`;
    const row = document.createElement("div");
    row.className = "res-group-chips";
    gEl.appendChild(row);
    wrap.appendChild(gEl);
    groupEls[group.id] = gEl;
    for (const res of group.resources) {
      const chip = document.createElement("div");
      chip.className = `chip chip-${res} hidden`;
      chip.innerHTML = `${icon(res, 16)}<span class="chip-val">0</span><span class="chip-rate"></span>`;
      chip.title = RES_HELP[res];
      row.appendChild(chip);
      chipEls[res] = {
        root: chip,
        val: chip.querySelector(".chip-val")!,
        rate: chip.querySelector(".chip-rate")!,
      };
    }
  }
}

function resourceVisible(res: ResourceKey): boolean {
  const s = G.state;
  if (res === "spark") return true;
  if (res === "stardust") return s.ascensions > 0 || s.resources.stardust > 0;
  if (res === "lumen") return s.flags.veilUnlocked === true || s.resources.lumen > 0.5;
  if (res === "radiance") return s.flags.crownUnlocked === true || s.resources.radiance > 0.5;
  const biomeFor: Record<string, string> = {
    dew: "glassreef", ember: "emberclock", echo: "moonmoth",
    prism: "crystalline", rime: "frostfire", filament: "loom",
    emberfrost: "kilncradle", dreamglass: "mirrormere",
    lumen: "mistweald",
  };
  return s.biomes[biomeFor[res]]?.unlocked === true || s.resources[res] > 0.5;
}

function updateHeader(): void {
  const s = G.state;
  const d = G.d;
  // throttle-aware fusion rates: engines slow down as their input stocks dry up,
  // and the header should show the *effective* flow, not the theoretical maximum
  const engines = s.flags.crownUnlocked ? fusionStatus(s, d) : [];
  const fusionOut: Partial<Record<ResourceKey, number>> = {};
  const drains: Partial<Record<ResourceKey, number>> = {};
  for (const eng of engines) {
    fusionOut[eng.output] = (fusionOut[eng.output] ?? 0) + eng.outPerSec;
    for (const inp of eng.inputs) drains[inp.res] = (drains[inp.res] ?? 0) + inp.effective;
  }
  const rates: Record<ResourceKey, number> = {
    spark: d.sparkPerSec, dew: d.dewPerSec, ember: d.emberPerSec, echo: d.echoPerSec,
    lumen: d.lumenPerSec, prism: d.prismPerSec, rime: d.rimePerSec, filament: d.filamentPerSec,
    radiance: d.radiancePerSec + (fusionOut.radiance ?? 0),
    emberfrost: fusionOut.emberfrost ?? 0, dreamglass: fusionOut.dreamglass ?? 0,
    stardust: 0,
  };
  for (const res of Object.keys(chipEls) as ResourceKey[]) {
    const el = chipEls[res]!;
    const vis = resourceVisible(res);
    el.root.classList.toggle("hidden", !vis);
    if (!vis) continue;
    const newVal = fmt(s.resources[res]);
    if (lastChipDisplay[res] !== undefined && lastChipDisplay[res] !== newVal) {
      el.val.classList.remove("chip-bump");
      void el.val.offsetWidth;
      el.val.classList.add("chip-bump");
    }
    lastChipDisplay[res] = newVal;
    el.val.textContent = newVal;
    // net rate: production minus what the Crown's fusion engines actually drink
    const drain = drains[res] ?? 0;
    el.root.title = drain > 0.0005
      ? `${RES_HELP[res]}\n\nRight now: +${fmtRate(rates[res])}/s produced, \u2212${fmtRate(drain)}/s fused by the Crown.`
      : RES_HELP[res];
    const net = rates[res] - drain;
    if (net > 0.0005) {
      el.rate.textContent = `+${fmtRate(net)}/s`;
      el.rate.classList.remove("rate-drain");
    } else if (net < -0.0005) {
      el.rate.textContent = `\u2212${fmtRate(-net)}/s`;
      el.rate.classList.add("rate-drain");
    } else {
      el.rate.textContent = "";
      el.rate.classList.remove("rate-drain");
    }
  }
  for (const group of RESOURCE_GROUPS) {
    const gEl = groupEls[group.id];
    if (!gEl) continue;
    const anyVisible = group.resources.some((res) => !chipEls[res]?.root.classList.contains("hidden"));
    gEl.classList.toggle("hidden", !anyVisible);
  }
  if (Object.values(drains).some((v) => (v ?? 0) > 0.0005)) {
    hintOnce(
      "fusion",
      "Fusion engines are drinking",
      "Red rates in the header mean a Crown world is consuming that resource to forge something new. If a stock runs dry the engine slows down \u2014 it never goes below zero. Click the Crown world to see exactly what it eats and makes.",
    );
  }
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

interface TabDef { id: string; label: string; unlocked: () => boolean; }

const TABS: TabDef[] = [
  { id: "upgrades", label: "Upgrades", unlocked: () => true },
  { id: "worlds", label: "Worlds", unlocked: () => true },
  { id: "relics", label: "Relics", unlocked: () => G.state.run.spark >= ECON.relicTabUnlockRunSpark || G.state.ascensions > 0 },
  { id: "attune", label: "Attunement", unlocked: () => G.state.run.spark >= ECON.attunementUnlockRunSpark || G.state.ascensions > 0 },
  { id: "ascend", label: "Ascension", unlocked: () => G.state.run.spark >= ECON.ascensionTabUnlockRunSpark || G.state.ascensions > 0 },
  { id: "achieve", label: "Achievements", unlocked: () => true },
  { id: "stats", label: "Stats", unlocked: () => true },
  { id: "settings", label: "Settings", unlocked: () => true },
];

const TAB_ICON_IMGS: Record<string, string> = {
  upgrades: iconClickUrl,
  worlds: iconBiomeUrl,
  relics: iconRelicUrl,
  attune: iconIdleUrl,
  ascend: iconSynergyUrl,
  achieve: iconSproutlingUrl,
};

const TAB_GLYPHS: Record<string, string> = {
  stats: "\u2630",
  settings: "\u2699",
};

function tabBtnInner(t: TabDef): string {
  const img = TAB_ICON_IMGS[t.id];
  const tile = img
    ? `<span class="tab-tile"><img src="${img}" alt="" draggable="false"></span>`
    : `<span class="tab-tile tab-tile-glyph"><span class="tab-glyph">${TAB_GLYPHS[t.id] ?? ""}</span></span>`;
  return `${tile}<span class="tab-label">${t.label}</span><span class="tab-badge hidden"></span>`;
}

const TAB_REVEAL_MSG: Record<string, string> = {
  relics: "Relics discovered! Ancient artifacts that bend the rules.",
  attune: "Attunements unlocked! Choose how your atelier grows.",
  ascend: "World Ascension revealed! The Quiet Singularity stirs...",
};

function rebuildTabs(initial: boolean): void {
  const nowVisible = TABS.filter((t) => t.unlocked()).map((t) => t.id);
  if (!initial) {
    for (const id of nowVisible) {
      if (!visibleTabIds.includes(id) && TAB_REVEAL_MSG[id]) {
        sfx.unlock();
        if (id === "relics" || id === "attune" || id === "ascend") {
          queueContextTutorial(id);
        } else {
          toast("New Panel", TAB_REVEAL_MSG[id], "unlock");
        }
      }
    }
    if (nowVisible.join() === visibleTabIds.join()) return;
  }
  visibleTabIds = nowVisible;
  const nav = $("tabs");
  nav.innerHTML = "";
  for (const t of TABS) {
    if (!visibleTabIds.includes(t.id)) continue;
    const btn = document.createElement("button");
    btn.className = "tab-btn" + (t.id === activeTab ? " active" : "");
    btn.dataset.tab = t.id;
    btn.innerHTML = tabBtnInner(t);
    btn.addEventListener("click", () => switchTab(t.id));
    nav.appendChild(btn);
  }
}

export function switchTab(id: string): void {
  activeTab = id;
  document.querySelectorAll<HTMLElement>(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === id);
  });
  tabSignature = "";
  const root = $("tab-content");
  root.classList.add("tab-fade");
  mountActiveTab();
  requestAnimationFrame(() => root.classList.remove("tab-fade"));
}

function mountActiveTab(): void {
  const root = $("tab-content");
  root.innerHTML = "";
  worldsCanvases = [];
  switch (activeTab) {
    case "upgrades": tabUpdater = mountUpgrades(root); break;
    case "worlds": tabUpdater = mountWorlds(root); break;
    case "relics": tabUpdater = mountRelics(root); break;
    case "attune": tabUpdater = mountAttune(root); break;
    case "ascend": tabUpdater = mountAscend(root); break;
    case "achieve": tabUpdater = mountAchievements(root); break;
    case "stats": tabUpdater = mountStats(root); break;
    case "settings": tabUpdater = mountSettings(root); break;
    default: tabUpdater = null;
  }
}

// ---------------------------------------------------------------------------
// Upgrades tab
// ---------------------------------------------------------------------------

const CATEGORY_LABELS: Record<string, string> = {
  sproutlings: "Sproutlings",
  click: "Root Upgrades \u2014 Clicking",
  idle: "Growth Upgrades — Passive (each tier stacks)",
  special: "Synergies",
  biome: "Biome Workings",
  veil: "Veilcraft \u2014 The Second Garden",
  crown: "Dawncraft \u2014 The Crown",
};

function upgradesSignature(): string {
  const seed = seedView.activeSeed;
  const ids = UPGRADES
    .filter((u) => upgradeCategoriesFor(seed).includes(u.category) && upgradeConstellation(u) === seed)
    .filter((u) => upgradeVisible(G.state, u))
    .map((u) => u.id)
    .join(",");
  return `${seed}|${ids}`;
}

/** Buy quantity for the upgrade shop: 1, 10, or as many as affordable. */
let buyQty: 1 | 10 | "max" = 1;

/** The "Tending …" header, with the current Era appended for the Hearth journey. */
function tendingHeaderHTML(seed: ConstellationId): string {
  let suffix = "";
  if (seed === "hearth") {
    const info = ERA_INFO[worldEra(G.state)];
    suffix = ` <span class="era-badge" title="${info.tagline}">${info.name}</span>`;
  }
  return `<span class="constellation-context-label">Tending</span> ${CONSTELLATION_LABELS[seed]}${suffix}`;
}

function mountUpgrades(root: HTMLElement): () => void {
  tabSignature = upgradesSignature();
  const seed = seedView.activeSeed;
  const rows: { def: UpgradeDef; btn: HTMLButtonElement; lvlEl: HTMLElement; costEl: HTMLElement; statEl: HTMLElement; root: HTMLElement }[] = [];

  const ctx = document.createElement("div");
  ctx.className = "constellation-context";
  ctx.innerHTML = tendingHeaderHTML(seed);
  root.appendChild(ctx);

  // buy ×1 / ×10 / Max toggle
  const qtyBar = document.createElement("div");
  qtyBar.className = "qty-bar";
  qtyBar.innerHTML = `
    <span class="qty-label">Buy</span>
    <button class="qty-btn" data-qty="1">\u00D71</button>
    <button class="qty-btn" data-qty="10">\u00D710</button>
    <button class="qty-btn" data-qty="max">Max</button>
    <button class="qty-btn steward-toggle hidden" title="The Clockroot Steward auto-buys any upgrade costing less than 10% of your stockpile, so it never drains savings you're banking for something big. A quiet toast reports what it bought."></button>
  `;
  root.appendChild(qtyBar);
  const stewardBtn = qtyBar.querySelector<HTMLButtonElement>(".steward-toggle")!;
  const syncSteward = (): void => {
    const available = stewardUnlocked(G.state);
    stewardBtn.classList.toggle("hidden", !available);
    if (!available) return;
    const on = G.state.flags.stewardOn === true;
    stewardBtn.textContent = `\u2699 Steward: ${on ? "On" : "Off"}`;
    stewardBtn.classList.toggle("active", on);
    hintOnce(
      "steward",
      "The Clockroot Steward",
      "A helper woke: toggle the Steward (top of the Upgrades tab) and it will auto-buy any upgrade costing under 10% of your stockpile \u2014 spare change only, never your savings.",
    );
  };
  stewardBtn.addEventListener("click", () => {
    ensureAudio();
    G.state.flags.stewardOn = G.state.flags.stewardOn !== true;
    sfx.buy();
    syncSteward();
    saveState(G.state);
  });
  syncSteward();
  const syncQty = (): void => {
    qtyBar.querySelectorAll<HTMLButtonElement>(".qty-btn[data-qty]").forEach((b) => {
      b.classList.toggle("active", b.dataset.qty === String(buyQty));
    });
  };
  qtyBar.querySelectorAll<HTMLButtonElement>(".qty-btn[data-qty]").forEach((b) => {
    b.addEventListener("click", () => {
      buyQty = b.dataset.qty === "max" ? "max" : (Number(b.dataset.qty) as 1 | 10);
      syncQty();
      updateAll();
    });
  });
  syncQty();

  const sectionLabel = (cat: string): string => {
    if (cat === "special" && seed !== "hearth") return "Cross-Graft Synergies";
    return CATEGORY_LABELS[cat] ?? cat;
  };

  for (const cat of upgradeCategoriesFor(seed)) {
    const defs = UPGRADES.filter((u) => u.category === cat && upgradeConstellation(u) === seed);
    const visible = defs.filter((u) => upgradeVisible(G.state, u));
    const hidden = defs.filter(
      (u) =>
        !upgradeVisible(G.state, u) &&
        (!u.requiresBiome || G.state.biomes[u.requiresBiome]?.unlocked) &&
        (u.constellation !== "veil" || G.state.flags.veilUnlocked === true) &&
        (u.constellation !== "crown" || G.state.flags.crownUnlocked === true),
    );
    if (visible.length === 0 && hidden.length === 0) continue;

    const sec = document.createElement("div");
    sec.className = "shop-section";
    sec.innerHTML = `<div class="section-title">${sectionLabel(cat)}</div>`;
    root.appendChild(sec);

    for (const def of visible) {
      const row = document.createElement("div");
      row.className = "shop-row";
      row.innerHTML = `
        ${emblemTile(CATEGORY_ICONS[def.category] ?? iconClickUrl)}
        <div class="shop-info" title="${def.desc.replace(/"/g, "&quot;")}">
          <div class="shop-name">${def.name} <span class="shop-lvl"></span></div>
          <div class="shop-stat">${upgradeEffectTagline(def, G.state.upgrades[def.id] ?? 0)}</div>
        </div>
        <button class="btn action-btn buy-btn">${actionBtn("Upgrade")}</button>
      `;
      sec.appendChild(row);
      const btn = row.querySelector<HTMLButtonElement>(".buy-btn")!;
      btn.addEventListener("click", () => {
        ensureAudio();
        refreshDerived();
        const want = buyQty === "max" ? Infinity : buyQty;
        const bought = buyUpgradeBulk(G.state, G.d, def, want);
        if (bought > 0) {
          sfx.buy();
          flashBtn(btn);
          refreshDerived();
          if (def.id === "petal_drift" && bought >= 1 && (G.state.upgrades.petal_drift ?? 0) === bought) {
            hintOnce(
              "petalDrift",
              "Petals in the garden!",
              "Pink petals now drift through the dome. <b>Click a petal</b> before it lands for bonus Spark — not every click hits the seed. More levels = more petals.",
            );
          }
          if (def.id === "moss_familiar" && (G.state.upgrades.moss_familiar ?? 0) === bought) {
            hintOnce(
              "gardenSpirits",
              "Garden spirits appear",
              "Growth upgrades don't just add Spark/s — moss spirits, gleam motes, spores and fireflies now wander the dome with soft light trails.",
            );
          }
          if (def.id === "root_garden" && bought >= 1 && (G.state.upgrades.root_garden ?? 0) === bought) {
            hintOnce(
              "rootGarden",
              "The soil blooms",
              "Flowers and moss spread across the ground inside the dome. Each tier makes the garden lusher and condenses a little Dew.",
            );
          }
          if (def.id === "spirit_attendant" && bought >= 1 && (G.state.upgrades.spirit_attendant ?? 0) === bought) {
            hintOnce(
              "spiritAttendant",
              "Spirit attendants",
              "Cyan wisps drift like Ori's kin — they chase falling petals and collect Spark for you. Buy more for more wisps.",
            );
          }
          if (def.id === "sunlit_canopy" && bought >= 1 && (G.state.upgrades.sunlit_canopy ?? 0) === bought) {
            hintOnce(
              "sunlitCanopy",
              "Clicks drink the light",
              "Sunlit Canopy makes every touch worth a slice of your <b>whole</b> Spark/s — so the bigger your garden grows, the more each click is worth. Clicking stays powerful, not a flat number.",
            );
          }
          if (def.id === "verdant_communion" && bought >= 1 && (G.state.upgrades.verdant_communion ?? 0) === bought) {
            hintOnce(
              "verdantCommunion",
              "A garden of many kinds",
              "Verdant Communion rewards <b>variety</b>: every distinct kind of life in your dome (sproutlings, moss, gleam, spores, fireflies, petals, attendants, ground flora) boosts <b>all</b> Hearth production. A beautiful, diverse garden is now a powerful one.",
            );
          }
          const r = btn.getBoundingClientRect();
          const msg = def.category === "sproutlings"
            ? `+${bought} Sproutling${bought > 1 ? "s" : ""}!`
            : bought > 1 ? `Upgraded \u00D7${bought}!` : "Upgraded!";
          floatText(r.left + r.width / 2, r.top, msg, "float-num float-buy");
          updateAll();
        } else {
          sfx.error();
        }
      });
      rows.push({
        def, btn,
        lvlEl: row.querySelector(".shop-lvl")!,
        costEl: row.querySelector(".cost")!,
        statEl: row.querySelector(".shop-stat")!,
        root: row,
      });
    }

    // tease the next locked upgrade in this category
    if (hidden.length > 0) {
      const next = hidden.reduce((a, b) => (a.unlockAt < b.unlockAt ? a : b));
      const tease = document.createElement("div");
      tease.className = "shop-row shop-tease";
      const teaseReq = next.constellation === "veil"
        ? `Unlocks after ${fmt(next.unlockAt)} Lumen gathered.`
        : next.constellation === "crown"
        ? `Unlocks after ${fmt(next.unlockAt)} Radiance gathered.`
        : `Unlocks after ${fmt(next.unlockAt)} Spark earned this run.`;
      tease.innerHTML = `
        ${MYSTERY_TILE}
        <div class="shop-info">
          <div class="shop-name">Next Discovery</div>
          <div class="shop-stat">${teaseReq}</div>
        </div>`;
      sec.appendChild(tease);
    }
  }

  const update = (): void => {
    const s = G.state;
    const d = G.d;
    for (const r of rows) {
      const level = s.upgrades[r.def.id] ?? 0;
      const maxed = upgradeMaxed(s, r.def);
      r.lvlEl.textContent = r.def.category === "sproutlings" ? `\u00D7${level}` : level > 0 ? `Lv ${level}` : "";
      if (maxed) {
        setBtnMaxed(r.btn);
        r.root.classList.remove("afford");
      } else if (buyQty === 1) {
        r.btn.querySelector<HTMLElement>(".btn-verb")!.textContent =
          r.def.category === "sproutlings" ? "Hire" : "Upgrade";
        const cost = upgradeCost(s, d, r.def);
        const afford = s.resources[r.def.costResource] >= cost;
        r.costEl.innerHTML = `${icon(r.def.costResource)} ${fmt(cost)}`;
        r.btn.disabled = !afford;
        r.root.classList.toggle("afford", afford);
      } else {
        // ×10 buys greedily up to 10; Max buys everything affordable
        const cap = buyQty === "max" ? Infinity : buyQty;
        const n = Math.min(maxAffordable(s, d, r.def), cap);
        if (n > 0) {
          r.btn.querySelector<HTMLElement>(".btn-verb")!.textContent = `Buy \u00D7${n}`;
          const total = bulkUpgradeCost(s, d, r.def, n);
          r.costEl.innerHTML = `\u00D7${n} \u2014 ${icon(r.def.costResource)} ${fmt(total)}`;
          r.btn.disabled = false;
          r.root.classList.add("afford");
        } else {
          const cost = upgradeCost(s, d, r.def);
          r.costEl.innerHTML = `${icon(r.def.costResource)} ${fmt(cost)}`;
          r.btn.disabled = true;
          r.root.classList.remove("afford");
        }
      }
      const ms = nextMilestone(level);
      let eff = upgradeEffectTagline(r.def, level);
      const milestoned = ["click", "idle", "sproutlings"].includes(r.def.category) ||
        ["lumenClick", "lumenPerSec", "radianceClick", "radiancePerSec"].includes(r.def.effectType);
      if (ms && milestoned) {
        eff += ` \u00B7 \u00D72 at Lv ${ms}`;
      }
      r.statEl.textContent = eff;
    }
    syncSteward();
  };
  update();
  return update;
}

// ---------------------------------------------------------------------------
// Worlds tab
// ---------------------------------------------------------------------------

function worldsSignature(): string {
  const s = G.state;
  const seed = seedView.activeSeed;
  const biomeSig = biomesForConstellation(seed)
    .map((b) => (s.biomes[b.id]?.unlocked ? "u" : biomeRequirementMet(s, b) ? "r" : "l"))
    .join("");
  const veilSig = seed === "veil"
    ? (s.flags.veilUnlocked ? "V" : veilRequirementMet(s) ? "v" : s.ascensions > 0 ? "t" : "x")
    : "";
  const crownSig = seed === "crown"
    ? (s.flags.crownUnlocked ? "C" : crownTeaserVisible(s) ? (crownRequirementMet(s) ? "c" : "k") : "x")
    : "";
  return `${seed}|${biomeSig}${veilSig}${crownSig}`;
}

/** Requirement checklist with mini progress bars — much friendlier than raw numbers. */
function reqLinesHtml(parts: { label: string; current: number; needed: number }[]): string {
  return parts
    .map((p) => {
      const ok = p.current >= p.needed;
      const pct = Math.min((p.current / Math.max(p.needed, 1)) * 100, 100);
      return `
        <div class="req-line ${ok ? "ok" : ""}">
          <span class="req-text">${ok ? "\u2713" : "\u25CB"} ${p.label}: ${fmt(Math.min(p.current, p.needed))} / ${fmt(p.needed)}</span>
          <span class="req-bar"><span class="req-fill" style="width:${pct.toFixed(1)}%"></span></span>
        </div>`;
    })
    .join("");
}

interface WorldCard {
  biome: BiomeDef;
  lvlEl: HTMLElement | null;
  prodEl: HTMLElement | null;
  btn: HTMLButtonElement | null;
  reqEl: HTMLElement | null;
  quirkEl: HTMLElement | null;
  collectBtn: HTMLButtonElement | null;
  /** The Seedbook visitor button, shown while a rare specimen visits this world. */
  visitorBtn: HTMLButtonElement | null;
}

/** One-line live status for a world's quirk (cards + detail view share it). */
function quirkStatusHtml(b: BiomeDef): { html: string; active: boolean; collectable: boolean } {
  const q = b.quirk;
  const s = G.state;
  if (!q) return { html: "", active: false, collectable: false };
  if (q.kind === "cycle" || q.kind === "bloom") {
    const c = cycleInfo(s, b)!;
    const what = q.kind === "bloom" ? "touches \u00D7" : "\u00D7";
    return c.active
      ? { html: `\u2726 <b>${q.name}!</b> ${what}${q.mult} \u2014 ${c.secLeft}s`, active: true, collectable: false }
      : { html: `${q.name} in ${fmtTime(c.secLeft)}`, active: false, collectable: false };
  }
  if (q.kind === "pool") {
    const p = poolInfo(s, G.d, b);
    if (!p) return { html: "", active: false, collectable: false };
    return {
      html: `${q.name}: ${icon(p.res, 12)} ${fmt(p.amount)} banked (${Math.round(p.frac * 100)}%)`,
      active: p.frac >= 0.999,
      collectable: p.amount > 0,
    };
  }
  if (q.kind === "charge") {
    const needed = chargeClicksNeeded(s);
    return {
      html: `${q.name}: ${s.staticCharge}/${needed} \u26A1`,
      active: s.staticCharge >= needed * 0.9,
      collectable: false,
    };
  }
  // stillness
  const st = stillnessInfo(s);
  return st.active
    ? { html: `\u2726 <b>${q.name} hums</b> \u2014 all production \u00D7${st.mult.toFixed(2)}`, active: true, collectable: false }
    : { html: `${q.name} stirs after ${Math.ceil(st.waitLeftSec)}s of stillness`, active: false, collectable: false };
}

/** Level a biome up to `times` levels at once (Shift-click QoL). Returns levels gained. */
function growBiome(b: BiomeDef, times: number): number {
  let grown = 0;
  for (let i = 0; i < times; i++) {
    if (!levelBiome(G.state, b)) break;
    grown++;
  }
  if (grown > 0) {
    sfx.buy();
    refreshDerived();
  }
  return grown;
}

/** Human-readable label for a biome's special effect at a given level. */
function specialLabel(b: BiomeDef, level: number): string {
  const labels: Record<string, string> = {
    clickBonus: `+${fmtPct(level * 0.02)} click power`,
    offlineBonus: `+${fmtPct(level * 0.01)} offline efficiency`,
    costReduction: `-${fmtPct(Math.min(level * 0.01, 0.3))} upgrade costs`,
    researchSpeed: `-${fmtPct(Math.min(level * 0.03, 0.6))} research thresholds`,
    critBonus: `+${fmtPct(level * 0.01)} crit chance`,
    stardustMult: `+${fmtPct(level * 0.05)} Stardust gain`,
    prismLight: `+${fmtPct(level * 0.02)} ALL Hearth production`,
    rimeTemper: `+${fmtPct(level * 0.02)} click & touch power`,
    starweave: `+${fmtPct(level * 0.04)} Stardust gain`,
    twinforge: `+${fmtPct(level * 0.03)} ALL Hearth & Veil production`,
    mirrorlight: `+${fmtPct(level * 0.03)} click & touch power everywhere`,
    dawnweave: `+${fmtPct(level * 0.06)} Stardust gain`,
    mistGlow: `+${fmtPct(level * 0.025)} Lumen production`,
    moonEcho: `+${fmtPct(level * 0.02)} Echo production`,
  };
  return labels[b.specialEffect] ?? "";
}

function buildBiomeCard(b: BiomeDef, grid: HTMLElement, cards: WorldCard[]): void {
  const st = G.state.biomes[b.id];
  const card = document.createElement("div");
  card.className = "world-card" + (st.unlocked ? " unlocked" : " locked");
  card.dataset.biome = b.id;
  card.style.setProperty("--glow", b.theme.glow);

  const canvas = document.createElement("canvas");
  canvas.className = "world-canvas";
  card.appendChild(canvas);
  worldsCanvases.push({ canvas, biome: b });

  const body = document.createElement("div");
  body.className = "world-body";
  card.appendChild(body);

  if (st.unlocked) {
    canvas.classList.add("clickable");
    canvas.title = `Visit ${b.name}`;
    canvas.addEventListener("click", () => {
      ensureAudio();
      openWorldDetail(b);
    });
    body.innerHTML = `
      <div class="world-name clickable" style="color:${b.theme.glow}" title="Visit ${b.name}">${b.name} <span class="world-lvl"></span></div>
      <div class="world-desc">${b.desc}</div>
      <div class="world-prod"></div>
      ${b.quirk ? `<div class="world-quirk" title="${b.quirk.name}: ${b.quirk.desc}"><span class="wq-text"></span><button class="btn small wq-collect hidden">Collect</button></div>` : ""}
      <button class="btn action-btn world-btn">${actionBtn("Grow")}</button>
    `;
    body.querySelector<HTMLElement>(".world-name")!.addEventListener("click", () => {
      ensureAudio();
      openWorldDetail(b);
    });
    const btn = body.querySelector<HTMLButtonElement>(".world-btn")!;
    btn.title = "Shift-click: grow \u00D710";
    btn.addEventListener("click", (e) => {
      ensureAudio();
      const grown = growBiome(b, e.shiftKey ? 10 : 1);
      if (grown > 0) {
        sfx.buy();
        flashBtn(btn);
        const r = btn.getBoundingClientRect();
        floatText(r.left + r.width / 2, r.top, grown > 1 ? `${b.name} grows \u00D7${grown}!` : `${b.name} grows!`, "float-num float-buy");
        updateAll();
      } else {
        sfx.error();
      }
    });
    const collectBtn = body.querySelector<HTMLButtonElement>(".wq-collect");
    collectBtn?.addEventListener("click", () => {
      ensureAudio();
      refreshDerived();
      const got = collectPool(G.state, G.d, b);
      if (got) {
        sfx.collect();
        refreshDerived();
        const r = collectBtn.getBoundingClientRect();
        floatText(r.left + r.width / 2, r.top, `+${fmt(got.amount)} ${RES_NAMES[got.res]}!`, "float-num float-buy");
        updateAll();
        saveState(G.state);
      } else {
        sfx.error();
      }
    });
    // The Seedbook visitor: a sparkling badge over the diorama while a rare
    // specimen is present. Click to catalog it.
    const visitorBtn = document.createElement("button");
    visitorBtn.className = "visitor-btn hidden";
    visitorBtn.innerHTML = "\u2728";
    card.appendChild(visitorBtn);
    visitorBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      ensureAudio();
      const sp = catchVisitor(G.state);
      if (!sp) return;
      refreshDerived();
      sfx.achievement();
      seedView.ring(b.theme.glow);
      floatText(e.clientX, e.clientY, `\u2728 ${sp.name}!`, "float-num float-crit");
      toast(`Seedbook: ${sp.name}`, `${sp.desc} Cataloged \u2014 +0.5% to ALL production, forever (${G.state.seedbook.length}/${SPECIMENS.length}).`, "achieve");
      tabSignature = "";
      updateAll();
      saveState(G.state);
    });
    cards.push({
      biome: b, lvlEl: body.querySelector(".world-lvl"), prodEl: body.querySelector(".world-prod"), btn,
      reqEl: null, quirkEl: body.querySelector(".wq-text"), collectBtn, visitorBtn,
    });
  } else {
    body.innerHTML = `
      <div class="world-name dim">${b.name}</div>
      <div class="world-tease">${b.desc.split(".")[0]}.</div>
      <div class="world-req"></div>
      <button class="btn action-btn world-btn unlock-btn hidden">${actionBtn("Awaken")}</button>
    `;
    const btn = body.querySelector<HTMLButtonElement>(".unlock-btn")!;
    btn.addEventListener("click", () => {
      ensureAudio();
      if (unlockBiome(G.state, b)) {
        sfx.unlock();
        refreshDerived();
        toast("World Awakened!", `${b.name} blooms inside its terrarium.`, "unlock");
        seedView.ring(b.theme.glow);
        rebuildTabs(false);
        tabSignature = "";
        updateAll();
      } else {
        sfx.error();
      }
    });
    cards.push({ biome: b, lvlEl: null, prodEl: null, btn, reqEl: body.querySelector(".world-req"), quirkEl: null, collectBtn: null, visitorBtn: null });
  }
  grid.appendChild(card);
}

function mountWorlds(root: HTMLElement): () => void {
  tabSignature = worldsSignature();
  const s0 = G.state;
  const cards: WorldCard[] = [];

  // --- the Seedbook: a collection log of rare visiting specimens ---
  // Every condition is stated in plain words; nothing is missable forever.
  if (unlockedBiomeCount(s0) >= 2 || s0.seedbook.length > 0) {
    const sb = document.createElement("details");
    sb.className = "seedbook";
    sb.open = s0.flags.seedbookOpen === true;
    sb.addEventListener("toggle", () => { G.state.flags.seedbookOpen = sb.open; });
    const caught = new Set(s0.seedbook);
    const entries = SPECIMENS.map((sp) => {
      const world = BIOME_BY_ID.get(sp.world)!;
      const worldKnown = s0.biomes[sp.world]?.unlocked ?? false;
      if (caught.has(sp.id)) {
        return `<div class="sb-entry caught" style="--glow:${world.theme.glow}">
          <div class="sb-name">\u2728 ${sp.name}</div>
          <div class="sb-world">${world.name}</div>
          <div class="sb-how">${sp.desc}</div>
        </div>`;
      }
      if (!worldKnown) {
        return `<div class="sb-entry unknown">
          <div class="sb-name">Unseen Visitor</div>
          <div class="sb-world">A world yet to wake</div>
          <div class="sb-how">Awaken more worlds to meet their visitors.</div>
        </div>`;
      }
      return `<div class="sb-entry">
        <div class="sb-name">Mystery Visitor</div>
        <div class="sb-world">${world.name}</div>
        <div class="sb-how">${sp.how}</div>
      </div>`;
    }).join("");
    sb.innerHTML = `
      <summary>
        <span class="sb-title">\u2728 The Seedbook</span>
        <span class="sb-count">${s0.seedbook.length}/${SPECIMENS.length} cataloged \u00B7 each grants +0.5% to ALL production</span>
      </summary>
      <p class="sb-help">Rare creatures visit your worlds while the conditions below hold. When one appears,
      a \u2728 badge glows on that world's card \u2014 click it within 75 seconds to catalog the visitor.
      Missed visitors always return; cataloged ones stay through Ascension and Germination.</p>
      <div class="sb-grid">${entries}</div>`;
    root.appendChild(sb);
  }

  // --- worlds for the active constellation only ---
  const seed = seedView.activeSeed;
  const ctx = document.createElement("div");
  ctx.className = "constellation-context";
  ctx.innerHTML = tendingHeaderHTML(seed);
  root.appendChild(ctx);

  let veilBtn: HTMLButtonElement | null = null;
  let veilReqEl: HTMLElement | null = null;
  let crownBtn: HTMLButtonElement | null = null;
  let crownReqEl: HTMLElement | null = null;

  if (seed === "hearth") {
    const grid = document.createElement("div");
    grid.className = "worlds-grid";
    root.appendChild(grid);
    for (const b of biomesForConstellation("hearth")) buildBiomeCard(b, grid, cards);
  } else if (seed === "veil") {
    if (s0.flags.veilUnlocked) {
      const grid = document.createElement("div");
      grid.className = "worlds-grid";
      root.appendChild(grid);
      for (const b of biomesForConstellation("veil")) buildBiomeCard(b, grid, cards);
    } else {
      const card = document.createElement("div");
      card.className = "veil-cross-card";
      if (s0.ascensions === 0) {
        card.innerHTML = `
          <div class="veil-cross-name dim">A veil of starlight hides something vast.</div>
          <div class="world-desc">Perform your first World Ascension to glimpse what waits beyond.</div>`;
      } else {
        card.innerHTML = `
          <div class="veil-cross-name">The Veiled Bloom</div>
          <div class="world-desc">A second constellation, and in it a second seed \u2014 a freshly small bud that must be regrown from nothing. Its worlds craft Lumen, Prism, Rime and Filament\u2026 and they will need your Hearth's strength, as the Hearth will need theirs.</div>
          <div class="world-req"></div>
          <button class="btn action-btn world-btn veil-cross-btn hidden">${actionBtn("Cross")}</button>`;
        veilReqEl = card.querySelector(".world-req");
        veilBtn = card.querySelector<HTMLButtonElement>(".veil-cross-btn");
        veilBtn!.addEventListener("click", async () => {
          ensureAudio();
          const costStr = Object.entries(ECON.veil.cost)
            .map(([res, amt]) => `${icon(res)} ${fmt(amt as number)}`).join(" ");
          const ok = await confirmModal(
            "Cross the Veil?",
            `Pay ${costStr} to plant the <b>Veiled Bloom</b> \u2014 a second seed in a second constellation.<br><br>It begins as a tiny bud that breathes <b>Lumen</b> even at rest. Touch it for more, and grow six new worlds whose resources entwine with the Hearth. The Veil endures forever, even through Ascension.`,
          );
          if (!ok) return;
          if (unlockVeil(G.state)) {
            refreshDerived();
            sfx.ascend();
            toast("The Veil Parts!", "150 Lumen pools at the bud. It drips light while you sleep \u2014 touch it anytime for more.", "ascend");
            switchSeed("veil");
            tabSignature = "";
            updateAll();
            saveState(G.state);
          } else {
            sfx.error();
          }
        });
      }
      root.appendChild(card);
    }
  } else if (seed === "crown") {
    if (crownTeaserVisible(s0)) {
      if (s0.flags.crownUnlocked) {
        const grid = document.createElement("div");
        grid.className = "worlds-grid";
        root.appendChild(grid);
        for (const b of biomesForConstellation("crown")) buildBiomeCard(b, grid, cards);
      } else {
        const card = document.createElement("div");
        card.className = "crown-cross-card";
        card.innerHTML = `
          <div class="crown-cross-name">A third light stirs where both gardens meet.</div>
          <div class="world-desc">Twin constellations resonate \u2014 and something vast wakes beyond the dawn. Its worlds are <b>fusion engines</b>: they drink Hearth Ember and Veil Rime, Echo and Prism, Dew and Filament, Spark and Lumen \u2014 and fuse them into <b>Emberfrost</b>, <b>Dreamglass</b> and pure <b>Radiance</b>.</div>
          <div class="world-req"></div>
          <button class="btn action-btn world-btn crown-cross-btn hidden">${actionBtn("Claim")}</button>`;
        crownReqEl = card.querySelector(".world-req");
        crownBtn = card.querySelector<HTMLButtonElement>(".crown-cross-btn");
        crownBtn!.addEventListener("click", async () => {
          ensureAudio();
          const costStr = Object.entries(ECON.crown.cost)
            .map(([res, amt]) => `${icon(res)} ${fmt(amt as number)}`).join(" ");
          const ok = await confirmModal(
            "Claim the Crown of Dawn?",
            `Pay ${costStr} to plant the <b>Crown of Dawn</b> \u2014 the third and mightiest seed.<br><br>Its worlds are <b>fusion engines</b>: they drink Hearth and Veil resources and forge Emberfrost, Dreamglass and Radiance. The bud pools dawn-light even at rest. Like the Veil, the Crown endures through Ascension.`,
          );
          if (!ok) return;
          if (unlockCrown(G.state)) {
            refreshDerived();
            sfx.ascend();
            ascensionFlash();
            toast("The Dawn Breaks!", "350 Radiance greets the crown-bud. Fusion worlds await \u2014 watch the header for red drain rates.", "ascend");
            switchSeed("crown");
            tabSignature = "";
            updateAll();
            saveState(G.state);
          } else {
            sfx.error();
          }
        });
        root.appendChild(card);
      }
    } else {
      const card = document.createElement("div");
      card.className = "crown-cross-card dim-card";
      card.innerHTML = `
        <div class="crown-cross-name dim">The Crown sleeps beyond the dawn.</div>
        <div class="world-desc">Grow the <b>Veiled Bloom</b> first \u2014 when both gardens hum in resonance, the Crown of Dawn will stir. Switch seeds with the buttons beside the terrarium.</div>`;
      root.appendChild(card);
    }
  }

  const update = (): void => {
    const s = G.state;
    // Seedbook visitor badge: glows on the visited world's card.
    const visiting = currentVisitor(s);
    for (const c of cards) {
      if (!c.visitorBtn) continue;
      const here = visiting?.world === c.biome.id;
      c.visitorBtn.classList.toggle("hidden", !here);
      if (here && visiting) {
        c.visitorBtn.title = `${visiting.name} is visiting! Click to catalog it.`;
      }
    }
    if (veilReqEl && veilBtn) {
      veilReqEl.innerHTML = reqLinesHtml(veilRequirementParts(s));
      const met = veilRequirementMet(s);
      veilBtn.classList.toggle("hidden", !met);
      if (met) {
        const costStr = Object.entries(ECON.veil.cost)
          .map(([res, amt]) => `${icon(res)} ${fmt(amt as number)}`).join(" ");
        veilBtn.querySelector(".cost")!.innerHTML = `Cross the Veil \u2014 ${costStr}`;
        veilBtn.disabled = !canAffordVeil(s);
      }
    }
    if (crownReqEl && crownBtn) {
      crownReqEl.innerHTML = reqLinesHtml(crownRequirementParts(s));
      const met = crownRequirementMet(s);
      crownBtn.classList.toggle("hidden", !met);
      if (met) {
        const costStr = Object.entries(ECON.crown.cost)
          .map(([res, amt]) => `${icon(res)} ${fmt(amt as number)}`).join(" ");
        crownBtn.querySelector(".cost")!.innerHTML = `Claim the Crown \u2014 ${costStr}`;
        crownBtn.disabled = !canAffordCrown(s);
      }
    }
    const engines = s.flags.crownUnlocked ? fusionStatus(s, G.d) : [];
    for (const c of cards) {
      const st = s.biomes[c.biome.id];
      if (st.unlocked && c.lvlEl && c.prodEl && c.btn) {
        c.lvlEl.textContent = `Lv ${st.level}`;
        // fusion engines show their *effective* (throttled) flow
        const eng = engines.find((e) => e.biome === c.biome.id);
        const prods = eng
          ? `${icon(eng.output)} ${fmtRate(eng.outPerSec)}/s`
          : Object.entries(c.biome.baseProduction)
              .map(([res, base]) => `${icon(res)} ${fmtRate((base as number) * st.level * biomeProdMult(G.state, c.biome))}/s`)
              .join(" ");
        const fusion = eng
          ? `<span class="world-fusion${eng.frac < 0.99 ? " starved" : ""}">drinks ${eng.inputs
              .map((i) => `${icon(i.res)} ${fmtRate(i.effective)}/s`)
              .join(" + ")}${eng.frac < 0.99 ? ` \u2014 ${Math.round(eng.frac * 100)}% fed` : ""}</span>`
          : "";
        c.prodEl.innerHTML = `${prods}${fusion}<span class="world-special">${specialLabel(c.biome, st.level)}</span>`;
        if (c.quirkEl) {
          const qs = quirkStatusHtml(c.biome);
          c.quirkEl.innerHTML = qs.html;
          c.quirkEl.parentElement!.classList.toggle("surge", qs.active);
          c.collectBtn?.classList.toggle("hidden", c.biome.quirk?.kind !== "pool");
          if (c.collectBtn && c.biome.quirk?.kind === "pool") {
            const p = poolInfo(s, G.d, c.biome);
            c.collectBtn.disabled = !p || p.amount <= 0;
          }
        }
        if (st.level >= c.biome.maxLevel) {
          setBtnMaxed(c.btn, "Full");
        } else {
          const cost = biomeLevelCost(s, c.biome);
          c.btn.querySelector<HTMLElement>(".btn-verb")!.textContent = "Grow";
          c.btn.disabled = s.resources[cost.res] < cost.amount;
          c.btn.querySelector(".cost")!.innerHTML = `${icon(cost.res)} ${fmt(cost.amount)}`;
        }
      } else if (!st.unlocked && c.reqEl && c.btn) {
        c.reqEl.innerHTML = reqLinesHtml(biomeRequirementParts(s, c.biome));
        const met = biomeRequirementMet(s, c.biome);
        c.btn.classList.toggle("hidden", !met);
        if (met) {
          const costStr = c.biome.unlockCost
            ? Object.entries(c.biome.unlockCost).map(([res, amt]) => `${icon(res)} ${fmt(amt as number)}`).join(" ")
            : "Free";
          const hint = costGardenHint(c.biome.unlockCost);
          c.btn.querySelector<HTMLElement>(".btn-verb")!.textContent = "Awaken";
          c.btn.querySelector(".cost")!.innerHTML = hint
            ? `${costStr}<span class="cost-garden-hint">${hint}</span>`
            : costStr;
          c.btn.disabled = !canAffordBiomeUnlock(s, c.biome);
          c.btn.title = hint ? `Draws from ${hint.replace(/ \u00B7 /g, " and ")} gardens` : "";
        }
      }
    }
  };
  update();
  return update;
}

// ---------------------------------------------------------------------------
// World detail overlay — visit a single terrarium up close
// ---------------------------------------------------------------------------

function closeWorldDetail(): void {
  $("detail-root").innerHTML = "";
  detailBiome = null;
  detailCanvas = null;
  detailUpdater = null;
}

function openWorldDetail(b: BiomeDef): void {
  if (!G.state.biomes[b.id]?.unlocked) return;
  const root = $("detail-root");
  detailBiome = b;
  root.innerHTML = `
    <div class="wd-overlay">
      <div class="wd-panel" style="--glow:${b.theme.glow}">
        <button class="wd-close" title="Close">\u00D7</button>
        <div class="wd-head">
          <div class="wd-name" style="color:${b.theme.glow}">${b.name} <span class="wd-lvl"></span></div>
          <div class="wd-sub">${b.desc}</div>
        </div>
        <div class="wd-canvas-wrap">
          <canvas class="wd-canvas"></canvas>
          <i class="frame-corner fc-tl"></i><i class="frame-corner fc-tr"></i>
          <i class="frame-corner fc-bl"></i><i class="frame-corner fc-br"></i>
        </div>
        <div class="wd-lvl-bar"><div class="wd-lvl-fill"></div></div>
        <div class="wd-grid">
          <div class="wd-cell"><div class="wd-cell-label">Produces</div><div class="wd-prod"></div></div>
          <div class="wd-cell"><div class="wd-cell-label">World Gift</div><div class="wd-special"></div></div>
        </div>
        ${b.quirk ? `
        <div class="wd-quirk-box">
          <div class="wd-cell-label">Living World \u2014 ${b.quirk.name}</div>
          <div class="wd-quirk-desc">${b.quirk.desc}</div>
          <div class="wd-quirk-line"><span class="wd-quirk-status"></span><button class="btn small wd-quirk-collect hidden">Collect</button></div>
        </div>` : ""}
        <div class="wd-fusion-box hidden">
          <div class="wd-cell-label">Fusion Engine</div>
          <div class="wd-fusion"></div>
          <div class="wd-eff-bar"><div class="wd-eff-fill"></div><span class="wd-eff-label"></span></div>
        </div>
        <div class="wd-workings hidden">
          <div class="wd-cell-label">Workings <span class="dim wd-work-hint">\u2014 unique to this world</span></div>
          <div class="wd-work-list"></div>
        </div>
        <button class="btn action-btn wd-grow">${actionBtn("Grow")}</button>
      </div>
    </div>`;

  const overlay = root.querySelector<HTMLElement>(".wd-overlay")!;
  overlay.addEventListener("pointerdown", (e) => {
    if (e.target === overlay) closeWorldDetail();
  });
  root.querySelector(".wd-close")!.addEventListener("click", closeWorldDetail);
  detailCanvas = root.querySelector<HTMLCanvasElement>(".wd-canvas")!;

  const lvlEl = root.querySelector<HTMLElement>(".wd-lvl")!;
  const lvlFill = root.querySelector<HTMLElement>(".wd-lvl-fill")!;
  const prodEl = root.querySelector<HTMLElement>(".wd-prod")!;
  const specialEl = root.querySelector<HTMLElement>(".wd-special")!;
  const fusionBox = root.querySelector<HTMLElement>(".wd-fusion-box")!;
  const fusionEl = root.querySelector<HTMLElement>(".wd-fusion")!;
  const effFill = root.querySelector<HTMLElement>(".wd-eff-fill")!;
  const effLabel = root.querySelector<HTMLElement>(".wd-eff-label")!;
  const growBtn = root.querySelector<HTMLButtonElement>(".wd-grow")!;

  // --- the world's living quirk ---------------------------------------------
  const quirkStatusEl = root.querySelector<HTMLElement>(".wd-quirk-status");
  const quirkCollectBtn = root.querySelector<HTMLButtonElement>(".wd-quirk-collect");
  quirkCollectBtn?.addEventListener("click", () => {
    ensureAudio();
    refreshDerived();
    const got = collectPool(G.state, G.d, b);
    if (got) {
      sfx.collect();
      refreshDerived();
      const r2 = quirkCollectBtn.getBoundingClientRect();
      floatText(r2.left + r2.width / 2, r2.top, `+${fmt(got.amount)} ${RES_NAMES[got.res]}!`, "float-num float-buy");
      detailUpdater?.();
      updateAll();
      saveState(G.state);
    } else {
      sfx.error();
    }
  });

  // --- Workings: this world's private upgrades -----------------------------
  const workRows: {
    w: NonNullable<BiomeDef["workings"]>[number];
    lvlEl: HTMLElement;
    effEl: HTMLElement;
    btn: HTMLButtonElement;
    costEl: HTMLElement;
  }[] = [];
  if (b.workings && b.workings.length > 0) {
    const workBox = root.querySelector<HTMLElement>(".wd-workings")!;
    workBox.classList.remove("hidden");
    hintOnce(
      "workings",
      "World Workings",
      "Each awakened world has two unique Workings here \u2014 private upgrades that deepen its quirk, production, or fusion. Shape them from this visit view.",
    );
    const list = root.querySelector<HTMLElement>(".wd-work-list")!;
    for (const w of b.workings) {
      const row = document.createElement("div");
      row.className = "wd-work-row";
      row.innerHTML = `
        <div class="wd-work-info">
          <div class="wd-work-name">${w.name} <span class="shop-lvl wd-work-lvl"></span></div>
          <div class="wd-work-desc">${w.desc}</div>
          <div class="wd-work-eff"></div>
        </div>
        <button class="btn small action-btn buy-btn">${actionBtn("Shape")}</button>`;
      const btn = row.querySelector<HTMLButtonElement>("button")!;
      btn.addEventListener("click", () => {
        ensureAudio();
        if (buyWorking(G.state, b, w)) {
          sfx.buy();
          flashBtn(btn);
          refreshDerived();
          const r2 = btn.getBoundingClientRect();
          floatText(r2.left + r2.width / 2, r2.top, `${w.name}!`, "float-num float-buy");
          detailUpdater?.();
          updateAll();
        } else {
          sfx.error();
        }
      });
      list.appendChild(row);
      workRows.push({
        w,
        lvlEl: row.querySelector<HTMLElement>(".wd-work-lvl")!,
        effEl: row.querySelector<HTMLElement>(".wd-work-eff")!,
        costEl: row.querySelector<HTMLElement>(".cost")!,
        btn,
      });
    }
  }

  growBtn.title = "Shift-click: grow \u00D710";
  growBtn.addEventListener("click", (e) => {
    ensureAudio();
    const grown = growBiome(b, e.shiftKey ? 10 : 1);
    if (grown > 0) {
      sfx.buy();
      flashBtn(growBtn);
      const r = growBtn.getBoundingClientRect();
      floatText(r.left + r.width / 2, r.top, grown > 1 ? `${b.name} grows \u00D7${grown}!` : `${b.name} grows!`, "float-num float-buy");
      detailUpdater?.();
      updateAll();
    } else {
      sfx.error();
    }
  });

  detailUpdater = () => {
    const s = G.state;
    const st = s.biomes[b.id];
    lvlEl.textContent = `Lv ${st.level} / ${b.maxLevel}`;
    lvlFill.style.width = `${((st.level / b.maxLevel) * 100).toFixed(1)}%`;

    const eng = s.flags.crownUnlocked ? fusionStatus(s, G.d).find((e) => e.biome === b.id) : undefined;
    if (eng) {
      prodEl.innerHTML = `${icon(eng.output)} ${fmtRate(eng.outPerSec)}/s <span class="dim">${RES_NAMES[eng.output]}</span>`;
      fusionBox.classList.remove("hidden");
      fusionEl.innerHTML = eng.inputs
        .map((i) => `<div class="wd-fusion-line${i.sustain < 0.99 ? " bottleneck" : ""}">${icon(i.res)} ${RES_NAMES[i.res]}: \u2212${fmtRate(i.effective)}/s${
          i.effective < i.max - 1e-9 ? ` <span class="dim">(wants ${fmtRate(i.max)}/s)</span>` : ""
        }${i.sustain < 0.99 ? ` <b>\u2190 bottleneck</b>` : ""}</div>`)
        .join("");
      const pct = Math.round(eng.frac * 100);
      effFill.style.width = `${pct}%`;
      effFill.classList.toggle("starved", eng.frac < 0.99);
      effLabel.textContent = eng.frac < 0.99 ? `${pct}% fed \u2014 grow the source worlds!` : "fully fed";
    } else {
      const wm = biomeProdMult(s, b);
      prodEl.innerHTML = Object.entries(b.baseProduction)
        .map(([res, base]) =>
          `${icon(res)} ${fmtRate((base as number) * st.level * wm)}/s <span class="dim">+${fmtRate((base as number) * wm)}/s per level</span>`)
        .join("<br>");
    }
    specialEl.innerHTML = specialLabel(b, st.level) || "<span class='dim'>\u2014</span>";

    for (const r of workRows) {
      const level = workingLevel(s, b, r.w);
      r.lvlEl.textContent = level > 0 ? `Lv ${level}${level >= r.w.maxLevel ? " MAX" : ""}` : "";
      r.effEl.textContent = level > 0 ? workingEffectLabel(r.w, level, b) : "";
      if (level >= r.w.maxLevel) {
        setBtnMaxed(r.btn);
      } else {
        r.btn.querySelector<HTMLElement>(".btn-verb")!.textContent = "Shape";
        const cost = workingCost(s, b, r.w);
        r.btn.disabled = s.resources[r.w.costResource] < cost;
        r.costEl.innerHTML = `${icon(r.w.costResource)} ${fmt(cost)}`;
      }
    }

    if (quirkStatusEl && b.quirk) {
      const qs = quirkStatusHtml(b);
      quirkStatusEl.innerHTML = qs.html;
      quirkStatusEl.parentElement!.parentElement!.classList.toggle("surge", qs.active);
      if (quirkCollectBtn && b.quirk.kind === "pool") {
        quirkCollectBtn.classList.remove("hidden");
        const p = poolInfo(s, G.d, b);
        quirkCollectBtn.disabled = !p || p.amount <= 0;
      }
    }

    if (st.level >= b.maxLevel) {
      setBtnMaxed(growBtn, "Full");
    } else {
      const cost = biomeLevelCost(s, b);
      growBtn.querySelector<HTMLElement>(".btn-verb")!.textContent = "Grow";
      growBtn.disabled = s.resources[cost.res] < cost.amount;
      growBtn.querySelector(".cost")!.innerHTML = `${icon(cost.res)} ${fmt(cost.amount)}`;
    }
  };
  detailUpdater();
}

// ---------------------------------------------------------------------------
// Relics tab
// ---------------------------------------------------------------------------

function relicsSignature(): string {
  return RELICS.map((r) => (relicDiscovered(G.state, r) ? "d" : "h")).join("");
}

function mountRelics(root: HTMLElement): () => void {
  tabSignature = relicsSignature();
  root.innerHTML = `
    <div class="section-title">Relic Archive</div>
    <p class="flavor relic-intro">Echo reveals relics that bend the rules of your atelier.</p>
    <div class="research-bar"><div class="research-fill"></div><span class="research-label"></span></div>
    <div id="relic-list"></div>
  `;
  const list = root.querySelector<HTMLElement>("#relic-list")!;
  const fill = root.querySelector<HTMLElement>(".research-fill")!;
  const label = root.querySelector<HTMLElement>(".research-label")!;

  const rows: { def: (typeof RELICS)[number]; btn: HTMLButtonElement | null; lvlEl: HTMLElement | null; costEl: HTMLElement | null; root: HTMLElement }[] = [];

  for (const r of RELICS) {
    const discovered = relicDiscovered(G.state, r);
    const row = document.createElement("div");
    row.className = "shop-row relic-row" + (discovered ? "" : " shop-tease");
    if (discovered) {
      row.innerHTML = `
        ${emblemTile(iconRelicUrl)}
        <div class="shop-info" title="${r.desc.replace(/"/g, "&quot;")}">
          <div class="shop-name relic-name">${r.name} <span class="shop-lvl"></span></div>
          <div class="shop-stat">${r.desc.split(".")[0]}.</div>
        </div>
        <button class="btn action-btn buy-btn">${actionBtn("Research")}</button>
      `;
      const btn = row.querySelector<HTMLButtonElement>(".buy-btn")!;
      btn.addEventListener("click", () => {
        ensureAudio();
        refreshDerived();
        if (buyRelic(G.state, G.d, r)) {
          sfx.buy();
          flashBtn(btn);
          refreshDerived();
          toast("Relic Attuned", `${r.name} hums with power.`, "unlock");
          updateAll();
        } else {
          sfx.error();
        }
      });
      rows.push({ def: r, btn, lvlEl: row.querySelector(".shop-lvl"), costEl: row.querySelector(".cost"), root: row });
    } else {
      row.innerHTML = `
        ${MYSTERY_TILE}
        <div class="shop-info">
          <div class="shop-name">Undiscovered Relic</div>
          <div class="shop-stat">${fmt(relicResearchThreshold(G.state, r))} lifetime Echo to reveal</div>
        </div>`;
      rows.push({ def: r, btn: null, lvlEl: null, costEl: null, root: row });
    }
    list.appendChild(row);
  }

  const update = (): void => {
    const s = G.state;
    const d = G.d;
    const nextHidden = RELICS.filter((r) => !relicDiscovered(s, r))
      .sort((a, b) => relicResearchThreshold(s, a) - relicResearchThreshold(s, b))[0];
    if (nextHidden) {
      const need = relicResearchThreshold(s, nextHidden);
      fill.style.width = `${Math.min((s.lifetime.echo / Math.max(need, 0.001)) * 100, 100)}%`;
      label.textContent = `Research: ${fmt(s.lifetime.echo)} / ${fmt(need)} lifetime Echo`;
    } else {
      fill.style.width = "100%";
      label.textContent = "All relics discovered";
    }
    for (const row of rows) {
      if (!row.btn || !row.lvlEl || !row.costEl) continue;
      const level = s.relics[row.def.id] ?? 0;
      row.lvlEl.textContent = level > 0 ? `Lv ${level}/${row.def.maxLevel}` : `/${row.def.maxLevel}`;
      if (level >= row.def.maxLevel) {
        setBtnMaxed(row.btn);
      } else {
        row.btn.querySelector<HTMLElement>(".btn-verb")!.textContent = "Research";
        const cost = relicCost(s, d, row.def);
        row.costEl.innerHTML = `${icon(row.def.costResource)} ${fmt(cost)}`;
        row.btn.disabled = s.resources[row.def.costResource] < cost;
      }
      row.root.classList.toggle("afford", !row.btn.disabled);
    }
  };
  update();
  return update;
}

// ---------------------------------------------------------------------------
// Attunement tab
// ---------------------------------------------------------------------------

function attuneSignature(): string {
  return `${G.state.attunement ?? "none"}|${G.state.attunement2 ?? "none"}`;
}

function attuneBtnLabel(chosen: boolean, slotsLeft: number): string {
  if (chosen) return "Attuned";
  if (slotsLeft > 0) return "Choose Path";
  return "Ascend to Change";
}

function mountAttune(root: HTMLElement): () => void {
  tabSignature = attuneSignature();
  const s = G.state;
  const twin = trialDone(s, "fading");
  const slotsLeft = (): number => (twin ? 2 : 1) - [s.attunement, s.attunement2].filter(Boolean).length;
  root.innerHTML = `
    <div class="section-title">Attunements</div>
    <p class="flavor attune-intro">${
      twin
        ? "Two paths may hum at once until your next Ascension."
        : "One path binds your atelier until your next Ascension."
    }</p>
    <div class="attune-grid"></div>
  `;
  const grid = root.querySelector<HTMLElement>(".attune-grid")!;
  const cards: { id: string; btn: HTMLButtonElement; card: HTMLElement }[] = [];
  for (const a of ATTUNEMENTS) {
    const chosen = s.attunement === a.id || s.attunement2 === a.id;
    const card = document.createElement("div");
    card.className = "attune-card" + (chosen ? " chosen" : "");
    const slots = slotsLeft();
    card.innerHTML = `
      ${emblemTile(ATTUNE_ICONS[a.id] ?? iconSynergyUrl)}
      <div class="attune-body">
        <div class="attune-name">${a.name}</div>
        <div class="attune-tagline">${a.desc.split(".")[0]}.</div>
      </div>
      <button class="btn attune-btn">${attuneBtnLabel(chosen, slots)}</button>
    `;
    const btn = card.querySelector<HTMLButtonElement>(".attune-btn")!;
    btn.disabled = chosen || slots <= 0;
    if (!chosen && slots <= 0) {
      btn.title = "World Ascension clears attunement — ascend to choose anew.";
    }
    btn.addEventListener("click", async () => {
      ensureAudio();
      if (s.attunement === a.id || s.attunement2 === a.id || slotsLeft() <= 0) return;
      const second = s.attunement !== null;
      const ok = await confirmModal(
        `Attune to ${a.name}${second ? " as your second path" : ""}?`,
        `${a.desc}<br><br>This choice is locked until your next World Ascension.${
          !second && twin ? "<br><br>The Twin Soul lets you choose a second path afterwards." : ""
        }`,
      );
      if (ok) {
        if (second) s.attunement2 = a.id;
        else s.attunement = a.id;
        refreshDerived();
        sfx.unlock();
        toast("Attuned!", `Your atelier now follows ${a.name}.`, "unlock");
        tabSignature = "";
        mountActiveTab();
      }
    });
    grid.appendChild(card);
    cards.push({ id: a.id, btn, card });
  }
  const update = (): void => {
    const slots = slotsLeft();
    for (const c of cards) {
      const chosen = G.state.attunement === c.id || G.state.attunement2 === c.id;
      c.card.classList.toggle("chosen", chosen);
      c.btn.textContent = attuneBtnLabel(chosen, slots);
      c.btn.disabled = chosen || slots <= 0;
    }
  };
  update();
  return () => {
    if (attuneSignature() !== tabSignature) {
      tabSignature = "";
      mountActiveTab();
    } else {
      update();
    }
  };
}

// ---------------------------------------------------------------------------
// Ascension tab
// ---------------------------------------------------------------------------

function mountAscend(root: HTMLElement): () => void {
  tabSignature = "ascend";
  root.innerHTML = `
    <div class="section-title">World Ascension</div>
    <div class="ascend-box">
      <div class="ascend-hero">
        <div class="ascend-hero-glow"></div>
        <div class="ascend-potential"></div>
        <p class="ascend-tagline">Release this universe into eternal light.</p>
      </div>
      <div class="ascend-detail"></div>
      <details class="ascend-keeps-details">
        <summary>What carries forward</summary>
        <div class="ascend-keeps">
          <div class="keep keep-yes"><span class="keep-glyph">\u2726</span> Stardust, Star Chart, achievements, Veil &amp; Crown gardens</div>
          <div class="keep keep-no"><span class="keep-glyph">\u25CB</span> Hearth resources, upgrades, worlds, relics, attunement</div>
        </div>
      </details>
      <button class="btn ascend-btn">${actionBtn("Ascend")}</button>
    </div>
    <div class="trial-banner hidden">
      <div class="trial-banner-head">
        <span class="trial-banner-name"></span>
        <button class="btn small trial-abandon">Abandon</button>
      </div>
      <div class="trial-banner-goal"></div>
      <div class="trial-banner-bar"><div class="trial-banner-fill"></div></div>
    </div>
    <div class="trials-wrap hidden">
      <div class="section-title">Trials of the Gardener</div>
      <p class="flavor trials-intro">Ascend into a Trial — bent rules, permanent rewards.</p>
      <div class="trial-grid"></div>
    </div>
    <div class="section-title chart-title">The Star Chart</div>
    <p class="flavor chart-intro">Permanent gifts forged from Stardust. Spent grains still count toward your passive bonus.</p>
    <div class="chart-balance"></div>
    <div class="chart-map-wrap"></div>
    <div class="chart-detail-panel">
      <div class="chart-detail"></div>
      <div class="chart-milestones"></div>
      <button class="btn chart-buy-btn">${actionBtn("Chart")}</button>
    </div>
  `;
  const potEl = root.querySelector<HTMLElement>(".ascend-potential")!;
  const detEl = root.querySelector<HTMLElement>(".ascend-detail")!;
  const btn = root.querySelector<HTMLButtonElement>(".ascend-btn")!;

  // --- the Star Chart -------------------------------------------------------
  const balEl = root.querySelector<HTMLElement>(".chart-balance")!;
  const mapWrap = root.querySelector<HTMLElement>(".chart-map-wrap")!;
  const detailEl = root.querySelector<HTMLElement>(".chart-detail")!;
  const milestonesEl = root.querySelector<HTMLElement>(".chart-milestones")!;
  const chartBuyBtn = root.querySelector<HTMLButtonElement>(".chart-buy-btn")!;
  let selectedChartId = STAR_CHART.find((n) => chartAvailable(G.state, n) && chartLevel(G.state, n.id) === 0)?.id
    ?? STAR_CHART.find((n) => chartLevel(G.state, n.id) > 0)?.id
    ?? "dawn_soil";
  const chartMap = buildChartMap(mapWrap, (id) => {
    selectedChartId = id;
    chartMap.select(id);
    update();
  });
  chartMap.select(selectedChartId);
  chartBuyBtn.addEventListener("click", () => {
    ensureAudio();
    const n = STAR_CHART.find((x) => x.id === selectedChartId);
    if (!n || !buyChartNode(G.state, n)) {
      sfx.error();
      return;
    }
    sfx.ascend();
    refreshDerived();
    const r = chartBuyBtn.getBoundingClientRect();
    floatText(r.left + r.width / 2, r.top, `\u2726 ${n.name}`, "float-num float-buy");
    toast("Star Charted!", `${n.name} \u2014 ${n.desc}`, "ascend");
    updateAll();
    saveState(G.state);
  });

  // --- Trials of the Gardener ----------------------------------------------
  const trialsWrap = root.querySelector<HTMLElement>(".trials-wrap")!;
  const trialGrid = root.querySelector<HTMLElement>(".trial-grid")!;
  const banner = root.querySelector<HTMLElement>(".trial-banner")!;
  const bannerName = banner.querySelector<HTMLElement>(".trial-banner-name")!;
  const bannerGoal = banner.querySelector<HTMLElement>(".trial-banner-goal")!;
  const bannerFill = banner.querySelector<HTMLElement>(".trial-banner-fill")!;
  banner.querySelector<HTMLButtonElement>(".trial-abandon")!.addEventListener("click", async () => {
    ensureAudio();
    const t = activeTrialDef(G.state);
    if (!t) return;
    const ok = await confirmModal(
      `Abandon the ${t.name}?`,
      "The bent rules lift and this becomes an ordinary run. No reward \u2014 but no loss either. You can attempt the Trial again at your next Ascension.",
    );
    if (ok) {
      abandonTrial(G.state);
      refreshDerived();
      toast("Trial abandoned", "The garden breathes normally again.", "info");
      updateAll();
      saveState(G.state);
    }
  });
  const trialEls: { t: TrialDef; card: HTMLElement; btn: HTMLButtonElement; statusEl: HTMLElement }[] = [];
  TRIALS.forEach((t, idx) => {
    const card = document.createElement("div");
    card.className = "trial-card";
    const goalText = t.goal.type === "runSpark"
      ? `${Math.round(t.goal.fracOfBest * 100)}% of best Spark this run`
      : t.goal.type === "events"
        ? `${t.goal.count} Bloom Events in one run`
        : `${t.goal.worlds} worlds at level ${t.goal.level}`;
    card.innerHTML = `
      <div class="trial-head">
        <div class="trial-icon-tile"><span>${TRIAL_GLYPHS[idx] ?? "\u2738"}</span></div>
        <div class="trial-head-text">
          <div class="trial-name">${t.name}</div>
          <div class="trial-goal">Goal: ${goalText}</div>
        </div>
      </div>
      <div class="trial-desc">${t.desc}</div>
      <div class="trial-reward"><span class="trial-reward-name">\u2738 ${t.reward.name}</span> \u2014 ${t.reward.desc}</div>
      <button class="btn trial-btn">${actionBtn("Begin")}</button>`;
    const tBtn = card.querySelector<HTMLButtonElement>(".trial-btn")!;
    const statusEl = tBtn.querySelector<HTMLElement>(".btn-verb")!;
    tBtn.addEventListener("click", async () => {
      ensureAudio();
      refreshDerived();
      if (!trialAvailable(G.state, t) || !canAscend(G.state, G.d)) return;
      const gain = stardustPotential(G.state, G.d);
      const ok = await confirmModal(
        `Ascend into the ${t.name}?`,
        `<i>"${t.flavor}"</i><br><br>${t.desc}<br><br>You gain ${icon("stardust")} <b>${gain} Stardust</b> as usual, but the next universe grows under these rules until the goal is met.<br><br><b>Reward:</b> ${t.reward.name} \u2014 ${t.reward.desc}`,
      );
      if (!ok) return;
      const earned = ascendIntoTrial(G.state, G.d, t);
      refreshDerived();
      sfx.ascend();
      ascensionFlash();
      toast(`The ${t.name} begins`, `+${earned} Stardust. ${t.desc}`, "ascend");
      comboStacks = 0;
      rebuildTabs(false);
      switchTab("upgrades");
      saveState(G.state);
    });
    trialGrid.appendChild(card);
    trialEls.push({ t, card, btn: tBtn, statusEl });
  });

  // --- The Germination & the Grove -------------------------------------------
  const germWrap = document.createElement("div");
  germWrap.className = "germ-wrap hidden";
  germWrap.innerHTML = `
    <div class="section-title">The Germination</div>
    <p class="flavor">The final work \u2014 and the outermost loop. Pour everything the three constellations can make into a new Worldseed, choose its Blessing, and give it back to the dark. Nothing resets; each seedling joins your Grove and blesses the atelier forever. Every next Worldseed is four times as hungry.</p>
    <div class="germ-grove hidden">
      <div class="germ-grove-title">The Grove</div>
      <div class="germ-grove-row"></div>
    </div>
    <div class="germ-box">
      <div class="germ-reqs"></div>
      <div class="germ-costs"></div>
      <div class="germ-bless-title">Choose this Worldseed's Blessing</div>
      <div class="germ-bless"></div>
      <button class="btn germ-btn">Germinate</button>
    </div>`;
  root.appendChild(germWrap);
  const germReqs = germWrap.querySelector<HTMLElement>(".germ-reqs")!;
  const germCosts = germWrap.querySelector<HTMLElement>(".germ-costs")!;
  const germBtn = germWrap.querySelector<HTMLButtonElement>(".germ-btn")!;
  const germGrove = germWrap.querySelector<HTMLElement>(".germ-grove")!;
  const germGroveRow = germWrap.querySelector<HTMLElement>(".germ-grove-row")!;
  const germBless = germWrap.querySelector<HTMLElement>(".germ-bless")!;
  let chosenBlessing = BLESSINGS[0].id;
  const blessBtns: { id: string; el: HTMLElement }[] = [];
  for (const b of BLESSINGS) {
    const card = document.createElement("div");
    card.className = "germ-bless-card" + (b.id === chosenBlessing ? " picked" : "");
    card.innerHTML = `
      <div class="germ-bless-name">${b.glyph} ${b.name} <span class="germ-bless-lvl"></span></div>
      <div class="germ-bless-desc">${b.desc}</div>`;
    card.addEventListener("click", () => {
      chosenBlessing = b.id;
      for (const x of blessBtns) x.el.classList.toggle("picked", x.id === b.id);
    });
    germBless.appendChild(card);
    blessBtns.push({ id: b.id, el: card });
  }
  germBtn.addEventListener("click", async () => {
    ensureAudio();
    if (!germinationRequirementMet(G.state) || !canAffordGermination(G.state)) return;
    const first = G.state.germinations === 0;
    const bless = BLESSINGS.find((b) => b.id === chosenBlessing)!;
    const ok = await confirmModal(
      first ? "Perform the Germination?" : `Raise Worldseed #${G.state.germinations + 1}?`,
      `Everything listed will be consumed. A new Worldseed \u2014 grown from your three gardens \u2014 leaves your atelier forever, carrying the <b>${bless.name}</b>:<br><br>${bless.desc}`,
    );
    if (!ok) return;
    if (germinate(G.state, chosenBlessing)) {
      refreshDerived();
      sfx.ascend();
      ascensionFlash();
      if (first) {
        void infoModal(
          "The New Garden",
          `<p><i>You carry the seed past the last terrarium, past the glass, past the gardens\u2019 light \u2014 and let it go.</i></p>
           <p><i>Somewhere beyond the Crown of Dawn, something vast and gentle begins to grow. It will never know your name. It doesn't need to.</i></p>
           <p>Its <b>${bless.name}</b> settles over your atelier, forever. And the Grove has room for more \u2014 every world you keep growing here grows the next seedling out there.</p>
           <p class="dim">Thank you for playing Worldseed Atelier. Gardens don't end; they continue.</p>`,
          "Keep growing",
        );
      } else {
        void infoModal(
          `Worldseed #${G.state.germinations} released`,
          `<p><i>Another small universe slips into the dark, trailing your light.</i></p>
           <p>The <b>${bless.name}</b> joins the Grove's chorus. The next Worldseed will ask for four times as much.</p>`,
          "Tend the Grove",
        );
      }
      updateAll();
      saveState(G.state);
    }
  });

  btn.addEventListener("click", async () => {
    ensureAudio();
    refreshDerived();
    const gain = stardustPotential(G.state, G.d);
    if (!canAscend(G.state, G.d)) return;
    const trialWarning = G.state.activeTrial
      ? `<br><br><b>\u26A0 The ${activeTrialDef(G.state)?.name} is unfinished</b> \u2014 it dissolves with this universe (you can attempt it again later).`
      : "";
    const mandateBonus = mandateStardustBonusPct(G.state);
    const mandateNote = mandateBonus > 0
      ? `<br><br><b>Mandate fulfilled</b> — +${fmtPct(mandateBonus)} bonus Stardust this Ascension.`
      : G.state.runMandate && !G.state.mandateComplete
        ? `<br><br><span class="dim">Your run Mandate is unfinished — no bonus Stardust.</span>`
        : "";
    const ok = await confirmModal(
      "Perform World Ascension?",
      `You will gain ${icon("stardust")} <b>${gain} Stardust</b> (+${fmtPct(
        (effectiveStardust(G.state.lifetime.stardust + gain) - effectiveStardust(G.state.lifetime.stardust)) *
          ECON.stardustProductionBonus,
      )} permanent production).<br><br>This universe will dissolve. Are you ready?${trialWarning}${mandateNote}`,
    );
    if (!ok) return;
    const earned = ascend(G.state, G.d);
    refreshDerived();
    sfx.ascend();
    ascensionFlash();
    const gift = runGiftDef(G.state);
    const omen = omenDef(G.state);
    const mandate = runMandateDef(G.state);
    const varietyBits = [
      gift ? `\u2728 ${gift.name}` : "",
      omen ? `\u263D ${omen.name}` : "",
      mandate ? `\u2691 ${mandate.name}` : "",
    ].filter(Boolean).join(" \u00B7 ");
    toast(
      "World Ascended!",
      `+${earned} Stardust shimmers in the void.${varietyBits ? `<br><span class="dim">${varietyBits}</span>` : ""}`,
      "ascend",
    );
    comboStacks = 0;
    rebuildTabs(false);
    switchTab("upgrades");
    saveState(G.state);
  });

  const update = (): void => {
    const s = G.state;
    const d = G.d;
    const pot = stardustPotential(s, d);
    potEl.innerHTML = `${icon("stardust", 28)} <b>${pot}</b> <span class="ascend-potential-label">Stardust</span>`;
    const next = pot + 1;
    const needed = ECON.prestigeDivisor * Math.pow(next / Math.max(d.stardustGainMult, 0.01), 2);
    detEl.innerHTML =
      pot >= ECON.minAscensionStardust
        ? `Each Stardust grants <b>+${fmtPct(ECON.stardustProductionBonus)}</b> to all production, forever${
            s.lifetime.stardust >= STARDUST_SOFTCAP ? " (tapering gently beyond 500 grains)" : ""
          }. Next Stardust at ${fmt(needed)} Spark earned this run.${
            s.runMandate && !s.activeTrial
              ? s.mandateComplete
                ? `<br><span class="run-mandate-done">\u2691 Mandate complete — +${fmtPct(mandateStardustBonusPct(s))} Stardust bonus included above.</span>`
                : (() => {
                    const m = runMandateDef(s);
                    const p = mandateProgress(s);
                    if (!m || !p) return "";
                    return `<br><span class="run-mandate-active">\u2691 ${m.name}: ${p.label} ${fmt(p.current)}/${fmt(p.goal)} (+${fmtPct(m.bonusStardustPct)} if done)</span>`;
                  })()
              : ""
          }`
        : `Requires at least <b>${ECON.minAscensionStardust}</b> Stardust potential. Earn ${fmt(ECON.prestigeDivisor * Math.pow(ECON.minAscensionStardust / Math.max(d.stardustGainMult, 0.01), 2))} Spark this run.`;
    btn.disabled = !canAscend(s, d);
    const ascendVerb = btn.querySelector<HTMLElement>(".btn-verb")!;
    ascendVerb.textContent = canAscend(s, d) ? "Ascend" : "Not Yet";
    btn.querySelector<HTMLElement>(".btn-cost")!.textContent = canAscend(s, d) ? "" : `${pot}/${ECON.minAscensionStardust}`;

    balEl.innerHTML = `${icon("stardust", 18)} <b>${fmt(s.resources.stardust)}</b> Stardust to spend \u00B7 <span class="dim">${fmt(s.lifetime.stardust)} ever forged</span>`;
    updateChartMap(chartMap, s, selectedChartId);
    const sel = STAR_CHART.find((x) => x.id === selectedChartId)!;
    detailEl.innerHTML = chartDetailHtml(s, sel);
    const level = chartLevel(s, sel.id);
    const owned = level > 0 && !sel.repeatCostMult;
    const avail = chartAvailable(s, sel);
    const cost = chartCost(s, sel);
    const costEl = chartBuyBtn.querySelector<HTMLElement>(".btn-cost")!;
    const verbEl = chartBuyBtn.querySelector<HTMLElement>(".btn-verb")!;
    milestonesEl.classList.toggle("hidden", sel.id !== "deep_sky");
    if (sel.id === "deep_sky") {
      milestonesEl.innerHTML = DEEPSKY_MILESTONES.map((m) => {
        const reached = level >= m.depth;
        return `<div class="chart-milestone${reached ? " reached" : ""}" title="${m.desc}">
          ${reached ? "\u2726" : "\u25CB"} <b>Depth ${m.depth}: ${m.name}</b> \u2014 ${reached ? m.desc : `${m.desc} <span class="dim">(${m.depth - level} more depth${m.depth - level > 1 ? "s" : ""})</span>`}
        </div>`;
      }).join("");
    }
    if (owned) {
      chartBuyBtn.disabled = true;
      verbEl.textContent = "Charted";
      costEl.innerHTML = "\u2726";
      chartBuyBtn.title = "";
    } else if (avail) {
      chartBuyBtn.disabled = s.resources.stardust < cost;
      verbEl.textContent = sel.repeatCostMult ? "Deepen" : "Chart";
      costEl.innerHTML = `${icon("stardust")} ${fmt(cost)}`;
      chartBuyBtn.title = s.resources.stardust < cost
        ? `Costs ${fmt(cost)} Stardust \u2014 you hold ${fmt(s.resources.stardust)}. Ascend to forge more.`
        : "";
    } else {
      const req = STAR_CHART.find((x) => x.id === sel.requires);
      chartBuyBtn.disabled = true;
      verbEl.textContent = "Awaiting";
      costEl.textContent = "";
      chartBuyBtn.title = sel.requiresAll
        ? "Chart all three branch capstones first \u2014 the Deep Sky opens when the chart is complete."
        : req ? `Chart "${req.name}" first \u2014 nodes unlock down each branch.` : "";
    }

    // --- trials ---
    trialsWrap.classList.toggle("hidden", !trialsUnlocked(s));
    const active = activeTrialDef(s);
    banner.classList.toggle("hidden", !active);
    if (active) {
      const info = trialGoalInfo(s);
      bannerName.textContent = `\u2741 ${active.name} \u2014 in progress`;
      if (info) {
        bannerGoal.textContent = `${info.label}: ${fmt(info.current)} / ${fmt(info.target)}`;
        bannerFill.style.width = `${(info.frac * 100).toFixed(1)}%`;
      }
    }
    if (trialsUnlocked(s)) {
      for (const e of trialEls) {
        const done = trialDone(s, e.t.id);
        const avail = trialAvailable(s, e.t);
        const isActive = s.activeTrial === e.t.id;
        e.card.classList.toggle("done", done);
        e.card.classList.toggle("locked", !done && !avail && !isActive);
        e.card.classList.toggle("active", isActive);
        if (done) {
          e.btn.disabled = true;
          e.statusEl.textContent = "Completed";
          e.btn.querySelector<HTMLElement>(".btn-cost")!.textContent = "\u2738";
        } else if (isActive) {
          e.btn.disabled = true;
          e.statusEl.textContent = "In progress\u2026";
          e.btn.querySelector<HTMLElement>(".btn-cost")!.textContent = "";
        } else if (avail) {
          e.btn.disabled = !canAscend(s, d) || s.activeTrial !== null;
          e.statusEl.textContent = "Begin Trial";
          e.btn.querySelector<HTMLElement>(".btn-cost")!.textContent = "";
          e.btn.title = canAscend(s, d) ? "" : "Requires enough progress for a normal Ascension first.";
        } else {
          e.btn.disabled = true;
          e.statusEl.textContent = "Awaiting";
          e.btn.querySelector<HTMLElement>(".btn-cost")!.textContent = "";
          const idx = TRIALS.indexOf(e.t);
          e.btn.title = idx > 0 ? `Complete the ${TRIALS[idx - 1].name} first.` : "";
        }
      }
    }

    // --- germination & the Grove ---
    germWrap.classList.toggle("hidden", !germinationVisible(s));
    if (germinationVisible(s)) {
      germGrove.classList.toggle("hidden", s.germinations === 0);
      if (s.germinations > 0) {
        germGroveRow.innerHTML = BLESSINGS.flatMap((b) => {
          const n = blessingLevel(s, b.id);
          return Array.from({ length: n }, () =>
            `<span class="germ-seedling" title="${b.name} \u2014 ${b.desc}">${b.glyph}</span>`);
        }).join("") +
          `<span class="germ-grove-count">${s.germinations} seedling${s.germinations === 1 ? "" : "s"} growing beyond the dark</span>`;
      }
      germReqs.innerHTML = germinationParts(s).map((p) => {
        const ok = p.current >= p.needed;
        return `<div class="germ-req ${ok ? "met" : ""}">${ok ? "\u2713" : "\u25CB"} ${p.label}: ${fmt(p.current)} / ${fmt(p.needed)}</div>`;
      }).join("");
      germCosts.innerHTML = Object.entries(germinationCost(s)).map(([res, amt]) => {
        const ok = s.resources[res as ResourceKey] >= (amt as number);
        return `<span class="germ-cost ${ok ? "met" : ""}">${icon(res as ResourceKey)} ${fmt(amt as number)}</span>`;
      }).join("");
      for (const x of blessBtns) {
        const n = blessingLevel(s, x.id);
        const lvlEl = x.el.querySelector<HTMLElement>(".germ-bless-lvl")!;
        lvlEl.textContent = n > 0 ? `\u00D7${n}` : "";
      }
      germBtn.textContent = s.germinations === 0 ? "Germinate" : `Raise Worldseed #${s.germinations + 1}`;
      germBtn.disabled = !germinationRequirementMet(s) || !canAffordGermination(s);
    }
  };
  update();
  return update;
}

/** Big moment: a Trial's goal was just met (called from the main loop). */
export function announceTrialComplete(t: TrialDef): void {
  sfx.ascend();
  ascensionFlash();
  void infoModal(
    `${t.name} \u2014 Complete!`,
    `<p><i>"${t.flavor}"</i></p>
     <p>The bent rules lift. Your reward is permanent:</p>
     <p><b>\u2738 ${t.reward.name}</b><br>${t.reward.desc}</p>`,
    "Claim it",
  );
  rebuildTabs(false);
}

function ascensionFlash(): void {
  const el = document.createElement("div");
  el.id = "ascend-flash";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------------------------------------------------------------------------
// Achievements tab
// ---------------------------------------------------------------------------

function mountAchievements(root: HTMLElement): () => void {
  tabSignature = String(G.state.achievements.length);
  const earned = new Set(G.state.achievements);
  root.innerHTML = `
    <div class="section-title">Achievements <span class="dim">${earned.size}/${ACHIEVEMENTS.length}</span></div>
    <div class="achieve-grid"></div>
  `;
  const grid = root.querySelector<HTMLElement>(".achieve-grid")!;
  const bars: { a: AchievementDef; fill: HTMLElement; label: HTMLElement }[] = [];
  for (const a of ACHIEVEMENTS) {
    const has = earned.has(a.id);
    const card = document.createElement("div");
    card.className = "achieve-card" + (has ? " earned" : "");
    const prog = has ? 1 : achievementProgress(G.state, a);
    const barHtml = !has && prog > 0
      ? `<div class="ach-bar"><div class="ach-fill" style="width:${(prog * 100).toFixed(1)}%"></div></div><span class="ach-pct">${Math.floor(prog * 100)}%</span>`
      : "";
    card.innerHTML = `
      <div class="achieve-icon">${has ? "\u2605" : "\u2606"}</div>
      <div class="achieve-body">
        <div class="achieve-name">${a.name}</div>
        <div class="shop-desc">${a.desc}</div>
        ${a.bonus ? `<div class="achieve-bonus">Bonus: +${fmtPct(a.bonus.value)} ${bonusLabel(a.bonus.type)}</div>` : ""}
        ${barHtml}
      </div>
    `;
    grid.appendChild(card);
    if (barHtml) {
      bars.push({
        a,
        fill: card.querySelector<HTMLElement>(".ach-fill")!,
        label: card.querySelector<HTMLElement>(".ach-pct")!,
      });
    }
  }
  return () => {
    if (String(G.state.achievements.length) !== tabSignature) {
      mountActiveTab();
      return;
    }
    for (const b of bars) {
      const prog = achievementProgress(G.state, b.a);
      b.fill.style.width = `${(prog * 100).toFixed(1)}%`;
      b.label.textContent = `${Math.floor(prog * 100)}%`;
    }
  };
}

function bonusLabel(type: string): string {
  const labels: Record<string, string> = {
    clickPower: "click power", globalMult: "all production", idleMult: "idle production",
    resourceMult: "resource gain", stardustBonus: "Stardust gain", eventBonus: "event rewards",
    critChance: "crit chance", offlineEff: "offline efficiency",
  };
  return labels[type] ?? type;
}

// ---------------------------------------------------------------------------
// Stats tab
// ---------------------------------------------------------------------------

function mountStats(root: HTMLElement): () => void {
  tabSignature = "stats";
  root.innerHTML = `<div class="section-title">Statistics</div><div class="stats-list"></div>`;
  const list = root.querySelector<HTMLElement>(".stats-list")!;
  const update = (): void => {
    const s = G.state;
    const d = G.d;
    const att = ATTUNEMENTS.find((a) => a.id === s.attunement);
    const stats: [string, string][] = [
      ["Spark per click", fmt(d.clickPower + d.sparkPerSec * d.clickIdleFraction)],
      ["Spark per second", fmtRate(d.sparkPerSec)],
      ["Dew per second", fmtRate(d.dewPerSec)],
      ["Ember per second", fmtRate(d.emberPerSec)],
      ["Echo per second", fmtRate(d.echoPerSec)],
      ...(s.flags.veilUnlocked
        ? ([
            ["Lumen per touch", fmt(d.lumenPerClick)],
            ["Lumen per second", fmtRate(d.lumenPerSec)],
            ["Prism per second", fmtRate(d.prismPerSec)],
            ["Rime per second", fmtRate(d.rimePerSec)],
            ["Filament per second", fmtRate(d.filamentPerSec)],
          ] as [string, string][])
        : []),
      ...(s.flags.crownUnlocked
        ? ((): [string, string][] => {
            const engines = fusionStatus(s, d);
            const out = (res: ResourceKey): number =>
              engines.filter((e) => e.output === res).reduce((a, e) => a + e.outPerSec, 0);
            return [
              ["Radiance per touch", fmt(d.radiancePerClick)],
              ["Radiance per second", fmtRate(d.radiancePerSec + out("radiance"))],
              ["Emberfrost per second", fmtRate(out("emberfrost"))],
              ["Dreamglass per second", fmtRate(out("dreamglass"))],
              ...engines.map((e): [string, string] => [
                `${BIOME_BY_ID.get(e.biome)?.name ?? e.biome} engine`,
                e.frac < 0.99 ? `${Math.round(e.frac * 100)}% fed` : "fully fed",
              ]),
            ];
          })()
        : []),
      ["Crit chance", fmtPct(d.critChance)],
      ["Global multiplier", fmtMult(d.globalMult)],
      ["Spark earned (this run)", fmt(s.run.spark)],
      ["Spark earned (all time)", fmt(s.lifetime.spark)],
      ["Total clicks", fmt(s.lifetime.clicks)],
      ["Critical clicks", fmt(s.lifetime.crits)],
      ["Bloom Events", fmt(s.lifetime.events)],
      ...(s.lifetime.confluences > 0
        ? ([["Confluences witnessed", fmt(s.lifetime.confluences)]] as [string, string][])
        : []),
      ...(s.lifetime.goldenSeeds > 0
        ? ([["Golden seeds caught", fmt(s.lifetime.goldenSeeds)]] as [string, string][])
        : []),
      ...(s.lifetime.petalsCaught > 0
        ? ([["Petals caught", fmt(s.lifetime.petalsCaught)]] as [string, string][])
        : []),
      ...(s.seedbook.length > 0
        ? ([["Seedbook specimens", `${s.seedbook.length}/${SPECIMENS.length}`]] as [string, string][])
        : []),
      ...((): [string, string][] => {
        const rows: [string, string][] = [];
        const g = runGiftDef(s);
        if (g) rows.push(["Spark Gift", `${g.name} (${g.summary})`]);
        const o = omenDef(s);
        if (o) rows.push(["This run's Omen", `${o.name} (${o.summary})`]);
        const m = runMandateDef(s);
        if (m) {
          const p = mandateProgress(s);
          rows.push([
            "Run Mandate",
            s.mandateComplete
              ? `${m.name} — complete (+${fmtPct(m.bonusStardustPct)} Stardust)`
              : `${m.name} (${p ? `${p.current}/${p.goal}` : m.desc})`,
          ]);
        }
        return rows;
      })(),
      ["Playtime", fmtTime(s.playtimeSec)],
      ["Ascensions", String(s.ascensions)],
      ["Stardust held", fmt(s.resources.stardust)],
      ["Worlds awakened", `${unlockedBiomeCount(s)}/${BIOMES.length}`],
      ["Offline rate", `${fmtPct(d.offlineEff)} for up to ${fmtTime(d.offlineCapSec)}`],
      ["Attunement", [att?.name, ATTUNEMENTS.find((a) => a.id === s.attunement2)?.name]
        .filter(Boolean).join(" + ") || "None"],
      ["Trials completed", `${s.trials.length}/${TRIALS.length}`],
      ...(s.germinations > 0
        ? ([["Worldseeds germinated", String(s.germinations)]] as [string, string][])
        : []),
      ["Build leaning", buildLeaning(d)],
    ];
    list.innerHTML = stats
      .map(([k, v]) => `<div class="stat-row"><span>${k}</span><b>${v}</b></div>`)
      .join("");
  };
  update();
  return update;
}

// ---------------------------------------------------------------------------
// Settings tab
// ---------------------------------------------------------------------------

function mountSettings(root: HTMLElement): () => void {
  tabSignature = "settings";
  const s = G.state;
  root.innerHTML = `
    <div class="section-title">Settings</div>
    <div class="settings-list">
      <div class="setting-card">
        <label class="setting-row"><span>Sound effects</span><input type="checkbox" id="set-sfx" ${s.settings.sfx ? "checked" : ""}><span class="toggle-track" aria-hidden="true"></span></label>
        <label class="setting-row slider"><span>Effects volume</span><span class="vol-wrap"><input type="range" id="set-sfx-vol" min="0" max="1" step="0.05" value="${s.settings.sfxVol}"><span class="vol-val" id="set-sfx-vol-val">${Math.round(s.settings.sfxVol * 100)}%</span></span></label>
      </div>
      <div class="setting-card">
        <label class="setting-row"><span>Ambient music</span><input type="checkbox" id="set-amb" ${s.settings.ambient ? "checked" : ""}><span class="toggle-track" aria-hidden="true"></span></label>
        <label class="setting-row slider"><span>Music volume</span><span class="vol-wrap"><input type="range" id="set-amb-vol" min="0" max="1" step="0.05" value="${s.settings.ambVol}"><span class="vol-val" id="set-amb-vol-val">${Math.round(s.settings.ambVol * 100)}%</span></span></label>
      </div>
      <div class="setting-card setting-actions">
        <div class="setting-row"><span>Replay the tutorial</span><button class="btn small action-btn" id="btn-tutorial" title="Walk through the intro again \u2014 the basics, the resource bar, upgrades, worlds, goals and the Handbook.">${actionBtn("Replay")}</button></div>
        <div class="setting-row"><span>Manual save</span><button class="btn small action-btn" id="btn-save">${actionBtn("Save")}</button></div>
        <div class="setting-row"><span>Export save</span><button class="btn small action-btn" id="btn-export">${actionBtn("Copy")}</button></div>
        <div class="setting-row"><span>Import save</span><button class="btn small action-btn" id="btn-import">${actionBtn("Paste")}</button></div>
        <div class="setting-row danger"><span>Reset all progress</span><button class="btn small danger action-btn" id="btn-reset">${actionBtn("Reset")}</button></div>
      </div>
    </div>
    <p class="flavor about">Worldseed Atelier \u2014 a cozy-cosmic idle garden. Art and audio generated procedurally.</p>
  `;
  root.querySelector<HTMLInputElement>("#set-sfx")!.addEventListener("change", (e) => {
    s.settings.sfx = (e.target as HTMLInputElement).checked;
    sfx.enabled = s.settings.sfx;
  });
  root.querySelector<HTMLInputElement>("#set-amb")!.addEventListener("change", (e) => {
    s.settings.ambient = (e.target as HTMLInputElement).checked;
    ensureAudio();
    ambient.setEnabled(s.settings.ambient);
  });
  root.querySelector<HTMLInputElement>("#set-sfx-vol")!.addEventListener("input", (e) => {
    s.settings.sfxVol = Number((e.target as HTMLInputElement).value);
    root.querySelector("#set-sfx-vol-val")!.textContent = `${Math.round(s.settings.sfxVol * 100)}%`;
    ensureAudio();
    sfx.setVolume(s.settings.sfxVol);
    sfx.click(false); // instant preview of the new level
  });
  root.querySelector<HTMLInputElement>("#set-amb-vol")!.addEventListener("input", (e) => {
    s.settings.ambVol = Number((e.target as HTMLInputElement).value);
    root.querySelector("#set-amb-vol-val")!.textContent = `${Math.round(s.settings.ambVol * 100)}%`;
    ensureAudio();
    ambient.setVolume(s.settings.ambVol);
  });
  root.querySelector("#btn-tutorial")!.addEventListener("click", () => {
    ensureAudio();
    replayIntroTutorial();
  });
  root.querySelector("#btn-save")!.addEventListener("click", () => {
    saveState(s);
    toast("Saved", "Your atelier is preserved.", "info");
  });
  root.querySelector("#btn-export")!.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(exportSave(s));
      toast("Exported", "Save copied to clipboard.", "info");
    } catch {
      toast("Export failed", "Clipboard unavailable.", "info");
    }
  });
  root.querySelector("#btn-import")!.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      const loaded = importSave(text);
      if (loaded) {
        lockSaves();
        location.reload();
      } else {
        toast("Import failed", "That doesn't look like a valid save.", "info");
      }
    } catch {
      toast("Import failed", "Clipboard unavailable.", "info");
    }
  });
  root.querySelector("#btn-reset")!.addEventListener("click", async () => {
    const ok = await confirmModal(
      "Reset everything?",
      "All progress, Stardust, and achievements will be erased forever. This cannot be undone.",
    );
    if (ok) {
      lockSaves();
      wipeSave();
      location.reload();
    }
  });
  return () => {};
}

// ---------------------------------------------------------------------------
// Goals / click-stats / buffs
// ---------------------------------------------------------------------------

function updateGoals(): void {
  const goals = getGoals(G.state, G.d);
  $("goals").innerHTML = goals
    .map(
      (g) => `
      <div class="goal">
        <div class="goal-top"><span>${g.label}</span><span class="dim">${Math.floor(g.progress * 100)}%</span></div>
        <div class="goal-bar"><div class="goal-fill" style="width:${(g.progress * 100).toFixed(1)}%"></div></div>
      </div>`,
    )
    .join("");
}

function updateClickStats(): void {
  const d = G.d;
  const seed = seedView.activeSeed;
  if (seed === "veil") {
    $("click-stats").innerHTML =
      `${icon("lumen")} <b>${fmt(d.lumenPerClick)}</b> per touch &nbsp;\u2022&nbsp; <b>${fmtRate(d.lumenPerSec)}</b>/s` +
      (d.critChance > 0 ? ` &nbsp;\u2022&nbsp; ${fmtPct(d.critChance)} crit` : "");
  } else if (seed === "crown") {
    let radianceRate = d.radiancePerSec;
    for (const eng of fusionStatus(G.state, d)) if (eng.output === "radiance") radianceRate += eng.outPerSec;
    $("click-stats").innerHTML =
      `${icon("radiance")} <b>${fmt(d.radiancePerClick)}</b> per touch &nbsp;\u2022&nbsp; <b>${fmtRate(radianceRate)}</b>/s` +
      (d.critChance > 0 ? ` &nbsp;\u2022&nbsp; ${fmtPct(d.critChance)} crit` : "");
  } else {
    const effClick = d.clickPower + d.sparkPerSec * d.clickIdleFraction;
    $("click-stats").innerHTML =
      `${icon("spark")} <b>${fmt(effClick)}</b> per click &nbsp;\u2022&nbsp; <b>${fmtRate(d.sparkPerSec)}</b>/s` +
      (d.critChance > 0 ? ` &nbsp;\u2022&nbsp; ${fmtPct(d.critChance)} crit` : "");
  }

  const value = seedStageValue(G.state, seed);
  const idx = seedStageIndex(value, seed);
  const prog = seedStageProgress(value, seed);
  const final = idx >= 3;
  $("stage-line").innerHTML = `
    <span class="stage-name">${seedStageName(idx, seed)}</span>
    ${final ? "" : `<div class="stage-bar"><div class="stage-fill" style="width:${(prog * 100).toFixed(1)}%"></div></div><span class="stage-hint">next form</span>`}
  `;
}

function updateBuffs(): void {
  const now = Date.now();
  const buffs = G.state.buffs.filter((b) => b.endsAt > now);
  $("buffbar").innerHTML = buffs
    .map((b) => `<div class="buff-chip">${b.name} <span>${Math.ceil((b.endsAt - now) / 1000)}s</span></div>`)
    .join("");
}

/** Gift, Omen, and Mandate for this run — shown beneath the seed. */
let omenLineSig = "";
let mandateDoneSig = false;
function updateOmen(): void {
  const el = $("omen-line");
  const s = G.state;
  if (s.activeTrial) {
    el.classList.add("hidden");
    return;
  }
  const gift = runGiftDef(s);
  const omen = omenDef(s);
  const mandate = runMandateDef(s);
  if (s.mandateComplete && !mandateDoneSig && mandate) {
    mandateDoneSig = true;
    toast("Mandate fulfilled!", `${mandate.name} — +${fmtPct(mandate.bonusStardustPct)} Stardust when you Ascend.`, "ascend");
  }
  if (!s.mandateComplete) mandateDoneSig = false;
  const sig = `${gift?.id ?? ""}|${omen?.id ?? ""}|${mandate?.id ?? ""}|${s.mandateComplete}|${canRerollOmen(s)}|${mandateProgress(s)?.current ?? 0}`;
  if (sig === omenLineSig) return;
  omenLineSig = sig;
  if (!gift && !omen && !mandate) {
    el.classList.add("hidden");
    return;
  }
  el.classList.remove("hidden");
  if (runVarietyUnlocked(s)) {
    hintOnce(
      "runVariety",
      "Each run is different now",
      "After your first Ascension, every run rolls a Spark Gift (starter bonus), an Omen (boon + bane), and a Mandate (optional challenge for bonus Stardust). All three show beneath the seed.",
    );
  }
  if (omen) {
    hintOnce(
      "omens",
      "An Omen colors this run",
      "Each run begins under an Omen — one boon, one bane, shown under the seed in plain words. Lean into the boon, or pick the Attunement that cancels the bane.",
    );
  }
  const parts: string[] = [];
  if (gift) {
    parts.push(`<span class="run-gift" title="${gift.flavor}">\u2728 ${gift.name}: ${gift.summary}</span>`);
  }
  if (omen) {
    const grand = omen.grand ? " run-omen-grand" : "";
    parts.push(
      `<span class="run-omen${grand}" title="${omen.flavor}">\u263D ${omen.name}: ${omen.summary}</span>` +
      (canRerollOmen(s) ? `<button class="omen-reroll" title="The Augur's Lens: reroll this run's Omen (once per run)">\u21BB</button>` : ""),
    );
  }
  if (mandate) {
    const p = mandateProgress(s);
    const done = s.mandateComplete;
    parts.push(
      `<span class="run-mandate${done ? " run-mandate-done" : ""}" title="${mandate.flavor}">\u2691 ${mandate.name}${
        done ? " \u2014 complete!" : p ? `: ${p.current}/${p.goal}` : ""
      } (+${fmtPct(mandate.bonusStardustPct)})</span>`,
    );
  }
  el.innerHTML = parts.join('<span class="run-mod-sep">\u00B7</span>');
  el.querySelector<HTMLButtonElement>(".omen-reroll")?.addEventListener("click", async () => {
    ensureAudio();
    const ok = await confirmModal(
      "Read the sky again?",
      "The Augur's Lens rerolls this run's Omen. Once per run — the second reading is final.",
    );
    if (!ok) return;
    const next = rerollOmen(G.state);
    if (next) {
      refreshDerived();
      sfx.unlock();
      toast(next.name, `${next.flavor} \u2014 ${next.summary}`, "info");
      updateAll();
      saveState(G.state);
    }
  });
}

// ---------------------------------------------------------------------------
// Rituals bar
// ---------------------------------------------------------------------------

const RITUAL_GLYPHS: Record<string, string> = {
  emberwake: "\u{1F702}", rootsong: "\u266B", stillglass: "\u2746", dawnfire: "\u2600",
};

let ritualSig = "";
let ritualEls: { r: RitualDef; btn: HTMLButtonElement; sub: HTMLElement }[] = [];

function updateRituals(): void {
  const s = G.state;
  const unlocked = RITUALS.filter((r) => ritualUnlocked(s, r));
  const bar = $("ritual-bar");
  bar.classList.toggle("hidden", unlocked.length === 0);
  if (unlocked.length === 0) return;
  if (unlocked.length >= 1 && !G.state.flags.tut_ctx_rituals) {
    queueContextTutorial("rituals");
  }
  hintOnce(
    "rituals",
    "Rituals unlocked",
    "New pill buttons under the buff bar! A Ritual spends a chunk of one resource for a timed boost, then rests on a cooldown. Hover a pill to see exactly what it does.",
  );

  const bellkeeper = deepSkyMilestone(s, "bellkeeper");
  const sig = unlocked.map((r) => r.id).join(",") + (bellkeeper ? `|bell:${s.autoRitual}` : "");
  if (sig !== ritualSig) {
    ritualSig = sig;
    ritualEls = [];
    bar.innerHTML = "";
    // The Bellkeeper (Deep Sky depth 8): a toggle that casts ready rituals
    // automatically. The Storm Bell stays manual — summoning is a choice.
    if (bellkeeper) {
      hintOnce(
        "bellkeeper",
        "The Bellkeeper awakens",
        "Deep Sky depth 8! A new toggle in the ritual bar can cast rituals for you when they are ready. The Storm Bell stays manual \u2014 use it to summon events and engineer Confluences.",
      );
      const tog = document.createElement("button");
      tog.className = "ritual-btn bell-toggle" + (s.autoRitual ? " ready" : "");
      tog.title = "The Bellkeeper (Deep Sky depth 8): when ON, rituals cast themselves the moment they are ready and affordable. The Storm Bell is never auto-rung \u2014 summoning events stays your call.";
      tog.innerHTML = `
        <span class="ritual-glyph">\u2699</span>
        <span class="ritual-text">
          <span class="ritual-name">Bellkeeper</span>
          <span class="ritual-sub">${s.autoRitual ? "auto: ON" : "auto: off"}</span>
        </span>`;
      tog.addEventListener("click", () => {
        ensureAudio();
        s.autoRitual = !s.autoRitual;
        sfx.unlock();
        toast("The Bellkeeper", s.autoRitual ? "Rituals now cast themselves when ready (except the Storm Bell)." : "Rituals are back in your hands.", "info");
        ritualSig = "";
        updateRituals();
        saveState(s);
      });
      bar.appendChild(tog);
    }
    for (const r of unlocked) {
      const btn = document.createElement("button");
      btn.className = "ritual-btn";
      btn.title = `${r.name}: ${r.desc}\nCost: about ${r.cost.seconds}s of your calm ${RES_NAMES[r.cost.res]} production (surges don't inflate it). Cooldown: ${fmtTime(r.cooldownSec)}.`;
      btn.innerHTML = `
        <span class="ritual-glyph">${RITUAL_GLYPHS[r.id] ?? "\u2726"}</span>
        <span class="ritual-text">
          <span class="ritual-name">${r.name.replace("Rite of ", "")}</span>
          <span class="ritual-sub"></span>
        </span>`;
      btn.addEventListener("click", () => {
        ensureAudio();
        refreshDerived();
        if (castRitual(G.state, r)) {
          sfx.ritual();
          refreshDerived();
          const rect = btn.getBoundingClientRect();
          floatText(rect.left + rect.width / 2, rect.top, r.name, "float-num float-crit");
          toast(r.name, r.desc, "event");
          updateAll();
          saveState(G.state);
        } else {
          sfx.error();
        }
      });
      bar.appendChild(btn);
      ritualEls.push({ r, btn, sub: btn.querySelector<HTMLElement>(".ritual-sub")! });
    }
  }

  const silenced = activeTrialDef(s)?.mods.noRituals === true;
  for (const e of ritualEls) {
    const cdLeft = ritualCooldownLeft(s, e.r);
    const active = s.buffs.some((b) => b.id === `ritual_${e.r.id}` && b.endsAt > Date.now());
    if (silenced) {
      e.btn.disabled = true;
      e.btn.classList.remove("ready");
      e.sub.textContent = "silenced\u2026";
    } else if (active) {
      e.btn.disabled = true;
      e.btn.classList.remove("ready");
      e.sub.textContent = "active\u2026";
    } else if (cdLeft > 0) {
      e.btn.disabled = true;
      e.btn.classList.remove("ready");
      e.sub.textContent = fmtTime(cdLeft / 1000);
    } else {
      const cost = ritualCost(G.state, e.r);
      const afford = s.resources[cost.res] >= cost.amount;
      e.btn.disabled = !afford;
      e.btn.classList.toggle("ready", afford);
      e.sub.innerHTML = `${icon(cost.res, 12)} ${fmt(cost.amount)}`;
    }
  }
}

function updateCombo(): void {
  const comboOn = G.state.biomes.thunderbloom?.unlocked === true;
  const active = comboOn && comboStacks > 1 && performance.now() - lastClickAt < ECON.comboWindowMs * 1.5;
  comboEl.classList.toggle("show", active);
  if (active) {
    const mult = 1 + Math.min(comboStacks * 0.04, ECON.comboMaxBonus);
    comboEl.textContent = `Combo ${fmtMult(mult)}`;
  }
}

// ---------------------------------------------------------------------------
// Toasts, floats, modals
// ---------------------------------------------------------------------------

export function toast(title: string, body: string, kind: "info" | "unlock" | "achieve" | "ascend" | "event"): void {
  const wrap = $("toasts");
  const el = document.createElement("div");
  el.className = `toast toast-${kind}`;
  const icons: Record<string, string> = { info: "\u2726", unlock: "\u2738", achieve: "\u2605", ascend: "\u2727", event: "\u2604" };
  el.innerHTML = `
    <div class="toast-frame">
      <span class="toast-corner tl"></span><span class="toast-corner tr"></span>
      <span class="toast-corner bl"></span><span class="toast-corner br"></span>
      <div class="toast-inner">
        <div class="toast-icon">${icons[kind]}</div>
        <div><div class="toast-title">${title}</div><div class="toast-body">${body}</div></div>
      </div>
    </div>`;
  wrap.appendChild(el);
  while (wrap.children.length > 4) wrap.firstChild?.remove();
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 400);
  }, 4200);
}

/** BlackouT Games studio splash on launch. */
export function playStudioSplash(onDone: () => void): void {
  const HOLD_MS = 6200;
  const FADE_OUT_MS = 900;
  const el = document.createElement("div");
  el.className = "studio-splash";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", "BlackouT Games");
  el.tabIndex = 0;
  el.innerHTML = `
    <div class="studio-splash-vignette"></div>
    <div class="studio-splash-stars" aria-hidden="true"></div>
    <div class="studio-splash-mark">
      <div class="studio-eclipse" aria-hidden="true">
        <div class="studio-eclipse-glow"></div>
        <div class="studio-eclipse-core"></div>
        <div class="studio-eclipse-ring"></div>
        <div class="studio-eclipse-rays"></div>
      </div>
      <div class="studio-wordmark">
        <span class="studio-name">Black<span class="studio-accent">ouT</span></span>
        <span class="studio-tag">Games</span>
      </div>
    </div>
    <div class="studio-splash-skip">Click to continue</div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  const finish = (): void => {
    if (el.classList.contains("out")) return;
    el.classList.add("out");
    setTimeout(() => {
      el.remove();
      onDone();
    }, FADE_OUT_MS);
  };
  setTimeout(finish, HOLD_MS);
  el.addEventListener("click", finish, { once: true });
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") finish();
  }, { once: true });
}

/** Brief cinematic on brand-new saves before the intro tutorial. */
export function playOpeningMoment(onDone: () => void): void {
  const el = document.createElement("div");
  el.className = "boot-moment";
  el.innerHTML = `
    <div class="boot-moment-glow"></div>
    <div class="boot-moment-text">
      <div class="boot-moment-line">Something stirs in the glass\u2026</div>
      <div class="boot-moment-sub">Touch the Worldseed</div>
    </div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  const finish = (): void => {
    if (el.classList.contains("out")) return;
    el.classList.add("out");
    setTimeout(() => {
      el.remove();
      onDone();
    }, 700);
  };
  setTimeout(finish, 3200);
  el.addEventListener("click", finish, { once: true });
}

export function floatText(x: number, y: number, text: string, cls: string): void {
  const layer = $("float-layer");
  const el = document.createElement("div");
  el.className = cls;
  el.textContent = text;
  el.style.left = `${x + (Math.random() * 24 - 12)}px`;
  el.style.top = `${y - 10}px`;
  layer.appendChild(el);
  while (layer.children.length > 30) layer.firstChild?.remove();
  setTimeout(() => el.remove(), 1300);
}

// ---------------------------------------------------------------------------
// The Gardener's Handbook — plain-words explanations, gated by progression
// ---------------------------------------------------------------------------

interface HandbookEntry { title: string; show: () => boolean; body: () => string; }

/** Event id → display name for handbook tables. */
const EVENT_NAME = new Map(EVENTS.map((e) => [e.id, e.name]));

const HANDBOOK: HandbookEntry[] = [
  {
    title: "The Three Eras",
    show: () => true,
    body: () => {
      const e = worldEra(G.state);
      const row = (n: 1 | 2 | 3) =>
        `<tr${n === e ? ' style="color:var(--gold-bright)"' : ""}><td><b>${ERA_INFO[n].name}</b></td><td>${ERA_INFO[n].tagline}</td></tr>`;
      return `
      <p>Your Worldseed lives one long journey through three eras. The world around it
      transforms as it grows \u2014 and the era never regresses, even when you Ascend.</p>
      <table class="hb-table">
        <tr><th>Era</th><th>What it is</th></tr>
        ${row(1)}${row(2)}${row(3)}
      </table>
      <p>You are currently in <b>${ERA_INFO[e].name}</b>. The era advances with your
      <i>lifetime</i> Spark, so every run carries you closer to Yggdrasil.</p>
      <p>The grown tree always sheds <b>fruit</b>; summoned spirits gather it \u2014 ground-spirits
      on the asteroid, winged kin in the sky, cosmic beings among the galaxies.</p>`;
    },
  },
  {
    title: "Systems at a Glance",
    show: () => true,
    body: () => `
      <p>Everything in Worldseed Atelier, in one breath. Pages below go deeper.</p>
      <table class="hb-table">
        <tr><th>System</th><th>Where</th><th>What it does</th></tr>
        <tr><td><b>Click / Grow</b></td><td>Seed + Worlds tab</td><td>Spark and resources; level worlds to strengthen them</td></tr>
        <tr><td><b>Living Worlds</b></td><td>World cards</td><td>Each world has one quirk (pools, surges, stillness\u2026)</td></tr>
        <tr><td><b>Bloom Events</b></td><td>Buff chips above seed</td><td>Timed bonuses; catch falling stars for Spark</td></tr>
        <tr><td><b>Confluences</b></td><td>Automatic on overlap</td><td>Two events at once fuse into something stronger</td></tr>
        <tr><td><b>Rituals</b></td><td>Pills under buff bar</td><td>Spend a resource chunk for a big timed boost</td></tr>
        <tr><td><b>Run variety</b></td><td>Under the seed (run 2+)</td><td>Spark Gift, Omen (boon + bane), and optional Mandate for bonus Stardust</td></tr>
        <tr><td><b>Seedbook</b></td><td>Top of Worlds tab</td><td>Catalog rare visitors (+0.5% production each)</td></tr>
        <tr><td><b>Letters</b></td><td>Handbook + toasts</td><td>Worlds write at levels 10 / 25 / 40</td></tr>
        <tr><td><b>Living Garden</b></td><td>On the seed canvas</td><td>Sproutlings, moss spirits, petals, fireflies — Growth &amp; Synergy upgrades fill the dome</td></tr>
        <tr><td><b>Golden Seedfall</b></td><td>Tumbles on the dome</td><td>Rare click jackpot \u2014 catch it for Spark + crits</td></tr>
        <tr><td><b>Ascension</b></td><td>Ascension tab</td><td>Reset Hearth for Stardust; chart permanent stars</td></tr>
        <tr><td><b>Deep Sky</b></td><td>Star Chart bottom</td><td>Infinite +5% depths; Bellkeeper &amp; Night Warden milestones</td></tr>
        <tr><td><b>Trials</b></td><td>Ascension tab</td><td>Challenge runs with permanent mechanic rewards</td></tr>
        <tr><td><b>The Grove</b></td><td>Ascension tab</td><td>Repeat Germination \u2014 release Worldseeds with a Blessing</td></tr>
      </table>
      <p class="dim">Press <b>?</b> any time. One-time hint toasts explain each system the first moment it appears.</p>`,
  },
  {
    title: "The Loop",
    show: () => true,
    body: () => `
      <p><b>Click the Worldseed</b> to release Spark. Spend Spark on <b>Upgrades</b> and
      <b>Sproutlings</b> (they click for you), then <b>awaken worlds</b> \u2014 each one
      produces a new resource and changes how the garden grows.</p>
      <p>When numbers slow down, check <b>Next Goals</b> under the seed: it always points
      at the best 2\u20133 things to chase.</p>`,
  },
  {
    title: "Resources",
    show: () => true,
    body: () => {
      const rows = (Object.keys(RES_HELP) as ResourceKey[])
        .filter((r) => resourceVisible(r))
        .map((r) => `<div class="hb-res">${icon(r, 16)}<div>${RES_HELP[r].replace(/\n/g, "<br>")}</div></div>`)
        .join("");
      return `<p>Hover any chip in the top bar for the same notes. Discovered so far:</p>${rows}`;
    },
  },
  {
    title: "Worlds & Growing",
    show: () => true,
    body: () => `
      <p>Worlds live in the <b>Worlds tab</b>. <b>Awaken</b> one to start its production,
      then press <b>Grow</b> to level it (Shift-click grows \u00D710). Each level makes more
      and strengthens that world's special effect.</p>
      <p><b>Click any awakened world</b> \u2014 its card art or its orbiting orb around the
      seed \u2014 to open its detail view, where its two unique <b>Workings</b> upgrades live.
      Workings survive Ascension within their constellation.</p>`,
  },
  {
    title: "Living Worlds (Quirks)",
    show: () => true,
    body: () => `
      <p>Every world has <b>one living mechanic</b>, shown as a line on its card:</p>
      <p><b>Surges</b> \u2014 some worlds periodically flare (the Foundry runs White-Hot,
      the Cradle blooms, the Hollows ring, the Tundra thaws). Production or clicks
      multiply for a few seconds; the card glows while it lasts.</p>
      <p><b>Pools</b> \u2014 the Lagoon, the Library and the Loom slowly bank their resource
      between visits. Press <b>Collect</b> before the pool fills to waste nothing.</p>
      <p><b>Static Charge</b> \u2014 every seed touch charges Thunderbloom Peaks; at full
      charge a lightning burst lands with a storm of guaranteed crits.</p>
      <p><b>The Quiet</b> \u2014 leave all seeds untouched for 45s and the Singularity
      lifts ALL production until your next touch. Idle players are rewarded for idling.</p>
      <p>Crown worlds' living mechanic is their <b>fusion engine</b>.</p>`,
  },
  {
    title: "Bloom Events",
    show: () => G.state.lifetime.events > 0 || G.state.run.spark >= ECON.eventUnlockRunSpark,
    body: () => `
      <p>Every couple of minutes something stirs: catch a <b>falling star</b> for a Spark
      burst, or enjoy a timed buff (shown as a glowing chip above the seed). Later worlds
      bring their own events \u2014 the Crown's <b>Fusion Overdrive</b> runs your engines for
      free for 30 seconds.</p>`,
  },
  {
    title: "Confluences",
    show: () => G.state.lifetime.events > 0 || G.state.run.spark >= ECON.eventUnlockRunSpark,
    body: () => {
      const rows = CONFLUENCES.map((c) => {
        const a = EVENT_NAME.get(c.pair[0]) ?? c.pair[0];
        const b = EVENT_NAME.get(c.pair[1]) ?? c.pair[1];
        return `<tr><td>${a} + ${b}</td><td><b>${c.name}</b></td><td>${c.desc}</td></tr>`;
      }).join("");
      return `
      <p>When two Bloom Events are active <b>at the same time</b>, they fuse. Named pairs
      become a <b>Confluence</b> \u2014 both parents are consumed and replaced by something
      strictly stronger. Any other overlap hums a gentle <b>Resonance</b>: +50% production
      while both hold.</p>
      <table class="hb-table">
        <tr><th>Pair</th><th>Fusion</th><th>Effect</th></tr>
        ${rows}
      </table>
      <p><b>Starstorm:</b> catch a Falling Star during Thunder Bloom and it shatters into
      ${STARSTORM_SPLIT} extra stars.</p>
      <p>Overlaps are rare by chance \u2014 the <b>Storm Bell</b> ritual (Tempest Trial reward)
      summons an event on demand. Ring it while another event runs to engineer a Confluence.</p>`;
    },
  },
  {
    title: "Run variety",
    show: () => runVarietyUnlocked(G.state),
    body: () => `
      <p>From your second run onward, every normal Ascension rolls three layers of variety:</p>
      <ul>
        <li><b>Spark Gift</b> — a random starter bonus (resources, Sproutling, early Bloom Event…)</li>
        <li><b>Omen</b> — one boon + one bane for the whole run (shown under the seed)</li>
        <li><b>Mandate</b> — an optional challenge; complete it before Ascending for bonus Stardust</li>
      </ul>
      <p>Every 5th Ascension, a rare <b>Grand Omen</b> may roll instead. Trial runs skip all three —
      Trials bend the rules enough on their own.</p>
      <p>The Star Chart's <b>Augur's Lens</b> node lets you reroll the Omen once per run.</p>`,
  },
  {
    title: "The Living Garden",
    show: () => (G.state.upgrades.petal_drift ?? 0) > 0 || (G.state.upgrades.moss_familiar ?? 0) > 0 || G.state.upgrades.sproutling > 0 || (G.state.upgrades.root_garden ?? 0) > 0,
    body: () => `
      <p>The dome is meant to feel alive — like Ori wandering a glowing forest.</p>
      <p><b>Sproutlings</b> orbit the tree. <b>Growth upgrades</b> (Moss Familiar, Gleam Collector, Spore Drifter, Lantern Wisp)
      each add wandering spirits with light trails <i>and</i> passive Spark/s.</p>
      <p><b>Root Garden</b> blooms flowers and moss across the soil; it also condenses Dew.</p>
      <p><b>Petal Drift</b> sends petals falling — <b>click a petal</b> to catch bonus Spark.
      <b>Spirit Attendants</b> are ethereal wisps that collect petals for you.</p>
      <p><b>Verdant Communion</b> ties it all together: each distinct <i>kind</i> of life in your dome
      multiplies all Hearth production — so a varied, beautiful garden is also your strongest one.</p>
      <p>After Glassreef: <b>Lagoon Petals</b> adds Dew to catches. After Emberclock: Ember too.
      After Moonmoth: <b>Moth Echo</b> whispers Echo.</p>
      <p><b>Morning Mist</b> lets clicks condense Dew even before the Lagoon opens.</p>`,
  },
  {
    title: "Golden Seedfall",
    show: () => G.state.lifetime.goldenSeeds > 0 || G.state.lifetime.clicks >= 200,
    body: () => `
      <p>Rarely (about 1 click in 400), the Worldseed sheds a <b>golden seed</b> that
      tumbles down the dome. Catch it within ${GOLDEN_SEED_CATCH_SEC} seconds for a large
      Spark burst <i>and</i> 6 seconds of guaranteed critical clicks. Purely a gift \u2014
      missing one costs nothing.</p>`,
  },
  {
    title: "Rituals",
    show: () => RITUALS.some((r) => ritualUnlocked(G.state, r)),
    body: () => `
      <p>The pill buttons under the buff bar. A Ritual spends a stockpile of one resource
      for a strong timed boost, then rests on a cooldown of several minutes.</p>
      <p>The price is <b>about two minutes of your current production</b>, so it is always
      affordable if you save up \u2014 and never trivial. Cast one right before a big push.</p>
      <p>Deep Sky depth 8 wakes <b>the Bellkeeper</b>: a toggle that casts rituals for you
      the moment they are ready. The Storm Bell is never auto-rung \u2014 summoning events
      stays your call (see <i>Confluences</i>).</p>`,
  },
  {
    title: "The Seedbook",
    show: () => unlockedBiomeCount(G.state) >= 2 || G.state.seedbook.length > 0,
    body: () => `
      <p>At the top of the Worlds tab. Each world is home to <b>two rare creatures</b> that
      only visit while a specific condition holds \u2014 a full bloom, a brimming tidepool,
      a perfect stillness. Every condition is written out in plain words in the book
      itself; nothing is a guessing game.</p>
      <p>When a visitor arrives you get a toast, and a \u2728 badge glows on that world's
      card for <b>75 seconds</b>. Click it to catalog the creature: <b>+0.5% to ALL
      production each, forever</b> (they survive Ascension and Germination). Missed
      visitors are never lost \u2014 they return whenever their condition holds again.</p>
      <p>Cataloged so far: <b>${G.state.seedbook.length}/${SPECIMENS.length}</b>.</p>`,
  },
  {
    title: "Letters from the Worlds",
    show: () => arrivedLetters(G.state).length > 0,
    body: () => {
      const seen = new Set(G.state.lettersSeen);
      const letters = arrivedLetters(G.state).filter((l) => seen.has(l.id));
      const byWorld = new Map<string, typeof letters>();
      for (const l of letters) {
        if (!byWorld.has(l.world)) byWorld.set(l.world, []);
        byWorld.get(l.world)!.push(l);
      }
      const blocks = [...byWorld.entries()].map(([world, ls]) => {
        const b = BIOME_BY_ID.get(world)!;
        const items = ls.map((l) => `<p class="hb-letter">\u201C${l.text}\u201D <span class="dim">(Lv ${l.atLevel})</span></p>`).join("");
        return `<div class="hb-letter-world" style="color:${b.theme.glow}">${b.name}</div>${items}`;
      }).join("");
      return `
      <p>Worlds write to you when they reach <b>level 10, 25 and 40</b> \u2014 the same
      milestones where their orbiting orb visibly flourishes. ${LETTERS.length} letters
      exist; you have received <b>${letters.length}</b>.</p>${blocks}`;
    },
  },
  {
    title: "Attunements",
    show: () => G.state.attunement !== null || unlockedBiomeCount(G.state) >= 2,
    body: () => `
      <p>A one-time playstyle choice (Worlds tab): clicking, idling, crit-and-events, or
      automation. It locks until your next Ascension, so pick what matches how you actually
      play. There is no wrong choice \u2014 each one is simply a different lean.</p>`,
  },
  {
    title: "Ascension & Stardust",
    show: () => G.state.ascensions > 0 || G.state.lifetime.spark >= 100_000,
    body: () => `
      <p>Ascending resets your Hearth run (worlds, upgrades, resources) and forges
      <b>Stardust</b>. Every grain ever forged permanently boosts all production \u2014
      this counts <i>lifetime</i> Stardust, so spending it never weakens you.
      Beyond 500 grains the bonus keeps growing but tapers gently, so the deep
      game is won through the Star Chart, the Veil and the Crown rather than
      Stardust alone.</p>
      <p><b>Kept through Ascension:</b> Stardust, the Star Chart, relics, achievements,
      the Veil and the Crown. <b>Reset:</b> the Hearth's worlds, upgrades and resources.</p>`,
  },
  {
    title: "The Star Chart",
    show: () => G.state.ascensions > 0,
    body: () => `
      <p>In the Ascension tab: spend Stardust on permanent nodes across three branches \u2014
      <b>Root of Dawn</b> (start each run further ahead), <b>Drift of Stars</b> (idle and
      offline power), <b>Hand of Light</b> (clicking and events). Nodes unlock top-to-bottom
      within a branch and last forever.</p>
      <p>Chart all three capstones and <b>The Deep Sky</b> opens beneath them \u2014 an endless
      node you can chart again and again: +5% to ALL production each depth, compounding,
      at an ever-steeper price. Spare Stardust always has somewhere beautiful to go.</p>
      <p>The Deep Sky also passes <b>named milestones</b>: depth 8 wakes the
      <b>Bellkeeper</b> (rituals cast themselves \u2014 see <i>Rituals</i>), depth 12 the
      <b>Night Warden</b> (missed Falling Stars are caught for you at half value).</p>`,
  },
  {
    title: "The Veiled Bloom",
    show: () => G.state.ascensions > 0 || G.state.flags.veilUnlocked === true,
    body: () => `
      <p>A second seed with its own currency (<b>Lumen</b>), worlds and upgrades, unlocked
      in the Worlds tab after Ascending. The Veil <b>does not reset</b> when you Ascend \u2014
      it is your long-term garden while Hearth runs come and go. Switch seeds with the
      buttons above the terrarium.</p>`,
  },
  {
    title: "The Crown & Fusion",
    show: () => G.state.flags.crownUnlocked === true || crownTeaserVisible(G.state),
    body: () => `
      <p>The endgame constellation. Crown worlds are <b>fusion engines</b>: they
      continuously consume resources from your other gardens (red rates in the top bar)
      and forge new ones \u2014 Ember + Rime \u2192 <b>Emberfrost</b>, Echo + Prism \u2192
      <b>Dreamglass</b>, Dew + Filament \u2192 <b>Radiance</b>.</p>
      <p>If an input runs low the engine <b>slows down instead of stopping</b> \u2014 stocks
      never go below zero. Open a Crown world's detail view to see its efficiency and which
      input is the bottleneck; its Workings can reduce the drain.</p>`,
  },
  {
    title: "The Clockroot Steward",
    show: () => stewardUnlocked(G.state),
    body: () => `
      <p>A helper toggled at the top of the Upgrades tab (granted by the Clockroot Engine
      attunement, or permanently by the Sproutling Foreman trial reward). While on, it
      auto-buys any upgrade costing <b>less than 10% of your stockpile</b> \u2014 spare
      change only, so your savings for big purchases are safe. It reports quietly, at most
      one toast per minute.</p>`,
  },
  {
    title: "Trials of the Gardener",
    show: () => trialsUnlocked(G.state),
    body: () => `
      <p>In the Ascension tab, once the Veil is crossed: instead of a normal Ascension you
      can <b>ascend into a Trial</b>. The next universe grows under bent rules (no click
      Spark, starved production, taxed upgrades\u2026) until the Trial's goal is met.</p>
      <p>Completing a Trial permanently unlocks a <b>mechanic</b> \u2014 self-collecting
      pools, the Steward on every path, cheaper upgrades, a ritual that summons Bloom
      Events, and finally a <b>second Attunement slot</b>. Abandoning or ascending out of
      a Trial costs nothing; you can try again next run. Trials unlock in order.</p>`,
  },
  {
    title: "The Germination & the Grove",
    show: () => germinationVisible(G.state),
    body: () => `
      <p>The final work, revealed beneath the Star Chart after your first Trial: grow a
      new Worldseed from everything your three constellations can make, choose its
      <b>Blessing</b>, and give it back to the dark. It demands all five Trials, all
      twelve worlds, Deep Sky depth 5, and a colossal store of every resource.</p>
      <p>Nothing resets \u2014 and it doesn't end there. Every seedling you release joins
      <b>the Grove</b> and blesses your atelier forever (production, click power,
      Stardust, or offline strength \u2014 your choice each time). Each next Worldseed
      costs four times as much, so the Deep Sky, your world levels and your fusion
      engines all become the means of raising the next one. Gardens don't end; they
      continue.</p>`,
  },
];

export function openHandbook(): void {
  const root = $("modal-root");
  const visible = HANDBOOK.filter((e) => e.show());
  const hiddenCount = HANDBOOK.length - visible.length;
  const sections = visible
    .map((e) => `<div class="hb-section"><div class="hb-title">${e.title}</div>${e.body()}</div>`)
    .join("");
  root.innerHTML = `
    <div class="modal-overlay">
      <div class="modal handbook">
        <div class="modal-title">The Gardener's Handbook</div>
        <div class="modal-body">
          ${sections}
          ${hiddenCount > 0 ? `<p class="hb-more">\u2726 ${hiddenCount} more page${hiddenCount > 1 ? "s" : ""} will reveal ${hiddenCount > 1 ? "themselves" : "itself"} as your garden grows\u2026</p>` : ""}
        </div>
        <div class="modal-actions"><button class="btn" data-v="ok">Back to the garden</button></div>
      </div>
    </div>`;
  const close = () => {
    document.removeEventListener("keydown", onKey);
    root.innerHTML = "";
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  root.querySelector("[data-v]")!.addEventListener("click", close);
  root.querySelector(".modal-overlay")!.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) close();
  });
}

export function confirmModal(title: string, bodyHtml: string): Promise<boolean> {
  return new Promise((resolve) => {
    const root = $("modal-root");
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-title">${title}</div>
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-actions">
            <button class="btn ghost" data-v="no">Not yet</button>
            <button class="btn" data-v="yes">Confirm</button>
          </div>
        </div>
      </div>`;
    const close = (v: boolean) => {
      document.removeEventListener("keydown", onKey);
      root.innerHTML = "";
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    document.addEventListener("keydown", onKey);
    root.querySelectorAll<HTMLButtonElement>("[data-v]").forEach((b) => {
      b.addEventListener("click", () => close(b.dataset.v === "yes"));
    });
  });
}

export function infoModal(title: string, bodyHtml: string, buttonLabel = "Continue"): Promise<void> {
  return new Promise((resolve) => {
    const root = $("modal-root");
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-title">${title}</div>
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-actions"><button class="btn" data-v="ok">${buttonLabel}</button></div>
        </div>
      </div>`;
    const close = () => {
      document.removeEventListener("keydown", onKey);
      root.innerHTML = "";
      resolve();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") close(); };
    document.addEventListener("keydown", onKey);
    root.querySelector("[data-v]")!.addEventListener("click", close);
  });
}

// ---------------------------------------------------------------------------
// Bloom events UI
// ---------------------------------------------------------------------------

export function triggerEventUI(def: EventDef): void {
  if (def.type === "buff" && def.effect) {
    G.state.buffs.push({
      id: def.id,
      name: def.name,
      effect: def.effect.type,
      value: def.effect.value,
      endsAt: Date.now() + def.duration * 1000,
    });
    G.state.lifetime.events++;
    // Two live events fuse into a Confluence (named pair) or hum a generic
    // Resonance. The Storm Bell exists to engineer exactly this moment.
    const conf = tryConfluence(G.state, def.id);
    if (conf?.def) {
      sfx.ascend();
      ascensionFlash();
      toast(`\u2738 CONFLUENCE: ${conf.def.name}`, `${def.name} + ${conf.partner} fuse! ${conf.def.desc}`, "ascend");
      hintOnce(
        "confluence",
        "Confluences",
        "When two Bloom Events overlap, they FUSE into something stronger. The Storm Bell ritual summons an event on demand \u2014 ring it during an event to engineer these.",
      );
    } else if (conf) {
      sfx.event();
      toast(`\u2738 Resonance`, `${def.name} overlaps ${conf.partner} \u2014 all production \u00D71.5 while both hold!`, "event");
    } else {
      sfx.event();
      toast(def.name, def.desc, "event");
    }
    refreshDerived();
  } else if (def.type === "click_challenge") {
    spawnFallingStar(def);
  }
}

/**
 * `splinter` stars come from a Starstorm: they neither re-split nor pay the
 * Night Warden's consolation, so the storm stays a bounded, earned spike.
 */
function spawnFallingStar(def: EventDef, splinter = false): void {
  const panel = $("seed-wrap");
  const star = document.createElement("button");
  star.className = "falling-star" + (splinter ? " star-splinter" : "");
  star.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 1 L14.5 8.5 L22 9 L16 13.8 L18.2 21.5 L12 17 L5.8 21.5 L8 13.8 L2 9 L9.5 8.5 Z" fill="#ffe9a8" stroke="#e8c574"/></svg>`;
  star.style.left = `${10 + Math.random() * 70}%`;
  star.style.top = `${8 + Math.random() * 50}%`;
  panel.appendChild(star);
  if (!splinter) {
    sfx.event();
    toast(def.name, def.desc, "event");
  }
  const lifetimeSec = splinter ? 6 : def.duration;
  const timeout = setTimeout(() => {
    star.remove();
    // The Night Warden (Deep Sky depth 12) catches missed stars at half value.
    if (!splinter && deepSkyMilestone(G.state, "nightwarden")) {
      refreshDerived();
      const reward = fallingStarReward(G.state, G.d, 0.5);
      toast("The Night Warden", `You missed the star \u2014 it was caught for you. +${fmt(reward)} Spark (half value).`, "info");
    }
  }, lifetimeSec * 1000);
  star.addEventListener("click", (e) => {
    clearTimeout(timeout);
    star.remove();
    refreshDerived();
    const reward = fallingStarReward(G.state, G.d);
    sfx.starCatch();
    seedView.burst(seedCanvas.clientWidth / 2, seedCanvas.clientHeight / 3, "#ffe9a8", 40, 2.2);
    floatText(e.clientX, e.clientY, `+${fmt(reward)} Spark!`, "float-num float-crit");
    // STARSTORM: a star caught while Thunder Bloom crackles splits into more.
    if (!splinter && thunderBloomActive(G.state)) {
      G.state.lifetime.confluences++;
      sfx.ascend();
      toast("\u2738 CONFLUENCE: STARSTORM", `The storm shatters the star \u2014 it splits into ${STARSTORM_SPLIT} more! Catch them all!`, "ascend");
      for (let i = 0; i < STARSTORM_SPLIT; i++) spawnFallingStar(def, true);
    } else {
      toast("Star Caught!", `+${fmt(reward)} Spark rains down.`, "event");
    }
  });
}

// ---------------------------------------------------------------------------
// Achievement popups (called from main loop)
// ---------------------------------------------------------------------------

/** A rare Seedbook specimen just arrived — point the player at the right world card. */
export function announceVisitor(sp: SpecimenDef): void {
  const world = BIOME_BY_ID.get(sp.world)!;
  sfx.event();
  toast(
    "Something stirs\u2026",
    `A rare creature is visiting <b>${world.name}</b>! Click the \u2728 badge on its world card (Worlds tab) within 75 seconds to catalog it.`,
    "event",
  );
  hintOnce(
    "seedbook",
    "The Seedbook",
    "Rare creatures visit your worlds when special conditions hold \u2014 a full bloom, a brimming pool, a perfect stillness. The Seedbook at the top of the Worlds tab lists every visitor and exactly how to meet it. Each one cataloged: +0.5% to ALL production, forever.",
  );
}

/** A world has written to the player. Marks it seen and shows it in full. */
export function announceLetter(l: LetterDef): void {
  if (G.state.lettersSeen.includes(l.id)) return;
  G.state.lettersSeen.push(l.id);
  const world = BIOME_BY_ID.get(l.world)!;
  sfx.unlock();
  hintOnce(
    "letters",
    "Letters from the Worlds",
    "Your worlds write to you at levels 10, 25 and 40 \u2014 the same milestones where their orbiting orb visibly flourishes. Every letter is kept forever in the Handbook (?).",
  );
  toast(`\u2709 A letter from ${world.name}`, `\u201C${l.text}\u201D<br><span class="dim">Every letter is kept in the Handbook (?) under \u201CLetters from the Worlds\u201D.</span>`, "info");
}

export function announceAchievements(fresh: AchievementDef[]): void {
  for (const a of fresh) {
    sfx.achievement();
    toast("Achievement: " + a.name, a.desc + (a.bonus ? ` (+${fmtPct(a.bonus.value)} ${bonusLabel(a.bonus.type)})` : ""), "achieve");
    // Mirrors to Steam when running inside the desktop wrapper with Steamworks.
    window.steamBridge?.unlockAchievement(a.id);
  }
}

// ---------------------------------------------------------------------------
// Frame & periodic updates
// ---------------------------------------------------------------------------

export function renderFrame(t: number, dt: number): void {
  seedView.draw(t, G.state, G.d, dt);
  if (activeTab === "worlds") {
    for (const { canvas, biome } of worldsCanvases) {
      const st = G.state.biomes[biome.id];
      drawTerrarium(canvas, biome, st.level, st.unlocked, t);
    }
  }
  if (detailBiome && detailCanvas) {
    const st = G.state.biomes[detailBiome.id];
    drawTerrarium(detailCanvas, detailBiome, st.level, st.unlocked, t);
  }
  updateCombo();
}

/** Called every ~250ms: refresh dynamic text, costs, goals, tab reveals. */
export function updateAll(): void {
  updateHeader();
  updateClickStats();
  updateGoals();
  updateBuffs();
  updateOmen();
  updateRituals();
  if (G.state.flags.veilUnlocked === true) {
    hintOnce(
      "veil_gardens",
      "Two gardens, one atelier",
      "Resources now flow between constellations. Hearth Dew may awaken Veil worlds; Veil Prism may fuel Crown fusion. Switch seeds beside the terrarium \u2014 costs on Awaken buttons show which garden they draw from.",
    );
  }
  if (G.state.flags.crownUnlocked === true) {
    hintOnce(
      "crown_fusion",
      "Fusion engines",
      "Crown worlds drink from both other gardens (red rates in the header). Grow them and their Workings to tune how much they sip \u2014 fusion feeds Radiance back into everything.",
    );
  }
  if (G.state.biomes.glassreef?.unlocked) {
    hintOnce(
      "quirks",
      "Worlds have moods",
      "Every world has one living quirk \u2014 the Lagoon banks Dew you can collect, the Foundry runs white-hot in surges, the Cradle blooms. Watch the line on each world card, and hover it for the full story.",
    );
  }
  if (G.state.ascensions > 0 &&
      STAR_CHART.some((n) => chartAvailable(G.state, n) && G.state.resources.stardust >= chartCost(G.state, n))) {
    hintOnce(
      "starchart",
      "The Star Chart awaits",
      "You hold enough Stardust to chart a star (Ascension tab). Each node is a permanent boon that survives every Ascension \u2014 and spending never lowers your passive Stardust bonus.",
    );
  }
  if (trialsUnlocked(G.state) && G.state.trials.length === 0 && !G.state.activeTrial) {
    hintOnce(
      "trials",
      "The Trials of the Gardener",
      "A new section waits in the Ascension tab: ascend INTO a Trial and play one run under bent rules. Each completed Trial unlocks a permanent new mechanic \u2014 and the last one lets you hold two Attunements at once.",
    );
  }
  if (germinationVisible(G.state) && G.state.flags.germinated !== true) {
    hintOnce(
      "germination",
      "Something stirs beneath the Star Chart",
      "The Germination has revealed itself at the bottom of the Ascension tab \u2014 the final work of a gardener. It will ask for everything. It will be worth it.",
    );
  }
  if (deepSkyMilestone(G.state, "nightwarden")) {
    hintOnce(
      "nightwarden",
      "The Night Warden watches",
      "Deep Sky depth 12! Falling Stars you miss are now caught for you at half value \u2014 idle players need not chase every sparkle.",
    );
  }
  rebuildTabs(false);
  $("seed-switch").classList.toggle("hidden", G.state.flags.veilUnlocked !== true);
  document.querySelector<HTMLElement>('.seed-switch-btn[data-seed="crown"]')
    ?.classList.toggle("hidden", G.state.flags.crownUnlocked !== true);
  // After tab/seed-switch visibility settles, so spotlights can anchor to
  // elements revealed this very tick.
  tickTutorial();

  // remount if structure changed (new upgrades revealed, biome unlocked, etc.)
  let sig = "";
  switch (activeTab) {
    case "upgrades": sig = upgradesSignature(); break;
    case "worlds": sig = worldsSignature(); break;
    case "relics": sig = relicsSignature(); break;
  }
  if (sig && sig !== tabSignature) {
    mountActiveTab();
  } else {
    tabUpdater?.();
  }
  detailUpdater?.();

  // badge: affordable upgrade count (active constellation)
  const badgeBtn = document.querySelector<HTMLElement>('.tab-btn[data-tab="upgrades"] .tab-badge');
  if (badgeBtn) {
    let count = 0;
    const seed = seedView.activeSeed;
    for (const u of UPGRADES) {
      if (upgradeConstellation(u) !== seed) continue;
      if (!upgradeCategoriesFor(seed).includes(u.category)) continue;
      if (upgradeVisible(G.state, u) && !upgradeMaxed(G.state, u) &&
          G.state.resources[u.costResource] >= upgradeCost(G.state, G.d, u)) count++;
    }
    badgeBtn.classList.toggle("hidden", count === 0 || activeTab === "upgrades");
    badgeBtn.textContent = String(count);
  }
  // badge: worlds ready to awaken (active constellation)
  const worldsBadge = document.querySelector<HTMLElement>('.tab-btn[data-tab="worlds"] .tab-badge');
  if (worldsBadge) {
    const ready = worldsReadyCount(seedView.activeSeed);
    worldsBadge.classList.toggle("hidden", ready === 0 || activeTab === "worlds");
    worldsBadge.textContent = String(ready);
  }
}
