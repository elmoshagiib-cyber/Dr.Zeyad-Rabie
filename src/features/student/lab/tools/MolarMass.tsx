/** الكتلة المولية: الصيغة، ونصيب كل عنصر منها، والتحويل بين الجرام والمول والجزيئات */
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ELEMENTS } from "../elements";
import { ChemError, fmt, massOf, molar, parse } from "./chem";
import { EASE, F, Field, Head, NUM, Seg, Try } from "./kit";

const EXAMPLES: [string, string][] = [["H2SO4", "حمض الكبريتيك"], ["H2O", "الميه"], ["NaCl", "ملح الطعام"], ["CaCO3", "الحجر الجيري"], ["C6H12O6", "الجلوكوز"], ["CuSO4.5H2O", "كبريتات نحاس مائية"], ["Fe2(SO4)3", "كبريتات حديد III"]];
const NAME = new Map(ELEMENTS.map((e) => [e.symbol, e.name]));
/** ألوان الشرايح من ألوان المنصة، وبتتعاد لو العناصر كتير */
const TINT = ["#EACD2C", "#FFFFFF", "#A583F5", "#17112B", "#CFB114", "#D9D9DE"];
const digits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.]/g, "");

export default function MolarMass({ onBack }: { onBack: () => void }) {
  const [t, setT] = useState("H2SO4"), [exact, setExact] = useState(false);
  const res = useMemo(() => { try { const f = parse(t); if (!Object.keys(f.atoms).length) throw new ChemError("اكتب صيغة المركب"); return { f, raw: t.replace(/\s/g, ""), err: null }; } catch (e) { return { err: e instanceof ChemError ? e.message : "راجع الصيغة" }; } }, [t]);
  const [keep, setKeep] = useState(res); useEffect(() => { if (!res.err) setKeep(res); }, [res]);
  const show = res.err ? keep : res, f = show.f!, M = molar(f, exact);
  const rows = Object.entries(f.atoms).map(([e, n]) => ({ e, n, a: massOf(e, exact), m: massOf(e, exact) * n })).sort((a, b) => b.m - a.m);
  /* المول هو الأصل، والباقي بيتحسب منه */
  const [from, setFrom] = useState<"g" | "n" | "p" | "v">("n"), [val, setVal] = useState("1");
  const K = { g: M, n: 1, p: 6.02, v: 22.4 }, mol = (Number(val) || 0) / K[from];
  const boxes: [keyof typeof K, string, string][] = [["g", "الكتلة", "جم"], ["n", "عدد المولات", "مول"], ["p", "عدد الجسيمات", "×10²³"], ["v", "الحجم لو غاز", "لتر"]];
  return (
    <>
      <Head title="الكتلة المولية" onBack={onBack}><Seg id="mass" className="max-md:w-full" value={exact ? "e" : "r"} onChange={(v) => setExact(v === "e")} items={[["r", "أرقام مقرّبة"], ["e", "أرقام دقيقة"]]} /></Head>
      <div className="grid grid-cols-1 gap-3 @min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @min-[900px]:gap-5">
        <div className="flex min-w-0 flex-col gap-3 @min-[900px]:gap-4">
          <Try items={EXAMPLES} value={t} onPick={setT} /><Field value={t} onChange={setT} label="صيغة المركب" placeholder="H2SO4" error={res.err} />
        </div>
        <div className={`min-w-0 [&>*>*]:transition-opacity [&>*>*]:duration-300 ${res.err ? "[&>*>*]:opacity-35" : ""}`}>
          <section className="lt-stage flex h-full flex-col justify-center rounded-[32px] p-6 md:rounded-[44px] md:p-9">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1"><p dir="ltr" className="flex items-end gap-2.5"><b className="text-[clamp(56px,9vw,96px)] font-extrabold leading-[1] tracking-tight tabular-nums" style={NUM}>{fmt(M, exact ? 2 : 1)}</b><span className="pb-1.5 text-[18px] font-extrabold md:pb-3 md:text-[22px]">جم/مول</span></p><b className="text-[clamp(24px,4vw,38px)] font-extrabold leading-[1.5]"><F t={show.raw!.replace(/^(\d+)/, "$1")} /></b></div>
            <div dir="ltr" className="mt-6 flex h-[30px] gap-1 overflow-hidden rounded-full md:h-[36px]" aria-hidden>{rows.map((r, i) => <motion.i key={r.e} initial={false} animate={{ flexGrow: r.m / M }} transition={{ duration: 0.6, ease: EASE }} className="block h-full min-w-[6px] basis-0" style={{ background: TINT[i % TINT.length] }} />)}</div>
            <ul className="mt-4 grid gap-x-8 gap-y-3 @min-[580px]:grid-cols-2">{rows.map((r, i) => (
              <li key={r.e} className="flex items-center gap-3"><i className="block h-[46px] w-[9px] shrink-0 rounded-full" style={{ background: TINT[i % TINT.length] }} /><span className="min-w-0 flex-1"><b className="block text-[18px] font-black leading-[1.5]"><bdi style={NUM}>{r.e}</bdi> {NAME.get(r.e)}</b><bdi dir="ltr" className="block text-right text-[16px] font-bold leading-[1.5] tabular-nums" style={NUM}>{r.n} × {fmt(r.a)} = {fmt(r.m)}</bdi></span><b className="text-[22px] font-extrabold tabular-nums" style={NUM}>{fmt((r.m / M) * 100, 1)}%</b></li>))}</ul>
          </section>
        </div>
          <section className="lt-card @min-[900px]:col-span-2 rounded-[30px] p-5 md:rounded-[36px] md:p-7">
            <h2 className="lt-t text-[22px] font-black leading-[1.5] md:text-[26px]">حوّل بين الوحدات</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 @min-[900px]:grid-cols-4 md:gap-3">{boxes.map(([k, name, unit]) => (
              <label key={k} className="lt-in block rounded-[22px] px-4 pb-2.5 pt-3 md:px-5"><span className="lt-m block text-[14.500px] font-extrabold leading-[1.5]">{name}</span><span dir="ltr" className="flex items-center gap-2"><input type="text" inputMode="decimal" aria-label={name} value={k === from ? val : fmt(mol * K[k], k === "n" ? 4 : 3)} onFocus={(e) => { setFrom(k); setVal(fmt(mol * K[k], k === "n" ? 4 : 3)); e.currentTarget.select(); }} onChange={(e) => { setFrom(k); setVal(digits(e.target.value)); }} className="h-[42px] min-w-0 flex-1 bg-transparent text-[22px] font-extrabold tabular-nums outline-none md:text-[26px]" style={NUM} /><span className="lt-m shrink-0 text-[15px] font-bold">{unit}</span></span></label>))}</div>
            <p className="lt-m mt-3 px-1 text-[15px] font-bold leading-[1.7]">الحجم في م.ض.د: المول من أي غاز بياخد 22.4 لتر</p>
          </section>
      </div>
    </>
  );
}
