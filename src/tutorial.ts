/**
 * Guided tutorial — spotlight intro for brand-new gardeners, plus one-step
 * spotlights when major UI panels unlock. Progress lives in save flags
 * (`tut_intro`, `tut_ctx_*`) so it never repeats unless the save is wiped.
 */

import type { GameState } from "./types";
import { G } from "./game";
import { saveState } from "./state";
import { ECON, RITUALS, ritualUnlocked, trialsUnlocked } from "./engine";

/** Wired from ui.ts after build to avoid a circular import. */
let switchTab: (id: string) => void = () => {};

export function bindTutorialUI(deps: { switchTab: (id: string) => void }): void {
  switchTab = deps.switchTab;
}

// ---------------------------------------------------------------------------
// Step definitions
// ---------------------------------------------------------------------------

type Placement = "bottom" | "top" | "left" | "right" | "center";

interface TutorialStep {
  title: string;
  body: string;
  /** CSS selector; omit for centered callout. */
  target?: string;
  placement?: Placement;
  /** If true, overlay blocks the rest of the UI. */
  blocking?: boolean;
  /** Auto-advance when this returns true. */
  waitFor?: (s: GameState) => boolean;
  /** Shown under the body when the player can also press Next. */
  hint?: string;
  /** Run once when the step is shown (e.g. switch tabs). */
  onEnter?: () => void;
}

/**
 * Snapshot taken when the intro starts. Replay on an old save would otherwise
 * blow through "click the seed" / "buy an upgrade" instantly, because those
 * conditions are already true — so the steps wait for a *new* click/purchase.
 */
let baseline = { clicks: 0, upgradeLevels: 0 };

function totalUpgradeLevels(s: GameState): number {
  return Object.values(s.upgrades).reduce((a: number, b) => a + (b ?? 0), 0);
}

const INTRO: TutorialStep[] = [
  {
    title: "Welcome, Gardener",
    body: "This is your <b>Worldseed</b> — a cosmic seed in a glass terrarium. In the next minute we'll show you the basics. You can <b>Skip tutorial</b> any time.",
    placement: "center",
    blocking: true,
  },
  {
    title: "Release Spark",
    body: "<b>Click the Worldseed</b> to release Spark — your first currency. Every click should feel good.",
    target: "#seed-wrap",
    placement: "right",
    waitFor: (s) => s.lifetime.clicks > baseline.clicks,
    hint: "Click the glowing seed, or press Next to continue.",
  },
  {
    title: "Your resources",
    body: "Spark appears up here. <b>Hover any chip</b> later to learn what a resource does, what makes it, and what spends it.",
    target: "#resources",
    placement: "bottom",
    blocking: true,
  },
  {
    title: "Upgrades",
    body: "Spend Spark in the <b>Upgrades</b> tab. Try buying <b>Tender Touch</b> or a <b>Sproutling</b> — more click power or passive Spark.",
    target: '.tab-btn[data-tab="upgrades"]',
    placement: "bottom",
    onEnter: () => switchTab("upgrades"),
    waitFor: (s) => totalUpgradeLevels(s) > baseline.upgradeLevels,
    hint: "Buy any upgrade you can afford, or press Next to continue.",
  },
  {
    title: "Worlds",
    body: "The <b>Worlds</b> tab holds terrariums to awaken. Each world makes a new resource and has its own living quirk.",
    target: '.tab-btn[data-tab="worlds"]',
    placement: "bottom",
    blocking: true,
    onEnter: () => switchTab("worlds"),
  },
  {
    title: "Next Goals",
    body: "Stuck? <b>Next Goals</b> under the seed always points at the best 2–3 things to chase.",
    target: "#goals-box",
    placement: "top",
    blocking: true,
  },
  {
    title: "The Handbook",
    body: "Press <b>?</b> any time for plain-words help on every system. More pages unlock as you grow.",
    target: "#help-btn",
    placement: "bottom",
    blocking: true,
  },
  {
    title: "You're ready",
    body: "That's the core loop: <b>click → upgrade → awaken worlds</b>. When something new appears — a Bloom Event, a new tab, an Omen — we'll nudge you once. Happy gardening.",
    placement: "center",
    blocking: true,
  },
];

/** One spotlight step when a major panel unlocks (replaces a bare toast). */
const CONTEXT: Record<string, TutorialStep> = {
  relics: {
    title: "Relics discovered",
    body: "Ancient artifacts that <b>bend the rules</b>, not just add numbers. Research them in the Relics tab when you can afford the Echo cost.",
    target: '.tab-btn[data-tab="relics"]',
    placement: "bottom",
    blocking: true,
    onEnter: () => switchTab("relics"),
  },
  attune: {
    title: "Choose an Attunement",
    body: "Pick how this run leans: clicking, idling, crits, or automation. It locks until your next Ascension — no wrong choice.",
    target: '.tab-btn[data-tab="attune"]',
    placement: "bottom",
    blocking: true,
    onEnter: () => switchTab("attune"),
  },
  ascend: {
    title: "World Ascension",
    body: "When the button glows, you can <b>Ascend</b>: reset the Hearth run for permanent <b>Stardust</b>. The Veil and Crown never reset.",
    target: '.tab-btn[data-tab="ascend"]',
    placement: "bottom",
    blocking: true,
    onEnter: () => switchTab("ascend"),
  },
  events: {
    title: "Bloom Events",
    body: "Something stirs! Catch the <b>falling star</b> before it fades, or enjoy the timed buff chip above the seed.",
    target: "#buffbar",
    placement: "bottom",
    blocking: true,
  },
  rituals: {
    title: "Rituals",
    body: "New pill buttons under the buff bar. Spend a chunk of one resource for a strong timed boost, then a cooldown.",
    target: "#ritual-bar",
    placement: "bottom",
    blocking: true,
  },
  veil: {
    title: "The Veiled Bloom",
    body: "A <b>second seed</b> with its own light — <b>Lumen</b> — and its own worlds. Switch seeds with these buttons. The Veil <b>never resets</b> when you Ascend; it is your permanent garden while Hearth runs come and go.",
    target: "#seed-switch",
    placement: "bottom",
    blocking: true,
  },
  crown: {
    title: "The Crown of Dawn",
    body: "The third and final constellation. Crown worlds are <b>fusion engines</b>: they continuously drink resources from your other gardens (red rates in the top bar) and forge new ones. If a stock runs low, engines <b>slow down — never below zero</b>.",
    target: "#seed-switch",
    placement: "bottom",
    blocking: true,
  },
  trials: {
    title: "Trials of the Gardener",
    body: "A new section in the Ascension tab: ascend <b>into a Trial</b> and play one run under bent rules. Completing it unlocks a <b>permanent new mechanic</b>. Abandoning costs nothing — you simply keep the run.",
    target: '.tab-btn[data-tab="ascend"]',
    placement: "bottom",
    blocking: true,
    onEnter: () => switchTab("ascend"),
  },
};

// ---------------------------------------------------------------------------
// Runtime
// ---------------------------------------------------------------------------

let root: HTMLElement | null = null;
let hole: HTMLElement | null = null;
let pop: HTMLElement | null = null;
let introIndex = -1;
let contextId: string | null = null;
let resizeObs: (() => void) | null = null;

function flag(s: GameState, key: string): boolean {
  return s.flags[key] === true;
}

function setFlag(s: GameState, key: string): void {
  s.flags[key] = true;
}

export function introTutorialNeeded(s: GameState): boolean {
  return s.ascensions === 0 && s.flags.tut_intro_done !== true && s.flags.tut_skip !== true;
}

export function tutorialActive(): boolean {
  return introIndex >= 0 || contextId !== null;
}

function ensureDom(): void {
  if (root) return;
  root = document.createElement("div");
  root.id = "tut-root";
  root.className = "tut-root hidden";
  root.innerHTML = `
    <div class="tut-scrim"></div>
    <div class="tut-hole"></div>
    <div class="tut-pop">
      <div class="tut-pop-title"></div>
      <div class="tut-pop-body"></div>
      <div class="tut-pop-hint hidden"></div>
      <div class="tut-pop-actions">
        <button type="button" class="btn ghost tut-skip">Skip tutorial</button>
        <button type="button" class="btn primary tut-next">Next</button>
      </div>
    </div>
    <button type="button" class="tut-skip-corner">Skip</button>`;
  document.body.appendChild(root);
  hole = root.querySelector(".tut-hole")!;
  pop = root.querySelector(".tut-pop")!;
  root.querySelector(".tut-skip")!.addEventListener("click", skipAll);
  root.querySelector(".tut-skip-corner")!.addEventListener("click", skipAll);
  bindNextButton();
  resizeObs = () => layoutCurrentStep();
  window.addEventListener("resize", resizeObs);
}

function bindNextButton(): void {
  if (!root) return;
  const nextBtn = root.querySelector<HTMLButtonElement>(".tut-next")!;
  nextBtn.onclick = () => {
    if (contextId) {
      contextId = null;
      teardown();
      saveState(G.state);
      return;
    }
    advanceIntro(true);
  };
}

function skipAll(): void {
  // Skipping a REPLAY just closes it — future unlock spotlights stay live.
  // Skipping the first-run intro suppresses everything, as asked.
  if (G.state.flags.tut_intro_done !== true) {
    G.state.flags.tut_skip = true;
    G.state.flags.tut_intro_done = true;
    for (const id of Object.keys(CONTEXT)) G.state.flags[`tut_ctx_${id}`] = true;
  }
  teardown();
  saveState(G.state);
}

function teardown(): void {
  introIndex = -1;
  contextId = null;
  root?.classList.add("hidden");
}

function currentIntroStep(): TutorialStep | null {
  return introIndex >= 0 && introIndex < INTRO.length ? INTRO[introIndex] : null;
}

function layoutCurrentStep(): void {
  if (!root || !hole || !pop) return;
  const step = contextId ? CONTEXT[contextId] : currentIntroStep();
  if (!step) return;

  const titleEl = pop.querySelector(".tut-pop-title")!;
  const bodyEl = pop.querySelector(".tut-pop-body")!;
  const hintEl = pop.querySelector<HTMLElement>(".tut-pop-hint")!;
  const nextBtn = pop.querySelector<HTMLButtonElement>(".tut-next")!;
  const skipBtn = pop.querySelector<HTMLButtonElement>(".tut-skip")!;
  const skipCorner = root.querySelector<HTMLButtonElement>(".tut-skip-corner")!;

  titleEl.textContent = step.title;
  bodyEl.innerHTML = step.body;
  if (step.hint) {
    hintEl.textContent = step.hint;
    hintEl.classList.remove("hidden");
  } else {
    hintEl.textContent = "";
    hintEl.classList.add("hidden");
  }

  const isIntro = contextId === null;
  skipBtn.classList.toggle("hidden", !isIntro);
  skipCorner.classList.toggle("hidden", !isIntro);
  nextBtn.classList.remove("hidden");
  nextBtn.textContent = contextId ? "Got it" : "Next";
  bindNextButton();

  const blocking = step.blocking === true || step.placement === "center";
  root.classList.toggle("tut-blocking", blocking);
  root.classList.toggle("tut-pass", !blocking);

  if (!step.target || step.placement === "center") {
    hole.classList.add("hidden");
    pop.style.left = "50%";
    pop.style.top = "50%";
    pop.style.transform = "translate(-50%, -50%)";
    pop.classList.add("tut-pop-center");
    return;
  }

  pop.classList.remove("tut-pop-center");
  hole.classList.remove("hidden");
  const el = document.querySelector(step.target);
  if (!el) {
    hole.classList.add("hidden");
    pop.style.left = "50%";
    pop.style.top = "50%";
    pop.style.transform = "translate(-50%, -50%)";
    return;
  }

  const pad = 8;
  const r = el.getBoundingClientRect();
  hole.style.left = `${r.left - pad}px`;
  hole.style.top = `${r.top - pad}px`;
  hole.style.width = `${r.width + pad * 2}px`;
  hole.style.height = `${r.height + pad * 2}px`;

  const margin = 14;
  pop.style.transform = "none";
  let left = r.left;
  let top = r.bottom + margin;
  if (step.placement === "top") {
    top = r.top - margin;
    pop.style.transform = "translateY(-100%)";
  } else if (step.placement === "left") {
    left = r.left - margin;
    top = r.top + r.height / 2;
    pop.style.transform = "translate(-100%, -50%)";
  } else if (step.placement === "right") {
    left = r.right + margin;
    top = r.top + r.height / 2;
    pop.style.transform = "translateY(-50%)";
  } else {
    left = r.left + r.width / 2;
    pop.style.transform = "translateX(-50%)";
  }
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;

  // Keep popover on screen
  requestAnimationFrame(() => {
    const pr = pop!.getBoundingClientRect();
    if (pr.right > window.innerWidth - 8) {
      pop!.style.left = `${window.innerWidth - pr.width - 8}px`;
      pop!.style.transform = "none";
    }
    if (pr.bottom > window.innerHeight - 8) {
      pop!.style.top = `${window.innerHeight - pr.height - 8}px`;
    }
  });
}

function showIntroStep(idx: number): void {
  ensureDom();
  introIndex = idx;
  contextId = null;
  const step = INTRO[idx];
  step.onEnter?.();
  root!.classList.remove("hidden");
  layoutCurrentStep();
}

function advanceIntro(_manual = false): void {
  const step = currentIntroStep();
  if (!step) return;

  const next = introIndex + 1;
  if (next >= INTRO.length) {
    G.state.flags.tut_intro_done = true;
    teardown();
    saveState(G.state);
    return;
  }
  showIntroStep(next);
}

export function startIntroTutorial(): void {
  if (!introTutorialNeeded(G.state)) return;
  baseline = { clicks: G.state.lifetime.clicks, upgradeLevels: totalUpgradeLevels(G.state) };
  showIntroStep(0);
}

/**
 * Replay the intro walkthrough on demand (Settings). Only the intro re-runs;
 * contextual unlock spotlights stay one-time — their moments have passed.
 */
export function replayIntroTutorial(): void {
  G.state.flags.tut_skip = false;
  baseline = { clicks: G.state.lifetime.clicks, upgradeLevels: totalUpgradeLevels(G.state) };
  showIntroStep(0);
}

/**
 * A save from before the tutorial existed (or that predates newer steps):
 * silently absorb every unlock moment that already happened, so a veteran
 * isn't greeted by a stack of spotlights for systems they've used for hours.
 */
function seedVeteranFlags(s: GameState): void {
  if (relicsTabOpen(s)) setFlag(s, "tut_ctx_relics");
  if (attuneTabOpen(s)) setFlag(s, "tut_ctx_attune");
  if (ascendTabOpen(s)) setFlag(s, "tut_ctx_ascend");
  if (s.lifetime.events >= 1) setFlag(s, "tut_ctx_events");
  if (s.flags.veilUnlocked === true) setFlag(s, "tut_ctx_veil");
  if (s.flags.crownUnlocked === true) setFlag(s, "tut_ctx_crown");
  if (trialsUnlocked(s)) setFlag(s, "tut_ctx_trials");
  if (RITUALS.some((r) => ritualUnlocked(s, r))) setFlag(s, "tut_ctx_rituals");
}

// Same thresholds the tab bar uses (ui.ts TABS). Duplicated here so the
// tutorial can poll them centrally instead of depending on tab-diff timing.
function relicsTabOpen(s: GameState): boolean {
  return s.run.spark >= ECON.relicTabUnlockRunSpark || s.ascensions > 0;
}
function attuneTabOpen(s: GameState): boolean {
  return s.run.spark >= ECON.attunementUnlockRunSpark || s.ascensions > 0;
}
function ascendTabOpen(s: GameState): boolean {
  return s.run.spark >= ECON.ascensionTabUnlockRunSpark || s.ascensions > 0;
}

/** Poll wait conditions and contextual triggers. Call from updateAll. */
export function tickTutorial(): void {
  if (contextId) {
    layoutCurrentStep(); // keep the spotlight glued through reflows
    return;
  }

  if (introIndex >= 0) {
    const step = currentIntroStep();
    if (step?.waitFor?.(G.state)) {
      advanceIntro(false);
    } else {
      layoutCurrentStep();
    }
    return;
  }

  const s = G.state;
  // Intro not finished and not running — only auto-dismiss for saves that
  // predated the tutorial (already deep into the game).
  if (s.flags.tut_intro_done !== true && s.flags.tut_skip !== true && introIndex < 0) {
    if (introTutorialNeeded(s)) return;
    setFlag(s, "tut_intro_done");
    seedVeteranFlags(s);
  }

  // Let the player read/dismiss any open modal (offline summary, handbook,
  // confirm) first; the spotlight fires on a later tick.
  if (document.querySelector(".modal-overlay")) return;

  // One spotlight at a time: if a condition holds while another spotlight is
  // showing, its flag stays unset and it simply fires on a later tick.
  const tryCtx = (id: string, cond: boolean): void => {
    if (contextId !== null) return;
    if (!cond || flag(s, `tut_ctx_${id}`)) return;
    setFlag(s, `tut_ctx_${id}`);
    showContext(id);
  };

  tryCtx("relics", relicsTabOpen(s));
  tryCtx("attune", attuneTabOpen(s));
  tryCtx("ascend", ascendTabOpen(s));
  tryCtx("events", s.lifetime.events >= 1);
  tryCtx("veil", s.flags.veilUnlocked === true);
  tryCtx("crown", s.flags.crownUnlocked === true);
  if (trialsUnlocked(s) && !flag(s, "tut_ctx_trials")) {
    // The spotlight replaces the plain hint toast for this one.
    s.flags.hint_trials = true;
    tryCtx("trials", true);
  }
}

/**
 * Show a contextual spotlight once, from event-driven UI code (e.g. the
 * rituals bar appearing). Safe to call repeatedly: if the tutorial is busy
 * the flag stays unset and a later call (or tickTutorial) gets it.
 */
export function queueContextTutorial(id: keyof typeof CONTEXT): void {
  const s = G.state;
  if (introIndex >= 0 || contextId !== null) return;
  if (document.querySelector(".modal-overlay")) return;
  if (s.flags.tut_intro_done !== true || flag(s, `tut_ctx_${id}`)) return;
  setFlag(s, `tut_ctx_${id}`);
  showContext(id);
  saveState(s);
}

function showContext(id: string): void {
  if (!CONTEXT[id]) return;
  ensureDom();
  contextId = id;
  introIndex = -1;
  CONTEXT[id].onEnter?.();
  root!.classList.remove("hidden");
  layoutCurrentStep();
}
