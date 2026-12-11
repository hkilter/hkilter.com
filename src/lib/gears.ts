// The impossible machine: three gears meshed in a closed loop.
// An odd loop of meshed gears is locked; it cannot turn. Nine teeth make the
// static mesh exact on all three contacts, so the drawing is correct until it
// moves. Two contacts turn as gears should; the third cannot.

const N = 9; // teeth per gear
const R = 10; // pitch radius
const H = 3.4; // tooth height
const HOLE = 2.4;
const P = (2 * Math.PI) / N;

export type Gear = { cx: number; cy: number; d: string; dir: 1 | -1 };

function gearPath(phase: number): string {
  const r0 = R - H / 2;
  const r1 = R + H / 2;
  const pts: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const c = phase + k * P;
    const seq: [number, number][] = [
      [c - 0.5 * P, r0],
      [c - 0.27 * P, r0],
      [c - 0.15 * P, r1],
      [c + 0.15 * P, r1],
      [c + 0.27 * P, r0],
    ];
    for (const [a, r] of seq) pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const f = (n: number) => n.toFixed(3);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (const [x, y] of pts.slice(1)) d += `L${f(x)} ${f(y)}`;
  d += 'Z';
  // hole, drawn as a second subpath (evenodd)
  d += `M${f(HOLE)} 0A${HOLE} ${HOLE} 0 1 0 ${f(-HOLE)} 0A${HOLE} ${HOLE} 0 1 0 ${f(HOLE)} 0Z`;
  return d;
}

export function machine() {
  const side = 2 * R; // centres one pitch diameter apart: meshed
  const circ = side / Math.sqrt(3);
  const A = [0, -circ];
  const B = [side / 2, circ / 2];
  const C = [-side / 2, circ / 2];
  const ang = (from: number[], to: number[]) => Math.atan2(to[1] - from[1], to[0] - from[0]);

  const gears: Gear[] = [
    { cx: A[0], cy: A[1], d: gearPath(ang(A, B)), dir: 1 }, // tooth toward B
    { cx: B[0], cy: B[1], d: gearPath(ang(B, A) + P / 2), dir: -1 }, // gap toward A
    { cx: C[0], cy: C[1], d: gearPath(ang(C, B) + P / 2), dir: 1 }, // gap toward B; meets A against its turn
  ];

  const ext = R + H / 2 + 0.6;
  const minY = A[1] - ext;
  const maxY = B[1] + ext;
  const minX = C[0] - ext;
  const maxX = B[0] + ext;
  const w = maxX - minX;
  const h = maxY - minY;
  const s = Math.max(w, h);
  const viewBox = `${(minX - (s - w) / 2).toFixed(2)} ${(minY - (s - h) / 2).toFixed(2)} ${s.toFixed(2)} ${s.toFixed(2)}`;
  return { gears, viewBox };
}
