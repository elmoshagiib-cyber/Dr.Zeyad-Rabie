/** كروت الأكواد: 10 كروت في صفحة A4 بهوية المنصة، تتقص وتتباع. بتتطبع من إطار مخفي فالصفحة بتفضل مكانها */
type Card = { code: string; title: string; time: string; price: number };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function printCards(list: Card[]) {
  const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;height:1123px;border:0"; document.body.appendChild(f);
  const d = f.contentDocument, base = location.origin; if (!d) { f.remove(); return false; }
  const fonts = [...document.fonts].length ? [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].filter((r) => r.type === CSSRule.FONT_FACE_RULE).map((r) => r.cssText.replace(/url\((["']?)(\/[^"')]+)\1\)/g, `url("${base}$2")`)); } catch { return []; } }).join("") : "";
  const family = getComputedStyle(document.body).fontFamily;
  const art = `<svg viewBox="0 0 120 120" fill="none" stroke="#6323E6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M45 12H75M50 12V44L23 92A12 12 0 0 0 33.500 110H86.500A12 12 0 0 0 97 92L70 44V12"/><path d="M33 80Q47 72 60 80T87 80V92L92 100A6 6 0 0 1 86 106H34A6 6 0 0 1 28 100Z" fill="#EACD2C" stroke="none"/><path d="M45 12H75M50 12V44L23 92A12 12 0 0 0 33.500 110H86.500A12 12 0 0 0 97 92L70 44V12"/></svg>`;
  d.open();
  d.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>أكواد منصة الكيميائي</title><style>${fonts}
    @page { size: A4; margin: 9mm; } * { box-sizing: border-box; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; } body { font-family: ${family}; color: #17112B; }
    .g { display: grid; grid-template-columns: 1fr 1fr; } .c { position: relative; height: 55mm; padding: 6mm 7mm; border: .3mm dashed #B9B9C1; overflow: hidden; break-inside: avoid; display: flex; flex-direction: column; justify-content: space-between; }
    .c > svg { position: absolute; left: 5mm; top: 5mm; width: 15mm; height: 15mm; } .l { height: 8mm; width: 34mm; object-fit: contain; object-position: right; display: block; } h2 { font-size: 13pt; font-weight: 900; line-height: 1.5; max-width: 62mm; margin-top: 1mm; } p { font-size: 9.500pt; font-weight: 700; line-height: 1.6; }
    .k { direction: ltr; background: #6323E6; color: #fff; border-radius: 4mm; text-align: center; font-size: 20pt; font-weight: 900; letter-spacing: .12em; padding: 1.500mm 0; } .b { display: flex; justify-content: space-between; align-items: center; } .b b { font-size: 11pt; font-weight: 900; }
  </style></head><body><div class="g">${list.map((c) => `<div class="c">${art}<div><img class="l" src="${base}/images/brand/alkemiaei-brand.svg?v=3" alt=""><h2>${esc(c.title)}</h2></div><div class="k">${esc(c.code)}</div><div class="b"><b>${esc(c.time === "مفتوح" ? "اشتراك مفتوح" : `اشتراك ${c.time}`)}، ${c.price} جنيه</b><p>zeyadrabie.com</p></div></div>`).join("")}</div></body></html>`);
  d.close();
  const w = f.contentWindow!, gone = () => setTimeout(() => f.remove(), 500); w.onafterprint = gone;
  const imgs = [...d.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
  Promise.race([Promise.all([...imgs, d.fonts?.ready]), new Promise((r) => setTimeout(r, 2500))]).then(() => { w.focus(); w.print(); setTimeout(() => f.isConnected && f.remove(), 120000); });
  return true;
}
