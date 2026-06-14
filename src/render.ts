// Canvas renderers: the living Worldseeds and the animated terrariums.
// Painted assets composited with procedural animation.

import type { BiomeDef, ConstellationId, Derived, GameState } from "./types";
import { LivingTree } from "./tree";
import { growthPointsFor, petalVisualKind, eraFloat } from "./engine";
import { GardenScene, drawGroundGarden, type SpiritCollectEvent } from "./garden-scene";
import { drawEraBackdrop, domeAlphaForEra } from "./era-scene";
import domeUrl from "./assets/terrarium_dome.png";
import nebulaUrl from "./assets/nebula_bg.jpg";
import orbVerdantUrl from "./assets/orb_verdant.png";
import orbGlassreefUrl from "./assets/orb_glassreef.png";
import orbEmberclockUrl from "./assets/orb_emberclock.png";
import orbMoonmothUrl from "./assets/orb_moonmoth.png";
import orbThunderbloomUrl from "./assets/orb_thunderbloom.png";
import orbSingularityUrl from "./assets/orb_singularity.png";
import orbCrystallineUrl from "./assets/orb_crystalline.png";
import orbFrostfireUrl from "./assets/orb_frostfire.png";
import orbLoomUrl from "./assets/orb_loom.png";
import orbKilncradleUrl from "./assets/orb_kilncradle.png";
import orbMirrormereUrl from "./assets/orb_mirrormere.png";
import orbSunspireUrl from "./assets/orb_sunspire.png";
import orbMistwealdUrl from "./assets/orb_mistweald.png";
import orbMoonshroudUrl from "./assets/orb_moonshroud.png";
import orbVeilheartUrl from "./assets/orb_veilheart.png";
import orbSparkwellUrl from "./assets/orb_sparkwell.png";
import orbDewgraspUrl from "./assets/orb_dewgrasp.png";
import orbAuroraThroneUrl from "./assets/orb_aurora_throne.png";

function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

function ready(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

const NEBULA_IMG = loadImg(nebulaUrl);
const DOME_IMG = loadImg(domeUrl);

/**
 * Each seed grows through four named stages. The Hearth seed's stage is driven
 * by Spark earned this run (so every run replays the growth arc); the Veiled
 * Bloom never resets, so its stage tracks lifetime Lumen. Branches themselves
 * come from purchases in that constellation (see tree.ts).
 */
const STAGES: Record<ConstellationId, { at: number[]; names: string[] }> = {
  hearth: {
    at: [0, 6_000, 500_000, 50_000_000],
    names: ["Dormant Bud", "Awakened Seed", "Blooming World-Tree", "Ascendant Star-Tree"],
  },
  veil: {
    at: [0, 2_000, 100_000, 5_000_000],
    names: ["Veiled Bud", "Lumen Sprout", "Twilight Bloom", "Crowned Veil-Tree"],
  },
  crown: {
    at: [0, 5_000, 300_000, 20_000_000],
    names: ["Dawn Ember", "Gilded Sapling", "Radiant Colossus", "The Worldcrown"],
  },
};

/** The metric that drives a seed's stage: run Spark (hearth) or lifetime Lumen/Radiance. */
export function seedStageValue(s: GameState, c: ConstellationId): number {
  if (c === "hearth") return s.run.spark;
  if (c === "veil") return s.lifetime.lumen;
  return s.lifetime.radiance;
}

export function seedStageIndex(value: number, c: ConstellationId = "hearth"): number {
  const at = STAGES[c].at;
  let idx = 0;
  for (let i = 0; i < at.length; i++) {
    if (value >= at[i]) idx = i;
  }
  return idx;
}

export function seedStageName(idx: number, c: ConstellationId = "hearth"): string {
  const names = STAGES[c].names;
  return names[Math.max(0, Math.min(idx, names.length - 1))];
}

/** Progress (0..1) toward the next seed stage, for goal display. */
export function seedStageProgress(value: number, c: ConstellationId = "hearth"): number {
  const at = STAGES[c].at;
  const idx = seedStageIndex(value, c);
  if (idx >= at.length - 1) return 1;
  const cur = at[idx];
  const next = at[idx + 1];
  // log-scale progress feels fairer for exponential numbers
  const p = (Math.log10(Math.max(value, 1)) - Math.log10(Math.max(cur, 1))) /
            (Math.log10(next) - Math.log10(Math.max(cur, 1)));
  return Math.max(0, Math.min(p, 1));
}

// dev-only visual tuning: ?tree=N forces branch count, ?stageu=U forces palette
const DEV_PARAMS = new URLSearchParams(location.search);
const DEV_TREE = DEV_PARAMS.has("tree") ? Number(DEV_PARAMS.get("tree")) : null;
const DEV_STAGEU = DEV_PARAMS.has("stageu") ? Number(DEV_PARAMS.get("stageu")) : null;
/** ?orbtier=N forces every orb's growth tier (0-3) for visual tuning. */
const DEV_ORBTIER = DEV_PARAMS.has("orbtier") ? Number(DEV_PARAMS.get("orbtier")) : null;

/** Painted biome orbs orbit their seed — instant visual feedback of which worlds you've grown. */
interface OrbDef {
  id: string;
  label: string;
  color: string;
  img: HTMLImageElement;
  phase: number;
  tier: number;
  constellation: ConstellationId;
}

const ORBS: OrbDef[] = [
  { id: "verdant", label: "Verdant Cradle", color: "#5ad58d", img: loadImg(orbVerdantUrl), phase: 0.0, tier: 0, constellation: "hearth" },
  { id: "glassreef", label: "Glassreef Lagoon", color: "#48c9b0", img: loadImg(orbGlassreefUrl), phase: 2.1, tier: 1, constellation: "hearth" },
  { id: "emberclock", label: "Emberclock Foundry", color: "#f39c12", img: loadImg(orbEmberclockUrl), phase: 4.2, tier: 2, constellation: "hearth" },
  { id: "moonmoth", label: "Moonmoth Library", color: "#bb8fce", img: loadImg(orbMoonmothUrl), phase: 1.05, tier: 1, constellation: "hearth" },
  { id: "thunderbloom", label: "Thunderbloom Peaks", color: "#f7dc6f", img: loadImg(orbThunderbloomUrl), phase: 3.15, tier: 2, constellation: "hearth" },
  { id: "singularity", label: "The Quiet Singularity", color: "#e94560", img: loadImg(orbSingularityUrl), phase: 5.25, tier: 0, constellation: "hearth" },
  { id: "crystalline", label: "Crystalline Hollows", color: "#9bdcff", img: loadImg(orbCrystallineUrl), phase: 0.6, tier: 0, constellation: "veil" },
  { id: "mistweald", label: "Mistweald Fen", color: "#aed6f1", img: loadImg(orbMistwealdUrl), phase: 1.8, tier: 0, constellation: "veil" },
  { id: "frostfire", label: "Frostfire Tundra", color: "#aee6ff", img: loadImg(orbFrostfireUrl), phase: 2.7, tier: 1, constellation: "veil" },
  { id: "moonshroud", label: "Moonshroud Archive", color: "#d7bde2", img: loadImg(orbMoonshroudUrl), phase: 3.9, tier: 1, constellation: "veil" },
  { id: "loom", label: "The Loom of Night", color: "#d6c9ff", img: loadImg(orbLoomUrl), phase: 4.8, tier: 2, constellation: "veil" },
  { id: "veilheart", label: "The Veiled Heart", color: "#d6c9ff", img: loadImg(orbVeilheartUrl), phase: 5.7, tier: 0, constellation: "veil" },
  { id: "kilncradle", label: "The Kilncradle", color: "#ffb45e", img: loadImg(orbKilncradleUrl), phase: 0.9, tier: 0, constellation: "crown" },
  { id: "sparkwell", label: "The Sparkwell", color: "#ffe9a8", img: loadImg(orbSparkwellUrl), phase: 2.0, tier: 0, constellation: "crown" },
  { id: "dewgrasp", label: "Dewgrasp Basin", color: "#cfe6ff", img: loadImg(orbDewgraspUrl), phase: 2.8, tier: 1, constellation: "crown" },
  { id: "mirrormere", label: "Mirrormere", color: "#cfe6ff", img: loadImg(orbMirrormereUrl), phase: 3.0, tier: 1, constellation: "crown" },
  { id: "sunspire", label: "The Sunspire", color: "#ffe9a8", img: loadImg(orbSunspireUrl), phase: 5.1, tier: 2, constellation: "crown" },
  { id: "aurora_throne", label: "The Aurora Throne", color: "#f8f4ff", img: loadImg(orbAuroraThroneUrl), phase: 5.8, tier: 2, constellation: "crown" },
];

// --- orb growth tiers: worlds visibly flourish as they level ----------------
// Tier 1 at world level 10, tier 2 at 25, tier 3 at 40 — each adds a themed,
// animated decoration on the orbiting orb so every Grow purchase eventually
// SHOWS (the same PLG rule the central tree follows).

export function orbGrowthTier(level: number): number {
  return level >= 40 ? 3 : level >= 25 ? 2 : level >= 10 ? 1 : 0;
}

/** Tiny 4-point glint. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
  ctx.stroke();
  ctx.restore();
}

/**
 * Per-world growth decorations, drawn over the orb image. `R` is the orb's
 * visual radius; everything scales from it. All effects are additive light
 * ("screen") so they read as living energy, not paint.
 */
function drawOrbGrowth(
  ctx: CanvasRenderingContext2D, id: string, x: number, y: number, R: number,
  tier: number, t: number, color: string, baseAlpha: number,
): void {
  if (tier <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = baseAlpha;
  const TAU = Math.PI * 2;
  switch (id) {
    case "verdant": { // leaves unfurl around the lower rim; tier 3 adds fireflies
      const n = 1 + tier * 2;
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.25 + (i / (n - 1 || 1)) * Math.PI * 0.5; // lower arc
        const sway = Math.sin(t * 0.0012 + i * 1.7) * 0.12;
        const lx = x + Math.cos(a) * R * 0.95;
        const ly = y + Math.sin(a) * R * 0.95;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(a + Math.PI / 2 + sway);
        ctx.globalAlpha = baseAlpha * 0.8;
        ctx.beginPath();
        ctx.ellipse(0, -R * 0.12, R * 0.06, R * 0.14, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      if (tier >= 3) {
        for (let i = 0; i < 3; i++) {
          const fa = t * 0.0006 + i * 2.1;
          const fx = x + Math.cos(fa) * R * (1.15 + 0.12 * Math.sin(t * 0.001 + i));
          const fy = y + Math.sin(fa * 1.3) * R * 0.8;
          const tw = 0.45 + 0.45 * Math.sin(t * 0.004 + i * 2.6);
          ctx.fillStyle = "#d8ffae";
          ctx.globalAlpha = baseAlpha * tw;
          ctx.beginPath();
          ctx.arc(fx, fy, R * 0.035, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case "mistweald":
    case "glassreef": { // bubbles rise; tier 3 adds a moonlit crest
      const n = tier + 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        const cyc = ((t * 0.00035 + i * 0.37) % 1);
        const bx = x + Math.sin(t * 0.001 + i * 2.4) * R * 0.3 + (i - n / 2) * R * 0.22;
        const by = y + R * 0.7 - cyc * R * 1.7;
        ctx.globalAlpha = baseAlpha * (1 - cyc) * 0.8;
        ctx.beginPath();
        ctx.arc(bx, by, R * (0.04 + 0.03 * ((i * 7) % 3)), 0, TAU);
        ctx.stroke();
      }
      if (tier >= 3) {
        ctx.globalAlpha = baseAlpha * (0.35 + 0.15 * Math.sin(t * 0.0015));
        ctx.strokeStyle = "#d8fff4";
        ctx.lineWidth = R * 0.05;
        ctx.beginPath();
        ctx.arc(x, y, R * 1.02, -Math.PI * 0.78, -Math.PI * 0.32);
        ctx.stroke();
      }
      break;
    }
    case "sparkwell":
    case "emberclock": { // embers drift up; tier 3 stokes a hearth-glow below
      const n = tier + 1;
      for (let i = 0; i < n; i++) {
        const cyc = ((t * 0.00045 + i * 0.41) % 1);
        const ex = x + Math.sin(t * 0.0014 + i * 3.1) * R * 0.35 + (i - n / 2) * R * 0.18;
        const ey = y + R * 0.6 - cyc * R * 1.5;
        const flick = 0.6 + 0.4 * Math.sin(t * 0.01 + i * 5);
        ctx.fillStyle = i % 2 ? "#ffd27a" : color;
        ctx.globalAlpha = baseAlpha * (1 - cyc) * flick;
        ctx.beginPath();
        ctx.arc(ex, ey, R * 0.045, 0, TAU);
        ctx.fill();
      }
      if (tier >= 3) {
        const pulse = 0.25 + 0.12 * Math.sin(t * 0.003);
        const g = ctx.createRadialGradient(x, y + R * 0.8, 0, x, y + R * 0.8, R * 0.9);
        g.addColorStop(0, `rgba(255,150,50,${(baseAlpha * pulse).toFixed(3)})`);
        g.addColorStop(1, "rgba(255,150,50,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y + R * 0.8, R * 0.9, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "moonshroud":
    case "moonmoth": { // a ring of moon-dust; tier 3 sends moths circling
      const n = 3 + tier * 2;
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = t * 0.0008 + (i / n) * TAU;
        const dx = x + Math.cos(a) * R * 1.25;
        const dy = y + Math.sin(a) * R * 0.45;
        ctx.globalAlpha = baseAlpha * (0.4 + 0.3 * Math.sin(a * 2 + t * 0.002));
        ctx.beginPath();
        ctx.arc(dx, dy, R * 0.035, 0, TAU);
        ctx.fill();
      }
      if (tier >= 3) {
        for (let i = 0; i < 2; i++) {
          const a = t * 0.0014 + i * Math.PI;
          const mx = x + Math.cos(a) * R * 1.35;
          const my = y + Math.sin(a) * R * 0.6;
          const flap = Math.abs(Math.sin(t * 0.02 + i * 3));
          ctx.fillStyle = "#e8d9ff";
          ctx.globalAlpha = baseAlpha * 0.8;
          ctx.beginPath();
          ctx.ellipse(mx - R * 0.05, my, R * 0.05 * flap + 0.5, R * 0.035, -0.5, 0, TAU);
          ctx.ellipse(mx + R * 0.05, my, R * 0.05 * flap + 0.5, R * 0.035, 0.5, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case "thunderbloom": { // intermittent lightning crackles off the rim
      for (let i = 0; i < tier; i++) {
        const cycle = (t * 0.001 + i * 1.37) % 3; // each bolt strobes briefly every ~3s
        if (cycle > 0.25) continue;
        const a = ((Math.floor(t * 0.001 / 3) * 7 + i * 13) % 12) / 12 * TAU;
        let bx = x + Math.cos(a) * R * 0.9;
        let by = y + Math.sin(a) * R * 0.9;
        ctx.strokeStyle = "#fff7c4";
        ctx.lineWidth = Math.max(R * 0.03, 1);
        ctx.globalAlpha = baseAlpha * (1 - cycle * 4) * 0.9;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let s = 0; s < 3; s++) {
          bx += Math.cos(a + Math.sin(bx * 12.9898 + s) * 0.9) * R * 0.22;
          by += Math.sin(a + Math.cos(by * 78.233 + s) * 0.9) * R * 0.22;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        if (tier >= 3) {
          ctx.fillStyle = `rgba(247,220,111,${(baseAlpha * (1 - cycle * 4) * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, R * 1.15, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case "veilheart":
    case "singularity": { // a tilted accretion ring; tier 3 feeds infalling sparks
      ctx.strokeStyle = color;
      for (let i = 0; i < Math.min(tier, 2); i++) {
        ctx.globalAlpha = baseAlpha * (0.45 - i * 0.15);
        ctx.lineWidth = Math.max(R * (0.05 - i * 0.015), 1);
        ctx.beginPath();
        ctx.ellipse(x, y, R * (1.2 + i * 0.25), R * (0.34 + i * 0.08), -0.45, 0, TAU);
        ctx.stroke();
      }
      if (tier >= 3) {
        for (let i = 0; i < 3; i++) {
          const cyc = ((t * 0.0004 + i * 0.33) % 1);
          const a = i * 2.1 + cyc * 4;
          const rr = R * (1.5 - cyc * 1.1);
          ctx.fillStyle = "#ff9eb0";
          ctx.globalAlpha = baseAlpha * cyc * 0.9;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.34, R * 0.04, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case "crystalline": { // crystal shards bud from the rim and learn to shine
      const n = 1 + tier;
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.4 + i * (TAU / Math.max(n, 3)) * 0.8;
        const len = R * (0.22 + tier * 0.05);
        const tipX = x + Math.cos(a) * (R * 0.92 + len);
        const tipY = y + Math.sin(a) * (R * 0.92 + len);
        ctx.globalAlpha = baseAlpha * 0.75;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a - 0.13) * R * 0.92, y + Math.sin(a - 0.13) * R * 0.92);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(x + Math.cos(a + 0.13) * R * 0.92, y + Math.sin(a + 0.13) * R * 0.92);
        ctx.closePath();
        ctx.fill();
        if (tier >= 2) {
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.003 + i * 2.2));
          glint(ctx, tipX, tipY, R * 0.09 * tw, "#e8fbff", baseAlpha * tw);
        }
      }
      break;
    }
    case "frostfire": { // icicles grow from the under-rim; sparkles, then a frost halo
      const n = 1 + tier;
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.32 + (i / Math.max(n - 1, 1)) * 0.36); // hanging arc
        const baseX = x + Math.cos(a) * R * 0.92;
        const baseY = y + Math.sin(a) * R * 0.92;
        const len = R * (0.18 + tier * 0.07 + (i % 2) * 0.06);
        ctx.globalAlpha = baseAlpha * 0.85;
        ctx.beginPath();
        ctx.moveTo(baseX - R * 0.05, baseY);
        ctx.lineTo(baseX, baseY + len);
        ctx.lineTo(baseX + R * 0.05, baseY);
        ctx.closePath();
        ctx.fill();
        if (tier >= 2) {
          const tw = Math.abs(Math.sin(t * 0.0025 + i * 3.3));
          glint(ctx, baseX, baseY + len, R * 0.08 * tw, "#ffffff", baseAlpha * tw * 0.9);
        }
      }
      if (tier >= 3) {
        ctx.globalAlpha = baseAlpha * (0.22 + 0.1 * Math.sin(t * 0.0012));
        ctx.strokeStyle = "#e8faff";
        ctx.lineWidth = R * 0.06;
        ctx.beginPath();
        ctx.arc(x, y, R * 1.12, 0, TAU);
        ctx.stroke();
      }
      break;
    }
    case "loom": { // threads of night weave across; tier 3 beads them with light
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      for (let i = 0; i < tier; i++) {
        const sway = Math.sin(t * 0.0009 + i * 2.4) * R * 0.18;
        const a0 = i * 1.1 - 0.6;
        ctx.globalAlpha = baseAlpha * 0.55;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a0) * R * 1.25, y + Math.sin(a0) * R * 1.25);
        ctx.quadraticCurveTo(x + sway, y - sway, x - Math.cos(a0) * R * 1.25, y - Math.sin(a0) * R * 1.25);
        ctx.stroke();
        if (tier >= 3) {
          const cyc = ((t * 0.0005 + i * 0.45) % 1);
          const bx = x + Math.cos(a0) * R * 1.25 * (1 - 2 * cyc) + sway * (1 - Math.abs(1 - 2 * cyc));
          const by = y + Math.sin(a0) * R * 1.25 * (1 - 2 * cyc) - sway * (1 - Math.abs(1 - 2 * cyc));
          ctx.fillStyle = "#f1eaff";
          ctx.globalAlpha = baseAlpha * 0.85;
          ctx.beginPath();
          ctx.arc(bx, by, R * 0.04, 0, TAU);
          ctx.fill();
        }
      }
      break;
    }
    case "kilncradle": { // the kiln breathes; sparks pop on the beat
      const pulse = 0.2 + 0.13 * Math.sin(t * 0.0035) + tier * 0.05;
      const g = ctx.createRadialGradient(x, y + R * 0.5, 0, x, y + R * 0.5, R * 1.1);
      g.addColorStop(0, `rgba(255,170,80,${(baseAlpha * pulse).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,170,80,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y + R * 0.5, R * 1.1, 0, TAU);
      ctx.fill();
      for (let i = 0; i < tier; i++) {
        const cyc = ((t * 0.0008 + i * 0.43) % 1);
        if (cyc > 0.55) continue;
        const a = (i * 2.4 + Math.floor(t * 0.0008 + i * 0.43)) % TAU;
        ctx.fillStyle = "#ffe2ae";
        ctx.globalAlpha = baseAlpha * (1 - cyc / 0.55);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * R * (0.9 + cyc), y + R * 0.4 - cyc * R * 1.2, R * 0.04, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "dewgrasp":
    case "mirrormere": { // mirror shards circle, flashing as they catch the light
      const n = 1 + tier;
      for (let i = 0; i < n; i++) {
        const a = t * 0.0006 + (i / n) * TAU;
        const sx = x + Math.cos(a) * R * 1.3;
        const sy = y + Math.sin(a) * R * 0.5;
        const facing = Math.sin(a + t * 0.0005);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a);
        ctx.fillStyle = color;
        ctx.globalAlpha = baseAlpha * (0.45 + 0.3 * Math.abs(facing));
        ctx.fillRect(-R * 0.07, -R * 0.045, R * 0.14, R * 0.09);
        ctx.restore();
        if (tier >= 2 && facing > 0.92) glint(ctx, sx, sy, R * 0.14, "#ffffff", baseAlpha);
      }
      break;
    }
    case "aurora_throne":
    case "sunspire": { // a growing corona; tier 3 throws flare arcs
      const n = 5 + tier * 3;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(R * 0.025, 1);
      for (let i = 0; i < n; i++) {
        const a = t * 0.0003 + (i / n) * TAU;
        const breathe = 1 + 0.1 * Math.sin(t * 0.002 + i * 1.9);
        ctx.globalAlpha = baseAlpha * (0.35 + 0.25 * Math.sin(t * 0.0025 + i));
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * R * 1.0, y + Math.sin(a) * R * 1.0);
        ctx.lineTo(x + Math.cos(a) * R * (1.14 + tier * 0.05) * breathe, y + Math.sin(a) * R * (1.14 + tier * 0.05) * breathe);
        ctx.stroke();
      }
      if (tier >= 3) {
        const fa = (Math.floor(t * 0.0004) * 2.4) % TAU;
        const fp = (t * 0.0004) % 1;
        ctx.globalAlpha = baseAlpha * Math.sin(fp * Math.PI) * 0.6;
        ctx.lineWidth = R * 0.04;
        ctx.beginPath();
        ctx.arc(x, y, R * 1.3, fa, fa + 0.9);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

// --- tiny deterministic RNG so terrarium layouts don't jitter -------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// ---------------------------------------------------------------------------
// Worldseed view
// ---------------------------------------------------------------------------

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string;
}

interface Ring { x: number; y: number; r: number; maxR: number; color: string; }

type PetalKind = "pink" | "cyan" | "gold" | "ember";

interface GardenPetal {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  kind: PetalKind;
  size: number;
  wobble: number;
}

const PETAL_COLORS: Record<PetalKind, { fill: string; edge: string }> = {
  pink: { fill: "#f4b8d9", edge: "#e8a0c8" },
  cyan: { fill: "#7ee8d8", edge: "#48c9b0" },
  gold: { fill: "#ffe9a8", edge: "#e8c574" },
  ember: { fill: "#ffb08a", edge: "#f0934e" },
};

export class SeedView {
  private canvas: HTMLCanvasElement;
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private petals: GardenPetal[] = [];
  private nextPetalId = 1;
  private petalSpawnAcc = 0;
  private gardenScene = new GardenScene();
  private clickPulse = 0;
  /** Continuous era value (1..3) from the last frame, for dome fade + theming. */
  private lastEraU = 1;
  private lastDome = { w: 800, top: 40 };
  /** Which seed is on stage: the Hearth Worldseed or the Veiled Bloom. */
  activeSeed: ConstellationId = "hearth";
  /** One living tree per constellation — each bud regrows from scratch. */
  private trees: Record<ConstellationId, LivingTree> = {
    hearth: new LivingTree(0x5eed),
    veil: new LivingTree(0x7e11),
    crown: new LivingTree(0xc801),
  };
  private shownStage: Record<ConstellationId, number> = { hearth: -1, veil: -1, crown: -1 };
  /** Last-frame orb positions, for hit-testing clicks on orbiting worlds. */
  private orbHits: { id: string; x: number; y: number; r: number }[] = [];
  /** Central dome zone where clicks always feed the seed, even if an orb drifts across. */
  private seedZone: { x: number; y: number; rx: number; ry: number } | null = null;
  /** Set by the UI: fired when the player clicks an orbiting world. */
  onOrbClick: ((biomeId: string) => void) | null = null;
  /** Set by the UI: fired once when the seed evolves into a new form. */
  onStageChange: ((stageName: string) => void) | null = null;
  /** Set by the UI: spirit attendants auto-collect a petal. */
  onSpiritCollect: ((ev: SpiritCollectEvent) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  /** Returns the biome id under (x, y), or null. Used before treating a click as a seed click. */
  hitOrb(x: number, y: number): string | null {
    const z = this.seedZone;
    if (z) {
      const dx = (x - z.x) / z.rx;
      const dy = (y - z.y) / z.ry;
      if (dx * dx + dy * dy < 1) return null; // inside the dome: always a seed click
    }
    for (const h of this.orbHits) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 < h.r * h.r) return h.id;
    }
    return null;
  }

  center(): { x: number; y: number } {
    return { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight / 2 - 8 };
  }

  pulse(): void {
    this.clickPulse = 1;
  }

  burst(x: number, y: number, color: string, count: number, speed = 1): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (1 + Math.random() * 2.5) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 0.8,
        life: 1, maxLife: 0.6 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  ring(color: string): void {
    const c = this.center();
    this.rings.push({ x: c.x, y: c.y, r: 30, maxR: 120, color });
  }

  /** Click a falling petal before it hits the ground. */
  hitPetal(x: number, y: number): number | null {
    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      const r = p.size * 2.4;
      if ((x - p.x) ** 2 + (y - p.y) ** 2 < r * r) return p.id;
    }
    return null;
  }

  removePetal(id: number): void {
    this.petals = this.petals.filter((p) => p.id !== id);
  }

  trySpawnPetalFromClick(s: GameState, d: Derived, x: number, y: number): void {
    if (d.petalClickChance <= 0 || this.activeSeed !== "hearth") return;
    if (Math.random() >= d.petalClickChance) return;
    if (this.petals.length >= 14) return;
    const { w, top } = this.lastDome;
    this.spawnPetal(
      petalVisualKind(s),
      x - 12 + Math.random() * 24,
      y - 16 - Math.random() * 10,
      w,
      top,
    );
  }

  private spawnPetal(kind: PetalKind, x: number, y: number, _w: number, _domeTop: number): void {
    this.petals.push({
      id: this.nextPetalId++,
      x,
      y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: 0.15 + Math.random() * 0.25,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.8,
      kind,
      size: 4 + Math.random() * 2.5,
      wobble: Math.random() * 10,
    });
  }

  private tickPetals(
    dt: number,
    s: GameState,
    d: Derived,
    w: number,
    h: number,
    domeTop: number,
    domeH: number,
  ): void {
    if (this.activeSeed !== "hearth") {
      this.petals = [];
      return;
    }
    if (d.petalSpawnPerSec > 0) {
      this.petalSpawnAcc += d.petalSpawnPerSec * dt;
      while (this.petalSpawnAcc >= 1) {
        this.petalSpawnAcc -= 1;
        if (this.petals.length < 12) {
          this.spawnPetal(
            petalVisualKind(s),
            w * (0.12 + Math.random() * 0.76),
            domeTop + 6 + Math.random() * 8,
            w,
            domeTop,
          );
        }
      }
    } else {
      this.petalSpawnAcc = 0;
    }
    const floor = domeTop + domeH * 0.9;
    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      p.x += p.vx * dt * 55 + Math.sin(performance.now() * 0.002 + p.wobble) * 0.35;
      p.y += p.vy * dt * 55 + 12 * dt;
      p.rot += p.vr * dt;
      if (p.y > floor || p.y > h + 24) this.petals.splice(i, 1);
    }
  }

  private drawPetals(ctx: CanvasRenderingContext2D): void {
    const era = this.lastEraU;
    for (const p of this.petals) {
      const c = PETAL_COLORS[p.kind];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (era >= 2.6) {
        // Era 3 — a tiny star-fruit / mini galaxy
        ctx.globalCompositeOperation = "screen";
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.4);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.4, c.fill);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.shadowColor = c.edge;
        ctx.shadowBlur = 12;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * p.size, Math.sin(a) * p.size, p.size * 0.5, p.size * 0.18, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (era >= 1.6) {
        // Era 2 — a round sky-fruit with a little leaf
        ctx.fillStyle = c.fill;
        ctx.shadowColor = c.edge;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9fe8b5";
        ctx.beginPath();
        ctx.ellipse(p.size * 0.4, -p.size * 0.9, p.size * 0.4, p.size * 0.2, -0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath();
        ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Era 1 — a glowing seed-pod (teardrop)
        ctx.fillStyle = c.fill;
        ctx.shadowColor = c.edge;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.62, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.edge + "aa";
        ctx.beginPath();
        ctx.ellipse(0, p.size * 0.34, p.size * 0.34, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = "source-over";
  }

  draw(t: number, s: GameState, d: Derived, dt: number): void {
    const ctx = setupCanvas(this.canvas);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2 - 8;
    const base = Math.min(w, h);

    this.clickPulse = Math.max(0, this.clickPulse - dt * 4);

    const seed = this.activeSeed;
    const veilMode = seed === "veil";
    const crownMode = seed === "crown";
    // ambient accent: warm gold (Hearth), silver-violet (Veil), white-gold dawn (Crown)
    const ACC = crownMode ? "255,224,160" : veilMode ? "183,168,255" : "232,197,116";

    // --- backdrop: the Hearth journey crossfades through the three Eras
    // (asteroid → sky → space); the Veil/Crown keep their painted nebula mood. ---
    const eraU = eraFloat(s);
    this.lastEraU = eraU;
    if (!veilMode && !crownMode) {
      const _domeH = Math.min(base * 0.96, h * 0.92);
      const _groundY = cy - _domeH / 2 + _domeH * 0.66;
      drawEraBackdrop(ctx, t, eraU, { w, h, cx, groundY: _groundY }, NEBULA_IMG);
    } else if (ready(NEBULA_IMG)) {
      const iw = NEBULA_IMG.naturalWidth;
      const ih = NEBULA_IMG.naturalHeight;
      const scale = Math.max(w / iw, h / ih) * 1.08;
      const dx = (w - iw * scale) / 2 + Math.sin(t * 0.00003) * w * 0.02;
      const dy = (h - ih * scale) / 2 + Math.cos(t * 0.000022) * h * 0.02;
      ctx.globalAlpha = 0.9;
      if (veilMode) ctx.filter = "hue-rotate(160deg) saturate(0.85)";
      else if (crownMode) ctx.filter = "hue-rotate(-18deg) saturate(1.25) brightness(1.12)";
      ctx.drawImage(NEBULA_IMG, dx, dy, iw * scale, ih * scale);
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    }

    // ambient drifting motes
    const rng = mulberry32(7777);
    for (let i = 0; i < 26; i++) {
      const ox = rng() * w;
      const oy = rng() * h;
      const spd = 6 + rng() * 14;
      const ph = rng() * Math.PI * 2;
      const x = (ox + t * 0.001 * spd) % w;
      const y = oy + Math.sin(t * 0.0006 + ph) * 12;
      const a = 0.12 + 0.1 * Math.sin(t * 0.002 + ph);
      ctx.fillStyle = `rgba(${ACC},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1 + rng() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- seed evolution stage (palette / silhouette shift + celebration) ---
    const stageValue = seedStageValue(s, seed);
    const targetStage = seedStageIndex(stageValue, seed);
    if (this.shownStage[seed] === -1) this.shownStage[seed] = targetStage;
    if (targetStage > this.shownStage[seed]) {
      this.onStageChange?.(seedStageName(targetStage, seed));
      this.ring("#ffe9a8");
      this.ring("#bb8fce");
    }
    this.shownStage[seed] = targetStage;

    // dome geometry — the tree lives inside the glass
    const domeH = Math.min(base * 0.96, h * 0.92);
    const domeW = domeH * (ready(DOME_IMG) ? DOME_IMG.naturalWidth / DOME_IMG.naturalHeight : 1.5);
    const domeTop = cy - domeH / 2;
    this.lastDome = { w, top: domeTop };
    const stageProg = seedStageProgress(stageValue, seed);
    const stageU = DEV_STAGEU ?? Math.min(targetStage + stageProg, 3);
    const baseX = cx;
    const baseY = domeTop + domeH * 0.66; // platform surface inside the dome
    this.seedZone = { x: cx, y: cy, rx: domeW * 0.18, ry: domeH * 0.46 };
    const seedCx = cx;
    const seedCy = domeTop + domeH * 0.42;
    const r = domeH * 0.16; // legacy radius used by sproutlings / rings

    this.tickPetals(dt, s, d, w, h, domeTop, domeH);

    const gardenBounds = {
      baseX, baseY, domeTop, domeH, domeW, w, h,
    };
    if (!veilMode && !crownMode) {
      this.gardenScene.tick(
        dt, t, s, d, gardenBounds, this.petals,
        (ev) => this.onSpiritCollect?.(ev),
      );
    }

    // --- this constellation's unlocked worlds orbit the seed as painted glass orbs ---
    const unlockedOrbs = ORBS.filter(
      (o) => o.constellation === seed && s.biomes[o.id]?.unlocked && ready(o.img),
    );
    interface OrbPos { o: OrbDef; x: number; y: number; size: number; depth: number; level: number; }
    const positions: OrbPos[] = unlockedOrbs.map((o) => {
      const rx = base * 0.27 + o.tier * base * 0.085;
      const ry = rx * 0.45;
      const ang = t * 0.0001 * (1 + o.tier * 0.18) + o.phase;
      const level = s.biomes[o.id].level;
      const size = base * 0.105 * (1 + Math.min(level * 0.01, 0.3));
      return {
        o,
        x: cx + Math.cos(ang) * rx,
        y: cy + Math.sin(ang) * ry + Math.sin(t * 0.0011 + o.phase * 3) * 3,
        size,
        depth: Math.sin(ang),
        level,
      };
    });

    // clickable orb hit areas (used by the UI to open that world) — generous
    // radius because the orbs are slowly moving targets
    this.orbHits = positions.map((p) => ({ id: p.o.id, x: p.x, y: p.y, r: p.size * 0.9 }));

    // --- rotating god-rays behind the terrarium ---
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.translate(seedCx, seedCy);
    const rayCount = 7;
    const rayLen = base * 0.62;
    const rayAlpha = 0.05 + this.clickPulse * 0.07 + this.shownStage[seed] * 0.008;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + t * 0.00006;
      const spread = 0.16 + 0.05 * Math.sin(t * 0.0004 + i * 2.4);
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * rayLen, Math.sin(a) * rayLen);
      grad.addColorStop(0, `rgba(${ACC},${rayAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${ACC},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, rayLen, a - spread, a + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // --- pool of light beneath the terrarium base ---
    const poolY = domeTop + domeH * 0.985;
    const pool = ctx.createRadialGradient(cx, poolY, 0, cx, poolY, domeW * 0.34);
    pool.addColorStop(0, `rgba(${ACC},0.20)`);
    pool.addColorStop(0.55, "rgba(160,110,220,0.07)");
    pool.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.translate(cx, poolY);
    ctx.scale(1, 0.22);
    ctx.translate(-cx, -poolY);
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(cx, poolY, domeW * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // faint orbit paths
    for (const tier of [0, 1, 2]) {
      if (!unlockedOrbs.some((o) => o.tier === tier)) continue;
      const rx = base * 0.27 + tier * base * 0.085;
      ctx.strokeStyle = `rgba(${ACC},0.10)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, rx * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const drawOrb = (p: OrbPos): void => {
      // distance-faked depth: orbs behind the seed render slightly smaller/dimmer
      const depthScale = 0.88 + 0.12 * ((p.depth + 1) / 2);
      const sz = p.size * depthScale;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.75 + 0.25 * ((p.depth + 1) / 2);
      // soft halo behind the orb (shadowBlur would glow the whole image rect)
      const halo = ctx.createRadialGradient(p.x, p.y, sz * 0.2, p.x, p.y, sz * 0.85);
      halo.addColorStop(0, p.o.color + "55");
      halo.addColorStop(1, p.o.color + "00");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.85, 0, Math.PI * 2);
      ctx.fill();
      const aspect = p.o.img.naturalWidth / p.o.img.naturalHeight;
      ctx.drawImage(p.o.img, p.x - (sz * aspect) / 2, p.y - sz / 2, sz * aspect, sz);
      ctx.restore();
      // growth decorations: the world flourishes at levels 10 / 25 / 40
      const growTier = DEV_ORBTIER ?? orbGrowthTier(p.level);
      drawOrbGrowth(ctx, p.o.id, p.x, p.y, sz * 0.5, growTier, t, p.o.color,
        0.55 + 0.45 * ((p.depth + 1) / 2));
      // label so you always know which world is which — only on the near side
      // (front-facing orbs) so labels behind the tree don't pile up illegibly.
      if (p.depth >= -0.15) {
        const fontPx = Math.max(Math.round(base * 0.015), 9);
        const labelA = 0.55 + 0.45 * ((p.depth + 1) / 2);
        ctx.font = `600 ${fontPx}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tw = ctx.measureText(p.o.label).width;
        const ly = p.y + sz / 2 + fontPx * 0.9;
        // dark rounded pill behind the text keeps it readable over any backdrop
        ctx.globalAlpha = labelA * 0.5;
        ctx.fillStyle = "rgba(6, 6, 18, 0.85)";
        roundRect(ctx, p.x - tw / 2 - 6, ly - fontPx * 0.72, tw + 12, fontPx * 1.5, fontPx * 0.75);
        ctx.fill();
        ctx.globalAlpha = labelA;
        ctx.fillStyle = p.o.color;
        ctx.fillText(p.o.label, p.x, ly);
        ctx.globalAlpha = 1;
      }
    };

    // orbs on the far side of the orbit render behind the seed
    for (const p of positions.filter((p) => p.depth < 0).sort((a, b) => a.depth - b.depth)) drawOrb(p);

    // --- the living tree: grows one branch per purchase in this constellation ---
    // The Crown of Dawn is the endgame seed: it grows visibly bigger and more
    // imposing than the others, a tree that wants to outgrow its dome.
    const canopy = this.trees[seed].draw(ctx, {
      t, dt,
      baseX, baseY: crownMode ? baseY + domeH * 0.04 : baseY,
      S: domeH,
      shown: DEV_TREE ?? 2 + growthPointsFor(s, seed),
      stageU,
      clickPulse: this.clickPulse,
      grandeur: crownMode ? 1.35 : 1,
    });

    // --- the Crown's halo: a slowly turning ring of dawnlight above the canopy ---
    if (crownMode) {
      const haloR = domeH * (0.16 + stageU * 0.035) * (1 + this.clickPulse * 0.1);
      const haloY = canopy.y - domeH * 0.07;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const breathe = 0.55 + 0.2 * Math.sin(t * 0.0012);
      ctx.strokeStyle = `rgba(255,228,160,${(breathe * (0.35 + this.clickPulse * 0.5)).toFixed(3)})`;
      ctx.lineWidth = 2.5 + stageU;
      ctx.beginPath();
      ctx.ellipse(canopy.x, haloY, haloR, haloR * 0.28, Math.sin(t * 0.0002) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
      // sparks riding the halo
      for (let i = 0; i < 5; i++) {
        const a = t * 0.0007 + (i / 5) * Math.PI * 2;
        const hx = canopy.x + Math.cos(a) * haloR;
        const hy = haloY + Math.sin(a) * haloR * 0.28;
        ctx.fillStyle = `rgba(255,240,200,${(0.5 + 0.4 * Math.sin(t * 0.004 + i * 2)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(hx, hy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // --- ornate glass dome over the seed — fades as the tree outgrows it ---
    const domeA = (veilMode || crownMode) ? 0.9 : 0.9 * domeAlphaForEra(this.lastEraU);
    if (ready(DOME_IMG) && domeA > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = domeA;
      ctx.drawImage(DOME_IMG, cx - domeW / 2, domeTop, domeW, domeH);
      ctx.restore();
    }

    // orbs on the near side pass in front of the seed
    for (const p of positions.filter((p) => p.depth >= 0).sort((a, b) => a.depth - b.depth)) drawOrb(p);

    // ground flora + Ori-style wandering spirits (Growth & Synergy upgrades)
    if (!veilMode && !crownMode) {
      drawGroundGarden(ctx, t, s, gardenBounds);
      this.gardenScene.draw(ctx, t, this.lastEraU);
    }

    // sproutlings orbiting the canopy — cute little spirits (Hearth only).
    // They visibly evolve with the Sproutling upgrade's milestone levels:
    // green sprout → flowering → gold-leafed glade spirit → haloed star sprite.
    const sproutLv = s.upgrades["sproutling"] ?? 0;
    const tier = sproutLv >= 50 ? 3 : sproutLv >= 25 ? 2 : sproutLv >= 10 ? 1 : 0;
    const SPROUT_SKINS = [
      { body: "#9fe8b5", glow: "#5ad58d", leaf: "#5ad58d", size: 5 },
      { body: "#aef0c0", glow: "#7ee8a8", leaf: "#f4b8d9", size: 5.4 },
      { body: "#bfe9c9", glow: "#e8c574", leaf: "#e8c574", size: 5.8 },
      { body: "#f6edd2", glow: "#f4d03f", leaf: "#e8c574", size: 6.2 },
    ] as const;
    const skin = SPROUT_SKINS[tier];
    const shown = veilMode ? 0 : Math.min(d.sproutCount, 14);
    for (let i = 0; i < shown; i++) {
      const ang = (i / shown) * Math.PI * 2 + t * 0.0005;
      const orbR = r * 1.55 + 16 + (i % 3) * 12;
      const sx = canopy.x + Math.cos(ang) * orbR;
      const sy = canopy.y + Math.sin(ang) * orbR * 0.55 + Math.sin(t * 0.003 + i) * 3;
      const bob = Math.sin(t * 0.004 + i * 2) * 1.5;
      const sz = skin.size;
      // body
      ctx.fillStyle = skin.body;
      ctx.shadowColor = skin.glow;
      ctx.shadowBlur = 6 + tier * 2;
      ctx.beginPath();
      ctx.arc(sx, sy + bob, sz, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // leaf (tier 2+ grows a second golden leaf)
      ctx.fillStyle = skin.leaf;
      ctx.beginPath();
      ctx.ellipse(sx + 2, sy + bob - sz - 1, 2.6, 1.4, -0.6, 0, Math.PI * 2);
      ctx.fill();
      if (tier >= 2) {
        ctx.beginPath();
        ctx.ellipse(sx - 2.2, sy + bob - sz - 0.6, 2.2, 1.2, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      // tier 1+: a tiny flower crown between the leaves
      if (tier >= 1) {
        ctx.fillStyle = tier >= 3 ? "#fff6dc" : "#f4b8d9";
        for (let p = 0; p < 4; p++) {
          const pa = (p / 4) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.arc(sx + Math.cos(pa) * 1.6, sy + bob - sz - 2 + Math.sin(pa) * 1.6, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#f4d03f";
        ctx.beginPath();
        ctx.arc(sx, sy + bob - sz - 2, 1, 0, Math.PI * 2);
        ctx.fill();
      }
      // tier 3: a slowly shimmering halo
      if (tier >= 3) {
        ctx.strokeStyle = `rgba(244, 208, 63, ${(0.45 + 0.3 * Math.sin(t * 0.004 + i)).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, sy + bob - sz - 4.5, 4, 1.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // eyes
      ctx.fillStyle = "#1b3328";
      ctx.beginPath();
      ctx.arc(sx - 1.6, sy + bob - 0.8, 0.8, 0, Math.PI * 2);
      ctx.arc(sx + 1.6, sy + bob - 0.8, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // falling petals — catch for bonus Spark (Petal Drift)
    if (!veilMode && !crownMode && this.petals.length > 0) {
      this.drawPetals(ctx);
    }

    // expanding click rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.r += dt * 160;
      const a = 1 - ring.r / ring.maxR;
      if (a <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = ring.color + Math.floor(a * 200).toString(16).padStart(2, "0");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt / p.maxLife;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// Terrarium renderers — one tiny diorama per biome
// ---------------------------------------------------------------------------

export function drawTerrarium(
  canvas: HTMLCanvasElement,
  biome: BiomeDef,
  level: number,
  unlocked: boolean,
  t: number,
): void {
  const ctx = setupCanvas(canvas);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // glass dome backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, biome.theme.secondary + (unlocked ? "55" : "38"));
  bg.addColorStop(1, biome.theme.primary + (unlocked ? "33" : "22"));
  ctx.fillStyle = bg;
  roundRect(ctx, 0, 0, w, h, 10);
  ctx.fill();

  const preview = unlocked ? level : Math.max(1, Math.min(level, 1));
  const density = unlocked
    ? Math.min(3 + Math.floor(preview / 2), 14)
    : Math.min(5, 3 + Math.floor(preview / 3));

  ctx.save();
  if (!unlocked) ctx.globalAlpha = 0.5;

  const orb = ORBS.find((o) => o.id === biome.id);
  if (orb && ready(orb.img)) {
    const sz = h * 0.92;
    const aspect = orb.img.naturalWidth / orb.img.naturalHeight;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = unlocked ? 0.95 : 0.42;
    ctx.drawImage(orb.img, w - sz * aspect * 0.78, h / 2 - sz / 2, sz * aspect, sz);
    ctx.restore();
  }

  const seed = hashStr(biome.id);

  switch (biome.id) {
    case "verdant": drawVerdant(ctx, w, h, t, density, seed); break;
    case "glassreef": drawGlassreef(ctx, w, h, t, density, seed); break;
    case "emberclock": drawEmberclock(ctx, w, h, t, density, seed); break;
    case "moonmoth": drawMoonmoth(ctx, w, h, t, density, seed); break;
    case "thunderbloom": drawThunderbloom(ctx, w, h, t, density, seed); break;
    case "singularity": drawSingularity(ctx, w, h, t, density, seed); break;
    case "crystalline": drawCrystalline(ctx, w, h, t, density, seed); break;
    case "frostfire": drawFrostfire(ctx, w, h, t, density, seed); break;
    case "loom": drawLoom(ctx, w, h, t, density, seed); break;
    case "mistweald": drawMistweald(ctx, w, h, t, density, seed); break;
    case "moonshroud": drawMoonshroud(ctx, w, h, t, density, seed); break;
    case "veilheart": drawVeilheart(ctx, w, h, t, density, seed); break;
    case "kilncradle": drawKilncradle(ctx, w, h, t, density, seed); break;
    case "sparkwell": drawSparkwell(ctx, w, h, t, density, seed); break;
    case "dewgrasp": drawDewgrasp(ctx, w, h, t, density, seed); break;
    case "mirrormere": drawMirrormere(ctx, w, h, t, density, seed); break;
    case "sunspire": drawSunspire(ctx, w, h, t, density, seed); break;
    case "aurora_throne": drawAuroraThrone(ctx, w, h, t, density, seed); break;
    default: drawGenericGarden(ctx, w, h, t, density, seed, biome); break;
  }

  ctx.restore();

  if (!unlocked) {
    const veil = ctx.createLinearGradient(0, 0, 0, h);
    veil.addColorStop(0, "rgba(8, 6, 22, 0.15)");
    veil.addColorStop(0.55, "rgba(8, 6, 22, 0.42)");
    veil.addColorStop(1, "rgba(4, 3, 14, 0.72)");
    ctx.fillStyle = veil;
    roundRect(ctx, 0, 0, w, h, 10);
    ctx.fill();
    ctx.fillStyle = "rgba(248, 244, 255, 0.55)";
    ctx.font = `600 ${Math.max(9, Math.round(h * 0.075))}px Cinzel, Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("AWAITING AWAKENING", w / 2, h - 10);
  }

  drawGlassShine(ctx, w, h);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGlassShine(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const shine = ctx.createLinearGradient(0, 0, w * 0.5, h);
  shine.addColorStop(0, "rgba(255,255,255,0.10)");
  shine.addColorStop(0.25, "rgba(255,255,255,0.02)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  roundRect(ctx, 0, 0, w, h, 10);
  ctx.fill();
}

/** Fallback diorama when a biome has no bespoke renderer yet. */
function drawGenericGarden(
  ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number, biome: BiomeDef,
): void {
  const rng = mulberry32(seed);
  ctx.fillStyle = biome.theme.primary + "88";
  for (let i = 0; i < n; i++) {
    const x = rng() * w * 0.75;
    const y = h * 0.35 + rng() * h * 0.45;
    const r = 4 + rng() * 8;
    ctx.beginPath();
    ctx.arc(x, y + Math.sin(t * 0.001 + i) * 2, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVerdant(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // moss mounds
  ctx.fillStyle = "#1e5c3a";
  for (let i = 0; i < 4; i++) {
    const mx = (i / 4) * w + rng() * 30;
    ctx.beginPath();
    ctx.arc(mx, h + 6, 18 + rng() * 22, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = "#2a7a4e";
  for (let i = 0; i < 3; i++) {
    const mx = rng() * w;
    ctx.beginPath();
    ctx.arc(mx, h + 4, 12 + rng() * 14, Math.PI, 0);
    ctx.fill();
  }
  // sprouts
  for (let i = 0; i < Math.min(n, 8); i++) {
    const sx = 12 + rng() * (w - 24);
    const sh = 8 + rng() * 12;
    const sway = Math.sin(t * 0.0015 + i * 2) * 2;
    ctx.strokeStyle = "#5ad58d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, h - 4);
    ctx.quadraticCurveTo(sx + sway, h - 4 - sh / 2, sx + sway, h - 4 - sh);
    ctx.stroke();
    ctx.fillStyle = "#7ee8a8";
    ctx.beginPath();
    ctx.ellipse(sx + sway + 2, h - 6 - sh, 3, 1.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // fireflies
  for (let i = 0; i < n; i++) {
    const fx = rng() * w;
    const fy = rng() * h * 0.7;
    const x = fx + Math.sin(t * 0.0008 + i * 3) * 14;
    const y = fy + Math.cos(t * 0.0011 + i * 2) * 9;
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.003 + i * 5));
    ctx.fillStyle = `rgba(244,208,63,${blink.toFixed(2)})`;
    ctx.shadowColor = "#f4d03f";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawGlassreef(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // water shimmer
  ctx.fillStyle = "rgba(72,201,176,0.08)";
  for (let i = 0; i < 3; i++) {
    const y = h * 0.2 + i * h * 0.25 + Math.sin(t * 0.0009 + i) * 4;
    ctx.fillRect(0, y, w, 2);
  }
  // coral
  for (let i = 0; i < Math.min(n, 7); i++) {
    const cx2 = 10 + rng() * (w - 20);
    const ch = 10 + rng() * 16;
    const hue = rng() > 0.5 ? "#48c9b0" : "#5dade2";
    ctx.strokeStyle = hue;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(cx2, h - 2);
      ctx.quadraticCurveTo(cx2 + b * 5, h - 2 - ch * 0.6, cx2 + b * 9, h - 2 - ch);
      ctx.stroke();
    }
  }
  // jellyfish
  for (let i = 0; i < Math.min(n, 5); i++) {
    const jx = rng() * w;
    const jy = rng() * h * 0.55;
    const x = jx + Math.sin(t * 0.0006 + i * 4) * 10;
    const y = jy + Math.sin(t * 0.0014 + i) * 8;
    ctx.fillStyle = "rgba(93,173,226,0.65)";
    ctx.shadowColor = "#5dade2";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x, y, 5, Math.PI, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(93,173,226,0.5)";
    ctx.lineWidth = 1;
    for (let k = -1; k <= 1; k++) {
      const wig = Math.sin(t * 0.005 + i + k) * 2;
      ctx.beginPath();
      ctx.moveTo(x + k * 2.5, y);
      ctx.quadraticCurveTo(x + k * 3 + wig, y + 5, x + k * 2 + wig, y + 9);
      ctx.stroke();
    }
  }
  // bubbles
  for (let i = 0; i < n; i++) {
    const bx = rng() * w;
    const spd = 12 + rng() * 18;
    const y = h - ((t * 0.001 * spd + rng() * h) % h);
    ctx.strokeStyle = "rgba(174,214,241,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx + Math.sin(y * 0.1) * 3, y, 1.4 + rng() * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEmberclock(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // gears
  const gears = Math.min(2 + Math.floor(n / 3), 5);
  for (let i = 0; i < gears; i++) {
    const gx = 18 + rng() * (w - 36);
    const gy = 16 + rng() * (h - 36);
    const gr = 8 + rng() * 9;
    const dir = i % 2 === 0 ? 1 : -1;
    const ang = t * 0.0008 * dir + i;
    ctx.strokeStyle = "rgba(243,156,18,0.75)";
    ctx.fillStyle = "rgba(120,70,20,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // teeth
    for (let k = 0; k < 8; k++) {
      const a = ang + (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * gr, gy + Math.sin(a) * gr);
      ctx.lineTo(gx + Math.cos(a) * (gr + 4), gy + Math.sin(a) * (gr + 4));
      ctx.stroke();
    }
    ctx.fillStyle = "#f39c12";
    ctx.beginPath();
    ctx.arc(gx, gy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // rising embers
  for (let i = 0; i < n; i++) {
    const ex = rng() * w;
    const spd = 10 + rng() * 24;
    const y = h - ((t * 0.001 * spd + rng() * h) % h);
    const a = y / h;
    ctx.fillStyle = `rgba(240,147,78,${(a * 0.9).toFixed(2)})`;
    ctx.shadowColor = "#f0934e";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(ex + Math.sin(y * 0.08 + i) * 4, y, 1.3 + rng(), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // forge glow at bottom
  const glow = ctx.createLinearGradient(0, h, 0, h - 20);
  glow.addColorStop(0, "rgba(230,126,34,0.4)");
  glow.addColorStop(1, "rgba(230,126,34,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, h - 20, w, 20);
}

function drawMoonmoth(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // moon
  ctx.fillStyle = "rgba(174,214,241,0.85)";
  ctx.shadowColor = "#aed6f1";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.22, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // floating books
  for (let i = 0; i < Math.min(n, 6); i++) {
    const bx = 12 + rng() * (w - 30);
    const by = 14 + rng() * (h - 36);
    const bob = Math.sin(t * 0.0012 + i * 2.4) * 4;
    const tilt = Math.sin(t * 0.0008 + i) * 0.15;
    ctx.save();
    ctx.translate(bx, by + bob);
    ctx.rotate(tilt);
    ctx.fillStyle = i % 2 === 0 ? "#8e44ad" : "#6c3483";
    ctx.fillRect(-7, -4, 14, 8);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(-7, -1, 14, 1.4);
    ctx.restore();
  }
  // moths
  for (let i = 0; i < Math.min(n, 7); i++) {
    const mx = rng() * w;
    const my = rng() * h * 0.8;
    const x = mx + Math.sin(t * 0.001 + i * 3) * 16;
    const y = my + Math.cos(t * 0.0013 + i * 2) * 10;
    const flap = Math.abs(Math.sin(t * 0.012 + i * 4));
    ctx.fillStyle = "rgba(187,143,206,0.85)";
    ctx.beginPath();
    ctx.ellipse(x - 2.4, y, 2.8, 1.4 + flap * 1.6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 2.4, y, 2.8, 1.4 + flap * 1.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // violet dust
  for (let i = 0; i < n; i++) {
    const dx = rng() * w;
    const dy = (rng() * h + t * 0.008 * (4 + rng() * 8)) % h;
    ctx.fillStyle = "rgba(187,143,206,0.35)";
    ctx.fillRect(dx, dy, 1.2, 1.2);
  }
}

function drawThunderbloom(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // floating rocks
  for (let i = 0; i < Math.min(3 + Math.floor(n / 4), 5); i++) {
    const rx = 14 + rng() * (w - 28);
    const ry = 16 + rng() * (h * 0.5);
    const bob = Math.sin(t * 0.001 + i * 2.7) * 3;
    ctx.fillStyle = "#4a4a66";
    ctx.beginPath();
    ctx.moveTo(rx - 8, ry + bob);
    ctx.lineTo(rx - 3, ry - 6 + bob);
    ctx.lineTo(rx + 6, ry - 4 + bob);
    ctx.lineTo(rx + 8, ry + 3 + bob);
    ctx.lineTo(rx, ry + 7 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // storm flowers
  for (let i = 0; i < Math.min(n, 6); i++) {
    const fx = 10 + rng() * (w - 20);
    const glow2 = 0.5 + 0.5 * Math.sin(t * 0.004 + i * 3);
    ctx.strokeStyle = "#7d6608";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx, h - 2);
    ctx.lineTo(fx, h - 12);
    ctx.stroke();
    ctx.fillStyle = `rgba(247,220,111,${(0.5 + glow2 * 0.5).toFixed(2)})`;
    ctx.shadowColor = "#f7dc6f";
    ctx.shadowBlur = 6 * glow2;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + t * 0.0005;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 3.4, h - 12 + Math.sin(a) * 3.4, 2.4, 1.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  // periodic lightning
  const cycle = 3400;
  const phase = t % cycle;
  if (phase < 140) {
    const boltRng = mulberry32(seed + Math.floor(t / cycle));
    const a = 1 - phase / 140;
    ctx.strokeStyle = `rgba(247,220,111,${a.toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.shadowColor = "#f7dc6f";
    ctx.shadowBlur = 10;
    let x = boltRng() * w;
    let y = 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < h * 0.75) {
      x += (boltRng() - 0.5) * 22;
      y += 8 + boltRng() * 12;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // flash
    ctx.fillStyle = `rgba(247,220,111,${(a * 0.08).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawSingularity(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const cx = w / 2;
  const cy = h / 2;
  // starfield
  for (let i = 0; i < n * 3; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.0015 + i * 7));
    ctx.fillStyle = `rgba(255,255,255,${(tw * 0.7).toFixed(2)})`;
    ctx.fillRect(sx, sy, 1, 1);
  }
  // particles spiraling inward (reversed gravity feel)
  for (let i = 0; i < n * 2; i++) {
    const ph = rng() * Math.PI * 2;
    const prog = 1 - ((t * 0.00012 * (0.5 + rng()) + rng()) % 1);
    const rad = prog * Math.min(w, h) * 0.5;
    const a = ph + prog * 6;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad * 0.8;
    ctx.fillStyle = `rgba(233,69,96,${((1 - prog) * 0.8).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // black orb with red rim
  const pulse = 1 + Math.sin(t * 0.0009) * 0.06;
  ctx.fillStyle = "#06060e";
  ctx.shadowColor = "#e94560";
  ctx.shadowBlur = 16 * pulse;
  ctx.beginPath();
  ctx.arc(cx, cy, 13 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(233,69,96,0.85)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 13 * pulse, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCrystalline(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // crystal shards rising from the cavern floor
  const shards = Math.min(4 + Math.floor(n / 2), 9);
  for (let i = 0; i < shards; i++) {
    const sx = 10 + rng() * (w - 20);
    const sh = 12 + rng() * (h * 0.45);
    const sw = 3 + rng() * 5;
    const hue = [["#9bdcff", "#5dade2"], ["#ff9ff3", "#c47fd4"], ["#c9b3ff", "#8e7cc3"]][i % 3];
    const shimmer = 0.55 + 0.45 * Math.sin(t * 0.0016 + i * 2.3);
    const grad = ctx.createLinearGradient(sx, h, sx, h - sh);
    grad.addColorStop(0, hue[1] + "66");
    grad.addColorStop(1, hue[0]);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.5 + shimmer * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx - sw, h);
    ctx.lineTo(sx - sw * 0.3, h - sh);
    ctx.lineTo(sx + sw * 0.4, h - sh * 0.92);
    ctx.lineTo(sx + sw, h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // refracted light beams sweeping
  for (let i = 0; i < 3; i++) {
    const a = 0.06 + 0.05 * Math.sin(t * 0.0007 + i * 2.1);
    const x0 = w * (0.2 + i * 0.3) + Math.sin(t * 0.0003 + i) * 12;
    const beam = ctx.createLinearGradient(x0, 0, x0 + 24, h);
    beam.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
    beam.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 14, 0);
    ctx.lineTo(x0 + 38, h);
    ctx.lineTo(x0 + 10, h);
    ctx.closePath();
    ctx.fill();
  }
  // spectral sparkles
  for (let i = 0; i < n * 2; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const tw = Math.abs(Math.sin(t * 0.003 + i * 5.7));
    const cols = ["#9bdcff", "#ff9ff3", "#fff7c0", "#c9b3ff"];
    ctx.fillStyle = cols[i % 4];
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(px, py, 1.5, 1.5);
    ctx.globalAlpha = 1;
  }
}

function drawFrostfire(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // snow mounds
  ctx.fillStyle = "rgba(190,220,245,0.35)";
  for (let i = 0; i < 4; i++) {
    const mx = (i / 4) * w + rng() * 24;
    ctx.beginPath();
    ctx.arc(mx, h + 6, 16 + rng() * 20, Math.PI, 0);
    ctx.fill();
  }
  // cold blue flames flickering on the snow
  const flames = Math.min(3 + Math.floor(n / 3), 7);
  for (let i = 0; i < flames; i++) {
    const fx = 12 + rng() * (w - 24);
    const flick = Math.sin(t * 0.006 + i * 4.2) * 0.25 + Math.sin(t * 0.013 + i) * 0.12;
    const fh = (10 + rng() * 10) * (1 + flick);
    const grad = ctx.createLinearGradient(fx, h - 2, fx, h - 2 - fh);
    grad.addColorStop(0, "rgba(72,201,176,0.9)");
    grad.addColorStop(0.5, "rgba(93,173,226,0.85)");
    grad.addColorStop(1, "rgba(220,245,255,0.1)");
    ctx.fillStyle = grad;
    ctx.shadowColor = "#5dade2";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(fx - 4, h - 2);
    ctx.quadraticCurveTo(fx - 5, h - 2 - fh * 0.55, fx + Math.sin(t * 0.004 + i) * 2, h - 2 - fh);
    ctx.quadraticCurveTo(fx + 5, h - 2 - fh * 0.55, fx + 4, h - 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // aurora ribbon
  ctx.strokeStyle = "rgba(72,201,176,0.30)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 8) {
    const y = h * 0.18 + Math.sin(x * 0.03 + t * 0.0012) * 7 + Math.sin(x * 0.011 - t * 0.0007) * 5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // falling snow
  for (let i = 0; i < n * 2; i++) {
    const sx = (rng() * w + Math.sin(t * 0.001 + i) * 10 + w) % w;
    const spd = 6 + rng() * 10;
    const sy = (t * 0.001 * spd + rng() * h) % h;
    ctx.fillStyle = "rgba(235,248,255,0.7)";
    ctx.beginPath();
    ctx.arc(sx, sy, 0.9 + rng() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKilncradle(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // the crucible: a half-fire, half-frost basin at the centre
  const cx = w / 2;
  const by = h * 0.78;
  ctx.fillStyle = "#3a2a30";
  ctx.beginPath();
  ctx.ellipse(cx, by, w * 0.22, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  // fusion plume rising from the basin — ember side and rime side twisting together
  for (let i = 0; i < Math.min(n + 3, 12); i++) {
    const u = (t * 0.0004 + i / 12) % 1;
    const y = by - u * h * 0.6;
    const swirl = Math.sin(u * 9 + t * 0.002 + i) * w * 0.06 * (1 - u);
    const left = i % 2 === 0;
    const x = cx + swirl + (left ? -1 : 1) * (1 - u) * w * 0.05;
    const a = (1 - u) * 0.8;
    ctx.fillStyle = left ? `rgba(255,150,70,${a.toFixed(2)})` : `rgba(127,212,255,${a.toFixed(2)})`;
    ctx.shadowColor = left ? "#ff9646" : "#7fd4ff";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (1 - u) * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // white-hot fusion point where they meet
  const pulse = 0.7 + 0.3 * Math.sin(t * 0.004);
  ctx.fillStyle = `rgba(255,245,220,${pulse.toFixed(2)})`;
  ctx.shadowColor = "#fff5dc";
  ctx.shadowBlur = 14 * pulse;
  ctx.beginPath();
  ctx.arc(cx, by - h * 0.06, 4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // ember sparks (left) and snow (right)
  for (let i = 0; i < n; i++) {
    const left = rng() < 0.5;
    const px = left ? rng() * w * 0.42 : w * 0.58 + rng() * w * 0.42;
    const spd = 8 + rng() * 16;
    const py = left ? h - ((t * 0.001 * spd + rng() * h) % h) : (t * 0.001 * spd + rng() * h) % h;
    ctx.fillStyle = left ? "rgba(255,160,80,0.8)" : "rgba(220,240,255,0.7)";
    ctx.beginPath();
    ctx.arc(px, py, 1 + rng(), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMirrormere(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const waterY = h * 0.55;
  // two skies: warm above the waterline, cool below (the reflection)
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, "rgba(120,80,40,0.25)");
  sky.addColorStop(1, "rgba(60,45,60,0.1)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, waterY);
  const mere = ctx.createLinearGradient(0, waterY, 0, h);
  mere.addColorStop(0, "rgba(90,110,180,0.22)");
  mere.addColorStop(1, "rgba(40,40,90,0.30)");
  ctx.fillStyle = mere;
  ctx.fillRect(0, waterY, w, h - waterY);
  // the waterline shimmer
  ctx.strokeStyle = "rgba(230,235,255,0.45)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = waterY + Math.sin(x * 0.08 + t * 0.002) * 1.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // paired stars: each star above has a mirrored twin below, slightly dimmer
  for (let i = 0; i < n + 4; i++) {
    const sx = rng() * w;
    const sy = rng() * waterY * 0.85;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.0018 + i * 4.1));
    const warm = i % 2 === 0;
    ctx.fillStyle = warm ? `rgba(255,220,150,${(tw * 0.9).toFixed(2)})` : `rgba(220,225,255,${(tw * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
    ctx.fill();
    // the reflection drifts a touch with the water
    const ry = waterY + (waterY - sy) * 0.8 + Math.sin(t * 0.0025 + i) * 1.5;
    if (ry < h) {
      ctx.fillStyle = warm ? `rgba(255,220,150,${(tw * 0.45).toFixed(2)})` : `rgba(220,225,255,${(tw * 0.4).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, ry, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // dreamglass shards condensing at the waterline
  for (let i = 0; i < Math.min(3 + (n >> 2), 6); i++) {
    const gx = 14 + rng() * (w - 28);
    const bob = Math.sin(t * 0.0012 + i * 2.6) * 2;
    const glow = 0.5 + 0.5 * Math.sin(t * 0.003 + i * 3);
    ctx.fillStyle = `rgba(207,230,255,${(0.35 + glow * 0.45).toFixed(2)})`;
    ctx.shadowColor = "#cfe6ff";
    ctx.shadowBlur = 7 * glow;
    ctx.beginPath();
    ctx.moveTo(gx, waterY - 7 + bob);
    ctx.lineTo(gx + 3.4, waterY + bob);
    ctx.lineTo(gx, waterY + 7 + bob);
    ctx.lineTo(gx - 3.4, waterY + bob);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawSunspire(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const cx = w / 2;
  // golden cloud banks
  ctx.fillStyle = "rgba(230,180,90,0.18)";
  for (let i = 0; i < 5; i++) {
    const mx = (i / 5) * w + rng() * 24;
    const my = h * 0.8 + rng() * h * 0.12;
    ctx.beginPath();
    ctx.ellipse(mx, my, 18 + rng() * 18, 7 + rng() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the spire
  const tipY = h * 0.16;
  const spire = ctx.createLinearGradient(cx, h, cx, tipY);
  spire.addColorStop(0, "rgba(202,165,74,0.35)");
  spire.addColorStop(1, "rgba(255,233,168,0.95)");
  ctx.fillStyle = spire;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.07, h * 0.9);
  ctx.lineTo(cx - w * 0.012, tipY);
  ctx.lineTo(cx + w * 0.012, tipY);
  ctx.lineTo(cx + w * 0.07, h * 0.9);
  ctx.closePath();
  ctx.fill();
  // dawnlight threads spiraling up the spire
  for (let i = 0; i < Math.min(n, 9); i++) {
    const u = (t * 0.0003 + i / 9) % 1;
    const y = h * 0.9 - u * (h * 0.9 - tipY);
    const x = cx + Math.sin(u * 14 + i) * w * 0.05 * (1 - u * 0.6);
    ctx.fillStyle = `rgba(255,247,214,${(0.7 * (0.4 + 0.6 * u)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // the small blazing sun at the tip
  const pulse = 1 + Math.sin(t * 0.0016) * 0.12;
  const sun = ctx.createRadialGradient(cx, tipY, 0, cx, tipY, 16 * pulse);
  sun.addColorStop(0, "rgba(255,252,235,0.95)");
  sun.addColorStop(0.35, "rgba(255,225,140,0.65)");
  sun.addColorStop(1, "rgba(255,200,90,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, tipY, 16 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // slow rays
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.0003;
    const grad = ctx.createLinearGradient(cx, tipY, cx + Math.cos(a) * 40, tipY + Math.sin(a) * 40);
    grad.addColorStop(0, "rgba(255,230,160,0.30)");
    grad.addColorStop(1, "rgba(255,230,160,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, tipY);
    ctx.lineTo(cx + Math.cos(a) * 40, tipY + Math.sin(a) * 40);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLoom(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  // woven star-threads arcing across the dark
  const threads = Math.min(3 + Math.floor(n / 2), 8);
  for (let i = 0; i < threads; i++) {
    const y0 = (i + 1) * (h / (threads + 1)) + Math.sin(t * 0.0008 + i * 2.2) * 3;
    const gold = i % 2 === 0;
    ctx.strokeStyle = gold ? "rgba(241,196,64,0.55)" : "rgba(214,201,255,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = y0 + Math.sin(x * 0.04 + t * 0.0011 + i) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // the weaving shuttle: a bright point running back and forth
  const lane = Math.floor((t / 2600) % threads);
  const u = (t % 2600) / 2600;
  const sx = (lane % 2 === 0 ? u : 1 - u) * w;
  const sy = (lane + 1) * (h / (threads + 1)) + Math.sin(sx * 0.04 + t * 0.0011 + lane) * 4;
  ctx.fillStyle = "#fff7d6";
  ctx.shadowColor = "#f1c40f";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // knot-stars where threads cross
  for (let i = 0; i < n * 2; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const tw = Math.abs(Math.sin(t * 0.0022 + i * 4.9));
    ctx.fillStyle = i % 3 === 0 ? "rgba(241,196,64,0.9)" : "rgba(230,225,255,0.85)";
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(px, py, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// Bespoke terrariums for the six expanded constellation worlds
// ---------------------------------------------------------------------------

function drawMistweald(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const pondY = h * 0.74;

  const water = ctx.createLinearGradient(0, pondY, 0, h);
  water.addColorStop(0, "rgba(52,120,140,0.35)");
  water.addColorStop(1, "rgba(28,60,80,0.55)");
  ctx.fillStyle = water;
  ctx.fillRect(0, pondY, w, h - pondY);

  for (let i = 0; i < 3; i++) {
    const my = h * (0.15 + i * 0.18) + Math.sin(t * 0.0005 + i * 1.7) * 6;
    const mg = ctx.createLinearGradient(0, my - 8, 0, my + 14);
    mg.addColorStop(0, "rgba(174,214,241,0)");
    mg.addColorStop(0.5, `rgba(174,214,241,${(0.06 + i * 0.02).toFixed(3)})`);
    mg.addColorStop(1, "rgba(174,214,241,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(-20 + Math.sin(t * 0.0003 + i) * 30, my - 8, w + 40, 22);
  }

  for (let i = 0; i < Math.min(n, 5); i++) {
    const lx = 14 + rng() * (w - 28);
    const bob = Math.sin(t * 0.0014 + i * 2.8) * 2;
    ctx.fillStyle = "rgba(46,125,90,0.75)";
    ctx.beginPath();
    ctx.ellipse(lx, pondY + bob, 7 + rng() * 3, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(72,201,176,0.4)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(lx - 2, pondY + bob, 5, -0.8, 0.8);
    ctx.stroke();
  }

  const reeds = Math.min(4 + Math.floor(n / 2), 9);
  for (let i = 0; i < reeds; i++) {
    const rx = 6 + rng() * (w - 12);
    const rh = 16 + rng() * 22;
    const sway = Math.sin(t * 0.0011 + i * 2.3) * 5;
    ctx.strokeStyle = "rgba(90,130,80,0.85)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rx, h - 2);
    ctx.quadraticCurveTo(rx + sway * 0.4, h - rh * 0.55, rx + sway, h - rh);
    ctx.stroke();
    ctx.fillStyle = "rgba(160,120,70,0.8)";
    ctx.beginPath();
    ctx.ellipse(rx + sway, h - rh - 2, 2.2, 5, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < Math.min(n, 6); i++) {
    const dx = rng() * w;
    const prog = (t * 0.00025 + rng()) % 1;
    const dy = h * 0.35 + prog * h * 0.45;
    const tw = Math.abs(Math.sin(t * 0.004 + i * 3));
    ctx.fillStyle = `rgba(200,240,255,${(0.4 + tw * 0.5).toFixed(2)})`;
    ctx.shadowColor = "#aed6f1";
    ctx.shadowBlur = 4 * tw;
    ctx.beginPath();
    ctx.arc(dx, dy, 1.2 + tw, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (let i = 0; i < n + 2; i++) {
    const fx = rng() * w;
    const fy = rng() * h * 0.65;
    const x = fx + Math.sin(t * 0.0007 + i * 3.2) * 18;
    const y = fy + Math.cos(t * 0.0009 + i * 2.1) * 12;
    const blink = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0028 + i * 4.7));
    ctx.fillStyle = `rgba(174,230,255,${blink.toFixed(2)})`;
    ctx.shadowColor = "#aed6f1";
    ctx.shadowBlur = 8 * blink;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + blink * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.strokeStyle = "rgba(120,200,220,0.25)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 2; i++) {
    const cx2 = w * (0.3 + i * 0.4) + Math.sin(t * 0.0006 + i) * 8;
    const rad = 4 + ((t * 0.0004 + i * 0.5) % 1) * 22;
    const a = 1 - (rad - 4) / 22;
    ctx.globalAlpha = a * 0.5;
    ctx.beginPath();
    ctx.ellipse(cx2, pondY + 2, rad, rad * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawMoonshroud(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);

  for (let i = 0; i < Math.min(3 + Math.floor(n / 4), 5); i++) {
    const sx = 10 + i * (w * 0.22) + rng() * 8;
    const sh = h * 0.35 + rng() * h * 0.25;
    ctx.fillStyle = "rgba(40,25,55,0.55)";
    ctx.fillRect(sx, h - sh, 14 + rng() * 6, sh);
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = h - sh + shelf * (sh / 3.5);
      ctx.fillStyle = "rgba(60,40,80,0.7)";
      ctx.fillRect(sx - 2, sy, 18 + rng() * 4, 2);
    }
  }

  const mx = w * 0.78 + Math.sin(t * 0.0004) * 4;
  const my = h * 0.2 + Math.cos(t * 0.0003) * 3;
  ctx.fillStyle = "rgba(200,190,230,0.9)";
  ctx.shadowColor = "#d7bde2";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(mx, my, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(20,12,35,0.85)";
  ctx.beginPath();
  ctx.arc(mx + 4, my - 1, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  for (let i = 0; i < 2; i++) {
    const sweep = Math.sin(t * 0.00035 + i * 1.4) * 0.5 + 0.5;
    const x0 = w * (0.15 + i * 0.35) + sweep * 20;
    const beam = ctx.createLinearGradient(x0, 0, x0 + 20, h);
    beam.addColorStop(0, `rgba(215,189,226,${(0.04 + sweep * 0.06).toFixed(3)})`);
    beam.addColorStop(1, "rgba(215,189,226,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 12, 0);
    ctx.lineTo(x0 + 36, h);
    ctx.lineTo(x0 + 8, h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(142,124,195,0.2)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = h * (0.25 + i * 0.15) + Math.sin(x * 0.025 + t * 0.0008 + i * 2) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < Math.min(n + 2, 8); i++) {
    const mx2 = rng() * w;
    const my2 = rng() * h * 0.75;
    const x = mx2 + Math.sin(t * 0.0008 + i * 2.6) * 14;
    const y = my2 + Math.cos(t * 0.001 + i * 1.8) * 9;
    const flap = Math.abs(Math.sin(t * 0.009 + i * 3.5));
    ctx.fillStyle = "rgba(200,180,230,0.75)";
    ctx.shadowColor = "#d7bde2";
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.ellipse(x - 3, y, 3.2, 1.2 + flap * 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 3, y, 3.2, 1.2 + flap * 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (let i = 0; i < n; i++) {
    const ex = rng() * w;
    const spd = 5 + rng() * 8;
    const ey = h - ((t * 0.0008 * spd + rng() * h) % (h * 0.85));
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.003 + i * 5));
    ctx.fillStyle = `rgba(187,143,206,${(tw * 0.7).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ex + Math.sin(t * 0.001 + i) * 4, ey, 1 + tw, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < Math.min(n, 4); i++) {
    const bx = 16 + rng() * (w - 32);
    const bob = Math.sin(t * 0.001 + i * 2.2) * 5;
    ctx.save();
    ctx.translate(bx, h * 0.35 + bob);
    ctx.rotate(Math.sin(t * 0.0007 + i) * 0.12);
    ctx.fillStyle = "rgba(90,60,120,0.8)";
    ctx.fillRect(-5, -8, 10, 16);
    ctx.strokeStyle = "rgba(215,189,226,0.5)";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-5, -8, 10, 16);
    ctx.restore();
  }
}

function drawVeilheart(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const cx = w / 2;
  const cy = h * 0.48;

  const warm = ctx.createRadialGradient(w * 0.2, h * 0.6, 0, w * 0.2, h * 0.6, w * 0.45);
  warm.addColorStop(0, "rgba(232,197,116,0.12)");
  warm.addColorStop(1, "rgba(232,197,116,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, w, h);
  const cool = ctx.createRadialGradient(w * 0.8, h * 0.5, 0, w * 0.8, h * 0.5, w * 0.45);
  cool.addColorStop(0, "rgba(183,168,255,0.14)");
  cool.addColorStop(1, "rgba(183,168,255,0)");
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < Math.min(n, 6); i++) {
    const side = i % 2 === 0;
    ctx.strokeStyle = side ? "rgba(232,197,116,0.35)" : "rgba(214,201,255,0.35)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    const x0 = side ? 0 : w;
    const x1 = cx + Math.sin(t * 0.0006 + i * 1.5) * 8;
    ctx.moveTo(x0, h * (0.3 + rng() * 0.5));
    ctx.quadraticCurveTo(
      cx + (side ? -1 : 1) * w * 0.15,
      cy + Math.sin(t * 0.001 + i) * 10,
      x1, cy,
    );
    ctx.stroke();
  }

  for (let i = 0; i < n * 2; i++) {
    const side = i % 2 === 0;
    const ph = rng() * Math.PI * 2;
    const prog = 1 - ((t * 0.0001 * (0.4 + rng()) + rng()) % 1);
    const startX = side ? rng() * w * 0.3 : w * 0.7 + rng() * w * 0.3;
    const startY = rng() * h;
    const x = startX + (cx - startX) * (1 - prog) + Math.sin(ph + t * 0.001) * 6 * prog;
    const y = startY + (cy - startY) * (1 - prog);
    const col = side ? "rgba(232,197,116," : "rgba(214,201,255,";
    ctx.fillStyle = `${col}${((1 - prog) * 0.75).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (1 - prog) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const pulse = 1 + Math.sin(t * 0.001) * 0.08 + Math.sin(t * 0.0023) * 0.04;
  const heartGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 14 * pulse);
  heartGrad.addColorStop(0, "rgba(248,244,255,0.95)");
  heartGrad.addColorStop(0.4, "rgba(214,201,255,0.7)");
  heartGrad.addColorStop(1, "rgba(120,80,160,0.2)");
  ctx.fillStyle = heartGrad;
  ctx.shadowColor = "#d6c9ff";
  ctx.shadowBlur = 18 * pulse;
  ctx.beginPath();
  ctx.arc(cx - 5 * pulse, cy - 2, 6 * pulse, 0, Math.PI * 2);
  ctx.arc(cx + 5 * pulse, cy - 2, 6 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 11 * pulse, cy);
  ctx.lineTo(cx, cy + 12 * pulse);
  ctx.lineTo(cx + 11 * pulse, cy);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(214,201,255,0.3)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 2; i++) {
    const rad = 10 + ((t * 0.00035 + i * 0.45) % 1) * 28;
    const a = 1 - (rad - 10) / 28;
    ctx.globalAlpha = a * 0.45;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < n; i++) {
    const sx = rng() * w;
    const sy = rng() * h;
    const tw = Math.abs(Math.sin(t * 0.0025 + i * 6));
    ctx.fillStyle = `rgba(248,244,255,${(tw * 0.8).toFixed(2)})`;
    ctx.fillRect(sx, sy, 1.2, 1.2);
  }
}

function drawSparkwell(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const cx = w / 2;
  const wellY = h * 0.82;

  ctx.fillStyle = "rgba(80,65,40,0.6)";
  ctx.beginPath();
  ctx.ellipse(cx, wellY, w * 0.18, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(30,25,20,0.7)";
  ctx.beginPath();
  ctx.ellipse(cx, wellY + 2, w * 0.14, h * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < Math.min(n + 4, 14); i++) {
    const u = (t * 0.00045 + i / 14) % 1;
    const side = i % 2 === 0;
    const spread = (1 - u) * w * 0.12;
    const x = cx + (side ? -spread : spread) + Math.sin(u * 8 + t * 0.002 + i) * 4 * (1 - u);
    const y = wellY - u * h * 0.65;
    const a = (1 - u) * 0.85;
    ctx.fillStyle = side
      ? `rgba(255,220,130,${a.toFixed(2)})`
      : `rgba(200,170,255,${a.toFixed(2)})`;
    ctx.shadowColor = side ? "#ffe9a8" : "#d6c9ff";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (1 - u) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const beamPulse = 0.6 + 0.4 * Math.sin(t * 0.003);
  const beam = ctx.createLinearGradient(cx, wellY, cx, h * 0.15);
  beam.addColorStop(0, `rgba(255,240,200,${(0.5 * beamPulse).toFixed(2)})`);
  beam.addColorStop(0.5, `rgba(255,220,160,${(0.25 * beamPulse).toFixed(2)})`);
  beam.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = beam;
  ctx.fillRect(cx - 3, h * 0.15, 6, wellY - h * 0.15);

  for (let i = 0; i < n; i++) {
    if (Math.sin(t * 0.015 + i * 7) < 0.6) continue;
    const sx = cx + (rng() - 0.5) * w * 0.15;
    const sy = wellY - rng() * h * 0.55;
    ctx.strokeStyle = "rgba(255,230,160,0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rng() - 0.5) * 8, sy - 4 - rng() * 6);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,220,130,0.3)";
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 2; i++) {
    const rad = 3 + ((t * 0.0005 + i * 0.4) % 1) * w * 0.12;
    const a = 1 - rad / (w * 0.12);
    ctx.globalAlpha = a * 0.6;
    ctx.beginPath();
    ctx.ellipse(cx, wellY + 1, rad, rad * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (let i = 0; i < Math.min(n, 6); i++) {
    const a = t * 0.0008 + (i / 6) * Math.PI * 2;
    const r = w * 0.1 + Math.sin(t * 0.001 + i) * 6;
    const x = cx + Math.cos(a) * r;
    const y = wellY - h * 0.25 + Math.sin(a * 1.3) * h * 0.12;
    ctx.fillStyle = "rgba(255,233,168,0.85)";
    ctx.shadowColor = "#ffe9a8";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawDewgrasp(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const basinY = h * 0.7;

  const basin = ctx.createLinearGradient(0, basinY, 0, h);
  basin.addColorStop(0, "rgba(72,201,176,0.4)");
  basin.addColorStop(1, "rgba(40,100,120,0.55)");
  ctx.fillStyle = basin;
  ctx.beginPath();
  ctx.ellipse(w / 2, basinY + 4, w * 0.42, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < Math.min(n, 6); i++) {
    const lx = 12 + rng() * (w - 24);
    const sway = Math.sin(t * 0.0013 + i * 2.5) * 3;
    ctx.fillStyle = "rgba(46,140,110,0.75)";
    ctx.beginPath();
    ctx.moveTo(lx, h - 2);
    ctx.quadraticCurveTo(lx + sway - 8, basinY + 4, lx + sway, basinY - 2);
    ctx.quadraticCurveTo(lx + sway + 8, basinY + 4, lx, h - 2);
    ctx.fill();
    const tw = 0.5 + 0.5 * Math.sin(t * 0.003 + i * 4);
    ctx.fillStyle = `rgba(200,240,255,${tw.toFixed(2)})`;
    ctx.shadowColor = "#48c9b0";
    ctx.shadowBlur = 5 * tw;
    ctx.beginPath();
    ctx.arc(lx + sway, basinY - 3, 2 * tw, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (let i = 0; i < 4; i++) {
    const px = w * (0.15 + i * 0.22) + Math.sin(t * 0.0009 + i * 2.1) * 14;
    const py = basinY + 6 + Math.cos(t * 0.0011 + i) * 4;
    const cols = ["rgba(155,220,255,", "rgba(255,180,220,", "rgba(200,255,200,", "rgba(255,230,160,"];
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.002 + i * 3));
    ctx.fillStyle = `${cols[i % 4]}${(tw * 0.35).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 8 + tw * 4, 3 + tw * 2, t * 0.0002 + i, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < n + 2; i++) {
    const dx = rng() * w;
    const spd = 4 + rng() * 6;
    const dy = (t * 0.0006 * spd + rng() * h * 0.6) % (h * 0.65);
    ctx.fillStyle = "rgba(174,230,255,0.75)";
    ctx.beginPath();
    ctx.arc(dx + Math.sin(t * 0.001 + i) * 3, dy, 1.2 + rng() * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(174,230,255,0.25)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx, dy + 4);
    ctx.stroke();
  }

  for (let i = 0; i < n; i++) {
    const fx = rng() * w;
    const fy = basinY - 4 + rng() * 8;
    const tw = Math.abs(Math.sin(t * 0.004 + i * 5));
    ctx.fillStyle = `rgba(230,245,255,${(tw * 0.9).toFixed(2)})`;
    ctx.fillRect(fx, fy, 1.5, 1.5);
  }

  ctx.strokeStyle = "rgba(200,240,255,0.4)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 6) {
    const y = basinY + Math.sin(x * 0.06 + t * 0.002) * 1.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawAuroraThrone(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, n: number, seed: number): void {
  const rng = mulberry32(seed);
  const cx = w / 2;
  const throneY = h * 0.78;

  const auroraCols = [
    ["rgba(72,201,176,0.35)", "rgba(127,212,255,0.2)"],
    ["rgba(214,201,255,0.3)", "rgba(248,244,255,0.15)"],
    ["rgba(255,180,100,0.25)", "rgba(255,230,160,0.12)"],
  ];
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = h * (0.08 + band * 0.06)
        + Math.sin(x * 0.02 + t * 0.0008 + band * 1.5) * 8
        + Math.sin(x * 0.008 - t * 0.0005 + band) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h * 0.45);
    ctx.lineTo(0, h * 0.45);
    ctx.closePath();
    const ag = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    ag.addColorStop(0, auroraCols[band][0]);
    ag.addColorStop(1, auroraCols[band][1]);
    ctx.fillStyle = ag;
    ctx.fill();
  }

  ctx.fillStyle = "rgba(60,50,80,0.65)";
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.1, throneY);
  ctx.lineTo(cx - w * 0.08, throneY - h * 0.22);
  ctx.lineTo(cx - w * 0.04, throneY - h * 0.28);
  ctx.lineTo(cx, throneY - h * 0.32);
  ctx.lineTo(cx + w * 0.04, throneY - h * 0.28);
  ctx.lineTo(cx + w * 0.08, throneY - h * 0.22);
  ctx.lineTo(cx + w * 0.1, throneY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(248,244,255,0.15)";
  ctx.fillRect(cx - w * 0.06, throneY - h * 0.2, w * 0.12, h * 0.04);

  for (let i = 0; i < Math.min(n + 3, 12); i++) {
    const u = (t * 0.00035 + i / 12) % 1;
    const lane = i % 3;
    const startX = lane === 0 ? rng() * w * 0.25 : lane === 1 ? w * 0.75 + rng() * w * 0.25 : cx + (rng() - 0.5) * w * 0.3;
    const startY = h * 0.9;
    const x = startX + (cx - startX) * u * 0.7 + Math.sin(u * 6 + t * 0.001 + i) * 5 * (1 - u);
    const y = startY + (throneY - h * 0.15 - startY) * u;
    const cols = ["rgba(255,160,80,", "rgba(127,212,255,", "rgba(255,245,220,"];
    ctx.fillStyle = `${cols[lane]}${((1 - u) * 0.8).toFixed(2)})`;
    ctx.shadowColor = lane === 0 ? "#ff9646" : lane === 1 ? "#7fd4ff" : "#fff5dc";
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (1 - u) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const pulse = 1 + Math.sin(t * 0.0012) * 0.1;
  const coronaY = throneY - h * 0.34;
  const corona = ctx.createRadialGradient(cx, coronaY, 0, cx, coronaY, 20 * pulse);
  corona.addColorStop(0, "rgba(255,252,240,0.9)");
  corona.addColorStop(0.4, "rgba(255,230,160,0.5)");
  corona.addColorStop(1, "rgba(255,200,90,0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(cx, coronaY, 20 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.00025;
    const len = 28 + Math.sin(t * 0.001 + i) * 6;
    const grad = ctx.createLinearGradient(cx, coronaY, cx + Math.cos(a) * len, coronaY + Math.sin(a) * len);
    grad.addColorStop(0, "rgba(255,240,200,0.25)");
    grad.addColorStop(1, "rgba(255,240,200,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, coronaY);
    ctx.lineTo(cx + Math.cos(a) * len, coronaY + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();

  for (let i = 0; i < n * 2; i++) {
    const sx = (rng() * w + Math.sin(t * 0.0005 + i) * 12 + w) % w;
    const spd = 3 + rng() * 5;
    const sy = (t * 0.0004 * spd + rng() * h) % h;
    const tw = Math.abs(Math.sin(t * 0.002 + i * 4));
    ctx.fillStyle = `rgba(248,244,255,${(tw * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 + tw * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
