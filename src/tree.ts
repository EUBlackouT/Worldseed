// The living Worldseed tree.
//
// Not an image: a procedural organism. A deterministic branch skeleton is grown
// once; how much of it is visible is driven by what the player has bought —
// every upgrade level, relic level and biome level reveals another branch or
// blossom, animating in with a flash of light. Branches sway, sap-light flows
// from the roots to the tips, clicks send a pulse up the trunk, and the whole
// palette and silhouette shift across four growth stages.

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

// --- stage palettes (continuously interpolated, 0..3) -----------------------

interface Palette {
  trunk: number[]; tip: number[]; core: number[];
  blossom: number[]; root: number[]; aura: number[];
}

const PALS: Palette[] = [
  { // 0 — Dormant Bud: violet shell, faint gold heart
    trunk: [126, 96, 196], tip: [187, 143, 206], core: [255, 217, 160],
    blossom: [201, 166, 240], root: [61, 166, 107], aura: [140, 100, 210],
  },
  { // 1 — Awakened Seed: gold rises through the trunk
    trunk: [196, 142, 66], tip: [184, 127, 214], core: [255, 233, 168],
    blossom: [207, 157, 242], root: [78, 201, 127], aura: [165, 115, 225],
  },
  { // 2 — Blooming World-Tree: radiant gold, violet flame canopy
    trunk: [235, 172, 64], tip: [201, 129, 235], core: [255, 243, 200],
    blossom: [228, 172, 255], root: [90, 213, 141], aura: [190, 130, 240],
  },
  { // 3 — Ascendant Star-Tree: white-gold, galaxies in the branches
    trunk: [255, 219, 145], tip: [219, 170, 255], core: [255, 255, 255],
    blossom: [222, 192, 255], root: [123, 232, 168], aura: [215, 155, 255],
  },
];

function lerpC(a: number[], b: number[], u: number): number[] {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function pal(u: number): Palette {
  const c = Math.max(0, Math.min(u, 3));
  const i = Math.min(Math.floor(c), 2);
  const f = c - i;
  const a = PALS[i];
  const b = PALS[i + 1];
  return {
    trunk: lerpC(a.trunk, b.trunk, f), tip: lerpC(a.tip, b.tip, f),
    core: lerpC(a.core, b.core, f), blossom: lerpC(a.blossom, b.blossom, f),
    root: lerpC(a.root, b.root, f), aura: lerpC(a.aura, b.aura, f),
  };
}

function rgba(c: number[], a: number): string {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
}

function smoothstep(x: number): number {
  const t = Math.max(0, Math.min(x, 1));
  return t * t * (3 - 2 * t);
}

// --- skeleton ----------------------------------------------------------------

interface Seg {
  parent: number;
  ang: number;     // relative to parent direction (absolute for the first)
  len: number;     // relative length
  width: number;   // relative width
  depth: number;
  phase: number;
  pathU: number;   // 0..1 distance from the root, for the click pulse wave
  blossom: number; // 0 none · 1 petal · 2 grand blossom
}

interface Mote { chain: number[]; u: number; speed: number; }

const TRUNK = 6;
const MAX_SEGS = 200;

export interface TreeDrawOpts {
  t: number; dt: number;
  baseX: number; baseY: number;
  S: number;          // scale unit (dome height)
  shown: number;      // how many segments are revealed
  stageU: number;     // continuous stage 0..3
  clickPulse: number; // 1 right after a click, decaying to 0
  /** Size/presence multiplier — the endgame Crown tree uses > 1 to feel imposing. */
  grandeur?: number;
}

export class LivingTree {
  private segs: Seg[] = [];
  private dirs: Float32Array;
  private sxs: Float32Array;
  private sys: Float32Array;
  private exs: Float32Array;
  private eys: Float32Array;
  private grows: Float32Array;
  private birthT: Float64Array;
  private lastShown = -1;
  private motes: Mote[] = [];
  readonly total: number;

  constructor(seed = 0x5eed) {
    const rng = mulberry32(seed);

    for (let i = 0; i < TRUNK; i++) {
      this.segs.push({
        parent: i - 1,
        ang: i === 0 ? -Math.PI / 2 : (rng() - 0.5) * 0.24,
        len: 1 - i * 0.05,
        width: 1 - i * 0.12,
        depth: 0,
        phase: rng() * Math.PI * 2,
        pathU: 0,
        blossom: 0,
      });
    }

    // breadth-first branching: parents always precede children, and the tree
    // fills out limb-by-limb as segments are revealed
    let frontier = [2, 3, 4, 5];
    for (let depth = 1; depth <= 5 && this.segs.length < MAX_SEGS; depth++) {
      const next: number[] = [];
      for (const p of frontier) {
        if (this.segs.length >= MAX_SEGS) break;
        const kids = depth === 1 ? 2 + Math.floor(rng() * 2) : rng() < 0.8 ? 2 : 1;
        for (let k = 0; k < kids && this.segs.length < MAX_SEGS; k++) {
          const side = k % 2 === 0 ? 1 : -1;
          const parentSeg = this.segs[p];
          this.segs.push({
            parent: p,
            ang: side * (depth === 1 ? 0.5 + rng() * 0.45 : 0.3 + rng() * 0.5) + (rng() - 0.5) * 0.24,
            len: parentSeg.len * (depth === 1 ? 0.75 + rng() * 0.15 : 0.6 + rng() * 0.18),
            width: parentSeg.width * 0.56,
            depth,
            phase: rng() * Math.PI * 2,
            pathU: 0,
            blossom: depth >= 2 && rng() < 0.22 + depth * 0.16 ? (rng() < 0.3 ? 2 : 1) : 0,
          });
          next.push(this.segs.length - 1);
        }
      }
      frontier = next;
    }

    // path distance from root, normalised — drives the click pulse wave
    const acc: number[] = [];
    let maxAcc = 0.0001;
    for (let i = 0; i < this.segs.length; i++) {
      const sg = this.segs[i];
      acc[i] = (sg.parent < 0 ? 0 : acc[sg.parent]) + sg.len;
      maxAcc = Math.max(maxAcc, acc[i]);
    }
    for (let i = 0; i < this.segs.length; i++) this.segs[i].pathU = acc[i] / maxAcc;

    this.total = this.segs.length;
    this.dirs = new Float32Array(this.total);
    this.sxs = new Float32Array(this.total);
    this.sys = new Float32Array(this.total);
    this.exs = new Float32Array(this.total);
    this.eys = new Float32Array(this.total);
    this.grows = new Float32Array(this.total);
    this.birthT = new Float64Array(this.total);
  }

  /** Draws the tree; returns the canopy centre so callers can anchor halos/orbiters. */
  draw(ctx: CanvasRenderingContext2D, o: TreeDrawOpts): { x: number; y: number } {
    const shown = Math.max(2, Math.min(o.shown, this.total));
    const P = pal(o.stageU);

    // birth bookkeeping: new segments animate in; after an ascension the tree regrows
    if (this.lastShown < 0) {
      for (let i = 0; i < shown; i++) this.birthT[i] = -1e9;
    } else if (shown > this.lastShown) {
      for (let i = this.lastShown; i < shown; i++) this.birthT[i] = o.t;
    }
    this.lastShown = shown;

    // --- geometry pass ---
    const grandeur = o.grandeur ?? 1;
    const heightF = (0.78 + o.stageU * 0.11) * grandeur;
    const unit = o.S * 0.078 * heightF;
    // additive strokes stack up as the canopy fills in — dim each one so the
    // tree stays luminous instead of blowing out to white
    const dens = 1 / (1 + (shown / this.total) * 1.1);
    for (let i = 0; i < shown; i++) {
      const sg = this.segs[i];
      const grow = smoothstep((o.t - this.birthT[i]) / 650);
      const sway = Math.sin(o.t * 0.0009 + sg.phase) * 0.045 * (0.25 + sg.depth * 0.32);
      const d = (sg.parent < 0 ? sg.ang : this.dirs[sg.parent] + sg.ang) + sway;
      const sx = sg.parent < 0 ? o.baseX : this.exs[sg.parent];
      const sy = sg.parent < 0 ? o.baseY : this.eys[sg.parent];
      this.dirs[i] = d;
      this.sxs[i] = sx;
      this.sys[i] = sy;
      this.exs[i] = sx + Math.cos(d) * sg.len * unit * grow;
      this.eys[i] = sy + Math.sin(d) * sg.len * unit * grow;
      this.grows[i] = grow;
    }

    // canopy centre (weighted toward branch tips)
    let cxSum = 0, cySum = 0, cN = 0;
    for (let i = 0; i < shown; i++) {
      if (this.segs[i].depth >= 1) { cxSum += this.exs[i]; cySum += this.eys[i]; cN++; }
    }
    const canopyX = cN > 0 ? cxSum / cN : this.exs[Math.min(shown, TRUNK) - 1];
    const canopyY = cN > 0 ? cySum / cN : this.eys[Math.min(shown, TRUNK) - 1];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // --- canopy aura (soft painted-nebula glow behind the branches) ---
    const fullness = shown / this.total;
    const auraR = o.S * (0.12 + fullness * 0.17) * (1 + o.clickPulse * 0.08) * grandeur;
    const aura = ctx.createRadialGradient(canopyX, canopyY, auraR * 0.1, canopyX, canopyY, auraR);
    aura.addColorStop(0, rgba(P.aura, 0.13 + fullness * 0.07 + o.clickPulse * 0.12));
    aura.addColorStop(1, rgba(P.aura, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(canopyX, canopyY, auraR, 0, Math.PI * 2);
    ctx.fill();

    // --- roots: emerald strands spreading over the platform ---
    const rootN = Math.min(3 + ((shown / 22) | 0), 9);
    for (let rIdx = 0; rIdx < rootN; rIdx++) {
      const side = rIdx % 2 === 0 ? 1 : -1;
      const fr = (rIdx + 1) / rootN;
      const wob = Math.sin(o.t * 0.0011 + rIdx * 2.1) * o.S * 0.004;
      const lenR = o.S * (0.07 + fr * 0.1);
      const ex = o.baseX + side * lenR;
      const ey = o.baseY + o.S * (0.022 + fr * 0.02) + wob;
      const shine = 0.5 + 0.5 * Math.sin(o.t * 0.0017 + rIdx * 2.6);
      ctx.strokeStyle = rgba(P.root, 0.1 + shine * 0.1);
      ctx.lineWidth = unit * 0.22;
      ctx.beginPath();
      ctx.moveTo(o.baseX, o.baseY);
      ctx.quadraticCurveTo(o.baseX + side * lenR * 0.45, o.baseY + o.S * 0.045, ex, ey);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.root, 0.3 + shine * 0.3);
      ctx.lineWidth = Math.max(unit * 0.07, 1);
      ctx.beginPath();
      ctx.moveTo(o.baseX, o.baseY);
      ctx.quadraticCurveTo(o.baseX + side * lenR * 0.45, o.baseY + o.S * 0.045, ex, ey);
      ctx.stroke();
    }

    // --- branches: glow pass + bright core, click pulse sweeps root→tips ---
    const wave = (1 - o.clickPulse) * 1.25;
    for (let i = 0; i < shown; i++) {
      const sg = this.segs[i];
      if (this.grows[i] <= 0.02) continue;
      const dz = sg.pathU - wave;
      const boost = o.clickPulse > 0.01 ? Math.exp(-(dz * dz) / 0.018) * o.clickPulse : 0;
      const col = lerpC(P.trunk, P.tip, Math.min(sg.depth / 4, 1));
      const w = Math.max(sg.width * unit * 0.17, 1.1);

      ctx.strokeStyle = rgba(col, (0.11 + boost * 0.28) * dens);
      ctx.lineWidth = w * 3.1;
      ctx.beginPath();
      ctx.moveTo(this.sxs[i], this.sys[i]);
      ctx.lineTo(this.exs[i], this.eys[i]);
      ctx.stroke();

      ctx.strokeStyle = rgba(lerpC(col, P.core, 0.45), (0.55 + boost * 0.45) * (0.5 + dens * 0.5));
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(this.sxs[i], this.sys[i]);
      ctx.lineTo(this.exs[i], this.eys[i]);
      ctx.stroke();

      // freshly-grown segments flash at the tip
      const age = o.t - this.birthT[i];
      if (age < 750) {
        const fl = 1 - age / 750;
        ctx.fillStyle = rgba(P.core, fl * 0.85);
        ctx.beginPath();
        ctx.arc(this.exs[i], this.eys[i], 2 + fl * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- blossoms (galaxies at the final stage) ---
    const galaxy = o.stageU > 2.5;
    const bloomF = 0.55 + Math.min(o.stageU, 3) * 0.18;
    for (let i = 0; i < shown; i++) {
      const sg = this.segs[i];
      if (sg.blossom === 0 || this.grows[i] < 0.9) continue;
      const px = this.exs[i];
      const py = this.eys[i];
      const tw = 0.7 + 0.3 * Math.sin(o.t * 0.0021 + sg.phase * 3);
      const bs = unit * (sg.blossom === 2 ? 0.42 : 0.26) * bloomF * tw;

      const g = ctx.createRadialGradient(px, py, 0, px, py, bs);
      g.addColorStop(0, rgba(P.blossom, 0.5 * dens + 0.12));
      g.addColorStop(1, rgba(P.blossom, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, bs, 0, Math.PI * 2);
      ctx.fill();

      if (galaxy) {
        // a tiny star with a slow spiral swirl
        ctx.fillStyle = rgba(P.core, 0.95);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(bs * 0.16, 1), 0, Math.PI * 2);
        ctx.fill();
        const rot = o.t * 0.0006 + sg.phase * 5;
        ctx.strokeStyle = rgba(P.blossom, 0.4 * tw);
        ctx.lineWidth = 1;
        for (let arm = 0; arm < 2; arm++) {
          ctx.beginPath();
          ctx.arc(px, py, bs * 0.55, rot + arm * Math.PI, rot + arm * Math.PI + 1.9);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = rgba(lerpC(P.blossom, P.core, 0.6), 0.85);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(bs * 0.2, 1.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- young sprout: a closed bud crowns the trunk until branches arrive ---
    if (shown <= TRUNK + 2) {
      const tipI = Math.min(shown, TRUNK) - 1;
      const bx = this.exs[tipI];
      const by = this.eys[tipI];
      const budS = unit * 1.15 * (0.8 + 0.2 * Math.sin(o.t * 0.0016));
      const bg = ctx.createRadialGradient(bx, by - budS * 0.2, 0, bx, by - budS * 0.2, budS * 1.4);
      bg.addColorStop(0, rgba(P.core, 0.5));
      bg.addColorStop(0.45, rgba(P.blossom, 0.32));
      bg.addColorStop(1, rgba(P.blossom, 0));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by - budS * 0.2, budS * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(lerpC(P.trunk, P.blossom, 0.5), 0.75);
      ctx.beginPath();
      ctx.ellipse(bx, by - budS * 0.25, budS * 0.5, budS * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(P.core, 0.9);
      ctx.beginPath();
      ctx.ellipse(bx, by - budS * 0.2, budS * 0.18, budS * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- sap-light motes flowing from the roots to the tips ---
    const wantMotes = Math.min(3 + ((shown / 16) | 0), 13);
    while (this.motes.length < wantMotes) this.motes.push(this.spawnMote(shown));
    while (this.motes.length > wantMotes) this.motes.pop();
    for (const m of this.motes) {
      m.u += m.speed * o.dt;
      if (m.u >= 1 || m.chain[m.chain.length - 1] >= shown) {
        Object.assign(m, this.spawnMote(shown));
        continue;
      }
      const f = m.u * m.chain.length;
      const ci = Math.min(Math.floor(f), m.chain.length - 1);
      const cf = f - ci;
      const si = m.chain[ci];
      if (si >= shown) continue;
      const mx = this.sxs[si] + (this.exs[si] - this.sxs[si]) * cf;
      const my = this.sys[si] + (this.eys[si] - this.sys[si]) * cf;
      ctx.fillStyle = rgba(P.core, 0.4 + 0.4 * Math.sin(m.u * Math.PI));
      ctx.beginPath();
      ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return { x: canopyX, y: canopyY };
  }

  /** A mote follows a root→tip chain through the currently shown skeleton. */
  private spawnMote(shown: number): Mote {
    // pick a random shown leaf-ish segment and walk back to the root
    const start = Math.min((Math.random() * shown) | 0, this.total - 1);
    const chain: number[] = [];
    let i = start;
    while (i >= 0) {
      chain.push(i);
      i = this.segs[i].parent;
    }
    chain.reverse();
    return { chain, u: 0, speed: 0.25 + Math.random() * 0.35 };
  }
}
