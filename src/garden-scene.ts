/**
 * Living garden — ground flora and Ori-style wandering spirits.
 * Spirits sync to upgrade levels; attendants chase and collect petals.
 */

import type { Derived, GameState } from "./types";
import { catchGardenPetal, gardenVisualDepth } from "./engine";

export type PetalKind = "pink" | "cyan" | "gold" | "ember";

export interface GardenPetal {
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

type SpiritKind = "mossling" | "gleam" | "attendant" | "moth" | "firefly" | "spore";

interface TrailPt {
  x: number;
  y: number;
  life: number;
}

interface GardenSpirit {
  kind: SpiritKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  trail: TrailPt[];
  wanderT: number;
}

export interface GardenBounds {
  baseX: number;
  baseY: number;
  domeTop: number;
  domeH: number;
  domeW: number;
  w: number;
  h: number;
}

export interface SpiritCollectEvent {
  x: number;
  y: number;
  spark: number;
  dew: number;
  ember: number;
  echo: number;
  bySpirit: boolean;
}

const SPIRIT_PALETTE: Record<
  SpiritKind,
  { core: string; glow: string; trail: string; w: number; h: number }
> = {
  mossling: { core: "#c8ffe0", glow: "#5ad58d", trail: "rgba(90,213,141,0.35)", w: 7, h: 10 },
  gleam: { core: "#fff8e8", glow: "#e8c574", trail: "rgba(232,197,116,0.4)", w: 6, h: 9 },
  attendant: { core: "#e8fbff", glow: "#7ee8ff", trail: "rgba(126,232,255,0.45)", w: 8, h: 12 },
  moth: { core: "#f0e6ff", glow: "#bb8fce", trail: "rgba(187,143,206,0.4)", w: 7, h: 11 },
  firefly: { core: "#fff3cf", glow: "#ffe9a8", trail: "rgba(255,233,168,0.35)", w: 5, h: 8 },
  spore: { core: "#dfffe8", glow: "#a8e6b0", trail: "rgba(168,230,176,0.25)", w: 5, h: 7 },
};

function spiritSyncKey(s: GameState): string {
  return [
    s.upgrades.moss_familiar ?? 0,
    s.upgrades.dew_collector ?? 0,
    s.upgrades.spore_drifter ?? 0,
    s.upgrades.lantern_wisp ?? 0,
    s.upgrades.spirit_attendant ?? 0,
    s.upgrades.root_garden ?? 0,
    s.biomes.moonmoth?.unlocked ? 1 : 0,
    s.upgrades.moon_echo ?? 0,
  ].join("|");
}

function syncSpirits(spirits: GardenSpirit[], s: GameState, b: GardenBounds): void {
  const want: { kind: SpiritKind; n: number }[] = [
    { kind: "mossling", n: Math.min(s.upgrades.moss_familiar ?? 0, 6) },
    { kind: "gleam", n: Math.min(s.upgrades.dew_collector ?? 0, 5) },
    { kind: "spore", n: Math.min(Math.floor((s.upgrades.spore_drifter ?? 0) / 2), 6) },
    { kind: "firefly", n: Math.min(Math.floor((s.upgrades.lantern_wisp ?? 0) / 2), 8) },
    { kind: "attendant", n: Math.min(s.upgrades.spirit_attendant ?? 0, 4) },
    { kind: "moth", n: s.biomes.moonmoth?.unlocked ? Math.min(s.upgrades.moon_echo ?? 0, 3) : 0 },
  ];
  const target = want.flatMap(({ kind, n }) => Array.from({ length: n }, () => kind));
  while (spirits.length < target.length) {
    const kind = target[spirits.length];
    const rng = mulberry32(spirits.length * 991 + kind.length * 17);
    spirits.push({
      kind,
      x: b.baseX + (rng() - 0.5) * b.domeW * 0.35,
      y: b.baseY - rng() * b.domeH * 0.15,
      vx: 0,
      vy: 0,
      phase: rng() * Math.PI * 2,
      trail: [],
      wanderT: rng() * 100,
    });
  }
  if (spirits.length > target.length) spirits.length = target.length;
  for (let i = 0; i < spirits.length; i++) {
    if (spirits[i].kind !== target[i]) {
      const kind = target[i];
      spirits[i].kind = kind;
      spirits[i].trail = [];
    }
  }
}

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

function pushTrail(sp: GardenSpirit, max = 12): void {
  sp.trail.push({ x: sp.x, y: sp.y, life: 1 });
  if (sp.trail.length > max) sp.trail.shift();
  for (const pt of sp.trail) pt.life -= 0.06;
  sp.trail = sp.trail.filter((p) => p.life > 0.05);
}

/** Moss carpet, flowers, and root-glow on the soil. */
export function drawGroundGarden(
  ctx: CanvasRenderingContext2D,
  t: number,
  s: GameState,
  b: GardenBounds,
): void {
  const depth = gardenVisualDepth(s);
  if (depth <= 0) return;

  const spread = b.domeW * 0.38;
  const mossA = Math.min(0.22 + depth * 0.012, 0.45);
  const grad = ctx.createRadialGradient(b.baseX, b.baseY, 0, b.baseX, b.baseY, spread);
  grad.addColorStop(0, `rgba(90,213,141,${mossA.toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(45,120,80,${(mossA * 0.5).toFixed(3)})`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(b.baseX, b.baseY + 4, spread, spread * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  const flowerCount = Math.min(3 + depth * 2, 28);
  const rng = mulberry32(depth * 313 + 7);
  for (let i = 0; i < flowerCount; i++) {
    const ang = (i / flowerCount) * Math.PI + rng() * 0.4;
    const dist = spread * (0.25 + rng() * 0.65);
    const fx = b.baseX + Math.cos(ang) * dist;
    const fy = b.baseY + Math.sin(ang) * dist * 0.25 + Math.sin(t * 0.002 + i) * 1.5;
    const hue = i % 3 === 0 ? "#f4b8d9" : i % 3 === 1 ? "#ffe9a8" : "#7ee8d8";
    const bob = Math.sin(t * 0.003 + i * 1.3) * 0.8;
    ctx.fillStyle = hue + "cc";
    ctx.shadowColor = hue;
    ctx.shadowBlur = 6;
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(pa) * 2.2, fy + bob + Math.sin(pa) * 2.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff8e8";
    ctx.beginPath();
    ctx.arc(fx, fy + bob, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const rootLv = s.upgrades.root_garden ?? 0;
  if (rootLv > 0) {
    for (let i = 0; i < rootLv * 3; i++) {
      const rx = b.baseX + Math.sin(t * 0.001 + i * 2.1) * spread * 0.8;
      const ry = b.baseY + 2 + (i % 5) * 2;
      const a = 0.15 + 0.1 * Math.sin(t * 0.004 + i);
      ctx.fillStyle = `rgba(126,232,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * The summoned collectors take a different form in each era: a softly glowing
 * ground-spirit on the asteroid, a winged sky-bird among the clouds, and a
 * ringed cosmic being out in the void. Drawn by interpolating between forms
 * with the continuous era value so it morphs gracefully across transitions.
 */
function drawCollector(
  ctx: CanvasRenderingContext2D,
  sp: GardenSpirit,
  t: number,
  eraU: number,
): void {
  const x = sp.x;
  const y = sp.y + Math.sin(t * 0.004 + sp.phase) * 2;
  const heading = Math.atan2(sp.vy, sp.vx);

  // trail
  for (const pt of sp.trail) {
    ctx.globalAlpha = pt.life * 0.45;
    ctx.fillStyle = "#cfeaff";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.6 * pt.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "screen";

  if (eraU < 1.6) {
    // Era 1 — ground spirit: a teardrop of green-white light
    const core = "#dfffe8";
    const glow = "#7ee8b0";
    const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 18);
    aura.addColorStop(0, core);
    aura.addColorStop(0.4, glow + "88");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (eraU < 2.6) {
    // Era 2 — sky bird: a luminous body with two flapping wings
    const flap = Math.sin(t * 0.012 + sp.phase) * 0.7;
    ctx.rotate(heading);
    const glow = "#fff0d8";
    ctx.shadowColor = "#ffe9a8";
    ctx.shadowBlur = 12;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.4;
    // wings
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, side * (5 + flap * 4), -13, side * (2 + flap * 6));
      ctx.stroke();
    }
    // body
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // Era 3 — cosmic being: a bright core with an orbiting ring of sparks
    const glow = "#d8c8ff";
    const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
    aura.addColorStop(0, "#ffffff");
    aura.addColorStop(0.35, glow + "99");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.rotate(t * 0.003 + sp.phase);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.fillStyle = "rgba(216,200,255,0.9)";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 8, Math.sin(a) * 5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawOriSpirit(
  ctx: CanvasRenderingContext2D,
  sp: GardenSpirit,
  t: number,
): void {
  const pal = SPIRIT_PALETTE[sp.kind];
  const bob = Math.sin(t * 0.004 + sp.phase) * 2;

  for (const pt of sp.trail) {
    ctx.globalAlpha = pt.life * 0.4;
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.5 * pt.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const x = sp.x;
  const y = sp.y + bob;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const aura = ctx.createRadialGradient(x, y, 0, x, y, pal.w * 2.2);
  aura.addColorStop(0, pal.core);
  aura.addColorStop(0.45, pal.glow + "88");
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(x, y, pal.w * 1.8, pal.h * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.core;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.ellipse(x, y, pal.w * 0.55, pal.h * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "rgba(20,40,50,0.55)";
  ctx.beginPath();
  ctx.arc(x - 2, y - 1, 1, 0, Math.PI * 2);
  ctx.arc(x + 2, y - 1, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class GardenScene {
  spirits: GardenSpirit[] = [];
  private syncKey = "";

  tick(
    dt: number,
    _t: number,
    s: GameState,
    d: Derived,
    b: GardenBounds,
    petals: GardenPetal[],
    onCollect: (ev: SpiritCollectEvent) => void,
  ): void {
    const key = spiritSyncKey(s);
    if (key !== this.syncKey) {
      this.syncKey = key;
      this.spirits = [];
    }
    syncSpirits(this.spirits, s, b);
    if (this.spirits.length === 0) return;

    const floor = b.domeTop + b.domeH * 0.88;
    const ceil = b.domeTop + b.domeH * 0.12;
    const left = b.baseX - b.domeW * 0.4;
    const right = b.baseX + b.domeW * 0.4;

    for (const sp of this.spirits) {
      sp.wanderT += dt;
      let tx = sp.x;
      let ty = sp.y;
      let speed = 28;

      if (sp.kind === "attendant" && d.petalCatchSpark > 0 && petals.length > 0) {
        let best: GardenPetal | null = null;
        let bestD = Infinity;
        for (const p of petals) {
          const dist = (p.x - sp.x) ** 2 + (p.y - sp.y) ** 2;
          if (dist < bestD) {
            bestD = dist;
            best = p;
          }
        }
        if (best) {
          tx = best.x;
          ty = best.y;
          speed = 52;
          if (bestD < 400) {
            const reward = catchGardenPetal(s, d);
            if (reward.spark > 0) {
              petals.splice(petals.indexOf(best), 1);
              onCollect({
                x: best.x,
                y: best.y,
                spark: reward.spark,
                dew: reward.dew,
                ember: reward.ember,
                echo: reward.echo,
                bySpirit: true,
              });
            }
          }
        }
      } else if (sp.kind === "moth") {
        tx = b.baseX + Math.sin(sp.wanderT * 0.35 + sp.phase) * b.domeW * 0.32;
        ty = b.baseY - b.domeH * (0.15 + 0.25 * (Math.sin(sp.wanderT * 0.2) * 0.5 + 0.5));
        speed = 22;
      } else if (sp.kind === "firefly") {
        tx = left + ((sp.phase * 50 + sp.wanderT * 18) % (right - left));
        ty = ceil + (floor - ceil) * (0.3 + 0.4 * Math.sin(sp.wanderT * 0.5 + sp.phase));
        speed = 34;
      } else if (sp.kind === "gleam") {
        tx = b.baseX + Math.sin(sp.wanderT * 0.25 + sp.phase) * b.domeW * 0.2;
        ty = b.baseY - ((sp.wanderT * 22 + sp.phase * 30) % (b.domeH * 0.45));
        speed = 18;
      } else if (sp.kind === "spore") {
        tx = left + ((sp.wanderT * 12 + sp.phase * 40) % (right - left));
        ty = b.domeTop + b.domeH * 0.2 + Math.sin(sp.wanderT + sp.phase) * b.domeH * 0.25;
        speed = 14;
      } else {
        tx = b.baseX + Math.sin(sp.wanderT * 0.4 + sp.phase) * spreadW(b) * 0.9;
        ty = b.baseY - 8 - Math.abs(Math.sin(sp.wanderT * 0.55)) * 18;
        speed = 20;
      }

      const dx = tx - sp.x;
      const dy = ty - sp.y;
      const dist = Math.hypot(dx, dy) || 1;
      sp.vx += (dx / dist) * speed * dt - sp.vx * dt * 3;
      sp.vy += (dy / dist) * speed * dt - sp.vy * dt * 3;
      sp.x += sp.vx * dt * 55;
      sp.y += sp.vy * dt * 55;
      sp.x = Math.max(left, Math.min(right, sp.x));
      sp.y = Math.max(ceil, Math.min(floor, sp.y));
      pushTrail(sp, sp.kind === "attendant" ? 16 : 10);
    }
  }

  draw(ctx: CanvasRenderingContext2D, t: number, eraU = 1): void {
    for (const sp of this.spirits) {
      if (sp.kind === "attendant") drawCollector(ctx, sp, t, eraU);
      else drawOriSpirit(ctx, sp, t);
    }
  }

  reset(): void {
    this.spirits = [];
    this.syncKey = "";
  }
}

function spreadW(b: GardenBounds): number {
  return b.domeW * 0.38;
}
