/**
 * محرك المختبر: ميه من جسيمات بتتحرك وتتدلق بجد (double density relaxation)، وكاس بيميل،
 * وموقد، وفلزات بتطفو أو تغطس وتتفاعل. كله على canvas واحد من غير أي مكتبة.
 */
import { reactionOf, type Metal, type Mode, type Reaction } from "./reactions";

export type Indicator = "none" | "phph" | "litmus";
export type Status = { temp: number; volume: number; boiling: boolean; mode: Mode; ph: "acid" | "neutral" | "base"; gas: boolean };
type Hooks = { onStatus: (s: Status) => void; onReact: (m: Metal, mode: Mode, r: Reaction | undefined) => void; onPop: () => void };
type Piece = { m: Metal; x: number; y: number; vx: number; vy: number; life: number; r?: Reaction; mode?: Mode; held: boolean; told: boolean; dir: number; wet: number };
type Dot = { x: number; y: number; vx: number; vy: number; r: number; t: number; max: number; kind: "bubble" | "steam" | "spark" | "smoke" | "ring"; c?: string };

const MAX = 430;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

export class LabEngine {
  private ctx: CanvasRenderingContext2D;
  private soft = document.createElement("canvas");
  private sctx: CanvasRenderingContext2D;
  private blob = document.createElement("canvas");
  private W = 0; private H = 0; private dpr = 1;
  // الجسيمات
  private n = 0;
  private x = new Float32Array(MAX); private y = new Float32Array(MAX);
  private px = new Float32Array(MAX); private py = new Float32Array(MAX);
  private vx = new Float32Array(MAX); private vy = new Float32Array(MAX);
  private out = new Uint8Array(MAX);
  private h = 17; private acc = 0; private last = 0; private raf = 0;
  // الكاس
  private bw = 180; private bh = 200; private bx = 0; private by = 0;
  private ang = 0; private want = 0; private tableY = 0;
  private pieces: Piece[] = []; private dots: Dot[] = [];
  private acid = 0; private base = 0; private milky = 0; private tint: number[] | null = null; private tintT = 0;
  private temp = 25; private evap = 0; private flash = 0; private shake = 0; private tick = 0;
  private color = hex("#4FB3F6");
  private pour: { left: number; acid: boolean } = { left: 0, acid: false };
  private bg = document.createElement("canvas"); private bottle = 0; private bottleAcid = false; private flow = 0; private calm = 0; private level = 0;
  private hand: Piece | null = null; private hx = 0; private hy = 0; private aiming = 0; private aimT = 0; private gas = 0; private match = -1; private glow = 0; private glowC = "#EACD2C"; private _dark = false;
  power = 0; indicator: Indicator = "none";
  get dark() { return this._dark; }
  set dark(v: boolean) { this._dark = v; this.scene(); }

  constructor(private cv: HTMLCanvasElement, private hooks: Hooks) {
    this.ctx = cv.getContext("2d")!;
    this.sctx = this.soft.getContext("2d", { willReadFrequently: true })!;
    this.resize();
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    const W = Math.max(280, r.width), H = Math.max(260, r.height);
    const ox = this.bx, oy = this.by, old = this.bw;
    this.W = W; this.H = H; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = W * this.dpr; this.cv.height = H * this.dpr;
    this.bw = Math.round(clamp(Math.min(W * 0.46, H * 0.42, (H - 246) / 1.12), 100, 310)); this.bh = Math.round(this.bw * 1.12);
    this.h = this.bw / 10.4;
    this.tableY = H - 62;
    this.bx = W / 2; this.by = this.tableY - 104 - this.bh / 2;
    // نفس الميه في المقاس الجديد
    const k = this.bw / old;
    for (let i = 0; i < this.n; i++) { this.x[i] = this.bx + (this.x[i] - ox) * k; this.y[i] = this.by + (this.y[i] - oy) * k; this.vx[i] = this.vy[i] = 0; }
    this.scene();
    this.soft.width = Math.ceil(W / 2); this.soft.height = Math.ceil(H / 2);
    const R = Math.ceil(this.h * 0.95);
    this.blob.width = this.blob.height = R;
    const g = this.blob.getContext("2d")!, gr = g.createRadialGradient(R / 2, R / 2, 0, R / 2, R / 2, R / 2);
    gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.45, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, R, R);
  }

  private get pal() { return this._dark ? { wall: "#17112B", halo: "#211840", sil: "#2A2050", shelf: "#3A2D6B", top: "#6323E6", front: "#4814B0", metal: "#F5F5F7", dim: "#A9A5BC" } : { wall: "#6323E6", halo: "#7037EB", sil: "#541ACB", shelf: "#4814B0", top: "#EACD2C", front: "#CFB114", metal: "#17112B", dim: "#4A4459" }; }
  /** المعمل نفسه: الحيطة والرفوف والأدوات والترابيزة (بيترسم مرة واحدة) */
  private scene() {
    if (!this.W) return;
    const { W, H, dpr, bw, tableY } = this, P = this.pal, g = this.bg.getContext("2d")!;
    this.bg.width = W * dpr; this.bg.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = P.wall; g.fillRect(0, 0, W, H);
    g.fillStyle = P.halo; g.beginPath(); g.arc(this.bx, this.by, bw * 1.12, 0, 7); g.fill();
    const u = clamp(bw / 180, 0.8, 1.35);
    const items: ((x: number, y: number) => void)[] = [
      (x, y) => { g.beginPath(); g.moveTo(x - 7 * u, y - 62 * u); g.lineTo(x + 7 * u, y - 62 * u); g.lineTo(x + 7 * u, y - 40 * u); g.lineTo(x + 25 * u, y - 7 * u); g.quadraticCurveTo(x + 27 * u, y, x + 19 * u, y); g.lineTo(x - 19 * u, y); g.quadraticCurveTo(x - 27 * u, y, x - 25 * u, y - 7 * u); g.lineTo(x - 7 * u, y - 40 * u); g.closePath(); g.fill(); g.beginPath(); g.roundRect(x - 11 * u, y - 68 * u, 22 * u, 7 * u, 3); g.fill(); },
      (x, y) => { g.beginPath(); g.roundRect(x - 18 * u, y - 46 * u, 36 * u, 46 * u, 8 * u); g.fill(); g.beginPath(); g.roundRect(x - 9 * u, y - 62 * u, 18 * u, 20 * u, 4); g.fill(); g.fillStyle = P.halo; g.beginPath(); g.roundRect(x - 13 * u, y - 33 * u, 26 * u, 18 * u, 4); g.fill(); g.fillStyle = P.sil; },
      (x, y) => { for (let k = -1; k < 2; k++) { g.beginPath(); g.roundRect(x + k * 17 * u - 6 * u, y - 60 * u, 12 * u, 54 * u, [2, 2, 6 * u, 6 * u]); g.fill(); } g.beginPath(); g.roundRect(x - 32 * u, y - 40 * u, 64 * u, 7 * u, 3); g.fill(); g.beginPath(); g.roundRect(x - 32 * u, y - 7 * u, 64 * u, 7 * u, 3); g.fill(); },
      (x, y) => { g.beginPath(); g.arc(x, y - 24 * u, 24 * u, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 7 * u, y - 72 * u, 14 * u, 32 * u, 3); g.fill(); g.beginPath(); g.roundRect(x - 17 * u, y - 5 * u, 34 * u, 5 * u, 2); g.fill(); },
      (x, y) => { g.beginPath(); g.roundRect(x - 11 * u, y - 74 * u, 22 * u, 70 * u, 4); g.fill(); g.beginPath(); g.roundRect(x - 20 * u, y - 6 * u, 40 * u, 6 * u, 3); g.fill(); g.strokeStyle = P.halo; g.lineWidth = 2.5; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x + 9 * u, y - (8 + k * 12) * u); g.lineTo(x + 2 * u, y - (8 + k * 12) * u); g.stroke(); } },
    ];
    const gap = 84 * u, rows = [this.by - bw * 0.5, this.by + bw * 0.44];
    rows.forEach((y, row) => {
      g.fillStyle = P.sil;
      const n = Math.ceil(W / gap / 2) + 1;
      for (let k = -n; k <= n; k++) items[(((k + row * 2) % 5) + 5) % 5](this.bx + k * gap + (row ? gap / 2 : 0), y);
      g.fillStyle = P.shelf; g.fillRect(0, y, W, 7);
    });
    g.fillStyle = P.top; g.fillRect(0, tableY, W, H); g.fillStyle = P.front; g.fillRect(0, tableY + 15, W, H);
  }

  start() { this.last = performance.now(); const loop = (t: number) => { this.raf = requestAnimationFrame(loop); this.frame(t); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); }

  /* ───── أوامر ───── */
  add(acid: boolean) { this.bottleAcid = acid; if (this.n + this.pour.left < MAX - 8) this.pour = { left: Math.min(MAX - this.n, this.pour.left + 90), acid }; }
  reset() { this.hand = null; this.n = 0; this.pieces = []; this.dots = []; this.acid = this.base = this.milky = this.tintT = 0; this.tint = null; this.temp = 25; this.pour.left = 0; this.want = 0; this.gas = 0; this.match = -1; }
  /** اختبار الغاز: شظية مشتعلة بتقرّب من فوهة الكاس */
  splint() { if (this.match < 0) this.match = 0; }
  /** فوهة الكاس: المكان اللي الفلز بيتساب فوقه */
  get mouth() { return { x: this.bx, y: this.cy - this.bh / 2 - 34, w: this.bw, size: this.bw * 0.2 }; }
  /** 0: مفيش سحب، 1: بيسحب فلز، 2: الفلز فوق الكاس */
  aim(x?: number, y?: number) { this.aiming = x === undefined || y === undefined ? 0 : Math.abs(x - this.bx) < this.bw * 0.5 && y < this.cy + this.bh * 0.3 ? 2 : 1; return this.aiming; }
  /** يمسك فلز من على الترابيزة أو من جوه الكاس */
  take(x: number, y: number) {
    const p = [...this.pieces].reverse().find((q) => !q.r && Math.hypot(q.x - x, q.y - y) < Math.max(26, this.size(q) * 0.8));
    if (!p) return false;
    p.held = true; p.told = false; p.mode = undefined; p.wet = 0; this.hand = p; this.hx = x; this.hy = y; return true;
  }
  carry(x: number, y: number) { this.hx = x; this.hy = y; this.aim(x, y); }
  free(vx: number, vy: number) { const p = this.hand; if (!p) return; p.held = false; p.vx = clamp(vx, -900, 900); p.vy = clamp(vy, -700, 900); this.hand = null; this.aiming = 0; }
  drop(m: Metal, x = this.bx, y = 26, vx = 0, vy = 0) {
    if (this.pieces.length > 3) this.pieces.shift();
    this.pieces.push({ m, x: clamp(x, 20, this.W - 20), y: Math.max(20, y), vx: clamp(vx, -900, 900), vy: clamp(vy, -700, 900), life: 1, held: false, told: false, dir: Math.random() < 0.5 ? -1 : 1, wet: 0 });
  }
  /** لمس الكاس: الميل على قد السحب يمين وشمال */
  hit(x: number, y: number) { return Math.abs(x - this.bx) < this.bw * 0.72 && Math.abs(y - this.by) < this.bh * 0.68; }
  tilt(dx: number) { this.want = clamp(dx / (this.bw * 0.6), -1.75, 1.75); }
  release() { this.want = 0; }

  private get net() { return this.n ? clamp((this.base - this.acid) / this.n, -1, 1) : 0; }
  private get mode(): Mode { return this.net < -0.12 ? "acid" : "water"; }

  /* ───── الحركة ───── */
  private local(x: number, y: number) { const c = Math.cos(this.ang), s = Math.sin(this.ang), dx = x - this.bx, dy = y - this.cy; return [dx * c + dy * s, -dx * s + dy * c]; }
  private world(x: number, y: number) { const c = Math.cos(this.ang), s = Math.sin(this.ang); return [this.bx + x * c - y * s, this.cy + x * s + y * c]; }
  private get cy() { return this.by - Math.min(1, Math.abs(this.ang)) * this.bh * 0.28; }

  private step(dt: number) {
    const { x, y, px, py, vx, vy, h } = this;
    const oldAng = this.ang, oldCy = this.cy;
    this.ang += clamp((this.want - this.ang) * Math.min(1, dt * 9), -0.05, 0.05);
    // صبّ
    if (this.pour.left > 0) {
      // خيط متصل: صف من تلاتة كل ما الصف اللي قبله ينزل مسافته
      this.flow += dt * 250;
      if (this.flow > h * 0.55 && this.bottle > 0.6) for (let k = 0; ((this.flow = 0), k < 3) && this.pour.left > 0 && this.n < MAX; k++) {
        const i = this.n++;
        x[i] = this.bx + (k - 1) * h * 0.5 + (Math.random() - 0.5) * 2; y[i] = this.cy - this.bh / 2 - 24; vx[i] = 0; vy[i] = 250; this.out[i] = 0;
        this.pour.left--;
        if (this.pour.acid) this.acid++;
        this.temp += (25 - this.temp) / Math.max(40, this.n);
      }
    }
    const n = this.n, g = 900;
    const boil = this.temp > 97;
    for (let i = 0; i < n; i++) {
      vy[i] += g * dt;
      if (boil && !this.out[i]) { vx[i] += (Math.random() - 0.5) * 90; vy[i] -= Math.random() * 46; }
      const sp = Math.hypot(vx[i], vy[i]); if (sp > 760) { vx[i] *= 760 / sp; vy[i] *= 760 / sp; }
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
    // الجيران: شبكة خلايا
    const cw = Math.ceil(this.W / h) + 3, ch = Math.ceil(this.H / h) + 6;
    const head = new Int16Array(cw * ch).fill(-1), next = new Int16Array(n);
    const cell = (i: number) => clamp(Math.floor(y[i] / h) + 3, 0, ch - 1) * cw + clamp(Math.floor(x[i] / h) + 1, 0, cw - 1);
    for (let i = 0; i < n; i++) { const c = cell(i); next[i] = head[c]; head[c] = i; }
    const rest = 3.1, K = 0.42 * h * 3.2, KN = K * 2.4, D = dt * 60;
    const nb: number[] = [], nq: number[] = [];
    for (let i = 0; i < n; i++) {
      let den = 0, near = 0; nb.length = nq.length = 0;
      const c = cell(i);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const cc = c + a * cw + b; if (cc < 0 || cc >= head.length) continue;
        for (let j = head[cc]; j >= 0; j = next[j]) {
          if (j === i) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
          if (d2 >= h * h) continue;
          const q = 1 - Math.sqrt(d2) / h; den += q * q; near += q * q * q; nb.push(j); nq.push(q);
        }
      }
      const P = K * (den - rest) * 0.012, PN = KN * near * 0.012;
      let mx = 0, my = 0;
      for (let k = 0; k < nb.length; k++) {
        const j = nb[k], q = nq[k]; let dx = x[j] - x[i], dy = y[j] - y[i]; const d = Math.hypot(dx, dy) || 0.01; dx /= d; dy /= d;
        const s = clamp((P * q + PN * q * q) * D * D, -1.2, h * 0.22);
        x[j] += dx * s * 0.5; y[j] += dy * s * 0.5; mx -= dx * s * 0.5; my -= dy * s * 0.5;
      }
      x[i] += mx; y[i] += my;
    }
    // الكاس والترابيزة
    const hw = this.bw / 2 - h * 0.34, hb = this.bh / 2 - h * 0.34, top = -this.bh / 2;
    const c0 = Math.cos(oldAng), s0 = Math.sin(oldAng);
    let write = 0;
    for (let i = 0; i < n; i++) {
      // كان جوه الكاس قبل الخطوة؟
      const dx0 = px[i] - this.bx, dy0 = py[i] - oldCy, lx0 = dx0 * c0 + dy0 * s0, ly0 = -dx0 * s0 + dy0 * c0;
      let [lx, ly] = this.local(x[i], y[i]);
      const was = Math.abs(lx0) <= this.bw / 2 && ly0 >= top - 2 && ly0 <= this.bh / 2 + 2;
      if (was || (Math.abs(lx) < hw && ly > top && ly < hb)) {
        if (ly > top) lx = clamp(lx, -hw, hw);
        if (ly > hb) ly = hb;
        [x[i], y[i]] = this.world(lx, ly);
        this.out[i] = 0;
      } else {
        this.out[i] = 1;
        // حيطة الكاس من بره
        if (Math.abs(lx) < this.bw / 2 + 4 && ly > top && ly < this.bh / 2) { lx = lx < 0 ? -this.bw / 2 - 4 : this.bw / 2 + 4; [x[i], y[i]] = this.world(lx, ly); }
        if (y[i] > this.tableY - 4 && x[i] > 8 && x[i] < this.W - 8) { y[i] = this.tableY - 4; }
      }
      vx[i] = (x[i] - px[i]) / dt * 0.998; vy[i] = (y[i] - py[i]) / dt * 0.998;
      if (this.out[i] && y[i] > this.tableY - 8) vx[i] += Math.sign(x[i] - this.W / 2) * 14;
      // وقع بره الشاشة، أو اتبخّر من على الترابيزة
      const gone = y[i] > this.H + 30 || x[i] < -30 || x[i] > this.W + 30 || (this.out[i] && y[i] > this.tableY - 8 && Math.random() < dt * 0.28);
      if (!gone) { if (write !== i) { x[write] = x[i]; y[write] = y[i]; vx[write] = vx[i]; vy[write] = vy[i]; px[write] = px[i]; py[write] = py[i]; this.out[write] = this.out[i]; } write++; }
    }
    if (write < n) { const k = write / n; this.acid *= k; this.base *= k; this.n = write; }
  }

  /** وش الميه عند x */
  private surface(x: number) { let m = Infinity; for (let i = 0; i < this.n; i++) if (!this.out[i] && Math.abs(this.x[i] - x) < this.h * 1.1 && this.y[i] < m) m = this.y[i]; return m; }
  private inside() { let c = 0; for (let i = 0; i < this.n; i++) if (!this.out[i]) c++; return c; }

  private chemistry(dt: number, vol: number) {
    // الحرارة
    if (vol > 10) {
      this.temp += (this.power * 11 * (140 / Math.max(90, vol)) - (this.temp - 25) * 0.022) * dt;
      if (this.temp >= 100) { this.temp = 100; }
    } else this.temp += (25 - this.temp) * dt * 0.6;
    if (vol > 10 && this.temp > 62 && Math.random() < dt * (this.temp > 97 ? 16 : 5)) this.dots.push({ x: this.bx + (Math.random() - 0.5) * this.bw * 0.7, y: this.cy - this.bh / 2, vx: (Math.random() - 0.5) * 12, vy: -34 - Math.random() * 20, r: 7 + Math.random() * 8, t: 0, max: 1.9, kind: "steam" });
    if (vol > 10 && this.temp > 80 && Math.random() < dt * (this.temp > 97 ? 60 : 12)) this.bubble(this.bx + (Math.random() - 0.5) * this.bw * 0.8, this.cy + this.bh / 2 - 6, 2 + Math.random() * 3);
    if (this.temp > 97 && vol > 0 && this.power > 0) { this.evap += dt * 5 * this.power; while (this.evap > 1 && this.n) { this.evap--; let k = -1, m = Infinity; for (let i = 0; i < this.n; i++) if (!this.out[i] && this.y[i] < m) { m = this.y[i]; k = i; } if (k >= 0) { const l = --this.n; this.x[k] = this.x[l]; this.y[k] = this.y[l]; this.vx[k] = this.vx[l]; this.vy[k] = this.vy[l]; this.out[k] = this.out[l]; } } }

    // الفلزات
    const hw = this.bw / 2 - 12;
    this.pieces = this.pieces.filter((p) => {
      if (p.held) { const k = Math.min(1, dt * 22); p.x += (this.hx - p.x) * k; p.y += (this.hy - p.y) * k; return true; }
      const size = this.size(p);
      const surf = this.surface(p.x);
      const [lx0, ly0] = this.local(p.x, p.y);
      const inB = Math.abs(lx0) < this.bw / 2 && ly0 > -this.bh / 2;
      const wet = inB && p.y + size * 0.45 > surf;
      p.vy += 900 * dt;
      if (wet) {
        const depth = p.y - surf;
        if (p.m.float) p.vy += (-900 - depth * 95) * dt; else p.vy -= 640 * dt;
        p.vy *= 1 - Math.min(1, dt * (p.m.float ? 9 : 5)); p.vx *= 1 - dt * 3;
        p.wet += dt;
      }
      if (wet && p.wet <= dt * 1.01) for (let i = 0; i < this.n; i++) { const dx = this.x[i] - p.x; if (Math.abs(dx) < size && Math.abs(this.y[i] - surf) < 26) { this.vy[i] -= 150 + Math.random() * 170; this.vx[i] += dx * 7; } }
      if (wet && !p.told) {
        const mode = this.mode, r = reactionOf(p.m.s, mode), cold = !!r?.hot && this.temp < r.hot;
        if (cold) { if (p.wet > 0.9 && !p.mode) { p.mode = mode; this.hooks.onReact(p.m, mode, undefined); } }
        else { p.told = true; p.r = r; p.mode = mode; if (r?.boom || !r) { /* بعد لحظة */ } this.hooks.onReact(p.m, mode, r); }
      }
      const r = p.r;
      if (r && wet) {
        p.life -= dt / r.life;
        this.temp = Math.min(100, this.temp + (r.heat / r.life) * dt * (170 / Math.max(120, vol)));
        this.gas = Math.min(1, this.gas + dt * r.fizz * 0.012);
        if (r.flame) { this.glow = 1; this.glowC = r.flame; }
        const fz = r.fizz * dt; for (let k = Math.floor(fz + Math.random()); k > 0; k--) this.bubble(p.x + (Math.random() - 0.5) * size, p.y + size * 0.2, 1.5 + Math.random() * 2.8);
        if (r.dart) { if (Math.random() < dt * 2.2) p.dir *= -1; p.vx += p.dir * 420 * dt; }
        if (r.flame && Math.random() < dt * 40) this.dots.push({ x: p.x + (Math.random() - 0.5) * size * 0.6, y: p.y - size * 0.4, vx: (Math.random() - 0.5) * 24, vy: -60 - Math.random() * 60, r: 5 + Math.random() * 5, t: 0, max: 0.42, kind: "spark", c: r.flame });
        const k = (dt / r.life) * vol * 0.42;
        if (p.mode === "acid") this.acid = Math.max(0, this.acid - k); else this.base += k;
        if (r.milky) this.milky = Math.min(1, this.milky + (dt / r.life) * 0.9);
        if (r.tint) { this.tint = hex(r.tint); this.tintT = Math.min(0.7, this.tintT + (dt / r.life) * 0.7); }
        if (p.life <= 0) { if (r.boom) this.boom(p, r.flame!); return false; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < size / 2 || p.x > this.W - size / 2) { p.x = clamp(p.x, size / 2, this.W - size / 2); p.vx *= -0.35; }
      // خبط في جنب الكاس من بره
      if (!inB) { const [ax, ay] = this.local(p.x, p.y); if (Math.abs(ax) < this.bw / 2 + size / 2 && ay > -this.bh / 2 + size * 0.2 && ay < this.bh / 2 && Math.abs(lx0) >= this.bw / 2) { p.x -= p.vx * dt; p.vx *= -0.3; } }
      // جوه الكاس أو على الترابيزة
      const [lx, ly] = this.local(p.x, p.y);
      if (inB || (Math.abs(lx) < this.bw / 2 && ly > -this.bh / 2)) {
        const ny = Math.min(ly, this.bh / 2 - size / 2 - 3), nx = clamp(lx, -hw + size / 2, hw - size / 2);
        if (nx !== lx) { p.vx *= -0.5; p.dir *= -1; }
        if (ny !== ly) p.vy = Math.min(0, -p.vy * 0.18);
        [p.x, p.y] = this.world(nx, ny);
      } else if (p.y > this.tableY - size / 2) { p.y = this.tableY - size / 2; p.vy = -p.vy * 0.25; p.vx *= 0.9; }
      return p.y < this.H + 60;
    });
  }
  private size(p: Piece) { return this.bw * 0.2 * (0.35 + 0.65 * Math.sqrt(Math.max(0, p.life))); }
  private bubble(x: number, y: number, r: number) { if (this.dots.length < 260) this.dots.push({ x, y, vx: (Math.random() - 0.5) * 16, vy: -40 - Math.random() * 50, r, t: 0, max: 3, kind: "bubble" }); }
  private boom(p: Piece, c: string) {
    this.flash = 1; this.shake = 1; this.gas = 0;
    this.dots.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: 12, t: 0, max: 0.6, kind: "ring", c });
    for (let i = 0; i < this.n; i++) { const dx = this.x[i] - p.x, dy = this.y[i] - p.y, d = Math.hypot(dx, dy) + 14, f = 26000 / (d + 30); this.vx[i] += (dx / d) * f * 0.55; this.vy[i] -= f * (0.5 + Math.random() * 0.8); }
    for (let i = 0; i < 34; i++) { const a = -Math.PI * Math.random(), v = 120 + Math.random() * 300; this.dots.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 8, t: 0, max: 0.5 + Math.random() * 0.4, kind: "spark", c }); }
    for (let i = 0; i < 12; i++) this.dots.push({ x: p.x + (Math.random() - 0.5) * 50, y: p.y - 20, vx: (Math.random() - 0.5) * 60, vy: -50 - Math.random() * 50, r: 16 + Math.random() * 18, t: 0, max: 1.8, kind: "smoke" });
  }

  private frame(t: number) {
    const el = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.acc += el;
    const dt = 1 / 90; let k = 0;
    while (this.acc >= dt && k++ < 5) { this.step(dt); this.acc -= dt; }
    if (k >= 5) this.acc = 0;
    const vol = this.inside();
    this.chemistry(el, vol);
    this.dots = this.dots.filter((d) => {
      d.t += el; d.x += d.vx * el; d.y += d.vy * el;
      if (d.kind === "bubble") { d.vx += (Math.random() - 0.5) * 40 * el * 10; if (d.y < this.surface(d.x) + 2) return false; }
      if (d.kind === "ring") d.r += el * 620;
      if (d.kind === "steam" || d.kind === "smoke") d.r += el * 9;
      if (d.kind === "spark" && d.r > 0) d.vy += 60 * el;
      return d.t < d.max;
    });
    this.gas = Math.max(0, this.gas - el * 0.025); this.glow = Math.max(0, this.glow - el * 2);
    if (this.match >= 0) {
      const was = this.match; this.match += el;
      if (was < 0.7 && this.match >= 0.7) {
        const y = this.cy - this.bh / 2 - 12;
        this.shake = 0.45; this.glow = 1; this.glowC = "#8EC9FF"; this.gas = 0;
        this.dots.push({ x: this.bx, y, vx: 0, vy: 0, r: 8, t: 0, max: 0.42, kind: "ring", c: "#8EC9FF" });
        for (let i = 0; i < 26; i++) { const a = -Math.PI * Math.random(), v = 80 + Math.random() * 240; this.dots.push({ x: this.bx + (Math.random() - 0.5) * this.bw * 0.6, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 7, t: 0, max: 0.4, kind: "spark", c: Math.random() < 0.5 ? "#8EC9FF" : "#EACD2C" }); }
        this.hooks.onPop();
      }
      if (this.match > 1.5) this.match = -1;
    }
    this.bottle += ((this.pour.left > 0 ? 1 : 0) - this.bottle) * Math.min(1, el * 9);
    this.flash = Math.max(0, this.flash - el * 4); this.shake = Math.max(0, this.shake - el * 2.4);
    this.paint(t / 1000);
    if ((this.tick += el) > 0.2) { this.tick = 0; const net = this.net; this.hooks.onStatus({ temp: Math.round(this.temp), volume: vol, boiling: vol > 10 && this.temp > 97, mode: this.mode, ph: vol < 5 ? "neutral" : net < -0.12 ? "acid" : net > 0.07 ? "base" : "neutral", gas: this.gas > 0.25 }); }
  }

  /* ───── الرسم ───── */
  private liquidColor(): number[] {
    const net = this.net, a = clamp(-net, 0, 1), b = clamp(net * 5, 0, 1);
    let c = mix(hex("#4FB3F6"), hex("#C9E265"), Math.min(1, a * 1.2));
    if (this.indicator === "phph") c = mix(c, hex("#F0439B"), b);
    if (this.indicator === "litmus") c = a > 0.12 ? hex("#EF4B4B") : mix(hex("#D3B5FF"), hex("#2F6BFF"), b);
    if (this.tint && this.indicator === "none") c = mix(c, this.tint, this.tintT);
    return mix(c, [245, 245, 245], this.milky * (this.indicator === "none" ? 0.72 : 0.35));
  }
  /** السائل: بقع ناعمة، وبعدها حد فاصل واحد */
  private liquid(out: number) {
    const s = this.sctx, sw = this.soft.width, sh = this.soft.height, R = this.blob.width;
    let x0 = sw, y0 = sh, x1 = 0, y1 = 0, any = false;
    s.clearRect(0, 0, sw, sh);
    for (let i = 0; i < this.n; i++) {
      if (this.out[i] !== out) continue;
      any = true;
      const X = this.x[i] / 2, Y = this.y[i] / 2; s.drawImage(this.blob, X - R / 2, Y - R / 2);
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    if (!any) return;
    x0 = clamp(Math.floor(x0 - R), 0, sw - 1); y0 = clamp(Math.floor(y0 - R), 0, sh - 1); x1 = clamp(Math.ceil(x1 + R), 1, sw); y1 = clamp(Math.ceil(y1 + R), 1, sh);
    if (x1 <= x0 || y1 <= y0) return;
    const im = s.getImageData(x0, y0, x1 - x0, y1 - y0), d = im.data, [cr, cg, cb] = this.color, w4 = im.width * 4;
    for (let i = 3; i < d.length; i += 4) {
      const a = d[i]; if (a < 74) { d[i] = 0; continue; }
      const l = i < w4 * 2 || d[i - w4 * 2] === 0 ? 0.38 : 0; // حافة أفتح عند وش الميه
      d[i - 3] = cr + (255 - cr) * l; d[i - 2] = cg + (255 - cg) * l; d[i - 1] = cb + (255 - cb) * l;
      d[i] = a > 116 ? 236 : ((a - 74) / 42) * 236;
    }
    s.putImageData(im, x0, y0);
    this.ctx.drawImage(this.soft, 0, 0, sw * 2, sh * 2);
  }
  private paint(t: number) {
    const { ctx: c, W, H, bw, bh, dpr } = this, P = this.pal, ink = "#FFFFFF";
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bg, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.shake) c.translate((Math.random() - 0.5) * 12 * this.shake, (Math.random() - 0.5) * 9 * this.shake);
    c.lineCap = c.lineJoin = "round";
    if (this.glow > 0) { c.globalAlpha = this.glow * 0.2; c.fillStyle = this.glowC; c.beginPath(); c.arc(this.bx, this.cy, bw * (1.05 + Math.sin(t * 30) * 0.02), 0, 7); c.fill(); c.globalAlpha = 1; }
    const by = this.tableY + 7, sy = this.by + bh / 2 + 8, lw = bw * 0.46;
    // الخرطوم والموقد
    c.strokeStyle = P.dim; c.lineWidth = 7; c.beginPath(); c.moveTo(this.bx + 26, by - 9); c.bezierCurveTo(this.bx + bw * 0.55, by + 8, this.bx + bw * 0.6, by - 16, this.bx + bw * 1.1, by - 4); c.lineTo(W + 20, by - 4); c.stroke();
    if (this.power > 0) {
      const top = by - 52, fh = Math.min(top - sy + 16, 20 + this.power * 40), w = 9 + this.power * 8, j = Math.sin(t * 17) * 2.2 + Math.sin(t * 29) * 1.5;
      c.globalAlpha = 0.16 + this.power * 0.1; c.fillStyle = "#FDBA3B"; c.beginPath(); c.arc(this.bx, top - fh * 0.4, fh * 1.25 + j, 0, 7); c.fill(); c.globalAlpha = 1;
      const fl = (k: number, col: string) => { const hh = (fh + j) * k, ww = w * (0.4 + k * 0.6); c.fillStyle = col; c.beginPath(); c.moveTo(this.bx - ww * 0.8, top); c.quadraticCurveTo(this.bx - ww * 1.35, top - hh * 0.45, this.bx + j * 0.5, top - hh); c.quadraticCurveTo(this.bx + ww * 1.35, top - hh * 0.45, this.bx + ww * 0.8, top); c.closePath(); c.fill(); };
      fl(1, "#F97316"); fl(0.72, "#FFC93C"); fl(0.42, "#4FB3F6");
    }
    c.fillStyle = "#E4E4E8"; c.beginPath(); c.roundRect(this.bx - 9, by - 52, 18, 42, 4); c.fill();
    c.fillStyle = "#B4B4BE"; c.fillRect(this.bx + 3, by - 50, 6, 40);
    c.fillStyle = this._dark ? "#EACD2C" : "#6323E6"; c.beginPath(); c.roundRect(this.bx - 13, by - 29, 26, 12, 5); c.fill();
    c.fillStyle = P.metal; c.beginPath(); c.ellipse(this.bx, by - 4, 31, 9, 0, 0, 7); c.fill(); c.beginPath(); c.roundRect(this.bx - 15, by - 15, 30, 9, 4); c.fill();
    // الحامل والشبكة
    c.strokeStyle = P.metal; c.lineWidth = 6;
    c.beginPath(); c.moveTo(this.bx - lw, sy + 4); c.lineTo(this.bx - lw - 15, by + 2); c.moveTo(this.bx + lw, sy + 4); c.lineTo(this.bx + lw + 15, by + 2); c.stroke();
    c.fillStyle = P.metal; c.beginPath(); c.roundRect(this.bx - lw - 13, sy - 2, lw * 2 + 26, 9, 4.5); c.fill();
    c.strokeStyle = P.dim; c.lineWidth = 2; for (let k = -lw + 4; k < lw; k += 11) { c.beginPath(); c.moveTo(this.bx + k, sy); c.lineTo(this.bx + k + 6, sy + 5); c.stroke(); }

    const cy = this.cy, glass = () => { c.save(); c.translate(this.bx, cy); c.rotate(this.ang); };
    const body = () => { c.beginPath(); c.moveTo(-bw / 2 - 9, -bh / 2 - 4); c.quadraticCurveTo(-bw / 2, -bh / 2 - 2, -bw / 2, -bh / 2 + 12); c.lineTo(-bw / 2, bh / 2 - 22); c.quadraticCurveTo(-bw / 2, bh / 2, -bw / 2 + 22, bh / 2); c.lineTo(bw / 2 - 22, bh / 2); c.quadraticCurveTo(bw / 2, bh / 2, bw / 2, bh / 2 - 22); c.lineTo(bw / 2, -bh / 2 + 12); c.quadraticCurveTo(bw / 2, -bh / 2 - 2, bw / 2 + 9, -bh / 2 - 4); };
    const rim = (a: number, b: number) => { c.beginPath(); c.ellipse(0, -bh / 2 - 4, bw / 2 + 9, 10, 0, a, b); };
    glass(); body(); c.fillStyle = "rgba(255,255,255,.13)"; c.fill(); rim(Math.PI, Math.PI * 2); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 4; c.stroke(); c.restore();

    this.color = mix(this.color, this.liquidColor(), 0.06);
    if (this.n) {
      // جوه الكاس بيتقص على شكله ومفتوح من فوق، واللي اتدلق بيترسم عادي
      c.save(); c.translate(this.bx, cy); c.rotate(this.ang);
      c.beginPath(); c.moveTo(-bw / 2, -H * 2); c.lineTo(-bw / 2, bh / 2 - 22); c.quadraticCurveTo(-bw / 2, bh / 2, -bw / 2 + 22, bh / 2); c.lineTo(bw / 2 - 22, bh / 2); c.quadraticCurveTo(bw / 2, bh / 2, bw / 2, bh / 2 - 22); c.lineTo(bw / 2, -H * 2); c.closePath(); c.clip();
      c.rotate(-this.ang); c.translate(-this.bx, -cy);
      this.liquid(0);
      // وش الميه: لما تهدى بيبان السطح من فوق
      const ys = [-0.32, -0.16, 0, 0.16, 0.32].map((k) => this.surface(this.bx + k * bw)), hi = Math.min(...ys), lo = Math.max(...ys), still = Number.isFinite(lo) && lo - hi < 9 && Math.abs(this.ang) < 0.02 && this.pour.left === 0 && this.temp < 90;
      this.calm += ((still ? 1 : 0) - this.calm) * 0.08;
      if (Number.isFinite(lo)) this.level += ((ys.reduce((a, b) => a + b, 0) / 5) - 4 - this.level) * (this.calm > 0.1 ? 0.15 : 1);
      if (this.calm > 0.05) { const m = mix(this.color, [255, 255, 255], 0.42); c.globalAlpha = this.calm; c.fillStyle = `rgb(${m.map(Math.round).join(",")})`; c.beginPath(); c.ellipse(this.bx, this.level, bw / 2 - 1, 8.5, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.restore();
      this.liquid(1);
    }
    // فقاعات وفلزات
    for (const d of this.dots) if (d.kind === "bubble") { c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); }
    for (const p of this.pieces) {
      const s = this.size(p), ball = !!p.r?.dart;
      c.save(); c.translate(p.x, p.y); if (!ball) c.rotate(this.ang * 0.6);
      c.fillStyle = p.m.color; c.beginPath(); if (ball) c.arc(0, 0, s * 0.46, 0, 7); else c.roundRect(-s / 2, -s / 2, s, s, s * 0.24); c.fill();
      c.strokeStyle = "rgba(23,17,43,.32)"; c.lineWidth = 2; c.stroke();
      if (s > 17) { c.fillStyle = "#17112B"; c.font = `800 ${s * 0.44}px 'Geist Variable', Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(p.m.s, 0, s * 0.03); }
      c.restore();
    }
    // زجاج الكاس وتدريجه
    glass(); body(); c.strokeStyle = ink; c.lineWidth = 4.5; c.stroke();
    rim(0, Math.PI); c.lineWidth = 4.5; c.stroke();
    c.lineWidth = 3; c.fillStyle = ink; c.font = `700 ${Math.round(bw * 0.062)}px 'Geist Variable', Arial, sans-serif`; c.textAlign = "right"; c.textBaseline = "middle";
    for (let i = 0; i < 5; i++) { const y = bh / 2 - bh * 0.16 - i * (bh * 0.145), long = i % 2 === 1; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(bw / 2 - 11, y); c.lineTo(bw / 2 - (long ? 32 : 23), y); c.stroke(); if (long) c.fillText(String((i + 1) * 50), bw / 2 - 38, y + 1); }
    c.globalAlpha = 0.5; c.lineWidth = 7; c.beginPath(); c.moveTo(-bw / 2 + 17, -bh / 2 + 30); c.lineTo(-bw / 2 + 17, bh * 0.1); c.moveTo(-bw / 2 + 17, bh * 0.1 + 17); c.lineTo(-bw / 2 + 17, bh * 0.1 + 24); c.stroke();
    c.restore();
    // الزجاجة وهي بتصب
    if (this.bottle > 0.02) {
      const k = this.bottle, col = this.bottleAcid ? "#C9E265" : "#4FB3F6";
      c.save(); c.globalAlpha = Math.min(1, k * 1.5); c.translate(this.bx + 10 + (1 - k) * 70, cy - bh / 2 - 34 - (1 - k) * 30); c.rotate(-2.1 * k - 0.2);
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.roundRect(-9, 0, 18, 24, 4); c.fill(); c.beginPath(); c.roundRect(-28, 18, 56, 74, 14); c.fill();
      c.fillStyle = col; c.beginPath(); c.roundRect(-22, 26, 44, 60, 10); c.fill();
      c.fillStyle = "#FFFFFF"; c.beginPath(); c.roundRect(-22, 42, 44, 26, 0); c.fill(); c.fillStyle = "#17112B"; c.font = "800 15px 'Geist Variable', Arial, sans-serif"; c.textAlign = "center"; c.save(); c.translate(0, 55.500); c.rotate(Math.PI); c.fillText(this.bottleAcid ? "HCl" : "H₂O", 0, 1); c.restore();
      c.restore();
    }
    // مكان ما يسيب الفلز
    this.aimT += ((this.aiming ? 1 : 0) - this.aimT) * 0.16;
    if (this.aimT > 0.03) {
      const y = cy - bh / 2 - 4, on = this.aiming === 2, b = Math.sin(t * 5) * 5;
      c.globalAlpha = this.aimT; c.strokeStyle = c.fillStyle = on ? "#EACD2C" : "#FFFFFF"; c.lineWidth = on ? 7 : 5; c.setLineDash(on ? [] : [12, 13]); c.lineDashOffset = -t * 26;
      c.beginPath(); c.ellipse(this.bx, y, bw / 2 + 22, 20, 0, 0, 7); c.stroke(); c.setLineDash([]);
      if (!on) { c.lineWidth = 7; c.beginPath(); c.moveTo(this.bx, y - 74 + b); c.lineTo(this.bx, y - 38 + b); c.moveTo(this.bx - 14, y - 52 + b); c.lineTo(this.bx, y - 37 + b); c.lineTo(this.bx + 14, y - 52 + b); c.stroke(); }
      c.globalAlpha = 1;
    }
    // الشظية
    if (this.match >= 0) {
      const m = Math.min(1, this.match / 0.7), out = Math.max(0, (this.match - 0.9) / 0.6), k = (1 - (1 - m) ** 3) * (1 - out);
      const tx = this.bx + bw * 0.12 + (1 - k) * W * 0.6, ty = cy - bh / 2 - 16 - (1 - k) * 40;
      c.strokeStyle = "#D9A566"; c.lineWidth = 6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + 96, ty - 44); c.stroke();
      c.fillStyle = "#F97316"; c.beginPath(); c.ellipse(tx, ty - 9, 7, 14 + Math.sin(t * 30) * 2, 0, 0, 7); c.fill(); c.fillStyle = "#FFE08A"; c.beginPath(); c.ellipse(tx, ty - 6, 3.6, 8, 0, 0, 7); c.fill();
    }
    // لهب وبخار ودخان
    for (const d of this.dots) {
      if (d.kind === "bubble") continue;
      const k = 1 - d.t / d.max;
      if (d.kind === "ring") { c.globalAlpha = k; c.strokeStyle = d.c!; c.lineWidth = 16 * k; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.stroke(); continue; }
      c.globalAlpha = d.kind === "spark" ? Math.min(1, k * 1.6) : k * (d.kind === "smoke" ? 0.5 : 0.26);
      c.fillStyle = d.kind === "spark" ? d.c! : "#FFFFFF";
      c.beginPath(); c.arc(d.x, d.y, d.kind === "spark" ? d.r * k : d.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (this.flash > 0) { c.fillStyle = `rgba(255,255,255,${this.flash * 0.85})`; c.fillRect(-20, -20, W + 40, H + 40); }
  }
}
