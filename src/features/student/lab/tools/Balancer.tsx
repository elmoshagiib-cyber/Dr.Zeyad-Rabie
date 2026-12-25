/** موازن المعادلات: بيوزن أي معادلة، ويوري الذرات على ميزان، ويحسب الكتل. وفيه وضع الطالب يوزن بنفسه */
import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import { PiCheckFatFill, PiMinusBold, PiPlusBold } from "react-icons/pi";
import { useIsPhone } from "@/features/auth/components/AuthKit";
import { balance, ChemError, fmt, molar, readEquation, tally, type Equation } from "./chem";
import { EASE, F, Field, Head, NUM, Seg, Try } from "./kit";

const EXAMPLES: [string, string][] = [["KMnO4 + HCl → KCl + MnCl2 + H2O + Cl2", "تحضير الكلور"], ["H2 + O2 → H2O", "تكوين الميه"], ["N2 + H2 → NH3", "طريقة هابر"], ["C3H8 + O2 → CO2 + H2O", "احتراق البروبان"], ["Fe2O3 + CO → Fe + CO2", "اختزال الحديد"], ["MnO4^- + Fe^2+ + H^+ → Mn^2+ + Fe^3+ + H2O", "معادلة أيونية"]];
const BANK = ["H2 + O2 → H2O", "Mg + O2 → MgO", "Na + Cl2 → NaCl", "N2 + H2 → NH3", "Al + O2 → Al2O3", "KClO3 → KCl + O2", "CH4 + O2 → CO2 + H2O", "Fe + H2O → Fe3O4 + H2", "Al + HCl → AlCl3 + H2", "Fe2O3 + CO → Fe + CO2", "NaOH + H2SO4 → Na2SO4 + H2O", "C2H6 + O2 → CO2 + H2O", "NH3 + O2 → NO + H2O", "Cu + HNO3 → Cu(NO3)2 + NO + H2O"];
const KEY = "lab-balance";

/** الميزان: كفتين بيطلعوا وينزلوا على حسب عدد الذرات، وعلى كل كفة مربعات العناصر */
function Balance({ rows }: { rows: { e: string; l: number; r: number }[] }) {
  const phone = useIsPhone(), W = phone ? 360 : 640, cx = W / 2, arm = phone ? 98 : 185, pan = phone ? 77 : 122;
  const L = rows.reduce((a, x) => a + x.l, 0), R = rows.reduce((a, x) => a + x.r, 0), off = rows.some((x) => x.l !== x.r);
  // مش بس المجموع: لو العدد واحد والعناصر مختلفة بيفضل مايل
  const diff = L - R || (off ? rows.find((x) => x.l !== x.r)!.l - rows.find((x) => x.l !== x.r)!.r : 0);
  const want = off ? Math.sign(diff) * Math.min(13, 4 + Math.abs(diff) * 1.6) : 0;
  const a = useSpring(want, { stiffness: 70, damping: 11 }); useEffect(() => { a.set(want); }, [a, want]);
  const dy = useTransform(a, (v) => Math.sin((v * Math.PI) / 180) * arm), up = useTransform(dy, (v) => -v), beam = useTransform(a, (v) => -v);
  const per = phone ? 3 : 4, z = phone ? 46 : 54, H = phone ? 292 : 300, top = 34, plate = 168 + (rows.length > per ? 18 : 0);
  const side = (k: "l" | "r") => rows.map((x, i) => { const line = Math.floor(i / per), n = Math.min(per, rows.length - line * per), same = x.l === x.r; return (
    <g key={x.e} transform={`translate(${(i % per - (n - 1) / 2) * (z + 5) - z / 2} ${plate - z - 4 - line * (z + 5)})`}>
      <rect width={z} height={z} rx={14} fill={same ? "#EACD2C" : "#FFFFFF"} style={{ transition: "fill .3s" }} />
      <text x={z / 2} y={z * 0.45} textAnchor="middle" fontSize={phone ? 17 : 19} fontWeight={800} fill="#17112B" style={NUM}>{x.e}</text><text x={z / 2} y={z * 0.83} textAnchor="middle" fontSize={phone ? 16 : 17} fontWeight={800} fill="#17112B" style={NUM}>{x[k]}</text>
    </g>); });
  const Pan = ({ x, y, children }: { x: number; y: typeof dy; children: ReactNode }) => <motion.g style={{ y }}><g transform={`translate(${x} ${top})`}><path d={`M0 0L${-pan + 6} ${plate}M0 0L${pan - 6} ${plate}`} stroke="#FFFFFF" strokeOpacity=".45" strokeWidth="3" />{children}<path d={`M${-pan} ${plate}H${pan}Q${pan - 10} ${plate + 24} ${pan - 44} ${plate + 24}H${-pan + 44}Q${-pan + 10} ${plate + 24} ${-pan} ${plate}Z`} fill="#17112B" /></g></motion.g>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-[680px]" style={{ direction: "ltr" }} role="img" aria-label={off ? "الميزان مايل" : "الميزان متساوي"}>
      <path d={`M${cx - 6} ${top}H${cx + 6}V${H - 20}H${cx - 6}Z`} fill="#17112B" /><path d={`M${cx - 54} ${H}Q${cx - 50} ${H - 24} ${cx - 20} ${H - 24}H${cx + 20}Q${cx + 50} ${H - 24} ${cx + 54} ${H}Z`} fill="#17112B" />
      <g transform={`translate(${cx} ${top})`}><motion.g style={{ rotate: beam }}><rect x={-arm} y={-6} width={arm * 2} height={12} rx={6} fill="#FFFFFF" /></motion.g></g>
      <Pan x={cx - arm} y={dy}>{side("l")}</Pan><Pan x={cx + arm} y={up}>{side("r")}</Pan>
      <circle cx={cx} cy={top} r={15} fill="#EACD2C" /><circle cx={cx} cy={top} r={5} fill="#17112B" />
    </svg>
  );
}

/** المعادلة كبيرة، والمعاملات بالأصفر */
const Line = ({ eq, k }: { eq: Equation; k: number[] }) => (
  <p dir="ltr" className="flex flex-wrap items-center justify-center gap-x-[.42em] gap-y-1 text-center text-[clamp(22px,4.2vw,40px)] font-extrabold leading-[1.45]" style={NUM}>
    {[...eq.left, ...eq.right].map((c, i) => <span key={i} className="flex items-center gap-[.42em] whitespace-nowrap">{i > 0 && <span className="font-bold opacity-80">{i === eq.left.length ? "→" : "+"}</span>}<span>{k[i] > 1 && <b className="font-extrabold text-[#EACD2C]">{k[i]}</b>}<F t={c.raw} /></span></span>)}
  </p>
);

/** لو عندك كام جرام من مركب، يبقى الباقي كام */
function Amounts({ eq, k }: { eq: Equation; k: number[] }) {
  const all = [...eq.left, ...eq.right], [from, setFrom] = useState(0), [g, setG] = useState("10");
  const at = Math.min(from, all.length - 1), mol = (Number(g) || 0) / molar(all[at].f) / k[at];
  if (all.some((c) => c.f.charge)) return null;
  return (
    <section className="lt-card rounded-[30px] p-5 md:rounded-[36px] md:p-7">
      <h2 className="lt-t text-[22px] font-black leading-[1.5] md:text-[26px]">احسب الكتل</h2>
      <p className="lt-m text-[16px] font-bold leading-[1.7]">غيّر كتلة أي مادة، والباقي هيتحسب على طول</p>
      <div className="mt-3 grid @min-[900px]:grid-cols-3 @min-[900px]:gap-x-12">
        {all.map((c, i) => { const m = mol * k[i] * molar(c.f); return (
          <label key={i} className="lt-line flex items-center gap-3 py-2.5 md:gap-5">
            <span className="min-w-0 flex-1"><b className="lt-t block text-[19px] font-extrabold leading-[1.5] md:text-[22px]"><F t={c.raw} /></b><span className="lt-m block text-[14.500px] font-bold leading-[1.5]">{i < eq.left.length ? "بيتفاعل" : "بينتج"}، {fmt(mol * k[i])} مول</span></span>
            <span dir="ltr" className="lt-in flex h-[54px] w-[132px] items-center rounded-[18px] px-4 md:w-[170px]"><input type="text" inputMode="decimal" aria-label={`كتلة ${c.raw} بالجرام`} value={i === at ? g : fmt(m, 2)} onFocus={(e) => { setFrom(i); setG(fmt(m, 2)); e.currentTarget.select(); }} onChange={(e) => { setFrom(i); setG(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.]/g, "")); }} className="min-w-0 flex-1 bg-transparent text-[20px] font-extrabold outline-none" style={NUM} /><span className="lt-m text-[15px] font-bold">جم</span></span>
          </label>); })}
      </div>
    </section>
  );
}

function Solve() {
  const [t, setT] = useState(EXAMPLES[0][0]);
  const res = useMemo(() => { try { const eq = readEquation(t), k = balance(eq); return { eq, k, rows: tally(eq, k), err: null }; } catch (e) { return { err: e instanceof ChemError ? e.message : "راجع المعادلة" }; } }, [t]);
  const [keep, setKeep] = useState(res); useEffect(() => { if (!res.err) setKeep(res); }, [res]);
  const show = res.err ? keep : res;
  return (
    <div className="grid grid-cols-1 gap-3 @min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @min-[900px]:gap-5">
      <div className="flex min-w-0 flex-col gap-3 @min-[900px]:gap-4"><Try items={EXAMPLES} value={t} onPick={setT} /><Field eq value={t} onChange={setT} label="المعادلة" placeholder="Fe + O2 → Fe2O3" error={res.err} /></div>
      <div className="min-w-0">
        {show.eq && <section className={`lt-stage flex h-full flex-col justify-center rounded-[32px] px-4 pb-6 pt-7 md:rounded-[44px] md:px-8 md:pb-8 md:pt-9 [&>*]:transition-opacity [&>*]:duration-300 ${res.err ? "[&>*]:opacity-35" : ""}`}><Line eq={show.eq} k={show.k!} /><div className="mt-6"><Balance rows={show.rows!} /></div></section>}
      </div>
      {show.eq && !res.err && <div className="@min-[900px]:col-span-2"><Amounts key={t} eq={show.eq} k={show.k!} /></div>}
    </div>
  );
}

function Practice() {
  const [n, setN] = useState(() => { try { return Number(localStorage.getItem(KEY)) % BANK.length || 0; } catch { return 0; } });
  const eq = useMemo(() => readEquation(BANK[n]), [n]), best = useMemo(() => balance(eq), [eq]);
  const [k, setK] = useState<number[]>(() => best.map(() => 1));
  const rows = tally(eq, k), even = rows.every((x) => x.l === x.r), done = even && k.every((x, i) => x === best[i]);
  const go = (i: number, d: number) => !done && setK((v) => v.map((x, j) => (j === i ? Math.max(1, Math.min(30, x + d)) : x)));
  const next = () => { const m = (n + 1) % BANK.length; setN(m); setK(balance(readEquation(BANK[m])).map(() => 1)); try { localStorage.setItem(KEY, String(m)); } catch { /* مش مهم */ } };
  const all = [...eq.left, ...eq.right];
  return (
    <section className="lt-stage rounded-[32px] px-3 pb-5 pt-6 md:rounded-[44px] md:px-8 md:pb-8 md:pt-8">
      <div className="flex items-center justify-between gap-3 px-2 text-[16px] font-extrabold md:text-[18px]"><span>{even && !done ? "متزنة، بس لسه ينفع تختصرها" : done ? "متزنة!" : "زوّد المعاملات لحد ما الكفتين يتساووا"}</span><bdi className="shrink-0 whitespace-nowrap tabular-nums" style={NUM}>{n + 1} / {BANK.length}</bdi></div>
      <div className="mt-4"><Balance rows={rows} /></div>
      <div dir="ltr" className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-4 md:gap-x-4">
        {all.map((c, i) => <div key={`${n}-${i}`} className="flex items-center gap-2 md:gap-4">{i > 0 && <span className="text-[26px] font-bold md:text-[32px]" style={NUM}>{i === eq.left.length ? "→" : "+"}</span>}
          <div className="flex flex-col items-center gap-2"><span className="text-[clamp(23px,3.4vw,34px)] font-extrabold leading-[1.4]"><b className="inline-block min-w-[1.1em] text-center text-[#EACD2C]" style={NUM}>{k[i]}</b><F t={c.raw} /></span>
            <span className="flex gap-1.5"><button type="button" onClick={() => go(i, -1)} disabled={done || k[i] < 2} aria-label={`نقّص ${c.raw}`} className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white/20 disabled:opacity-40"><PiMinusBold size={18} /></button><button type="button" onClick={() => go(i, 1)} disabled={done} aria-label={`زوّد ${c.raw}`} className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white text-[#17112B] active:scale-95 disabled:opacity-40"><PiPlusBold size={18} /></button></span></div></div>)}
      </div>
      <div className="mt-6 flex h-[62px] justify-center"><AnimatePresence mode="wait">{done
        ? <motion.button key="d" type="button" onClick={next} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }} className="flex h-[60px] items-center gap-3 rounded-full bg-[#EACD2C] px-9 text-[19px] font-black text-[#17112B]"><PiCheckFatFill size={21} /> اللي بعدها</motion.button>
        : <motion.button key="s" type="button" onClick={() => setK(best)} exit={{ opacity: 0 }} className="h-[60px] rounded-full px-7 text-[17px] font-extrabold underline decoration-2 underline-offset-8">وريني الحل</motion.button>}</AnimatePresence></div>
    </section>
  );
}

export default function Balancer({ onBack }: { onBack: () => void }) {
  const [m, setM] = useState<"do" | "me">("do");
  return <><Head title="موازن المعادلات" onBack={onBack}><Seg id="bal" className="max-md:w-full" value={m} onChange={setM} items={[["do", "وازنهالي"], ["me", "أوازنها أنا"]]} /></Head>{m === "do" ? <Solve /> : <Practice />}</>;
}
