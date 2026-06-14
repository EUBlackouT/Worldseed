// Procedural audio — every sound is synthesized with WebAudio. No assets needed.
//
// Architecture: all sounds run through a master bus with a generated-impulse
// convolver reverb on a send. The ambient layer is a small generative
// composer — a slow chord progression played by crossfading pad voices, a sub
// bass root, an echoing pentatonic melody and a noise shimmer — whose key and
// brightness shift with the constellation being tended (Hearth / Veil / Crown).

export type Mood = "hearth" | "veil" | "crown";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfxGain: GainNode | null = null;
let ambGain: GainNode | null = null;
let reverb: ConvolverNode | null = null;
let reverbWet: GainNode | null = null;
let melodyDelay: DelayNode | null = null;
let ambientStarted = false;
let ambientTimers: number[] = [];
let mood: Mood = "hearth";
let ambOn = false;
let ambVol = 0.7;
let sfxVol = 0.8;

/** A short burst of exponentially decaying noise makes a lovely hall. */
function makeImpulse(c: AudioContext, seconds: number, decay: number): AudioBuffer {
  const rate = c.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = c.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

function ensureCtx(): AudioContext | null {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);

    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx, 2.2, 3.5);
    reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.35;
    reverb.connect(reverbWet).connect(master);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxVol;
    sfxGain.connect(master);
    sfxGain.connect(reverb);

    ambGain = ctx.createGain();
    ambGain.gain.value = 0;
    ambGain.connect(master);
    ambGain.connect(reverb);

    // feedback delay shared by the ambient melody — turns plucks into echoes
    melodyDelay = ctx.createDelay(1.5);
    melodyDelay.delayTime.value = 0.46;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const dampen = ctx.createBiquadFilter();
    dampen.type = "lowpass";
    dampen.frequency.value = 2400;
    melodyDelay.connect(dampen).connect(fb).connect(melodyDelay);
    melodyDelay.connect(ambGain);
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  delay = 0,
  slideTo?: number,
): void {
  const c = ensureCtx();
  if (!c || !sfxGain) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(sfxGain);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  enabled: true,

  /** 0–1 master volume for all effect sounds. */
  setVolume(v: number): void {
    sfxVol = v;
    if (ctx && sfxGain) sfxGain.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.1);
  },

  click(crit: boolean): void {
    if (!this.enabled) return;
    if (crit) {
      tone(880 + Math.random() * 120, 0.12, "triangle", 0.14);
      tone(1320, 0.16, "sine", 0.1, 0.02);
      tone(1760, 0.12, "sine", 0.06, 0.05);
    } else {
      tone(480 + Math.random() * 140, 0.07, "triangle", 0.09);
    }
  },

  buy(): void {
    if (!this.enabled) return;
    tone(659, 0.1, "sine", 0.12);
    tone(831, 0.14, "sine", 0.12, 0.07);
  },

  unlock(): void {
    if (!this.enabled) return;
    const notes = [392, 494, 587, 784, 988];
    notes.forEach((n, i) => tone(n, 0.35, "sine", 0.12, i * 0.09));
  },

  achievement(): void {
    if (!this.enabled) return;
    tone(784, 0.2, "sine", 0.12);
    tone(1175, 0.3, "sine", 0.1, 0.1);
  },

  event(): void {
    if (!this.enabled) return;
    [1200, 1600, 2000].forEach((n, i) => tone(n, 0.12, "sine", 0.07, i * 0.06));
  },

  /** Deep temple bell for casting a Ritual. */
  ritual(): void {
    if (!this.enabled) return;
    tone(196, 1.6, "sine", 0.16);
    tone(294, 1.2, "sine", 0.08, 0.02);
    tone(392, 0.9, "sine", 0.05, 0.04);
    tone(587, 0.5, "triangle", 0.03, 0.08);
  },

  /** Water-drop gliss for collecting a quirk pool. */
  collect(): void {
    if (!this.enabled) return;
    tone(440, 0.16, "sine", 0.12, 0, 880);
    tone(660, 0.2, "sine", 0.08, 0.08, 1320);
    tone(1760, 0.25, "sine", 0.04, 0.16);
  },

  starCatch(): void {
    if (!this.enabled) return;
    tone(523, 0.1, "triangle", 0.12);
    tone(784, 0.12, "triangle", 0.12, 0.06);
    tone(1047, 0.2, "sine", 0.12, 0.12);
    tone(1568, 0.3, "sine", 0.08, 0.18);
  },

  ascend(): void {
    if (!this.enabled) return;
    tone(110, 1.4, "sawtooth", 0.16, 0, 28);
    tone(55, 1.6, "sine", 0.22, 0.05, 30);
    [880, 1109, 1319, 1760].forEach((n, i) => tone(n, 0.6, "sine", 0.05, 0.3 + i * 0.12));
  },

  error(): void {
    if (!this.enabled) return;
    tone(180, 0.08, "square", 0.04);
  },
};

// ---------------------------------------------------------------------------
// The generative ambient composer
// ---------------------------------------------------------------------------

const A3 = 220;
const st = (semis: number): number => A3 * Math.pow(2, semis / 12);

interface MoodDef {
  /** Chord progression as semitone offsets from A3, cycled in order. */
  chords: number[][];
  /** Melody note pool (semitone offsets), played 1–2 octaves up. */
  pool: number[];
  /** Overall transposition in semitones. */
  transpose: number;
  padVol: number;
  melodyVol: number;
}

const MOODS: Record<Mood, MoodDef> = {
  // A-minor, earthy and warm: Am(add9) → Fmaj7 → Cmaj9 → Gsus2
  hearth: {
    chords: [[0, 3, 7, 14], [-4, 0, 3, 8], [3, 7, 10, 14], [-2, 2, 5, 10]],
    pool: [0, 3, 5, 7, 10, 12, 15],
    transpose: 0,
    padVol: 0.014,
    melodyVol: 0.028,
  },
  // The same shapes lifted a fourth, quieter and airier — silver-violet dusk.
  veil: {
    chords: [[0, 3, 7, 14], [-4, 0, 3, 8], [3, 7, 10, 14], [-2, 2, 5, 10]],
    pool: [0, 3, 5, 7, 10, 12, 15],
    transpose: 5,
    padVol: 0.011,
    melodyVol: 0.022,
  },
  // Major harmony, brighter and slightly louder — dawn-gold triumph.
  crown: {
    chords: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 11], [-5, 0, 2, 7]],
    pool: [0, 2, 4, 7, 9, 12, 14],
    transpose: 0,
    padVol: 0.015,
    melodyVol: 0.03,
  },
};

const CHORD_SEC = 19;
let chordIdx = 0;

/** Pad voices swell in over 4s, hold, and release over 5s — chords overlap. */
function playChord(def: MoodDef): void {
  const c = ensureCtx();
  if (!c || !ambGain) return;
  const t0 = c.currentTime;
  const chord = def.chords[chordIdx % def.chords.length];
  for (const semis of chord) {
    const f = st(semis + def.transpose);
    for (const [type, detune, volMul] of [["triangle", -3, 0.7], ["sine", 3, 1]] as const) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.value = f;
      osc.detune.value = detune;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(def.padVol * volMul, t0 + 4);
      g.gain.setValueAtTime(def.padVol * volMul, t0 + CHORD_SEC);
      g.gain.linearRampToValueAtTime(0, t0 + CHORD_SEC + 5);
      osc.connect(g).connect(ambGain);
      osc.start(t0);
      osc.stop(t0 + CHORD_SEC + 5.2);
    }
  }
  // sub bass on the root
  const bass = c.createOscillator();
  const bg = c.createGain();
  bass.type = "sine";
  bass.frequency.value = st(chord[0] + def.transpose) / 2;
  bg.gain.setValueAtTime(0, t0);
  bg.gain.linearRampToValueAtTime(0.02, t0 + 3);
  bg.gain.setValueAtTime(0.02, t0 + CHORD_SEC);
  bg.gain.linearRampToValueAtTime(0, t0 + CHORD_SEC + 4);
  bass.connect(bg).connect(ambGain);
  bass.start(t0);
  bass.stop(t0 + CHORD_SEC + 4.2);
}

function playMelodyNote(def: MoodDef): void {
  const c = ensureCtx();
  if (!c || !ambGain || !melodyDelay) return;
  const t0 = c.currentTime;
  const semis = def.pool[Math.floor(Math.random() * def.pool.length)] + def.transpose;
  const octave = Math.random() < 0.35 ? 24 : 12;
  const f = st(semis + octave);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "sine";
  osc.frequency.value = f;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(def.melodyVol, t0 + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
  g.connect(ambGain);
  g.connect(melodyDelay);
  osc.connect(g);
  osc.start(t0);
  osc.stop(t0 + 2.5);
}

/** A whisper of band-passed noise, slowly breathing — starlight hiss. */
function startShimmer(): void {
  const c = ensureCtx();
  if (!c || !ambGain) return;
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 3800;
  bp.Q.value = 1.4;
  const g = c.createGain();
  g.gain.value = 0.0035;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.045;
  lfoGain.gain.value = 0.002;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(bp).connect(g).connect(ambGain);
  src.start();
  lfo.start();
}

function startComposer(): void {
  startShimmer();
  playChord(MOODS[mood]);
  ambientTimers.push(
    window.setInterval(() => {
      if (!ambOn) return;
      chordIdx++;
      playChord(MOODS[mood]);
    }, CHORD_SEC * 1000),
    window.setInterval(() => {
      if (!ambOn) return;
      if (Math.random() < 0.5) playMelodyNote(MOODS[mood]);
    }, 1900),
  );
}

export const ambient = {
  setEnabled(on: boolean): void {
    ambOn = on;
    const c = ensureCtx();
    if (!c || !ambGain) return;
    if (on && !ambientStarted) {
      ambientStarted = true;
      startComposer();
    }
    ambGain.gain.linearRampToValueAtTime(on ? ambVol : 0, c.currentTime + 0.5);
  },

  /** 0–1 volume for the ambient composer. */
  setVolume(v: number): void {
    ambVol = v;
    if (ctx && ambGain && ambOn) ambGain.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.1);
  },

  /** Shift the harmony to match the constellation being tended. The change
   * lands at the next chord, so it always arrives musically. */
  setMood(m: Mood): void {
    mood = m;
  },

  stopTimer(): void {
    for (const t of ambientTimers) clearInterval(t);
    ambientTimers = [];
  },
};

/** Must be called from a user gesture to satisfy autoplay policy. */
export function initAudio(ambientOn: boolean, volumes?: { sfx: number; amb: number }): void {
  if (volumes) {
    sfxVol = volumes.sfx;
    ambVol = volumes.amb;
  }
  ensureCtx();
  if (ambientOn) ambient.setEnabled(true);
}
