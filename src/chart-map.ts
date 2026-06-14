/**
 * SVG Star Chart — a constellation map instead of a flat list.
 */

import type { GameState, StarChartNodeDef } from "./types";
import { STAR_CHART, chartAvailable, chartCost, chartLevel } from "./engine";
import { fmt } from "./format";

/** Positions in a 600×380 viewBox. */
export const CHART_POS: Record<string, { x: number; y: number }> = {
  dawn_soil: { x: 92, y: 52 },
  dawn_lagoon: { x: 92, y: 118 },
  dawn_cradle: { x: 92, y: 184 },
  dawn_forge: { x: 92, y: 250 },
  dawn_augur: { x: 28, y: 292 },
  drift_watch: { x: 300, y: 52 },
  drift_dream: { x: 300, y: 118 },
  drift_tireless: { x: 300, y: 184 },
  drift_gravity: { x: 300, y: 250 },
  hand_touch: { x: 508, y: 52 },
  hand_call: { x: 508, y: 118 },
  hand_comet: { x: 508, y: 184 },
  hand_storm: { x: 508, y: 250 },
  deep_sky: { x: 300, y: 338 },
};

const BRANCH_COLORS: Record<string, string> = {
  dawn: "#8fe6b0",
  drift: "#aee0ff",
  hand: "#e8c574",
  deep: "#f8f4ff",
};

const BRANCH_LABELS: Record<string, { x: number; y: number; label: string }> = {
  dawn: { x: 92, y: 22, label: "Root of Dawn" },
  drift: { x: 300, y: 22, label: "Drift of Stars" },
  hand: { x: 508, y: 22, label: "Hand of Light" },
};

function chartEdges(): { from: string; to: string }[] {
  const edges: { from: string; to: string }[] = [];
  for (const n of STAR_CHART) {
    if (n.requires) edges.push({ from: n.requires, to: n.id });
    if (n.requiresAll) {
      for (const req of n.requiresAll) edges.push({ from: req, to: n.id });
    }
  }
  return edges;
}

export interface ChartMapHandle {
  svg: SVGSVGElement;
  stars: Map<string, SVGGElement>;
  select: (id: string) => void;
  getSelected: () => string;
}

/** Build the constellation SVG; returns star groups keyed by node id. */
export function buildChartMap(
  wrap: HTMLElement,
  onSelect: (id: string) => void,
): ChartMapHandle {
  wrap.innerHTML = "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "chart-svg");
  svg.setAttribute("viewBox", "0 0 600 380");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "The Star Chart constellation");

  // faint nebula wash
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <radialGradient id="chart-nebula" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="rgba(120,90,200,0.18)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
    <filter id="star-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="3" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`;
  svg.appendChild(defs);

  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bg.setAttribute("width", "600");
  bg.setAttribute("height", "380");
  bg.setAttribute("fill", "url(#chart-nebula)");
  bg.setAttribute("rx", "12");
  svg.appendChild(bg);

  // branch labels
  for (const [branch, info] of Object.entries(BRANCH_LABELS)) {
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", String(info.x));
    t.setAttribute("y", String(info.y));
    t.setAttribute("class", `chart-label chart-label-${branch}`);
    t.setAttribute("text-anchor", "middle");
    t.textContent = info.label;
    svg.appendChild(t);
  }

  const edgesG = document.createElementNS("http://www.w3.org/2000/svg", "g");
  edgesG.setAttribute("class", "chart-edges");
  for (const { from, to } of chartEdges()) {
    const a = CHART_POS[from];
    const b = CHART_POS[to];
    if (!a || !b) continue;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(a.x));
    line.setAttribute("y1", String(a.y));
    line.setAttribute("x2", String(b.x));
    line.setAttribute("y2", String(b.y));
    line.setAttribute("class", "chart-edge");
    line.dataset.from = from;
    line.dataset.to = to;
    edgesG.appendChild(line);
  }
  svg.appendChild(edgesG);

  const starsG = document.createElementNS("http://www.w3.org/2000/svg", "g");
  starsG.setAttribute("class", "chart-stars");
  const stars = new Map<string, SVGGElement>();

  for (const n of STAR_CHART) {
    const pos = CHART_POS[n.id];
    if (!pos) continue;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "chart-star");
    g.setAttribute("data-id", n.id);
    g.setAttribute("transform", `translate(${pos.x}, ${pos.y})`);
    g.style.cursor = "pointer";

    const halo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    halo.setAttribute("r", "16");
    halo.setAttribute("class", "chart-star-halo");
    halo.setAttribute("fill", BRANCH_COLORS[n.branch] ?? "#fff");

    const core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    core.setAttribute("r", "7");
    core.setAttribute("class", "chart-star-core");
    core.setAttribute("fill", BRANCH_COLORS[n.branch] ?? "#fff");

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("y", "24");
    label.setAttribute("class", "chart-star-name");
    label.setAttribute("text-anchor", "middle");
    label.textContent = n.name.split(" ").slice(-1)[0] ?? n.name;

    g.appendChild(halo);
    g.appendChild(core);
    g.appendChild(label);
    g.addEventListener("click", () => onSelect(n.id));
    starsG.appendChild(g);
    stars.set(n.id, g);
  }
  svg.appendChild(starsG);
  wrap.appendChild(svg);

  let selected = STAR_CHART[0]?.id ?? "dawn_soil";

  return {
    svg,
    stars,
    select(id: string) {
      selected = id;
      stars.forEach((g, nid) => g.classList.toggle("selected", nid === id));
    },
    getSelected: () => selected,
  };
}

/** Sync star glow / lock state from game state. */
export function updateChartMap(
  handle: ChartMapHandle,
  s: GameState,
  selectedId: string,
): void {
  for (const n of STAR_CHART) {
    const g = handle.stars.get(n.id);
    if (!g) continue;
    const level = chartLevel(s, n.id);
    const owned = level > 0 && !n.repeatCostMult;
    const avail = chartAvailable(s, n);
    g.classList.toggle("owned", owned);
    g.classList.toggle("available", !owned && avail);
    g.classList.toggle("locked", !owned && !avail);
    g.classList.toggle("selected", n.id === selectedId);
    if (n.repeatCostMult && level > 0) {
      const label = g.querySelector("text");
      if (label) label.textContent = `×${level}`;
    }
  }

  handle.svg.querySelectorAll<SVGLineElement>(".chart-edge").forEach((line) => {
    const toId = line.dataset.to ?? "";
    const fromId = line.dataset.from ?? "";
    const toNode = STAR_CHART.find((x) => x.id === toId);
    if (!toNode) return;
    const lit = chartLevel(s, fromId) > 0 && (chartLevel(s, toId) > 0 || chartAvailable(s, toNode));
    line.classList.toggle("lit", lit);
  });
}

export function chartDetailHtml(s: GameState, n: StarChartNodeDef): string {
  const level = chartLevel(s, n.id);
  const owned = level > 0 && !n.repeatCostMult;
  const avail = chartAvailable(s, n);
  const cost = chartCost(s, n);
  let status = "";
  if (owned) status = `<span class="chart-detail-status owned">\u2726 Charted</span>`;
  else if (avail) status = `<span class="chart-detail-status avail">Available \u2014 ${fmt(cost)} Stardust</span>`;
  else status = `<span class="chart-detail-status locked">Awaiting Path</span>`;
  const depth =
    n.repeatCostMult && level > 0
      ? `<div class="chart-detail-depth">Depth ${level} \u00B7 \u00D7${Math.pow(1.05, level).toFixed(2)} ALL production</div>`
      : "";
  return `
    <div class="chart-detail-name">${n.name} ${status}</div>
    <div class="chart-detail-desc">${n.desc}</div>
    ${depth}`;
}
