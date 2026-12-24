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

const NIGHT: Record<string, string> = { "#17112B": "#F5F5F7", "#6323E6": "#A98BFF", "#DC2626": "#FF7B72", "#15803D": "#5BDD85", "#2563EB": "#74A9FF" };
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
/** الممحاة بتشيل الخط كله اللي لمسته */
export function hits(s: Stroke, x: number, y: number, r = 20) {
  if (s.k === "stamp") return Math.abs(s.p[0] - x) < s.p[2] / 2 && Math.abs(s.p[1] - y) < s.p[2] / 2;
  const R = r + s.w / 2;
  for (let i = 0; i < s.p.length; i += 2) {
    const ax = s.p[i], ay = s.p[i + 1], bx = s.p[i + 2] ?? ax, by = s.p[i + 3] ?? ay, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < R) return true;
  }
  return false;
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
