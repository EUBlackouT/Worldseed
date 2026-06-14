/**
 * Headless smoke test for the Living Worlds quirk system.
 * Run: npx tsx tools/smoke_quirks.ts
 */
import { defaultState } from "../src/state";
import {
  BIOME_BY_ID, getDerived, clickSeed, poolInfo, collectPool, cycleInfo,
  stillnessInfo, bloomClickMult, getGoals, chargeClicksNeeded,
} from "../src/engine";

let failures = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` \u2014 ${detail}` : ""}`);
  if (!ok) failures++;
}

const realNow = Date.now;
function warpTo(ms: number): void { Date.now = () => ms; }

// --- setup: a mid-game state ------------------------------------------------
const s = defaultState();
for (const id of ["verdant", "glassreef", "emberclock", "moonmoth", "thunderbloom", "singularity"]) {
  s.biomes[id] = { unlocked: true, level: 10 };
}
s.resources.spark = 1e9;

// --- cycle quirk: White-Hot multiplies Ember production ----------------------
const ember = BIOME_BY_ID.get("emberclock")!;
const period = (ember.quirk!.periodSec ?? 90) * 1000;
// find an active and an inactive instant within one period
let activeAt = -1, idleAt = -1;
for (let t = 0; t < period; t += 1000) {
  const info = cycleInfo(s, ember, t)!;
  if (info.active && activeAt < 0) activeAt = t;
  if (!info.active && idleAt < 0) idleAt = t;
}
check("cycle has active and idle phases", activeAt >= 0 && idleAt >= 0);
warpTo(idleAt);
const emberIdle = getDerived(s).emberPerSec;
warpTo(activeAt);
const emberHot = getDerived(s).emberPerSec;
check("White-Hot triples Ember production", Math.abs(emberHot / emberIdle - 3) < 0.01,
  `idle ${emberIdle.toFixed(2)}/s, hot ${emberHot.toFixed(2)}/s`);

// --- bloom quirk: Verdant doubles click power -------------------------------
const verdant = BIOME_BY_ID.get("verdant")!;
let bloomOn = -1, bloomOff = -1;
for (let t = 0; t < (verdant.quirk!.periodSec ?? 120) * 1000; t += 1000) {
  const info = cycleInfo(s, verdant, t)!;
  if (info.active && bloomOn < 0) bloomOn = t;
  if (!info.active && bloomOff < 0) bloomOff = t;
}
warpTo(bloomOff);
const clickIdle = getDerived(s).clickPower;
warpTo(bloomOn);
const clickBloom = getDerived(s).clickPower;
check("Bloom Cycle doubles click power", Math.abs(clickBloom / clickIdle - 2) < 0.01,
  `idle ${clickIdle.toFixed(2)}, bloom ${clickBloom.toFixed(2)}`);

// --- pool quirk: Tidepool banks and collects --------------------------------
warpTo(1_000_000_000);
s.lastTouchAt = Date.now();
let d = getDerived(s);
let pool = poolInfo(s, d, BIOME_BY_ID.get("glassreef")!)!;
check("fresh pool starts empty", pool.amount === 0 && pool.frac === 0);
warpTo(1_000_000_000 + 450_000); // 450s later: 450 * (300/900) = 150s banked of 300 cap
d = getDerived(s);
pool = poolInfo(s, d, BIOME_BY_ID.get("glassreef")!)!;
check("pool half full after 450s", Math.abs(pool.frac - 0.5) < 0.01, `frac ${pool.frac.toFixed(3)}`);
check("pool banks dew", pool.res === "dew" && pool.amount > 0, `${pool.amount.toFixed(1)} dew`);
const dewBefore = s.resources.dew;
const got = collectPool(s, d, BIOME_BY_ID.get("glassreef")!)!;
check("collect grants the banked dew", s.resources.dew - dewBefore === got.amount && got.amount > 0);
pool = poolInfo(s, getDerived(s), BIOME_BY_ID.get("glassreef")!)!;
check("pool resets after collect", pool.frac < 0.001);

// --- pool goal appears when nearly full --------------------------------------
warpTo(1_000_000_000 + 450_000 + 900_000); // fill it fully
d = getDerived(s);
const goalLabels = getGoals(s, d).map((g) => g.label).join(" | ");
check("goal suggests collecting a full pool", /Collect the/.test(goalLabels), goalLabels);

// --- charge quirk: Static Charge discharges at 80 clicks ---------------------
s.lastTouchAt = 0;
s.staticCharge = 0;
let burst = 0;
for (let i = 0; i < 80; i++) {
  const r = clickSeed(s, d, 1);
  if (r.staticBurst) burst = r.staticBurst;
}
check("static discharge fires on the 80th click", burst > 0, `burst ${burst.toFixed(0)} spark`);
check("charge resets after discharge", s.staticCharge === 0);
check("discharge grants a crit-storm buff", s.buffs.some((b) => b.id === "static_discharge"));

// --- stillness quirk: The Quiet ----------------------------------------------
s.buffs = [];
s.lastTouchAt = Date.now() - 60_000; // 60s of stillness
const still = stillnessInfo(s);
check("The Quiet activates after 45s of stillness", still.active && still.mult > 1.1,
  `mult \u00D7${still.mult.toFixed(3)}`);
const sparkStill = getDerived(s).sparkPerSec;
s.lastTouchAt = Date.now(); // touch the seed
const sparkTouched = getDerived(s).sparkPerSec;
check("stillness lifts production", sparkStill / sparkTouched > 1.1,
  `still ${sparkStill.toFixed(2)}/s vs touched ${sparkTouched.toFixed(2)}/s`);
check("bloomClickMult is 1 when verdant blooms off", (() => { warpTo(bloomOff); return bloomClickMult(s) === 1; })());

// --- quirk-bending Workings ---------------------------------------------------

// Stoked Coals: White-Hot lasts +1s per level
warpTo(activeAt);
const hotBase = cycleInfo(s, ember)!;
s.workings["emberclock.stoked"] = 8;
const hotStoked = cycleInfo(s, ember, activeAt + (ember.quirk!.activeSec! + 4) * 1000)!;
check("Stoked Coals stretches White-Hot past its base length", hotStoked.active,
  `base ${ember.quirk!.activeSec}s, still hot at +${ember.quirk!.activeSec! + 4}s with Lv8`);
check("base surge had correct remaining time", hotBase.active && hotBase.secLeft <= (ember.quirk!.activeSec! + 8));

// The Deepening: pool cap +10%/level
warpTo(2_000_000_000);
poolInfo(s, getDerived(s), BIOME_BY_ID.get("glassreef")!); // start clock
warpTo(2_000_000_000 + 3_000_000); // long after: both capped
const capBase = poolInfo(s, getDerived(s), BIOME_BY_ID.get("glassreef")!)!.bankedSec;
s.workings["glassreef.deepening"] = 10;
const capDeep = poolInfo(s, getDerived(s), BIOME_BY_ID.get("glassreef")!)!.bankedSec;
check("The Deepening doubles the Tidepool at Lv10", Math.abs(capDeep / capBase - 2) < 0.01,
  `${capBase}s \u2192 ${capDeep}s`);

// Capacitor Vines: −3 clicks per level
check("Capacitor Vines cut discharge cost 80 \u2192 50", (() => {
  const before = chargeClicksNeeded(s);
  s.workings["thunderbloom.capacitor"] = 10;
  const after = chargeClicksNeeded(s);
  return before === 80 && after === 50;
})());

// Deeper Silence: +2% stillness per level
s.lastTouchAt = Date.now() - 60_000;
const stillBase = stillnessInfo(s).mult;
s.workings["singularity.silence"] = 10;
const stillDeep = stillnessInfo(s).mult;
check("Deeper Silence adds +20% to The Quiet at Lv10", Math.abs(stillDeep - stillBase - 0.2) < 0.001,
  `\u00D7${stillBase.toFixed(2)} \u2192 \u00D7${stillDeep.toFixed(2)}`);

Date.now = realNow;
console.log(failures === 0 ? "\nAll quirk checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
