/** حسابات أدوات المعمل: قراية الصيغ، والكتل الذرية، ووزن المعادلات، والذوبانية. من غير أي مكتبة */

/* ───── الكتل الذرية ───── */
const W = "H 1.008 He 4.0026 Li 6.94 Be 9.0122 B 10.81 C 12.011 N 14.007 O 15.999 F 18.998 Ne 20.180 Na 22.990 Mg 24.305 Al 26.982 Si 28.085 P 30.974 S 32.06 Cl 35.45 Ar 39.95 K 39.098 Ca 40.078 Sc 44.956 Ti 47.867 V 50.942 Cr 51.996 Mn 54.938 Fe 55.845 Co 58.933 Ni 58.693 Cu 63.546 Zn 65.38 Ga 69.723 Ge 72.630 As 74.922 Se 78.971 Br 79.904 Kr 83.798 Rb 85.468 Sr 87.62 Y 88.906 Zr 91.224 Nb 92.906 Mo 95.95 Tc 98 Ru 101.07 Rh 102.91 Pd 106.42 Ag 107.87 Cd 112.41 In 114.82 Sn 118.71 Sb 121.76 Te 127.60 I 126.90 Xe 131.29 Cs 132.91 Ba 137.33 La 138.91 Ce 140.12 Pr 140.91 Nd 144.24 Pm 145 Sm 150.36 Eu 151.96 Gd 157.25 Tb 158.93 Dy 162.50 Ho 164.93 Er 167.26 Tm 168.93 Yb 173.05 Lu 174.97 Hf 178.49 Ta 180.95 W 183.84 Re 186.21 Os 190.23 Ir 192.22 Pt 195.08 Au 196.97 Hg 200.59 Tl 204.38 Pb 207.2 Bi 208.98 Po 209 At 210 Rn 222 Fr 223 Ra 226 Ac 227 Th 232.04 Pa 231.04 U 238.03 Np 237 Pu 244 Am 243 Cm 247 Bk 247 Cf 251 Es 252 Fm 257 Md 258 No 259 Lr 262 Rf 267 Db 268 Sg 269 Bh 270 Hs 269 Mt 278 Ds 281 Rg 282 Cn 285 Nh 286 Fl 289 Mc 290 Lv 293 Ts 294 Og 294".split(" ");
export const MASS: Record<string, number> = {};
for (let i = 0; i < W.length; i += 2) MASS[W[i]] = Number(W[i + 1]);
/** الأرقام المقرّبة اللي بتيجي في مسائل المدرسة */
const ROUND: Record<string, number> = { Cl: 35.5, Cu: 63.5 };
export const massOf = (el: string, exact: boolean) => (exact ? MASS[el] : ROUND[el] ?? Math.round(MASS[el]));

/* ───── قراية الصيغة ───── */
export type Formula = { atoms: Record<string, number>; charge: number };
export class ChemError extends Error { constructor(m: string, public token = "") { super(m); } }
const AR = "٠١٢٣٤٥٦٧٨٩", SUB = "₀₁₂₃₄₅₆₇₈₉", SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** بينضّف اللي الطالب كتبه: أرقام عربي، وأرقام صغيرة، وأقواس مربعة، ونقطة ماء التبلور */
export const clean = (s: string) => [...s].map((c) => { for (const a of [AR, SUB]) { const i = a.indexOf(c); if (i >= 0) return String(i); } return c; }).join("")
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]/g, (m) => "^" + [...m].map((c) => (c === "⁺" ? "+" : c === "⁻" ? "-" : SUP.indexOf(c))).join(""))
  .replace(/[[{]/g, "(").replace(/[\]}]/g, ")").replace(/[·•∙*]/g, ".").replace(/[−–]/g, "-");

export function parse(raw: string): Formula {
  let s = clean(raw).replace(/\s+/g, "").replace(/\((?:s|l|g|aq)\)$/i, "");
  if (!s) throw new ChemError("اكتب صيغة المركب");
  let charge = 0;
  const ch = s.match(/\^(\d*)([+-])$/);
  if (ch) { charge = Number(ch[1] || 1) * (ch[2] === "+" ? 1 : -1); s = s.slice(0, ch.index); }
  if (/^e$/.test(s)) return { atoms: {}, charge: -1 };
  const atoms: Record<string, number> = {};
  for (const part of s.split(".")) {
    if (!part) continue;
    const m = part.match(/^(\d*)(.*)$/)!, k = Number(m[1] || 1), body = m[2];
    let i = 0;
    const num = () => { const n = body.slice(i).match(/^\d+/); if (!n) return 1; i += n[0].length; const v = Number(n[0]); if (!v) throw new ChemError("مينفعش يبقى فيه صفر ذرات"); return v; };
    const group = (deep: number): Record<string, number> => {
      const out: Record<string, number> = {}, add = (e: string, n: number) => { out[e] = (out[e] || 0) + n; };
      while (i < body.length) {
        const c = body[i];
        if (c === "(") { i++; const g = group(deep + 1); if (body[i] !== ")") throw new ChemError("فيه قوس مفتوح ومتقفلش"); i++; const n = num(); if (!Object.keys(g).length) throw new ChemError("القوس فاضي"); for (const e in g) add(e, g[e] * n); continue; }
        if (c === ")") { if (!deep) throw new ChemError("فيه قوس زيادة"); return out; }
        const two = body.slice(i, i + 2), sym = /^[A-Z][a-z]$/.test(two) && MASS[two] ? two : /[A-Z]/.test(c) && MASS[c] ? c : "";
        if (!sym) { const bad = /^[A-Z][a-z]?/.exec(body.slice(i))?.[0] || c; throw new ChemError(/[a-z]/.test(c) ? "أول حرف في رمز العنصر لازم يبقى كبير" : /[A-Z]/.test(c) ? `مفيش عنصر رمزه ${bad}` : `مش فاهم «${c}» هنا`, bad); }
        i += sym.length; add(sym, num());
      }
      if (deep) throw new ChemError("فيه قوس مفتوح ومتقفلش");
      return out;
    };
    const g = group(0);
    if (!Object.keys(g).length) throw new ChemError("الصيغة ناقصة");
    for (const e in g) atoms[e] = (atoms[e] || 0) + g[e] * k;
  }
  return { atoms, charge };
}
/** لو كتبها حروف صغيرة: نقترح عليه القرايات الممكنة (nacl ← NaCl) */
export function guess(raw: string): string[] {
  const s = clean(raw).replace(/\s+/g, ""); if (!/[a-z]/.test(s) || s.length > 14) return [];
  const out: string[] = [], low = s.toLowerCase();
  const go = (i: number, acc: string) => {
    if (out.length > 40) return;
    if (i >= low.length) { out.push(acc); return; }
    const c = low[i];
    if (!/[a-z]/.test(c)) return go(i + 1, acc + c);
    const two = c.toUpperCase() + (low[i + 1] || "");
    if (/[a-z]/.test(low[i + 1] || "") && MASS[two]) go(i + 2, acc + two);
    if (MASS[c.toUpperCase()]) go(i + 1, acc + c.toUpperCase());
  };
  go(0, "");
  const common = "H C N O Na Mg Al P S Cl K Ca Fe Cu Zn Ag Ba Pb I Br Mn Cr Li Si Ni Sn Hg F".split(" ");
  const score = (f: string) => (f.match(/[A-Z][a-z]?/g) || []).reduce((a, e) => a + (common.includes(e) ? 1 : 5), 0);
  const all = out.filter((f) => f !== s).sort((a, b) => score(a) - score(b));
  return all.filter((f) => score(f) <= score(all[0]) + 1).slice(0, 3);
}

/* ───── وزن المعادلة ───── */
export type Side = { raw: string; f: Formula }[];
export type Equation = { left: Side; right: Side };
export function readEquation(raw: string): Equation {
  const t = clean(raw).replace(/[⟶➝➔⇌⇄]|<?=+>?|-+>/g, "→");
  const sides = t.split("→");
  if (sides.length < 2) throw new ChemError("حط سهم بين المتفاعلات والنواتج");
  if (sides.length > 2) throw new ChemError("السهم لازم يبقى واحد بس");
  const read = (x: string, who: string): Side => {
    // الـ + بتاعة الشحنة لازقة في ^ أو e، والباقي بيفصل بين المركبات
    const parts = x.replace(/\^(\d*)\+/g, "^$1⊕").split("+").map((p) => p.replace(/⊕/g, "+").trim());
    if (parts.some((p) => !p)) throw new ChemError(`كمّل ${who}`);
    return parts.map((p) => { const body = p.replace(/^\d+\s*(?=[A-Za-z(])/, "").replace(/\s+/g, ""); return { raw: body === "e" || body === "e-" ? "e^-" : body, f: parse(body === "e-" ? "e^-" : body) }; });
  };
  return { left: read(sides[0], "المتفاعلات"), right: read(sides[1], "النواتج") };
}
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
type Q = [bigint, bigint];
const q = (n: bigint, d = 1n): Q => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const sub = (a: Q, b: Q) => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), mul = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]), div = (a: Q, b: Q) => q(a[0] * b[1], a[1] * b[0]);
/** حل المعادلات الخطية بكسور مظبوطة: ذرات كل عنصر والشحنة قد بعض على الناحيتين */
export function balance({ left, right }: Equation): number[] {
  const all = [...left, ...right], n = all.length, els = [...new Set(all.flatMap((c) => Object.keys(c.f.atoms)))];
  const L = new Set(left.flatMap((c) => Object.keys(c.f.atoms))), R = new Set(right.flatMap((c) => Object.keys(c.f.atoms)));
  const miss = els.find((e) => !L.has(e) || !R.has(e));
  if (miss) throw new ChemError(`${miss} موجود في ناحية واحدة بس من المعادلة`, miss);
  const rows: Q[][] = els.map((e) => all.map((c, i) => q(BigInt((c.f.atoms[e] || 0) * (i < left.length ? 1 : -1)))));
  if (all.some((c) => c.f.charge)) rows.push(all.map((c, i) => q(BigInt(c.f.charge * (i < left.length ? 1 : -1)))));
  const piv: number[] = []; let r = 0;
  for (let c = 0; c < n && r < rows.length; c++) {
    const p = rows.findIndex((x, i) => i >= r && x[c][0] !== 0n); if (p < 0) continue;
    [rows[r], rows[p]] = [rows[p], rows[r]];
    const d = rows[r][c]; rows[r] = rows[r].map((x) => div(x, d));
    rows.forEach((x, i) => { if (i !== r && x[c][0] !== 0n) { const k = x[c]; rows[i] = x.map((v, j) => sub(v, mul(k, rows[r][j]))); } });
    piv.push(c); r++;
  }
  const free = [...Array(n).keys()].filter((c) => !piv.includes(c));
  if (!free.length) throw new ChemError("المعادلة دي مينفعش تتوزن. راجع الصيغ");
  if (free.length > 1) throw new ChemError("المعادلة دي ليها أكتر من حل. غالبًا هي تفاعلين مع بعض");
  const v: Q[] = Array.from({ length: n }, () => q(0n)); v[free[0]] = q(1n);
  piv.forEach((c, i) => { v[c] = mul(q(-1n), rows[i][free[0]]); });
  const lcm = v.reduce((a, x) => (a * x[1]) / gcd(a, x[1]), 1n);
  let k = v.map((x) => (x[0] * lcm) / x[1]); const g = k.reduce((a, x) => gcd(a, x), 0n) || 1n; k = k.map((x) => x / g);
  if (k.every((x) => x < 0n)) k = k.map((x) => -x);
  if (k.some((x) => x <= 0n)) throw new ChemError("المعادلة دي مينفعش تتوزن. راجع الصيغ");
  return k.map(Number);
}
/** ذرات كل عنصر على كل ناحية بالمعاملات دي */
export function tally({ left, right }: Equation, k: number[]) {
  const els = [...new Set([...left, ...right].flatMap((c) => Object.keys(c.f.atoms)))];
  return els.map((e) => ({ e, l: left.reduce((a, c, i) => a + (c.f.atoms[e] || 0) * k[i], 0), r: right.reduce((a, c, i) => a + (c.f.atoms[e] || 0) * k[left.length + i], 0) }));
}
export const molar = (f: Formula, exact = false) => Object.entries(f.atoms).reduce((a, [e, n]) => a + massOf(e, exact) * n, 0);
/** رقم مقروء: من غير أصفار زيادة */
export const fmt = (n: number, d = 3) => (Number.isFinite(n) ? String(Number(n.toFixed(d))) : "0");

/* ───── الذوبانية ───── */
export type Sol = "s" | "l" | "i" | "x";
export type Cation = { f: string; q: number; name: string; sol?: string };
export type Anion = { f: string; q: number; name: string; poly?: boolean };
/** sol: لون المحلول نفسه لو ملوّن */
export const CATIONS: Cation[] = [
  { f: "Na", q: 1, name: "الصوديوم" }, { f: "K", q: 1, name: "البوتاسيوم" }, { f: "NH4", q: 1, name: "الأمونيوم" }, { f: "Ag", q: 1, name: "الفضة" },
  { f: "Mg", q: 2, name: "الماغنسيوم" }, { f: "Ca", q: 2, name: "الكالسيوم" }, { f: "Ba", q: 2, name: "الباريوم" }, { f: "Zn", q: 2, name: "الخارصين" },
  { f: "Cu", q: 2, name: "النحاس II", sol: "#4FA8E8" }, { f: "Fe", q: 2, name: "الحديد II", sol: "#B5DDB0" }, { f: "Pb", q: 2, name: "الرصاص II" },
  { f: "Al", q: 3, name: "الألومنيوم" }, { f: "Fe", q: 3, name: "الحديد III", sol: "#E3B04B" },
];
export const ANIONS: Anion[] = [
  { f: "NO3", q: 1, name: "نترات", poly: true }, { f: "CH3COO", q: 1, name: "أسيتات", poly: true }, { f: "Cl", q: 1, name: "كلوريد" }, { f: "Br", q: 1, name: "بروميد" }, { f: "I", q: 1, name: "يوديد" },
  { f: "SO4", q: 2, name: "كبريتات", poly: true }, { f: "S", q: 2, name: "كبريتيد" }, { f: "OH", q: 1, name: "هيدروكسيد", poly: true }, { f: "CO3", q: 2, name: "كربونات", poly: true }, { f: "PO4", q: 3, name: "فوسفات", poly: true },
];
export type Cell = { s: Sol; c?: string; tone?: string; note?: string; eq?: string };
const WHITE = "#FFFFFF";
const T: Record<string, Cell> = {
  "Ag1|CH3COO": { s: "l", c: WHITE, tone: "أبيض" }, "Ag1|Cl": { s: "i", c: WHITE, tone: "أبيض", note: "بيغمق في الضوء، وبيدوب في محلول النشادر" }, "Ag1|Br": { s: "i", c: "#F3E9BE", tone: "أبيض مصفر", note: "بيدوب ببطء في محلول النشادر" }, "Ag1|I": { s: "i", c: "#EFDD6B", tone: "أصفر", note: "مبيدوبش في محلول النشادر" },
  "Ag1|SO4": { s: "l", c: WHITE, tone: "أبيض" }, "Ag1|S": { s: "i", c: "#2A2730", tone: "أسود" }, "Ag1|OH": { s: "x", c: "#6B4A32", tone: "بني", note: "هيدروكسيد الفضة مش ثابت: بيتحول على طول لأكسيد فضة بني", eq: "2 Ag^+ + 2 OH^- → Ag2O + H2O" }, "Ag1|CO3": { s: "i", c: "#F3EDC9", tone: "أبيض مصفر" }, "Ag1|PO4": { s: "i", c: "#EBD34E", tone: "أصفر", note: "بيدوب في محلول النشادر وفي حمض النيتريك" },
  "Mg2|S": { s: "x", note: "بيتحلل في الميه" }, "Mg2|OH": { s: "i", c: WHITE, tone: "أبيض" }, "Mg2|CO3": { s: "i", c: WHITE, tone: "أبيض" }, "Mg2|PO4": { s: "i", c: WHITE, tone: "أبيض" },
  "Ca2|SO4": { s: "l", c: WHITE, tone: "أبيض", note: "ده الجبس، بيدوب منه حاجة بسيطة" }, "Ca2|S": { s: "x", note: "بيتحلل في الميه" }, "Ca2|OH": { s: "l", c: WHITE, tone: "أبيض", note: "المحلول الرايق منه اسمه ماء الجير" }, "Ca2|CO3": { s: "i", c: WHITE, tone: "أبيض", note: "نفس اللي بيعكّر ماء الجير" }, "Ca2|PO4": { s: "i", c: WHITE, tone: "أبيض" },
  "Ba2|SO4": { s: "i", c: WHITE, tone: "أبيض", note: "مبيدوبش حتى في الأحماض المخففة" }, "Ba2|CO3": { s: "i", c: WHITE, tone: "أبيض" }, "Ba2|PO4": { s: "i", c: WHITE, tone: "أبيض", note: "بيدوب في الأحماض المخففة" },
  "Zn2|S": { s: "i", c: WHITE, tone: "أبيض" }, "Zn2|OH": { s: "i", c: WHITE, tone: "أبيض", note: "بيدوب في الزيادة من الصودا الكاوية" }, "Zn2|CO3": { s: "i", c: WHITE, tone: "أبيض" }, "Zn2|PO4": { s: "i", c: WHITE, tone: "أبيض" },
  "Cu2|I": { s: "x", c: "#EFE3C8", tone: "أبيض", note: "النحاس II بيأكسد اليوديد، فبيترسب يوديد نحاس I ويطلع يود", eq: "2 Cu^2+ + 4 I^- → 2 CuI + I2" }, "Cu2|S": { s: "i", c: "#2A2730", tone: "أسود" }, "Cu2|OH": { s: "i", c: "#4A9BE0", tone: "أزرق", note: "بيسوّد لما يتسخّن لأنه بيبقى أكسيد نحاس II" }, "Cu2|CO3": { s: "i", c: "#5BB8B0", tone: "أزرق مخضر" }, "Cu2|PO4": { s: "i", c: "#6BB3E6", tone: "أزرق" },
  "Fe2|S": { s: "i", c: "#2A2730", tone: "أسود" }, "Fe2|OH": { s: "i", c: "#D3E5CE", tone: "أبيض مخضر", note: "مع الهوا بيقلب بني محمر" }, "Fe2|CO3": { s: "i", c: "#DCE8D8", tone: "أبيض مخضر" }, "Fe2|PO4": { s: "i", c: "#DCE6EA", tone: "أبيض مزرق" },
  "Pb2|Cl": { s: "l", c: WHITE, tone: "أبيض", note: "بيدوب في الميه السخنة" }, "Pb2|Br": { s: "l", c: WHITE, tone: "أبيض" }, "Pb2|I": { s: "i", c: "#F2D21B", tone: "أصفر", note: "بيدوب في الميه السخنة ويرجع قشور ذهبية لما يبرد" }, "Pb2|SO4": { s: "i", c: WHITE, tone: "أبيض" }, "Pb2|S": { s: "i", c: "#2A2730", tone: "أسود" }, "Pb2|OH": { s: "i", c: WHITE, tone: "أبيض" }, "Pb2|CO3": { s: "i", c: WHITE, tone: "أبيض" }, "Pb2|PO4": { s: "i", c: WHITE, tone: "أبيض" },
  "Al3|S": { s: "x", note: "بيتحلل في الميه" }, "Al3|OH": { s: "i", c: WHITE, tone: "أبيض جيلاتيني", note: "بيدوب في الزيادة من الصودا الكاوية" }, "Al3|CO3": { s: "x", note: "بيتحلل في الميه" }, "Al3|PO4": { s: "i", c: WHITE, tone: "أبيض" },
  "Fe3|I": { s: "x", note: "الحديد III بيأكسد اليوديد ويطلع يود", eq: "2 Fe^3+ + 2 I^- → 2 Fe^2+ + I2" }, "Fe3|S": { s: "x", note: "مش ثابت في الميه" }, "Fe3|OH": { s: "i", c: "#A5532A", tone: "بني محمر جيلاتيني" }, "Fe3|CO3": { s: "x", note: "بيتحلل في الميه" }, "Fe3|PO4": { s: "i", c: "#EFE7C8", tone: "أبيض مصفر" },
};
export const cell = (c: Cation, a: Anion): Cell => T[`${c.f}${c.q}|${a.f}`] || { s: "s" };
/** صيغة الملح من شحنة الأيونين */
export function salt(c: Cation, a: Anion) {
  let x = a.q, y = c.q; const g = x === y ? x : x === 2 * y ? y : y === 2 * x ? x : 1; x /= g; y /= g;
  const cat = x > 1 && c.f === "NH4" ? `(${c.f})${x}` : c.f + (x > 1 ? x : "");
  const an = y > 1 ? (a.poly ? `(${a.f})${y}` : a.f + y) : a.f;
  return { f: a.f === "CH3COO" ? an + cat : cat + an, x, y };
}
export const ion = (f: string, n: number, sign: "+" | "-") => `${f}^${n > 1 ? n : ""}${sign}`;
