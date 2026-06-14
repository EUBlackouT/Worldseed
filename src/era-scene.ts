/**
 * The Three Eras backdrop — fully procedural, animated environments that the
 * Worldseed journeys through:
 *   Era 1 "Asteroid Bud" — a rocky drifting stone under a close starfield.
 *   Era 2 "Skyreach"     — the tree risen into open sky, clouds and floating isles.
 *   Era 3 "Yggdrasil"    — a world-tree among nebulae and spiral galaxies.
 *
 * Everything here is drawn with the 2D canvas (no PNGs), so it animates fluidly
 * and crossfades smoothly as `eraU` (a continuous 1..3 value) advances.
 */

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface EraView {
  w: number;
  h: number;
  cx: number;
  /** Surface line where the tree is planted (asteroid crown / cloud deck). */
  groundY: number;
}

// ---------------------------------------------------------------------------
// Shared: starfield
// ---------------------------------------------------------------------------

function drawStars(
  ctx: CanvasRenderingContext2D,
  t: number,
  v: EraView,
  count: number,
  seed: number,
  warm = false,
): void {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const sx = r() * v.w;
    const sy = r() * v.h;
    const baseA = 0.25 + r() * 0.6;
    const tw = 0.5 + 0.5 * Math.sin(t * (0.0008 + r() * 0.002) + i * 1.7);
    const a = baseA * (0.4 + 0.6 * tw);
    const sz = 0.4 + r() * 1.3;
    ctx.fillStyle = warm
      ? `rgba(255,240,210,${a.toFixed(3)})`
      : `rgba(220,230,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sz, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Era 1 — Asteroid Bud
// ---------------------------------------------------------------------------

function drawAsteroidEra(ctx: CanvasRenderingContext2D, t: number, v: EraView): void {
  const { w, h, cx } = v;

  // deep void sky, faintly warmer toward the horizon glow of the stone
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#05060f");
  sky.addColorStop(0.6, "#0a0a1c");
  sky.addColorStop(1, "#140f1e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawStars(ctx, t, v, 150, 13);

  // a distant planet, slowly lit from one side
  const px = w * 0.8;
  const py = h * 0.22;
  const pr = Math.min(w, h) * 0.07;
  ctx.save();
  const planet = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
  planet.addColorStop(0, "#6f86b8");
  planet.addColorStop(0.6, "#34406a");
  planet.addColorStop(1, "#10142a");
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(150,180,255,0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(px, py, pr * 1.7, pr * 0.5, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // drifting debris rocks
  const dr = rng(71);
  for (let i = 0; i < 7; i++) {
    const speed = 4 + dr() * 10;
    const rx = (dr() * w + t * 0.001 * speed) % (w + 60) - 30;
    const ry = h * (0.15 + dr() * 0.5) + Math.sin(t * 0.0004 + i) * 8;
    const rs = 3 + dr() * 7;
    ctx.fillStyle = "rgba(70,66,82,0.7)";
    ctx.beginPath();
    ctx.ellipse(rx, ry, rs, rs * 0.7, dr() * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(150,160,200,0.18)";
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.3, ry - rs * 0.3, rs * 0.4, rs * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // the asteroid body — an irregular rocky mass filling the lower canvas, with
  // a glowing crown of ore where the bud is planted.
  const gy = v.groundY;
  const span = w * 0.62;
  ctx.save();
  // silhouette: wavy top edge then bulge down off-screen
  ctx.beginPath();
  ctx.moveTo(cx - span, h + 40);
  const segs = 26;
  for (let i = 0; i <= segs; i++) {
    const fx = cx - span + (i / segs) * span * 2;
    const k = i / segs;
    // crown rises in the middle (where the tree sits), dips at the edges
    const crown = Math.exp(-Math.pow((k - 0.5) * 3.0, 2)) * h * 0.10;
    const ripple = Math.sin(k * 22 + 1.3) * 4 + Math.sin(k * 7) * 7;
    const ey = gy - crown + ripple + 18;
    ctx.lineTo(fx, ey);
  }
  ctx.lineTo(cx + span, h + 40);
  ctx.closePath();
  const rock = ctx.createLinearGradient(0, gy - h * 0.12, 0, h);
  rock.addColorStop(0, "#3b3550");
  rock.addColorStop(0.4, "#2a2740");
  rock.addColorStop(1, "#15131f");
  ctx.fillStyle = rock;
  ctx.fill();

  // rim light along the crown
  ctx.clip();
  ctx.strokeStyle = "rgba(170,190,255,0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const fx = cx - span + (i / segs) * span * 2;
    const k = i / segs;
    const crown = Math.exp(-Math.pow((k - 0.5) * 3.0, 2)) * h * 0.10;
    const ripple = Math.sin(k * 22 + 1.3) * 4 + Math.sin(k * 7) * 7;
    const ey = gy - crown + ripple + 18;
    if (i === 0) ctx.moveTo(fx, ey);
    else ctx.lineTo(fx, ey);
  }
  ctx.stroke();

  // craters
  const cr = rng(202);
  for (let i = 0; i < 12; i++) {
    const ccx = cx - span + cr() * span * 2;
    const ccy = gy + 20 + cr() * h * 0.4;
    const crs = 6 + cr() * 22;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(ccx, ccy, crs, crs * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(120,130,170,0.10)";
    ctx.beginPath();
    ctx.ellipse(ccx, ccy - crs * 0.18, crs * 0.8, crs * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // glowing ore veins — pulsing cyan/gold seams the bud is drinking from
  const ov = rng(909);
  for (let i = 0; i < 10; i++) {
    const ox = cx - span * 0.7 + ov() * span * 1.4;
    const oy = gy + 14 + ov() * h * 0.3;
    const len = 10 + ov() * 26;
    const ang = (ov() - 0.5) * 1.2;
    const gold = ov() > 0.5;
    const pulse = 0.35 + 0.4 * Math.sin(t * 0.003 + i * 1.9);
    const col = gold ? `rgba(255,210,120,${pulse.toFixed(3)})` : `rgba(120,230,235,${pulse.toFixed(3)})`;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(ang) * len, oy + Math.sin(ang) * len * 0.5);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Era 2 — Skyreach
// ---------------------------------------------------------------------------

function drawCloudBank(
  ctx: CanvasRenderingContext2D,
  t: number,
  v: EraView,
  y: number,
  scale: number,
  speed: number,
  alpha: number,
  tint: string,
  seed: number,
): void {
  const r = rng(seed);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const baseX = r() * (v.w + 300) - 150;
    const cxp = ((baseX + t * 0.001 * speed) % (v.w + 400)) - 200;
    const puffY = y + Math.sin(t * 0.0003 + i) * 6;
    const rs = (40 + r() * 60) * scale;
    const g = ctx.createRadialGradient(cxp, puffY, rs * 0.2, cxp, puffY, rs);
    g.addColorStop(0, tint.replace("$a", (alpha).toFixed(3)));
    g.addColorStop(1, tint.replace("$a", "0"));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cxp, puffY, rs, rs * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkyEra(ctx: CanvasRenderingContext2D, t: number, v: EraView): void {
  const { w, h } = v;

  // dawn-to-dusk atmospheric gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1a2350");
  sky.addColorStop(0.45, "#3a5a8c");
  sky.addColorStop(0.72, "#7da6b8");
  sky.addColorStop(0.9, "#e8b98a");
  sky.addColorStop(1, "#f2cd9a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // high faint stars near the top of the sky
  ctx.save();
  ctx.globalAlpha = 0.5;
  drawStars(ctx, t, { ...v, h: h * 0.4 }, 50, 41);
  ctx.restore();

  // sun glow low on the horizon
  const sunx = w * 0.7;
  const suny = h * 0.82;
  const sun = ctx.createRadialGradient(sunx, suny, 0, sunx, suny, Math.min(w, h) * 0.5);
  sun.addColorStop(0, "rgba(255,238,200,0.55)");
  sun.addColorStop(0.3, "rgba(255,210,150,0.22)");
  sun.addColorStop(1, "rgba(255,200,140,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // layered parallax clouds
  drawCloudBank(ctx, t, v, h * 0.32, 1.1, 6, 0.10, "rgba(255,250,245,$a)", 5);
  drawCloudBank(ctx, t, v, h * 0.55, 1.5, 11, 0.16, "rgba(245,225,235,$a)", 9);

  // distant floating islands (small rock + a tuft of green)
  const r = rng(77);
  for (let i = 0; i < 4; i++) {
    const ix = ((r() * w + t * 0.0008 * (5 + i * 3)) % (w + 200)) - 100;
    const iy = h * (0.3 + r() * 0.35) + Math.sin(t * 0.0005 + i) * 5;
    const is = (14 + r() * 16);
    ctx.fillStyle = "rgba(60,55,75,0.5)";
    ctx.beginPath();
    ctx.moveTo(ix - is, iy);
    ctx.lineTo(ix + is, iy);
    ctx.lineTo(ix, iy + is * 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(120,200,140,0.45)";
    ctx.beginPath();
    ctx.ellipse(ix, iy, is, is * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // far birds drifting in a V (ambient)
  ctx.strokeStyle = "rgba(40,40,60,0.35)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 0.01 + i * 60) % (w + 120)) - 60;
    const by = h * 0.2 + i * 9 + Math.sin(t * 0.002 + i) * 3;
    const flap = Math.sin(t * 0.006 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + flap);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + 6, by + flap);
    ctx.stroke();
  }

  // the cloud deck the tree now stands on
  drawCloudBank(ctx, t, v, v.groundY + 12, 2.4, 4, 0.5, "rgba(255,245,250,$a)", 3);
}

// ---------------------------------------------------------------------------
// Era 3 — Yggdrasil (deep space + galaxies)
// ---------------------------------------------------------------------------

function drawGalaxy(
  ctx: CanvasRenderingContext2D,
  t: number,
  gx: number,
  gy: number,
  rad: number,
  hue: string,
  spin: number,
): void {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(t * spin);
  ctx.globalCompositeOperation = "screen";
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
  core.addColorStop(0, "rgba(255,250,235,0.9)");
  core.addColorStop(0.18, hue.replace("$a", "0.5"));
  core.addColorStop(1, hue.replace("$a", "0"));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad, rad * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  // spiral arms
  for (let arm = 0; arm < 2; arm++) {
    ctx.beginPath();
    for (let s = 0; s < 60; s++) {
      const f = s / 60;
      const ang = arm * Math.PI + f * 5.5;
      const rr = f * rad * 1.4;
      const ax = Math.cos(ang) * rr;
      const ay = Math.sin(ang) * rr * 0.7;
      if (s === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.strokeStyle = hue.replace("$a", "0.35");
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpaceEra(ctx: CanvasRenderingContext2D, t: number, v: EraView, nebula?: HTMLImageElement): void {
  const { w, h } = v;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#070617");
  bg.addColorStop(0.5, "#0d0a22");
  bg.addColorStop(1, "#120a1e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (nebula && nebula.naturalWidth) {
    const iw = nebula.naturalWidth;
    const ih = nebula.naturalHeight;
    const scale = Math.max(w / iw, h / ih) * 1.1;
    const dx = (w - iw * scale) / 2 + Math.sin(t * 0.00003) * w * 0.02;
    const dy = (h - ih * scale) / 2 + Math.cos(t * 0.000022) * h * 0.02;
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(nebula, dx, dy, iw * scale, ih * scale);
    ctx.restore();
  }

  drawStars(ctx, t, v, 220, 99);
  drawStars(ctx, t, v, 40, 53, true);

  // a few distant spiral galaxies (the tree's fruit, scattered as far worlds)
  drawGalaxy(ctx, t, w * 0.18, h * 0.24, Math.min(w, h) * 0.08, "rgba(150,200,255,$a)", 0.00004);
  drawGalaxy(ctx, t, w * 0.82, h * 0.3, Math.min(w, h) * 0.06, "rgba(255,180,220,$a)", -0.00006);
  drawGalaxy(ctx, t, w * 0.66, h * 0.7, Math.min(w, h) * 0.05, "rgba(200,255,220,$a)", 0.00005);

  // drifting cosmic dust motes
  const r = rng(303);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 30; i++) {
    const mx = (r() * w + t * 0.002 * (2 + r() * 6)) % w;
    const my = r() * h + Math.sin(t * 0.0005 + i) * 10;
    const a = 0.1 + 0.12 * Math.sin(t * 0.001 + i);
    ctx.fillStyle = `rgba(200,180,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1 + r() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Public: crossfaded backdrop driven by continuous era value
// ---------------------------------------------------------------------------

export function drawEraBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  eraU: number,
  v: EraView,
  nebula?: HTMLImageElement,
): void {
  const a1 = Math.max(0, Math.min(1, 2 - eraU)); // asteroid
  const a3 = Math.max(0, Math.min(1, eraU - 2)); // space
  const a2 = Math.max(0, 1 - a1 - a3); // sky

  // paint back-to-front: space, then sky, then asteroid
  if (a3 > 0.01) {
    ctx.save();
    ctx.globalAlpha = a3;
    drawSpaceEra(ctx, t, v, nebula);
    ctx.restore();
  }
  if (a2 > 0.01) {
    ctx.save();
    ctx.globalAlpha = a2;
    drawSkyEra(ctx, t, v);
    ctx.restore();
  }
  if (a1 > 0.01) {
    ctx.save();
    ctx.globalAlpha = a1;
    drawAsteroidEra(ctx, t, v);
    ctx.restore();
  }
}

/** How visible the glass terrarium dome should be in a given era (fades as the tree outgrows it). */
export function domeAlphaForEra(eraU: number): number {
  if (eraU <= 1) return 1;
  if (eraU >= 3) return 0;
  // full at era 1, gone by era 3
  return Math.max(0, Math.min(1, (3 - eraU) / 2));
}
