/**
 * Headless balance simulator: a greedy bot plays the game at 1s resolution
 * and logs when each milestone lands, so pacing can be verified with data
 * instead of vibes.
 *
 * Run:  npx tsx tools/simulate.ts            (both strategies, 12h each)
 *       npx tsx tools/simulate.ts active 8   (one strategy, 8 hours)
 */
import { defaultState } from "../src/state";
import {
  BIOMES, RELICS, UPGRADES, STAR_CHART, RITUALS, ECON,
  getDerived, tick, clickSeed, clickVeil, clickCrown,
  upgradeVisible, upgradeMaxed, upgradeCost, buyUpgrade,
  biomeRequirementMet, canAffordBiomeUnlock, unlockBiome, levelBiome, biomeLevelCost,
  relicDiscovered, buyRelic,
  canAscend, ascend, stardustPotential,
  veilRequirementMet, canAffordVeil, unlockVeil,
  crownRequirementMet, canAffordCrown, unlockCrown,
  chartAvailable, buyChartNode, chartCost,
  poolInfo, collectPool, castRitual, ritualUnlocked,
  buyWorking, workingCost, workingLevel,
  TRIALS, ascendIntoTrial, checkTrialComplete, trialAvailable,
  eventsUnlocked, fallingStarReward, scheduleNextEvent,
  canAffordGermination, germinate, germinationCost, germinationRequirementMet,
} from "../src/engine";
import type { Derived, GameState } from "../src/types";

type Strategy = "active" | "idle";

const fmtT = (sec: number): string => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}m` : `${m}m${String(Math.floor(sec % 60)).padStart(2, "0")}s`;
};

function simulate(strategy: Strategy, hours: number): void {
  const SIM_START = 1_800_000_000_000;
  let simSec = 0;
  Date.now = () => SIM_START + simSec * 1000;

  const s: GameState = defaultState();
  s.run.startedAt = Date.now();
  s.lastTouchAt = strategy === "idle" ? 0 : Date.now();
  s.nextEventAt = 0;

  const milestones: { t: number; what: string }[] = [];
  const seen = new Set<string>();
  const mark = (key: string, what: string): void => {
    if (seen.has(key)) return;
    seen.add(key);
    milestones.push({ t: simSec, what });
  };

  // Active players click 3/s; idle players only nudge the seed for 2 minutes.
  const clicksPerSec = (t: number): number =>
    strategy === "active" ? 3 : t < 120 ? 1 : 0;

  let d: Derived = getDerived(s);

  const decide = (): void => {
    d = getDerived(s);

    // collect pools that are nearly full
    for (const b of BIOMES) {
      if (b.quirk?.kind !== "pool") continue;
      const p = poolInfo(s, d, b);
      if (p && p.frac >= 0.9) collectPool(s, d, b);
    }

    // cast any ready ritual (the engine checks unlock/cooldown/cost)
    for (const r of RITUALS) {
      if (ritualUnlocked(s, r) && castRitual(s, r)) d = getDerived(s);
    }

    // attunement as soon as it is offered
    if (!s.attunement && s.run.spark >= ECON.attunementUnlockRunSpark) {
      s.attunement = strategy === "active" ? "gardener" : "grove";
      mark("attune", `Attunement chosen (${s.attunement})`);
    }

    // awaken every world the moment it is reachable
    for (const b of BIOMES) {
      if (s.biomes[b.id]?.unlocked) continue;
      if (biomeRequirementMet(s, b) && canAffordBiomeUnlock(s, b) && unlockBiome(s, b)) {
        mark(`biome_${b.id}`, `Awakened ${b.name}`);
        d = getDerived(s);
      }
    }

    // upgrades: spend spare change, cheapest share of stockpile first
    for (let i = 0; i < 8; i++) {
      let best = null as (typeof UPGRADES)[number] | null;
      let bestShare = 0.15;
      for (const u of UPGRADES) {
        if (!upgradeVisible(s, u) || upgradeMaxed(s, u)) continue;
        const stock = s.resources[u.costResource];
        if (stock <= 0) continue;
        const share = upgradeCost(s, d, u) / stock;
        if (share <= bestShare) { best = u; bestShare = share; }
      }
      if (!best || !buyUpgrade(s, d, best)) break;
      mark("upgrade", `First upgrade (${best.name})`);
      d = getDerived(s);
    }

    // grow worlds and workings — spare change normally, everything once the
    // bot has turned completionist (chart done, settled into the forever-run)
    const spendFrac = seen.has("c_chart") ? 1.0 : 0.1;
    for (const b of BIOMES) {
      if (!s.biomes[b.id]?.unlocked) continue;
      // drain into remaining levels until the next one is unaffordable
      for (let i = 0; i < 50; i++) {
        const cost = biomeLevelCost(s, b);
        if (cost.amount > s.resources[cost.res] * spendFrac) break;
        if (!levelBiome(s, b)) break;
      }
      d = getDerived(s);
      if (!b.workings) continue;
      for (const w of b.workings) {
        while (workingLevel(s, b, w) < w.maxLevel &&
               workingCost(s, b, w) <= s.resources[w.costResource] * spendFrac &&
               buyWorking(s, b, w)) { /* drain */ }
      }
      d = getDerived(s);
    }

    // relics when discovered and affordable without draining savings
    for (const r of RELICS) {
      if (relicDiscovered(s, r) && s.resources[r.costResource] * 0.5 >= 0 && buyRelic(s, d, r)) {
        mark("relic", `First relic (${r.name})`);
        d = getDerived(s);
      }
    }

    // trial bookkeeping: completion is what lifts the bent rules
    const doneTrial = checkTrialComplete(s);
    if (doneTrial) {
      mark(`trial_${doneTrial.id}`, `TRIAL COMPLETE: ${doneTrial.name} (reward: ${doneTrial.reward.name})`);
      d = getDerived(s);
    }

    // ascend only when this run beats most of what all previous runs earned,
    // so each cycle pushes meaningfully deeper instead of milking the minimum.
    // The bot prefers ascending INTO an available Trial; it stops prestiging
    // once every finite chase (chart, trials, Deep Sky 3, Germination fund)
    // is satisfied, settling into a forever-run to max the rest.
    const pot = stardustPotential(s, d);
    const wantStardust =
      KEEP_ASCENDING || !seen.has("c_chart") || s.trials.length < TRIALS.length ||
      s.resources.stardust < (germinationCost(s).stardust ?? 0);
    if (!s.activeTrial && wantStardust &&
        canAscend(s, d) && pot >= Math.max(ECON.minAscensionStardust, s.lifetime.stardust * 0.8)) {
      const nextTrial = TRIALS.find((t) => trialAvailable(s, t));
      if (nextTrial) {
        ascendIntoTrial(s, d, nextTrial);
        mark(`trialstart_${nextTrial.id}`, `Ascension #${s.ascensions} \u2014 into the ${nextTrial.name} (+${pot} Stardust)`);
      } else {
        ascend(s, d);
        mark(`ascend_${s.ascensions}`, `Ascension #${s.ascensions} (+${pot} Stardust)`);
      }
      d = getDerived(s);
    }

    // the Germination, the moment it is possible — and again for the Grove
    if (germinationRequirementMet(s) && canAffordGermination(s) && germinate(s, "worlds")) {
      mark(
        `c_germ_${s.germinations}`,
        s.germinations === 1
          ? "COMPLETE: THE GERMINATION \u2014 the game's ending reached"
          : `Worldseed #${s.germinations} raised for the Grove`,
      );
      d = getDerived(s);
    }

    // spend stardust on the chart
    for (const n of STAR_CHART) {
      if (chartAvailable(s, n) && s.resources.stardust >= chartCost(s, n) && buyChartNode(s, n)) {
        mark("chart", `First Star Chart node (${n.name})`);
        d = getDerived(s);
      }
    }

    // --- completion tracking: when does each finite pool fill up? ----------
    const allWorlds = BIOMES.every((b) => s.biomes[b.id]?.unlocked);
    if (allWorlds) {
      mark("c_worlds", `COMPLETE: all ${BIOMES.length} worlds awakened`);
      if (BIOMES.every((b) => s.biomes[b.id].level >= b.maxLevel)) {
        mark("c_levels", "COMPLETE: all worlds at max level");
      }
      if (BIOMES.every((b) => (b.workings ?? []).every((w) => workingLevel(s, b, w) >= w.maxLevel))) {
        mark("c_workings", "COMPLETE: all Workings maxed");
      }
    }
    if (STAR_CHART.every((n) => n.repeatCostMult || s.starChart.includes(n.id))) {
      mark("c_chart", "COMPLETE: Star Chart fully charted (Deep Sky open)");
    }
    if (RELICS.every((r) => (s.relics[r.id] ?? 0) >= r.maxLevel)) {
      mark("c_relics", "COMPLETE: all relics maxed (this run)");
    }
    if (UPGRADES.every((u) => u.maxLevel === undefined || (s.upgrades[u.id] ?? 0) >= u.maxLevel)) {
      mark("c_capped", "COMPLETE: every capped upgrade at max (this run)");
    }

    // cross the veil / claim the crown
    if (!s.flags.veilUnlocked && veilRequirementMet(s) && canAffordVeil(s) && unlockVeil(s)) {
      mark("veil", "Crossed the Veil");
      d = getDerived(s);
    }
    if (!s.flags.crownUnlocked && s.flags.veilUnlocked && crownRequirementMet(s) && canAffordCrown(s) && unlockCrown(s)) {
      mark("crown", "Claimed the Crown of Dawn");
      d = getDerived(s);
    }
  };

  const total = hours * 3600;
  for (; simSec < total; simSec++) {
    const clicks = clicksPerSec(simSec);
    for (let c = 0; c < clicks; c++) {
      clickSeed(s, d, 1);
      if (s.flags.veilUnlocked) clickVeil(s, d);
      if (s.flags.crownUnlocked) clickCrown(s, d);
    }
    tick(s, d, 1);
    // Bloom Events, approximated as Falling Stars the bot always catches
    // (active bots catch nearly everything; idle bots aren't there to click)
    if (strategy === "active" && eventsUnlocked(s) && Date.now() >= s.nextEventAt) {
      if (s.nextEventAt > 0) fallingStarReward(s, d);
      scheduleNextEvent(s, d, s.lifetime.events === 0);
    }
    if (simSec % 10 === 0) decide();
  }
  d = getDerived(s);

  // --- report ---------------------------------------------------------------
  console.log(`\n=== ${strategy.toUpperCase()} bot, ${hours}h ===`);
  for (const m of milestones) console.log(`  ${fmtT(m.t).padStart(7)}  ${m.what}`);
  const worlds = Object.values(s.biomes).filter((b) => b.unlocked).length;
  const byConst = (c: string) => BIOMES.filter((b) => (b.constellation ?? "hearth") === c && s.biomes[b.id]?.unlocked).length;
  const hearthN = byConst("hearth");
  const veilN = byConst("veil");
  const crownN = byConst("crown");
  console.log(`  ------- end state -------`);
  console.log(`  worlds ${worlds}/${BIOMES.length} (hearth ${hearthN} · veil ${veilN} · crown ${crownN})`);
  console.log(`  ascensions ${s.ascensions} · stardust ${s.resources.stardust.toFixed(0)} (lifetime ${s.lifetime.stardust.toFixed(0)})`);
  console.log(`  lifetime lumen ${s.lifetime.lumen.toExponential(2)} · radiance ${s.lifetime.radiance.toExponential(2)}`);
  console.log(`  trials ${s.trials.length}/${TRIALS.length}${s.activeTrial ? ` (in ${s.activeTrial})` : ""} \u00B7 grove ${s.germinations} seedling(s)`);
  console.log(`  veil ${s.flags.veilUnlocked ? "yes" : "no"} \u00B7 crown ${s.flags.crownUnlocked ? "yes" : "no"} \u00B7 spark/s ${d.sparkPerSec.toFixed(1)} \u00B7 lifetime spark ${s.lifetime.spark.toExponential(2)}`);
  const lagLevels = BIOMES.filter((b) => s.biomes[b.id]?.unlocked && s.biomes[b.id].level < b.maxLevel)
    .map((b) => `${b.id} ${s.biomes[b.id].level}/${b.maxLevel}`);
  if (lagLevels.length) console.log(`  levels short: ${lagLevels.join(" \u00B7 ")}`);
  const lagWork = BIOMES.flatMap((b) => (b.workings ?? [])
    .filter((w) => s.biomes[b.id]?.unlocked && workingLevel(s, b, w) < w.maxLevel)
    .map((w) => `${b.id}.${w.id} ${workingLevel(s, b, w)}/${w.maxLevel}`));
  if (lagWork.length) console.log(`  workings short: ${lagWork.join(" \u00B7 ")}`);
}

const args = process.argv.slice(2);
const strat = args[0] as Strategy | undefined;
const hrs = Number(args[1] ?? 12);
/** "ascend" as third arg: keep prestiging after chart completion (Deep Sky compounds). */
const KEEP_ASCENDING = args[2] === "ascend";
if (strat === "active" || strat === "idle") {
  simulate(strat, hrs);
} else {
  simulate("active", hrs);
  simulate("idle", hrs);
}
