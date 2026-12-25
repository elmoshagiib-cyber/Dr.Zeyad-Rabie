/**
 * الفاتورة بتترسم مرة واحدة على canvas، واللي الطالب شايفه هو نفس الصورة اللي بتتحفظ على موبايله.
 * paper: الورقة لوحدها بحوافها المقصوصة. card: الورقة على خلفية كحلي، ودي اللي بتتحفظ وتتبعت.
 * الختم عنصر من الجدول الدوري: البلاديوم رمزه Pd ورقمه 46، زي Paid.
 */
export type Receipt = {
  no: string; noLabel?: string; name: string; grade: string; center: boolean; course: string; amount: number; at: string; until?: string | null;
  method: string; code?: string | null; status?: "verified" | "pending" | "rejected" | "cancelled";
};
export type Drawn = { url: string; w: number; h: number; card: Blob };

const W = 380, S = 3, PAD = 30, INK = "#17112B", MUTE = "#5D5D66", PUR = "#6323E6", TOOTH = 7;
/** الكلمة، لون البلاطة، لون الكلام */
const MARK: Record<string, [string, string, string]> = { verified: ["مدفوعة", "#EACD2C", "#17112B"], pending: ["قيد المراجعة", "#FBE9C6", "#7A4500"], rejected: ["مرفوضة", "#FBE0DB", "#A32517"], cancelled: ["ملغية", "#E6E6E9", "#45454E"] };
const day = (d: string, time = false) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : {}) });
export const cash = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });

let logo: Promise<HTMLImageElement | null> | null = null;
const loadLogo = () => (logo ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { logo = null; ok(null); }; i.src = "/images/brand/alkemiaei-solo-white.svg"; }));

type C = CanvasRenderingContext2D;
const font = (c: C, size: number, black = true) => { c.font = `${black ? 900 : 700} ${size}px "Thmanyah Sans", system-ui, sans-serif`; };
function wrap(c: C, t: string, max: number) {
  const out: string[] = []; let line = "";
  for (const w of t.trim().split(/\s+/)) { const next = line ? `${line} ${w}` : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; }
  if (line) out.push(line);
  return out;
}
/** رسومات الكيميا بتاعت المنصة: بنزين، ذرة، دورق، جزيء، أنبوبة. كل رسمة في مربع 40 تقريبًا */
const ring = (x: number, y: number, r: number) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;
const ART = [
  "M18 2L34 11V29L18 38L2 29V11Z" + ring(18, 20, 8.5),
  "ATOM",
  "M11 2H21M13 2V13L3 33A3 3 0 0 0 5.700 37H26.300A3 3 0 0 0 29 33L19 13V2M7.500 25H24.500" + ring(14, 31, 1.5) + ring(19, 29, 1.2),
  "M9 24L25 14L41 23M25 14V2" + ring(25, 14, 5) + ring(7, 26, 3.6) + ring(43, 25, 3.6),
  "M3 2H15M4.500 2V29A4.500 4.500 0 0 0 13.500 29V2M4.500 18H13.500",
];
/** بتملى مستطيل برسومات الكيميا، صفوف متبدلة */
function chem(c: C, w: number, h: number, k: number, a: number) {
  c.save(); c.strokeStyle = "#FFFFFF"; c.globalAlpha = a; c.lineWidth = 1.6; c.lineCap = c.lineJoin = "round";
  for (let y = 0, r = 0; y * k < h; y += 56, r++) for (let x = (r % 2) * -34, i = r * 2; x * k < w; x += 66, i++) {
    c.save(); c.scale(k, k); c.translate(x + 8, y + 6 + (i % 2) * 7); c.translate(20, 20); c.rotate((((i * 37) % 40) - 20) * (Math.PI / 180)); c.translate(-20, -20);
    if (ART[i % 5] === "ATOM") for (let e = 0; e < 3; e++) { c.beginPath(); c.ellipse(20, 20, 20, 7, (e * Math.PI) / 3, 0, Math.PI * 2); c.stroke(); } else c.stroke(new Path2D(ART[i % 5]));
    c.restore();
  }
  c.restore();
}
/** خانة من الجدول الدوري: البلاديوم بأرقامه الحقيقية */
function tile(c: C, x: number, y: number, st: string) {
  const [say, bg, ink] = MARK[st] || MARK.pending, paid = st === "verified", z = 112;
  c.save(); c.translate(x, y); c.fillStyle = "#FFFFFF"; c.beginPath(); c.roundRect(-z / 2 - 6, -z / 2 - 6, z + 12, z + 12, 30); c.fill();
  c.fillStyle = bg; c.beginPath(); c.roundRect(-z / 2, -z / 2, z, z, 24); c.fill(); c.fillStyle = ink;
  if (paid) { c.direction = "ltr"; c.textAlign = "left"; font(c, 16); c.fillText("46", -z / 2 + 13, -z / 2 + 25); c.textAlign = "right"; font(c, 11, false); c.fillText("106.42", z / 2 - 12, -z / 2 + 23); c.textAlign = "center"; font(c, 48); c.fillText("Pd", 0, 19); }
  c.direction = "rtl"; c.textAlign = "center"; font(c, paid ? 16 : 20); if (paid) c.fillText(say, 0, z / 2 - 13); else wrap(c, say, z - 16).forEach((l, i, a) => c.fillText(l, 0, 7 + (i - (a.length - 1) / 2) * 26));
  c.restore();
}

/** مكان خط التقطيع، بيتحدد وهو بيرسم */
let cut = 0;
/** بيرسم من فوق لتحت ويرجّع الطول. أول مرة للقياس، وتاني مرة للرسم */
function paint(c: C, r: Receipt, img: HTMLImageElement | null) {
  const R = W - PAD, L = PAD, M = W / 2;
  const text = (t: string, x: number, y: number, size: number, o: { a?: CanvasTextAlign; color?: string; black?: boolean; ltr?: boolean } = {}) => { font(c, size, o.black !== false); c.direction = o.ltr ? "ltr" : "rtl"; c.textAlign = o.a || "right"; c.fillStyle = o.color || INK; c.fillText(t, x, y); };
  const wave = (d: number) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 150 + d); c.bezierCurveTo(W * 0.22, 182 + d, W * 0.34, 176 + d, M, 158 + d); c.bezierCurveTo(W * 0.68, 139 + d, W * 0.8, 138 + d, W, 160 + d); c.lineTo(W, 0); c.closePath(); };
  c.fillStyle = "#EACD2C"; wave(11); c.fill(); c.fillStyle = PUR; wave(0); c.fill();
  c.save(); wave(0); c.clip(); chem(c, W, 190, 1.08, 0.3); c.restore();
  if (img) { const w = 138, h = (w * 480) / 1232; c.drawImage(img, (W - w) / 2, 20, w, h); }
  tile(c, M, 150, r.status || "verified");
  // المبلغ
  let y = 276; const n = cash(r.amount); font(c, 62); const nw = c.measureText(n).width; font(c, 20); const uw = c.measureText("جنيه").width, all = nw + uw + 10;
  text(n, M + all / 2, y, 62, { ltr: true }); text("جنيه", M - all / 2, y - 2, 20, { a: "left" });
  y += 8; font(c, 19); wrap(c, r.course, W - PAD * 2).forEach((l) => { y += 27; text(l, M, y, 19, { a: "center" }); });
  // خط التقطيع
  y += 32; cut = y; c.save(); c.strokeStyle = "#C4C4CB"; c.lineWidth = 1.6; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(22, y); c.lineTo(W - 22, y); c.stroke(); c.restore(); y += 8;
  const rows: [string, string, boolean?][] = [["الاسم", r.name], ["الصف", [r.grade.replace("الصف ", ""), r.center ? "سنتر" : "أونلاين"].filter(Boolean).join("، ")], ["التاريخ", day(r.at, true).replace(" في ", "، ")], ["الدفع", r.method]];
  if (r.code) rows.push(["الكود", r.code, true]);
  if (r.until) rows.push(["شغال لحد", day(r.until)]);
  rows.push(["رقم الفاتورة", r.no, true]);
  rows.forEach(([k, v, ltr], i) => {
    if (i) { c.fillStyle = "#E8E8EB"; c.fillRect(L, y + 9.500, W - PAD * 2, 1.2); }
    font(c, 15.5, false); const lw = c.measureText(k).width; font(c, 16.5); const lines = wrap(c, v, W - PAD * 2 - lw - 16);
    y += 34; text(k, R, y - 2, 15.5, { color: MUTE, black: false }); lines.forEach((l, j) => { if (j) y += 23; text(l, L, y - 2, 16.5, { a: "left", ltr }); });
  });
  // سطر الأمان: كتابة دقيقة زي اللي على العملة
  y += 28; c.save(); c.beginPath(); c.rect(L, y - 9, W - PAD * 2, 14); c.clip(); text("الكيميائي  •  مستر زياد ربيع  •  ".repeat(9), R, y, 6.2, { color: PUR }); c.restore();
  y += 29; text("اشتراك + مذاكرة ← الدرجة النهائية", M, y, 16.5, { a: "center" });
  return y + 32;
}
/** الورقة بسنان القص فوق وتحت */
function edge(c: C, x: number, y: number, h: number) {
  const n = 38, step = W / n;
  c.beginPath(); c.moveTo(x, y + TOOTH);
  for (let i = 0; i < n; i++) { c.lineTo(x + step * (i + 0.5), y); c.lineTo(x + step * (i + 1), y + TOOTH); }
  c.lineTo(x + W, y + h - TOOTH);
  for (let i = n; i > 0; i--) { c.lineTo(x + step * (i - 0.5), y + h); c.lineTo(x + step * (i - 1), y + h - TOOTH); }
  c.closePath();
}
const sheet = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = Math.round(w * S); k.height = Math.round(h * S); const c = k.getContext("2d")!; c.scale(S, S); return [k, c] as const; };
const blob = (k: HTMLCanvasElement) => new Promise<Blob>((ok, no) => k.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/png"));

export async function drawReceipt(r: Receipt): Promise<Drawn> {
  const [img] = await Promise.all([loadLogo(), document.fonts?.load('900 20px "Thmanyah Sans"', "ا").catch(() => {}), document.fonts?.load('700 20px "Thmanyah Sans"', "ا").catch(() => {})]);
  const h = Math.ceil(paint(sheet(W, 10)[1], r, img));
  const [paper, p] = sheet(W, h);
  edge(p, 0, 0, h); p.fillStyle = "#FFFFFF"; p.fill(); p.save(); p.clip(); paint(p, r, img); p.restore();
  p.save(); p.globalCompositeOperation = "destination-out"; for (const x of [0, W]) { p.beginPath(); p.arc(x, cut, 11, 0, Math.PI * 2); p.fill(); } p.restore();
  const m = 34, [card, c] = sheet(W + m * 2, h + m * 2);
  c.fillStyle = INK; c.fillRect(0, 0, W + m * 2, h + m * 2); chem(c, W + m * 2, h + m * 2, 1.5, 0.12); c.drawImage(paper, m, m, W, h);
  const [a, b] = await Promise.all([blob(paper), blob(card)]);
  return { url: URL.createObjectURL(a), w: W, h, card: b };
}

/** على الموبايل بتفتح قايمة المشاركة (منها حفظ الصورة)، وعلى الكمبيوتر بتنزل ملف */
export async function saveReceipt(d: Drawn, no: string): Promise<"shared" | "saved" | "closed"> {
  const name = `Zeyad-Rabie-${no}.png`, file = new File([d.card], name, { type: "image/png" });
  if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "closed"; }
  }
  const url = URL.createObjectURL(d.card), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000);
  return "saved";
}
