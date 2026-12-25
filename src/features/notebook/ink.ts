/** رسم الحبر على الكانفاس، وأختام الكيميا */
import type { NotePage, Stroke } from "./store";

const ring = (r: number, a0 = -90) => Array.from({ length: 7 }, (_, i) => { const a = ((a0 + i * 60) * Math.PI) / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
const circle = (x: number, y: number, r: number) => Array.from({ length: 25 }, (_, i) => [x + r * Math.cos((i / 12) * Math.PI), y + r * Math.sin((i / 12) * Math.PI)]);
const oval = (deg: number) => Array.from({ length: 33 }, (_, i) => { const t = (i / 16) * Math.PI, x = 46 * Math.cos(t), y = 16 * Math.sin(t), a = (deg * Math.PI) / 180; return [50 + x * Math.cos(a) - y * Math.sin(a), 50 + x * Math.sin(a) + y * Math.cos(a)]; });
/** كل ختم خطوط جوه مربع 100 × 100 */
export const STAMPS: Record<string, { t: string; l: number[][][] }> = {
  benzene: { t: "بنزين", l: [ring(46), [[50, 17], [79, 33.5]], [[79, 66.5], [50, 83]], [[21, 66.5], [21, 33.5]]] },
  hexagon: { t: "حلقة", l: [ring(46)] },
  flask: { t: "دورق", l: [[[38, 6], [62, 6]], [[42, 6], [42, 36], [12, 86], [16, 94], [84, 94], [88, 86], [58, 36], [58, 6]], [[27, 62], [73, 62]]] },
  beaker: { t: "كاس", l: [[[14, 8], [20, 14], [20, 86], [28, 94], [72, 94], [80, 86], [80, 14], [86, 8]], [[20, 46], [80, 46]]] },
  tube: { t: "أنبوبة", l: [[[34, 6], [66, 6]], [[39, 6], [39, 82], [43, 91], [50, 94], [57, 91], [61, 82], [61, 6]], [[39, 50], [61, 50]]] },
  atom: { t: "ذرة", l: [oval(0), oval(60), oval(120), circle(50, 50, 5)] },
  arrow: { t: "سهم", l: [[[4, 50], [96, 50]], [[78, 34], [96, 50], [78, 66]]] },
  equil: { t: "اتزان", l: [[[4, 40], [96, 40], [78, 25]], [[96, 60], [4, 60], [22, 75]]] },
};

const NIGHT: Record<string, string> = { "#17112B": "#F5F5F7", "#6323E6": "#A98BFF", "#DC2626": "#FF7B72", "#15803D": "#5BDD85", "#2563EB": "#74A9FF", "#EA580C": "#FF9A5C" };
export const inkColor = (c: string, dark: boolean) => (dark && NIGHT[c]) || c;
export function drawStroke(c: CanvasRenderingContext2D, s: Stroke, k: number, dark = false) {
  const p = s.p;
  c.lineCap = c.lineJoin = "round"; c.strokeStyle = c.fillStyle = inkColor(s.c, dark); c.lineWidth = s.w * k;
  c.globalAlpha = s.k === "mark" ? 0.38 : 1;
  c.beginPath();
  if (s.k === "stamp") {
    const [x, y] = p, z = p[2] / 100;
    STAMPS[s.s || ""]?.l.forEach((l) => l.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"]((x + (a - 50) * z) * k, (y + (b - 50) * z) * k)));
  } else if (p.length < 4) { c.arc(p[0] * k, p[1] * k, (s.w * k) / 2, 0, 7); c.fill(); c.globalAlpha = 1; return; }
  else {
    c.moveTo(p[0] * k, p[1] * k);
    for (let i = 2; i < p.length - 2; i += 2) c.quadraticCurveTo(p[i] * k, p[i + 1] * k, ((p[i] + p[i + 2]) / 2) * k, ((p[i + 1] + p[i + 3]) / 2) * k);
    c.lineTo(p[p.length - 2] * k, p[p.length - 1] * k);
  }
  c.stroke(); c.globalAlpha = 1;
}
/** الخط زي ما بيترسم بالظبط، بس نقط قريبة من بعض عشان نعرف نقطعه من أي حتة */
function flat(s: Stroke): number[] {
  const p = s.p, o = [p[0], p[1]], to = (x: number, y: number) => { const l = o.length, ax = o[l - 2], ay = o[l - 1], n = Math.ceil(Math.hypot(x - ax, y - ay) / 5); for (let i = 1; i <= n; i++) o.push(ax + ((x - ax) * i) / n, ay + ((y - ay) * i) / n); };
  let sx = p[0], sy = p[1];
  for (let i = 2; i < p.length - 2; i += 2) { const cx = p[i], cy = p[i + 1], ex = (cx + p[i + 2]) / 2, ey = (cy + p[i + 3]) / 2; for (let q = 1; q <= 4; q++) { const t = q / 4, u = 1 - t; to(u * u * sx + 2 * u * t * cx + t * t * ex, u * u * sy + 2 * u * t * cy + t * t * ey); } sx = ex; sy = ey; }
  if (p.length >= 4) to(p[p.length - 2], p[p.length - 1]);
  return o;
}
const far = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
/** الختم لما يتقطع بيبقى خطوط عادية */
const parts = (s: Stroke): Stroke[] => (s.k !== "stamp" ? [s] : (STAMPS[s.s || ""]?.l || []).map((l) => ({ k: "pen", c: s.c, w: s.w, p: l.flatMap(([a, b], i) => { const q = [s.p[0] + ((a - 50) * s.p[2]) / 100, s.p[1] + ((b - 50) * s.p[2]) / 100]; return i && i < l.length - 1 ? [...q, ...q] : q; }) })));
/** الممحاة من نقطة لنقطة. null = مالمستش الخط، وغير كده اللي فاضل منه */
export function cut(s: Stroke, ax: number, ay: number, bx: number, by: number, r: number, whole: boolean): Stroke[] | null {
  let hit = false; const out: Stroke[] = [];
  for (const q of parts(s)) {
    const R = r + q.w * (q.k === "mark" ? 0.3 : 0.5), P = q.p, pad = R + 40;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); }
    if (Math.max(ax, bx) < x0 - pad || Math.min(ax, bx) > x1 + pad || Math.max(ay, by) < y0 - pad || Math.min(ay, by) > y1 + pad) { out.push(q); continue; }
    const f = flat(q), runs: number[][] = [[]]; let own = false;
    for (let i = 0; i < f.length; i += 2) { if (far(f[i], f[i + 1], ax, ay, bx, by) < R) { own = hit = true; if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(f[i], f[i + 1]); }
    if (!own) { out.push(q); continue; }
    if (whole) return [];
    for (const u of runs) {
      if (u.length < 4) continue;
      const p = [u[0], u[1]]; for (let i = 2; i < u.length - 2; i += 2) {
        // الركن الحاد يفضل حاد (النقطة مرتين)
        const a = u[i] - u[i - 2], b = u[i + 1] - u[i - 1], c = u[i + 2] - u[i], d = u[i + 3] - u[i + 1];
        if (a * c + b * d < 0.5 * Math.hypot(a, b) * Math.hypot(c, d)) p.push(u[i], u[i + 1], u[i], u[i + 1]);
        else if (Math.hypot(u[i] - p[p.length - 2], u[i + 1] - p[p.length - 1]) >= 9) p.push(u[i], u[i + 1]);
      }
      p.push(u[u.length - 2], u[u.length - 1]); out.push({ ...q, p: p.map(Math.round) });
    }
  }
  return hit ? out : null;
}

/* ───────── التحديد: لف حوالين الرسمة وحرّكها ───────── */
export type Box = [number, number, number, number];
export function bounds(l: Stroke[]): Box {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  const put = (x: number, y: number, r: number) => { a = Math.min(a, x - r); b = Math.min(b, y - r); c = Math.max(c, x + r); d = Math.max(d, y + r); };
  l.forEach((s) => { if (s.k === "stamp") put(s.p[0], s.p[1], s.p[2] / 2); else for (let i = 0; i < s.p.length; i += 2) put(s.p[i], s.p[i + 1], s.w / 2); });
  return [a, b, c, d];
}
const inside = (x: number, y: number, g: number[]) => { let o = false; for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if (g[i + 1] > y !== g[j + 1] > y && x < ((g[j] - g[i]) * (y - g[i + 1])) / (g[j + 1] - g[i + 1]) + g[i]) o = !o; return o; };
/** لفّة حوالين كذا خط، أو دوسة على خط واحد */
export function picked(ink: Stroke[], g: number[]): number[] {
  const [a, b, c, d] = bounds([{ k: "pen", c: "", w: 0, p: g }]);
  if (Math.max(c - a, d - b) < 24) { for (let i = ink.length - 1; i >= 0; i--) if (cut(ink[i], g[0], g[1], g[0], g[1], 24, true) || (ink[i].k === "stamp" && Math.hypot(ink[i].p[0] - g[0], ink[i].p[1] - g[1]) < ink[i].p[2] / 2)) return [i]; return []; }
  return ink.flatMap((s, i) => { if (s.k === "stamp") return inside(s.p[0], s.p[1], g) ? [i] : []; let n = 0; for (let q = 0; q < s.p.length; q += 2) if (inside(s.p[q], s.p[q + 1], g)) n++; return n * 2 > s.p.length / 2 ? [i] : []; });
}
export const shift = (s: Stroke, dx: number, dy: number): Stroke => ({ ...s, p: s.k === "stamp" ? [s.p[0] + dx, s.p[1] + dy, s.p[2]] : s.p.map((v, i) => v + (i % 2 ? dy : dx)) });
export const zoom = (s: Stroke, x: number, y: number, f: number): Stroke => ({ ...s, w: s.k === "stamp" ? s.w : Math.max(2, Math.round(s.w * f * 10) / 10), p: s.k === "stamp" ? [Math.round(x + (s.p[0] - x) * f), Math.round(y + (s.p[1] - y) * f), Math.round(s.p[2] * f)] : s.p.map((v, i) => Math.round(i % 2 ? y + (v - y) * f : x + (v - x) * f)) });

/* ───────── أشكال مظبوطة: بتترسم بالسحب، وبتتحفظ خط عادي ───────── */
export const SHAPES: Record<string, { t: string; l: number[][][] }> = {
  "~line": { t: "خط مستقيم", l: [[[12, 88], [88, 12]]] },
  "~arrow": { t: "سهم بالسحب", l: [[[12, 88], [88, 12]], [[52, 12], [88, 12], [88, 48]]] },
  "~box": { t: "مستطيل", l: [[[10, 22], [90, 22], [90, 78], [10, 78], [10, 22]]] },
  "~oval": { t: "دايرة", l: [circle(50, 50, 40)] },
};
/** الركن بيتكتب مرتين عشان مايتلفّش */
export function shape(kind: string, x: number, y: number, a: number, b: number): number[] {
  if (kind === "~box") return [x, y, a, y, a, y, a, b, a, b, x, b, x, b, x, y];
  if (kind === "~oval") { let rx = Math.abs(a - x) / 2, ry = Math.abs(b - y) / 2; const cx = (a + x) / 2, cy = (b + y) / 2; if (Math.abs(rx - ry) < Math.max(rx, ry) * 0.14) rx = ry = (rx + ry) / 2; return Array.from({ length: 41 }, (_, i) => [Math.round(cx + rx * Math.cos((i / 20) * Math.PI)), Math.round(cy + ry * Math.sin((i / 20) * Math.PI))]).flat(); }
  // قريب من الأفقي أو الراسي؟ بيتعدل لوحده
  const w = Math.abs(a - x), h = Math.abs(b - y); if (h < w * 0.07) b = y; else if (w < h * 0.07) a = x;
  if (kind === "~line") return [x, y, a, b];
  const g = Math.atan2(b - y, a - x), n = Math.min(46, Math.hypot(a - x, b - y) * 0.4), e = (d: number) => [Math.round(a - n * Math.cos(g + d)), Math.round(b - n * Math.sin(g + d))], l = e(0.55), r = e(-0.55);
  return [x, y, a, b, a, b, ...l, ...l, a, b, a, b, ...r];
}
/** الصفحة كصورة PNG */
export async function pageImage(p: NotePage, h: number, font: string): Promise<Blob | null> {
  const k = 1.4, cv = document.createElement("canvas"); cv.width = 1000 * k; cv.height = h * k;
  const c = cv.getContext("2d")!; c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = "#E4E4E8"; c.lineWidth = 2;
  if (p.paper !== "plain") for (let y = 64; y < h; y += 64) { c.beginPath(); c.moveTo(0, y * k); c.lineTo(cv.width, y * k); c.stroke(); }
  if (p.paper === "grid") for (let x = 64; x < 1000; x += 64) { c.beginPath(); c.moveTo(x * k, 0); c.lineTo(x * k, cv.height); c.stroke(); }
  await document.fonts.ready;
  c.fillStyle = "#17112B"; c.font = `700 ${46 * k}px ${font}`; c.direction = "rtl"; c.textAlign = "right"; c.textBaseline = "alphabetic";
  let y = 64;
  for (const line of p.text.split("\n")) {
    let cur = "";
    for (const w of line.split(" ")) { const n = cur ? `${cur} ${w}` : w; if (cur && c.measureText(n).width > 880 * k) { c.fillText(cur, 940 * k, (y - 14) * k); y += 64; cur = w; } else cur = n; }
    c.fillText(cur, 940 * k, (y - 14) * k); y += 64;
  }
  p.ink.forEach((s) => drawStroke(c, s, k));
  return new Promise((r) => cv.toBlob(r, "image/png"));
}
