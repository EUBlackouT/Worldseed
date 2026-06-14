const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

/** Format a number with K/M/B suffixes, readable at any magnitude. */
export function fmt(n: number, dec = 1): string {
  if (!isFinite(n)) return "\u221E";
  if (n < 0) return "-" + fmt(-n, dec);
  if (n < 1000) {
    if (n === 0) return "0";
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    return Math.floor(n).toString();
  }
  let tier = Math.floor(Math.log10(n) / 3);
  if (tier >= SUFFIXES.length) {
    return n.toExponential(2).replace("+", "");
  }
  const scaled = n / Math.pow(10, tier * 3);
  const d = scaled >= 100 ? 0 : dec;
  return scaled.toFixed(d) + SUFFIXES[tier];
}

/** Format a per-second rate. */
export function fmtRate(n: number): string {
  if (n === 0) return "0";
  if (n < 0.1) return n.toFixed(2);
  if (n < 10) return n.toFixed(1);
  return fmt(n);
}

/** Format seconds as 1h 23m 45s. */
export function fmtTime(sec: number): string {
  sec = Math.floor(sec);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60) % 60;
  const h = Math.floor(sec / 3600) % 24;
  const d = Math.floor(sec / 86400);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (d === 0 && h === 0) parts.push(`${sec % 60}s`);
  return parts.join(" ");
}

/** Format a multiplier like x1.45 */
export function fmtMult(n: number): string {
  return "\u00D7" + (n >= 100 ? fmt(n) : n.toFixed(2));
}

export function fmtPct(n: number): string {
  return (n * 100).toFixed(0) + "%";
}
