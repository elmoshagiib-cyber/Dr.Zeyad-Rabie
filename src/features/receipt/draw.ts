/**
 * الفاتورة بتترسم مرة واحدة على canvas، واللي الطالب شايفه هو نفس الصورة اللي بتتحفظ على موبايله.
 * paper: الورقة لوحدها بحوافها المقصوصة. card: الورقة على خلفية بنفسجي، ودي اللي بتتحفظ وتتبعت.
 */
export type Receipt = {
  no: string; noLabel?: string; name: string; grade: string; center: boolean; course: string; amount: number; at: string; until?: string | null;
  method: string; code?: string | null; status?: "verified" | "pending" | "rejected" | "cancelled";
};
export type Drawn = { url: string; w: number; h: number; card: Blob };

const W = 380, S = 3, PAD = 30, INK = "#17112B", MUTE = "#5D5D66", PUR = "#6323E6", TOOTH = 10;
const MARK: Record<string, [string, string]> = { verified: ["اتدفعت", "#157A4C"], pending: ["قيد المراجعة", "#A15C00"], rejected: ["مرفوضة", "#C2321F"], cancelled: ["ملغية", "#5D5D66"] };
const day = (d: string, time = false) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : {}) });
export const cash = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });

let logo: Promise<HTMLImageElement | null> | null = null;
const loadLogo = () => (logo ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { logo = null; ok(null); }; i.src = "/images/brand/alkemiaei-solo-brand.svg"; }));

type C = CanvasRenderingContext2D;
const font = (c: C, size: number, black = true) => { c.font = `${black ? 900 : 700} ${size}px "Thmanyah Sans", system-ui, sans-serif`; };
function wrap(c: C, t: string, max: number) {
  const out: string[] = []; let line = "";
  for (const w of t.trim().split(/\s+/)) { const next = line ? `${line} ${w}` : w; if (c.measureText(next).width > max && line) { out.push(line); line = w; } else line = next; }
  if (line) out.push(line);
  return out;
}
const dash = (c: C, y: number) => { c.save(); c.strokeStyle = "#B9B9C1"; c.lineWidth = 2; c.lineCap = "round"; c.setLineDash([1, 7]); c.beginPath(); c.moveTo(PAD, y); c.lineTo(W - PAD, y); c.stroke(); c.restore(); };

/** بيرسم من فوق لتحت ويرجّع الطول. أول مرة للقياس، وتاني مرة للرسم */
function paint(c: C, r: Receipt, img: HTMLImageElement | null) {
  const R = W - PAD, L = PAD;
  const text = (t: string, x: number, y: number, size: number, o: { a?: CanvasTextAlign; color?: string; black?: boolean; ltr?: boolean } = {}) => { font(c, size, o.black !== false); c.direction = o.ltr ? "ltr" : "rtl"; c.textAlign = o.a || "right"; c.fillStyle = o.color || INK; c.fillText(t, x, y); };
  let y = 30;
  if (img) { const w = 168, h = (w * 480) / 1232; c.drawImage(img, (W - w) / 2, y, w, h); y += h; }
  y += 26; text("منصة مستر زياد ربيع", W / 2, y, 17, { a: "center", black: false });
  y += 20; dash(c, y);
  y += 34; text("فاتورة اشتراك", R, y, 23); text(r.no, L, y, 19, { a: "left", ltr: true });
  y += 12;
  const row = (k: string, v: string, ltr = false) => {
    font(c, 17); font(c, 16, false); const lw = c.measureText(k).width; font(c, 17); const lines = wrap(c, v, W - PAD * 2 - lw - 14);
    y += 29; text(k, R, y, 16, { color: MUTE, black: false });
    lines.forEach((l, i) => { if (i) y += 24; text(l, L, y, 17, { a: "left", ltr }); });
  };
  row("الاسم", r.name);
  row("الصف", [r.grade.replace("الصف ", ""), r.center ? "سنتر" : "أونلاين"].filter(Boolean).join("، "));
  row("التاريخ", day(r.at, true).replace(" في ", "، "));
  row("الدفع", r.method);
  if (r.code) row("الكود", r.code, true);
  y += 20; dash(c, y);
  y += 6; font(c, 20); const title = wrap(c, r.course, W - PAD * 2);
  title.forEach((l) => { y += 29; text(l, R, y, 20); });
  if (r.until) { y += 28; text(`شغال لحد ${day(r.until)}`, R, y, 16, { color: MUTE, black: false }); }
  // الإجمالي
  y += 20; const top = y, H = 76;
  c.fillStyle = PUR; c.beginPath(); c.roundRect(L - 10, top, W - (L - 10) * 2, H, 20); c.fill();
  text("الإجمالي", R - 10, top + 45, 19, { color: "#FFFFFF" });
  text("جنيه", L + 10, top + 48, 18, { a: "left", color: "#FFFFFF" }); font(c, 18); const u = c.measureText("جنيه").width;
  text(cash(r.amount), L + 10 + u + 9, top + 52, 40, { a: "left", ltr: true, color: "#FFFFFF" });
  y = top + H;
  // الختم
  const [say, color] = MARK[r.status || "verified"] || MARK.pending;
  c.save(); c.translate(W / 2, y + 45); c.rotate(-0.07); font(c, 25); const sw = c.measureText(say).width + 74;
  c.strokeStyle = color; c.lineWidth = 3.5; c.beginPath(); c.roundRect(-sw / 2, -25, sw, 50, 14); c.stroke();
  c.lineWidth = 3; c.lineJoin = "round"; c.lineCap = "round"; // دورق جنب الكلمة
  const fx = sw / 2 - 27; c.beginPath(); c.moveTo(fx - 5, -14); c.lineTo(fx + 5, -14); c.moveTo(fx - 3, -14); c.lineTo(fx - 3, -4); c.lineTo(fx - 10, 10); c.quadraticCurveTo(fx - 11, 14, fx - 7, 14); c.lineTo(fx + 7, 14); c.quadraticCurveTo(fx + 11, 14, fx + 10, 10); c.lineTo(fx + 3, -4); c.lineTo(fx + 3, -14); c.moveTo(fx - 7, 5); c.lineTo(fx + 7, 5); c.stroke();
  text(say, -12, 9, 25, { a: "center", color });
  c.restore();
  return y + 98;
}
/** الورقة بسنان القص فوق وتحت */
function edge(c: C, x: number, y: number, h: number) {
  const n = 25, step = W / n;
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
  const m = 34, [card, c] = sheet(W + m * 2, h + m * 2);
  c.fillStyle = PUR; c.fillRect(0, 0, W + m * 2, h + m * 2); c.drawImage(paper, m, m, W, h);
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
