import "./style.css";
import { G, refreshDerived } from "./game";
import {
  applyOffline, autoRitualTick, checkAchievements, checkTrialComplete, eventsUnlocked,
  nextUnseenLetter, pickEvent, scheduleNextEvent, stewardActive, stewardTick, tick,
  visitorTick, ECON, TRIALS,
} from "./engine";
import { introTutorialNeeded, queueContextTutorial, startIntroTutorial } from "./tutorial";
import { lockSaves, saveState } from "./state";
import {
  announceAchievements, announceLetter, announceTrialComplete, announceVisitor, buildUI,
  infoModal, playOpeningMoment, playStudioSplash, renderFrame, toast, triggerEventUI, updateAll, ICONS,
} from "./ui";
import { fmt, fmtPct, fmtTime } from "./format";
import { ambient } from "./audio";

// Debug time-warp for balancing playtests: open with ?dev for 20x speed.
const DEV = new URLSearchParams(location.search).has("dev");
const TIME_SCALE = DEV ? 20 : 1;

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

buildUI();

function runPostSplashBoot(): void {
  if (offline) {
    const rows = Object.entries(offline.gains)
      .filter(([, v]) => (v as number) > 0.01)
      .map(([res, v]) => `<div class="offline-row"><span class="ricon">${ICONS[res]}</span> +${fmt(v as number)} ${res.charAt(0).toUpperCase() + res.slice(1)}</div>`)
      .join("");
    void infoModal(
      "Welcome back, Gardener",
      `<p>Your worlds kept growing while you were away for <b>${fmtTime(offline.awaySec)}</b>${offline.capped ? ` (capped at ${fmtTime(offline.countedSec)})` : ""} at ${fmtPct(offline.efficiency)} efficiency.</p>
       <div class="offline-gains">${rows || "<p class='dim'>Your seed slept quietly \u2014 unlock passive production to earn while away.</p>"}</div>${
         offline.quietMult ? `<p class="offline-quiet">\u25C8 The Quiet held while you were gone \u2014 all gains \u00D7${offline.quietMult.toFixed(2)}.</p>` : ""
       }`,
      "Tend the seed",
    ).then(() => {
      if (introTutorialNeeded(G.state)) playOpeningMoment(() => startIntroTutorial());
    });
  } else if (introTutorialNeeded(G.state)) {
    playOpeningMoment(() => startIntroTutorial());
  }
}

// Offline progress (computed against the loaded save's lastSeen)
const offline = applyOffline(G.state);
refreshDerived();
updateAll();

// Studio splash on launch (?dev skips unless ?splash is set).
const SHOW_SPLASH = !DEV || new URLSearchParams(location.search).has("splash");
if (SHOW_SPLASH) {
  playStudioSplash(runPostSplashBoot);
} else {
  runPostSplashBoot();
}

// ---------------------------------------------------------------------------
// Loops
// ---------------------------------------------------------------------------

// Logic tick — dt-based so background-tab throttling just accumulates time.
let lastLogic = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = ((now - lastLogic) / 1000) * TIME_SCALE;
  lastLogic = now;
  refreshDerived();
  tick(G.state, G.d, dt);
}, 100);

// Bloom event scheduling.
setInterval(() => {
  const s = G.state;
  if (!eventsUnlocked(s)) return;
  if (s.nextEventAt === 0) {
    scheduleNextEvent(s, G.d, true);
    return;
  }
  if (Date.now() >= s.nextEventAt) {
    const def = pickEvent(s);
    if (def) triggerEventUI(def);
    scheduleNextEvent(s, G.d, false);
  }
}, 1000);

// The Clockroot Steward: auto-buys spare-change upgrades, then reports in a
// single quiet toast at most once a minute so it never spams.
let stewardLog: string[] = [];
let stewardLastToast = 0;
setInterval(() => {
  if (!stewardActive(G.state)) return;
  const bought = stewardTick(G.state, G.d);
  if (bought.length > 0) {
    stewardLog.push(...bought);
    refreshDerived();
  }
  if (stewardLog.length > 0 && Date.now() - stewardLastToast > 60_000) {
    const head = stewardLog.slice(0, 3).join(", ");
    const more = stewardLog.length > 3 ? ` +${stewardLog.length - 3} more` : "";
    toast("The Steward tended the garden", `Bought ${head}${more}.`, "info");
    stewardLog = [];
    stewardLastToast = Date.now();
  }
}, 5000);

// Seedbook visitors: while a specimen's plain-words condition holds, it has a
// chance to visit its world's diorama. One visitor at a time, announced once.
setInterval(() => {
  const arrived = visitorTick(G.state, G.d);
  if (arrived) announceVisitor(arrived);
}, 1000);

// Letters from the Worlds: delivered one at a time (never a spam burst), so a
// migrated save with tall worlds receives its back-mail gradually.
setInterval(() => {
  const letter = nextUnseenLetter(G.state);
  if (letter) announceLetter(letter);
}, 45_000);

// The Bellkeeper (Deep Sky depth 8): auto-casts ready rituals when toggled on.
setInterval(() => {
  const cast = autoRitualTick(G.state, G.d);
  if (cast.length > 0) {
    refreshDerived();
    toast("The Bellkeeper", `Rang ${cast.join(", ")}.`, "info");
  }
}, 5000);

// Achievement checks.
setInterval(() => {
  const fresh = checkAchievements(G.state);
  if (fresh.length > 0) {
    announceAchievements(fresh);
    refreshDerived();
  }
}, 1000);

// Trial goal checks — completing one lifts the bent rules and grants its mechanic.
setInterval(() => {
  const done = checkTrialComplete(G.state);
  if (done) {
    announceTrialComplete(done);
    refreshDerived();
    saveState(G.state);
  }
}, 1000);

// UI refresh.
setInterval(() => updateAll(), 250);

// Autosave.
setInterval(() => saveState(G.state), ECON.autosaveIntervalMs);
window.addEventListener("beforeunload", () => saveState(G.state));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveState(G.state);
});

// Render loop.
let lastFrame = performance.now();
function frame(t: number): void {
  const dt = Math.min((t - lastFrame) / 1000, 0.1);
  lastFrame = t;
  renderFrame(t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Stop ambient pluck timer if the page is torn down (hot reload hygiene).
window.addEventListener("beforeunload", () => ambient.stopTimer());

if (DEV) {
  // Expose internals for balance playtesting in the console.
  (window as unknown as Record<string, unknown>).WS = { G };
  const params = new URLSearchParams(location.search);
  // ?dev&sandbox plays on a copy of the save without ever writing to disk.
  if (params.has("sandbox")) lockSaves();
  // ?dev&grant=N seeds Spark (plus secondary resources) for pacing tests.
  const grant = Number(params.get("grant") ?? 0);
  if (grant > 0) {
    G.state.resources.spark += grant;
    G.state.lifetime.spark += grant;
    G.state.run.spark += grant;
    G.state.resources.dew += grant / 100;
    G.state.resources.ember += grant / 200;
    G.state.resources.echo += grant / 500;
    // a pinch of Stardust for Star Chart testing
    const dust = Math.floor(grant / 5_000_000);
    G.state.resources.stardust += dust;
    G.state.lifetime.stardust += dust;
    refreshDerived();
  }
  // ?dev&veil opens the second constellation for testing (with Lumen if &grant given).
  if (params.has("veil") || params.has("crown")) {
    G.state.flags.veilUnlocked = true;
    if (G.state.ascensions === 0) G.state.ascensions = 1;
    if (grant > 0) {
      G.state.resources.lumen += grant / 10;
      G.state.lifetime.lumen += grant / 10;
      G.state.resources.prism += grant / 100;
      G.state.resources.rime += grant / 200;
      G.state.resources.filament += grant / 500;
    }
    refreshDerived();
  }
  // ?dev&trials=N marks the first N Trials complete (rewards + Germination tease).
  const trialN = Number(params.get("trials") ?? 0);
  if (trialN > 0) {
    for (const t of TRIALS.slice(0, trialN)) {
      if (!G.state.trials.includes(t.id)) G.state.trials.push(t.id);
    }
    refreshDerived();
  }
  // ?dev&crown opens the third constellation too (with Radiance if &grant given).
  if (params.has("crown")) {
    G.state.flags.crownUnlocked = true;
    if (G.state.ascensions < 3) G.state.ascensions = 3;
    if (grant > 0) {
      G.state.resources.radiance += grant / 20;
      G.state.lifetime.radiance += grant / 20;
      G.state.resources.emberfrost += grant / 1000;
      G.state.resources.dreamglass += grant / 1000;
    }
    refreshDerived();
  }
  // ?dev&tutctx=<id> force-fires a contextual tutorial spotlight (veil, crown,
  // trials, relics, attune, ascend, events, rituals) for layout testing.
  const tutctx = params.get("tutctx");
  if (tutctx) {
    setTimeout(() => {
      G.state.flags.tut_intro_done = true;
      G.state.flags[`tut_ctx_${tutctx}`] = false;
      queueContextTutorial(tutctx as never);
    }, 800);
  }
  toast("Dev mode", "Time runs at 20\u00D7 for playtesting.", "info");
}
