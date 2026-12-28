// Geometry for the /trunk page: one continuous growth line, a loop per year,
// shaped like tree rings rather than a perfect spiral. Everything here is deterministic (seeded
// noise, no Math.random) and runs on the server, so the client only renders
// finished path strings and hydration always matches.

export type TrunkInput = {
  born: string; // YYYY-MM-DD; the pith, and the top of every ring
  now: number; // ms
  events: { label: string; date: string; href?: string }[];
  spans: { label: string; start: string; end: string }[];
};

export type TrunkStyle = {
  seed: number;
  harmonics: [k: number, amp: number][];
  ecc: number; // how far the center drifts to one side as it grows
  drift: number; // how much each loop's shape differs from the last
  jitter: number; // fine wobble along the line, in px
};

// Mostly round with a soft ripple: halfway between near-circular and a
// scalloped stump, so it reads as grown rather than drawn with a compass.
export const TRUNK_STYLE: TrunkStyle = {
  seed: 0x51de,
  harmonics: [
    [2, 0.018],
    [3, 0.013],
    [4, 0.008],
    [5, 0.006],
    [7, 0.011],
    [8, 0.009],
    [9, 0.007],
    [13, 0.002],
  ],
  ecc: 0.055,
  drift: 0.35,
  jitter: 0.5,
};

export type TrunkKnot = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  label: string;
  sub: string;
  href?: string;
};

export type TrunkGeometry = {
  size: number;
  viewBox: string;
  center: [number, number];
  growth: string;
  spans: { d: string; label: string; sub: string }[];
  knots: TrunkKnot[];
  years: { x: number; y: number; label: string }[];
  now: [number, number];
};

const SIZE = 640;
const C = SIZE / 2;
const YEAR_MS = 365.2425 * 86_400_000;
const TAU = Math.PI * 2;

const r2 = (n: number) => Math.round(n * 100) / 100;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parse(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fmt(date: string) {
  return new Date(parse(date)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Square viewBox around the drawn bounds, with room for dots and labels.
function fit([x0, y0, x1, y1]: number[]) {
  const pad = 14;
  const side = Math.max(x1 - x0, y1 - y0) + pad * 2;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return [cx - side / 2, cy - side / 2, side, side].map(r2).join(" ");
}

export function buildTrunk(
  input: TrunkInput,
  style: TrunkStyle = TRUNK_STYLE,
): TrunkGeometry {
  const rand = mulberry32(style.seed);
  const origin = parse(input.born);
  const T = (input.now - origin) / YEAR_MS;
  const loops = Math.ceil(T);
  const tOf = (date: string) => (parse(date) - origin) / YEAR_MS;

  // Ring width per year: busier race years grow a wider ring.
  const counts = Array.from({ length: loops + 1 }, () => 0);
  for (const e of input.events) {
    const t = tOf(e.date);
    if (t >= 0 && t <= T) counts[Math.floor(t)]++;
  }
  const weights = counts.map((n) => 1 + 0.14 * n + 0.25 * (rand() - 0.5));
  const PITH = 10;
  const OUTER = 270;
  const span = weights.slice(0, loops).reduce((a, b) => a + b, 0);
  const gaps = weights.map((w) => ((OUTER - PITH) * w) / span);
  const cum = [0];
  for (let i = 0; i < gaps.length; i++) cum.push(cum[i] + gaps[i]);
  const base = (t: number) => {
    const y = Math.min(Math.max(Math.floor(t), 0), gaps.length - 1);
    return PITH + cum[y] + gaps[y] * (t - y);
  };

  // Shape of the rings: harmonics make them lumpy, eccentricity pushes the
  // center off to one side, and drift lets each loop differ a little from the
  // one inside it. Everything depends mostly on angle, so rings stay parallel.
  const harmonics = style.harmonics.map(([k, amp]) => ({
    k,
    amp,
    phase: rand() * TAU,
    drift: (rand() - 0.5) * style.drift,
  }));
  const eccAngle = rand() * TAU;
  const shape = (theta: number, t: number) => {
    const grow = Math.min(1, t / Math.max(T, 1));
    let f = 1 + style.ecc * grow * Math.cos(theta - eccAngle);
    for (const h of harmonics) {
      f += h.amp * (0.35 + 0.65 * grow) * Math.sin(h.k * theta + h.phase + h.drift * t);
    }
    return f;
  };
  // Fine jitter along the line itself, so it never looks drawn by a compass.
  // Scaled by radius so the tight inner rings stay smooth.
  const jitter = (t: number) =>
    style.jitter *
    Math.min(1, base(t) / 140) *
    (0.5 * Math.sin(t * TAU * 37 + 1.3) + 0.3 * Math.sin(t * TAU * 83 + 4.1));

  // Counterclockwise from 12 o'clock (SVG's y axis points down, so negate).
  const thetaOf = (t: number) => -TAU * t - Math.PI / 2;
  // Bounds of everything drawn, so each shape gets a viewBox that fits it.
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const at = (t: number, r: number): [number, number] => {
    const th = thetaOf(t);
    const rr = r * shape(th, t);
    const p: [number, number] = [r2(C + rr * Math.cos(th)), r2(C + rr * Math.sin(th))];
    box[0] = Math.min(box[0], p[0]);
    box[1] = Math.min(box[1], p[1]);
    box[2] = Math.max(box[2], p[0]);
    box[3] = Math.max(box[3], p[1]);
    return p;
  };
  const line = (pts: [number, number][]) =>
    pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

  const sample = (from: number, to: number, radius: (t: number) => number) => {
    const steps = Math.max(2, Math.ceil((to - from) * 420));
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      pts.push(at(t, radius(t)));
    }
    return line(pts);
  };

  const growth = sample(0, T, (t) => base(t) + jitter(t));
  const spans = input.spans.map((s) => ({
    label: s.label,
    sub: `${fmt(s.start)} – ${fmt(s.end)}`,
    d: sample(Math.max(0, tOf(s.start)), Math.min(T, tOf(s.end)), (t) => base(t) + jitter(t)),
  }));

  const knots: TrunkKnot[] = input.events
    .filter((e) => tOf(e.date) >= 0 && tOf(e.date) <= T)
    .map((e) => {
      const t = tOf(e.date);
      const [x, y] = at(t, base(t) + jitter(t));
      const th = thetaOf(t);
      return {
        x,
        y,
        rx: 3.5,
        ry: 3.5,
        rot: r2((th * 180) / Math.PI + 90),
        label: e.label,
        sub: fmt(e.date),
        href: e.href,
      };
    });

  // Label every fifth birthday ring with the age, just right of 12 o'clock.
  const years = Array.from({ length: loops }, (_, i) => i)
    .filter((i) => i > 0 && i % 5 === 0)
    .map((i) => {
      const t = i - 0.012;
      const [x, y] = at(t, base(t));
      return { x, y, label: String(i) };
    });

  return {
    size: SIZE,
    viewBox: fit(box),
    center: [C, C],
    growth,
    spans,
    knots,
    years,
    now: at(T, base(T) + jitter(T)),
  };
}
