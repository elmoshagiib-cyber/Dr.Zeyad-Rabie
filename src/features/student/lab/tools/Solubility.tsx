/** جدول الذوبانية: اخلط أيونين وشوف الأنبوبة هترسّب إيه، والجدول كله تحتها */
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ANIONS, cell, CATIONS, ion, salt, type Anion, type Cation, type Sol } from "./chem";
import { EASE, F, Head } from "./kit";

const WORD: Record<Sol, string> = { s: "بيدوب", l: "شحيح الذوبان", i: "بيترسب", x: "مبيتكوّنش في الميه" };
const RULES = ["كل أملاح الصوديوم والبوتاسيوم والأمونيوم بتدوب", "كل أملاح النترات بتدوب، والأسيتات كمان ما عدا الفضة شحيحة", "الكلوريد والبروميد واليوديد بيدوبوا، ما عدا مع الفضة والرصاص", "الكبريتات بتدوب، ما عدا مع الباريوم والرصاص، ومع الكالسيوم والفضة شحيحة", "الكربونات والفوسفات والهيدروكسيد والكبريتيد أغلبهم بيترسب"];
/** معادلة أيونية: الأجزاء مفصولة بمسافات */
const Ionic = ({ t }: { t: string }) => <span dir="ltr" className="inline-flex flex-wrap items-baseline gap-x-2">{t.split(" ").map((x, i) => (/^[A-Z(]/.test(x) ? <F key={i} t={x} /> : <span key={i} style={{ fontFamily: "'Geist Variable', Arial, sans-serif" }} className={/^\d+$/.test(x) ? "-mr-1.5" : ""}>{x}</span>))}</span>;
const BITS = [[-34, 0, 5], [-12, 0.25, 7], [18, 0.1, 5.5], [36, 0.4, 6.5], [2, 0.5, 5], [-24, 0.6, 6.5], [27, 0.7, 5], [-4, 0.85, 7]];

/** الأنبوبة: نقطتين بينزلوا، ولو فيه راسب بيقع ويتجمّع تحت */
function Tube({ c, a }: { c: Cation; a: Anion }) {
  const r = cell(c, a), solid = r.c, few = r.s === "l", liquid = c.sol && !(solid && r.s === "i") ? c.sol : "#BFE2FA";
  return (
    <svg viewBox="0 0 200 330" className="h-full w-auto" style={{ direction: "ltr" }} role="img" aria-label={solid ? `راسب ${r.tone}` : "محلول رايق"}>
      <defs><clipPath id="sb-t"><path d="M46 20V252A54 54 0 0 0 154 252V20Z" /></clipPath></defs>
      <path d="M46 20V252A54 54 0 0 0 154 252V20Z" fill="#FFFFFF" fillOpacity=".14" />
      <g key={`${c.f}${c.q}${a.f}`}>
        {[[74, c.sol || "#FFFFFF"], [126, "#FFFFFF"]].map(([x, col], i) => <motion.path key={i} d="M0 -13C0 -13 9 -2 9 4A9 9 0 0 1 -9 4C-9 -2 0 -13 0 -13Z" fill={String(col)} initial={{ x: Number(x), y: -10, opacity: 1 }} animate={{ x: Number(x), y: 118, opacity: [1, 1, 0] }} transition={{ duration: 0.45, ease: "easeIn", delay: i * 0.12 }} />)}
        <g clipPath="url(#sb-t)">
          <rect x="40" y="118" width="120" height="200" fill={liquid} style={{ transition: "fill .5s" }} />
          {solid && <motion.rect x="40" y="118" width="120" height="200" fill={solid} initial={{ opacity: 0 }} animate={{ opacity: [0, few ? 0.4 : 0.85, few ? 0.05 : 0.14] }} transition={{ duration: 2.2, delay: 0.5, times: [0, 0.25, 1] }} />}
          {solid && <motion.path d="M36 262Q52 246 70 254T104 248T136 253T166 262V320H36Z" fill={solid} stroke="#17112B" strokeOpacity=".16" strokeWidth="2.500" initial={{ y: 70 }} animate={{ y: few ? 30 : 0 }} transition={{ duration: 1.5, delay: 0.85, ease: EASE }} />}
          {solid && BITS.slice(0, few ? 4 : 8).map(([x, d, z]) => <motion.circle key={x} cx={100 + x} r={z} fill={solid} initial={{ cy: 122, opacity: 0 }} animate={{ cy: 262, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.25, delay: 0.5 + d, ease: "easeIn", times: [0, 0.15, 0.85, 1] }} />)}
          <ellipse cx="100" cy="118" rx="54" ry="7" fill="#FFFFFF" fillOpacity=".5" />
        </g>
      </g>
      <path d="M34 18H42Q46 18 46 24V252A54 54 0 0 0 154 252V24Q154 18 158 18H166" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" /><path d="M62 44V200" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export default function Solubility({ onBack }: { onBack: () => void }) {
  const [c, setC] = useState(CATIONS[3]), [a, setA] = useState(ANIONS[2]), top = useRef<HTMLDivElement>(null);
  const r = cell(c, a), s = salt(c, a);
  const eq = r.eq || (r.s === "x" ? "" : `${s.x > 1 ? `${s.x} ` : ""}${ion(c.f, c.q, "+")} + ${s.y > 1 ? `${s.y} ` : ""}${ion(a.f, a.q, "-")} ${r.s === "s" ? "" : "→ " + s.f}`.trim());
  const pick = (on: boolean) => `flex h-[50px] items-center justify-center rounded-[17px] px-1 text-[18px] font-extrabold active:scale-95 md:h-[56px] md:rounded-[19px] md:text-[20px] ${on ? "lt-on" : "lt-b"}`;
  const show = (x: Cation, y: Anion) => { setC(x); setA(y); const el = top.current; if (el && el.getBoundingClientRect().top < 60) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <>
      <Head title="جدول الذوبانية" onBack={onBack} />
      <div ref={top} className="grid scroll-mt-24 grid-cols-1 gap-3 @min-[820px]:grid-cols-2 @min-[820px]:gap-5">
        <section className="lt-stage flex items-center gap-4 rounded-[32px] p-5 md:gap-8 md:rounded-[44px] md:p-9">
          <span className="block h-[250px] shrink-0 md:h-[330px]"><Tube c={c} a={a} /></span>
          <div className="min-w-0 flex-1" aria-live="polite">
            <b className="block text-[clamp(27px,7.4vw,46px)] font-extrabold leading-[1.35]"><F t={s.f} className="!whitespace-normal" /></b>
            <span className="block text-[17px] font-bold leading-[1.6] md:text-[21px]">{a.name} {c.name}</span>
            <b className="mt-3 inline-block rounded-[18px] bg-[#EACD2C] px-4 py-1.5 text-[16px] font-black leading-[1.5] text-[#17112B] md:px-5 md:text-[19px]">{WORD[r.s]}{(r.s === "i" || r.s === "l") && r.tone ? `، ${r.tone}` : ""}</b>
            {r.note && <p className="mt-3 text-[15.500px] font-bold leading-[1.75] md:text-[17.500px]">{r.note}</p>}
            {r.s === "s" && <p className="mt-3 text-[15.500px] font-bold leading-[1.75] md:text-[17.500px]">مفيش راسب، والأيونات فضلت سايبة في المحلول</p>}
          </div>
        </section>
        <section className="lt-card flex flex-col justify-between gap-5 rounded-[32px] p-4 md:rounded-[44px] md:p-8">
          <div><h2 className="lt-t mb-2.5 px-1 text-[19px] font-black leading-[1.5] md:text-[22px]">الأيون الموجب</h2><div dir="ltr" className="grid grid-cols-5 gap-1.5 md:gap-2">{CATIONS.map((x) => <button key={x.name} type="button" aria-pressed={x === c} aria-label={x.name} onClick={() => setC(x)} className={pick(x === c)}><F t={ion(x.f, x.q, "+")} /></button>)}</div></div>
          <div><h2 className="lt-t mb-2.5 px-1 text-[19px] font-black leading-[1.5] md:text-[22px]">الأيون السالب</h2><div dir="ltr" className="grid grid-cols-5 gap-1.5 md:gap-2">{ANIONS.map((x) => <button key={x.f} type="button" aria-pressed={x === a} aria-label={x.name} onClick={() => setA(x)} className={`${pick(x === a)} ${x.f === "CH3COO" ? "!text-[12.500px] md:!text-[15px]" : ""}`}><F t={ion(x.f, x.q, "-")} /></button>)}</div></div>
          {eq && r.s !== "s" && <p className="lt-in rounded-[22px] px-5 py-3.5 text-center text-[clamp(17px,4.6vw,23px)] font-extrabold leading-[1.6]"><Ionic t={eq} /></p>}
        </section>
      </div>

      <section className="lt-card rounded-[32px] p-4 md:rounded-[44px] md:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1"><h2 className="lt-t text-[22px] font-black leading-[1.5] md:text-[28px]">الجدول كله</h2>
          <span className="lt-t flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-extrabold md:text-[16.500px]">{([["s", "بيدوب"], ["l", "شحيح"], ["i", "بيترسب بلونه"], ["x", "مبيتكوّنش"]] as [Sol, string][]).map(([k, t]) => <span key={k} className="flex items-center gap-2"><Mark s={k} c={k === "i" ? "#F2D21B" : "#FFFFFF"} />{t}</span>)}</span></div>
        <div dir="ltr" className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <table className="sb w-full min-w-[660px] table-fixed border-separate border-spacing-1 md:border-spacing-1.5"><thead><tr><th className="sb-h w-[62px] md:w-[90px]" />{ANIONS.map((y) => <th key={y.f} scope="col" className={`lt-t h-11 text-[15px] font-extrabold ${y === a ? "sb-on" : ""}`}><F t={ion(y.f, y.q, "-")} className={y.f === "CH3COO" ? "text-[12px]" : ""} /></th>)}</tr></thead>
            <tbody>{CATIONS.map((x) => <tr key={x.name}><th scope="row" className={`sb-h lt-t text-[17px] font-extrabold ${x === c ? "sb-on" : ""}`}><F t={ion(x.f, x.q, "+")} /></th>{ANIONS.map((y) => { const k = cell(x, y), on = x === c && y === a; return <td key={y.f} className="p-0"><button type="button" aria-label={`${y.name} ${x.name}: ${WORD[k.s]}`} onClick={() => show(x, y)} className={`sb-c flex h-11 w-full items-center justify-center rounded-[13px] md:h-[50px] md:rounded-[16px] ${on ? "sb-c--on" : ""}`}><Mark s={k.s} c={k.c || "#FFFFFF"} /></button></td>; })}</tr>)}</tbody></table>
        </div>
      </section>
      <section className="lt-card rounded-[32px] p-5 md:rounded-[44px] md:p-8"><h2 className="lt-t text-[22px] font-black leading-[1.5] md:text-[28px]">الجدول في 5 جمل</h2>
        <ul className="mt-2 grid gap-x-12 @min-[820px]:grid-cols-2">{RULES.map((x) => <li key={x} className="lt-t flex items-start gap-3 py-2 text-[17px] font-bold leading-[1.75] md:text-[18.500px]"><i className="mt-[.62em] block h-2.5 w-2.5 shrink-0 rounded-full bg-[#EACD2C]" />{x}</li>)}</ul></section>
      <style>{`
        .sb-h { position: sticky; left: 0; z-index: 1; min-width: 62px; background: #F4F4F5; text-align: left; padding-left: 4px; } html.dark .sb-h { background: #17171B; } .lt .sb-on { color: #6323E6; } html.dark .lt .sb-on { color: #EACD2C; }
        .sb-c { background: #FFFFFF; } html.dark .sb-c { background: #26262C; } .sb-c--on { box-shadow: 0 0 0 3px #6323E6; } html.dark .sb-c--on { box-shadow: 0 0 0 3px #EACD2C; }
        .sb-m { stroke: #17112B; } html.dark .sb-m { stroke: #6A6A76; } .sb-x { stroke: #9A9AA4; }
      `}</style>
    </>
  );
}
/** علامة الخانة: نقطة ميه لو بيدوب، وكومة راسب بلونه لو بيترسب */
const Mark = ({ s, c }: { s: Sol; c: string }) => (
  <svg viewBox="0 0 28 24" aria-hidden className="h-[24px] w-[28px]">
    {s === "s" ? <path d="M14 3C14 3 21 11 21 15A7 6.500 0 0 1 7 15C7 11 14 3 14 3Z" fill="#4FB3F6" />
      : s === "x" ? <path d="M8 12H20" className="sb-x" strokeWidth="3.500" strokeLinecap="round" />
      : <path d={s === "l" ? "M6 20Q9 14 14 14T22 20Z" : "M2 20Q4 11 9 10T15 6T22 11T26 20Z"} fill={c} className="sb-m" strokeWidth="1.800" strokeLinejoin="round" />}
  </svg>
);
