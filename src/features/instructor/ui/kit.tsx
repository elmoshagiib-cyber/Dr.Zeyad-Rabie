/**
 * عدّة لوحة المستر: كل الصفحات بتتبني من القطع دي، فالشكل واحد في كل حتة.
 * الصفحة، الأرقام، الفلاتر، الجدول (بيبقى كروت على الفون)، النوافذ، والتأكيد.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowDownBold, PiArrowUpBold, PiCaretLeftBold, PiCaretRightBold, PiCheckBold, PiDotsThreeBold, PiMagnifyingGlassBold, PiXBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { BarPattern } from "@/components/layout/BarArt";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";

export const EASE = [0.22, 0.8, 0.24, 1] as const;
export const GRADES = ["الصف الثالث الثانوي", "الصف الثاني الثانوي", "الصف الأول الثانوي", "الصف الثالث الإعدادي", "الصف الثاني الإعدادي", "الصف الأول الإعدادي"];
export const shortG = (g?: string | null) => (g || "").replace("الصف ", "");
export const num = (n: number) => Math.round(n).toLocaleString("en-US");
/** النسبة جوه كلام عربي: من غير العلامة دي بتتقلب %22 */
export const pc = (n: number) => `\u200E${n}%\u200E`;
export const dmy = (s?: string | null, year = false) => (s ? new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) }) : "");
export const hm = (s: string) => new Date(s).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
export const few = (n: number, one: string, two: string, some: string, many: string) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${some}` : `${num(n)} ${many}`);
export const students = (n: number) => few(n, "طالب واحد", "طالبين", "طلاب", "طالب");
/** من قد إيه. ساعة جهاز الطالب ممكن تكون غلط، فالمستقبل بيتحسب دلوقتي */
export function ago(s?: string | null) {
  if (!s) return "";
  const m = Math.max(0, Math.floor((Date.now() - +new Date(s)) / 60000));
  if (m < 2) return "دلوقتي"; if (m < 60) return `من ${few(m, "دقيقة", "دقيقتين", "دقايق", "دقيقة")}`;
  const h = Math.floor(m / 60); if (h < 24) return `من ${few(h, "ساعة", "ساعتين", "ساعات", "ساعة")}`;
  const d = Math.floor(h / 24); if (d === 1) return "امبارح"; if (d < 30) return `من ${few(d, "يوم", "يومين", "أيام", "يوم")}`;
  return dmy(s);
}
export const wa = (phone: string, t = "") => `https://wa.me/2${(phone || "").replace(/\D/g, "").replace(/^2(?=01)/, "")}${t ? `?text=${encodeURIComponent(t)}` : ""}`;
export function saveCsv(name: string, head: string[], rows: (string | number)[][]) {
  // الأرقام اللي بتبدأ بصفر بتضيع في الإكسل من غير العلامة دي، واللي بتبدأ بعلامة حسابية بتتنفذ كمعادلة
  const cell = (c: string | number) => { let v = String(c ?? ""); if (/^0\d{6,}$/.test(v)) v = `="${v}"`; else if (/^[=+\-@]/.test(v) && typeof c !== "number") v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; };
  const url = URL.createObjectURL(new Blob(["\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = `${name}-${new Date().toLocaleDateString("en-CA")}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** صفحة فيها تعديلات ماتحفظتش: السيدبار بيسأل قبل ما يخرج منها */
export const guard = { on: false };

/* ───────── الصفحة ───────── */
export function Page({ title, side, children, n = 1, sub }: { title: string; side?: ReactNode; children: ReactNode; n?: number; sub?: ReactNode }) {
  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}>
      <div className="ip">
        <header className="ip-head mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:mb-6">
          <div className="min-w-0"><h1 className="ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">{kashida(title, n)}</h1>{sub && <p className="is-m text-[16px] font-bold leading-[1.7]">{sub}</p>}</div>
          {side && <div className="flex flex-wrap items-center gap-2.5">{side}</div>}
        </header>
        <div className="space-y-4">{children}</div>
      </div>
    </DashboardLayout>
  );
}
export const Card = ({ children, className = "", title, side, id }: { children: ReactNode; className?: string; title?: string; side?: ReactNode; id?: string }) => (
  <section id={id} className={`ip-card scroll-mt-24 rounded-[28px] p-4 md:p-6 ${className}`}>
    {title && <div className="mb-3 flex min-h-[42px] flex-wrap items-center justify-between gap-x-4 gap-y-2"><h2 className="text-[21px] font-black leading-[1.5] md:text-[22px]">{title}</h2>{side}</div>}
    {children}
  </section>
);
/** لوح ملوّن برسومات الكيميا */
export function Panel({ children, className = "", tone = "pur" }: { children: ReactNode; className?: string; tone?: "pur" | "ink" | "yel" }) {
  const id = useId();
  return <section className={`relative overflow-hidden rounded-[28px] ip-${tone} ${tone === "yel" ? "text-[#17112B]" : "text-white"} ${className}`}><svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={id} color={tone === "yel" ? "#17112B" : "#FFFFFF"} /></defs><rect width="100%" height="100%" fill={`url(#${id})`} opacity={tone === "yel" ? 0.28 : 0.42} /></svg><div className="relative h-full">{children}</div></section>;
}
type StatT = { k: string; v: ReactNode; s?: ReactNode; on?: boolean; go?: () => void; hot?: boolean };
/** شريط أرقام واحد بدل كروت كتير. الرقم اللي بيتداس بيفلتر الجدول */
export function Stats({ items, busy }: { items: StatT[]; busy?: boolean }) {
  return (
    <dl className={`ip-card ip-stats ${items.length === 3 ? "ip-stats--3" : ""} grid gap-x-1 rounded-[28px] p-2`} style={{ ["--n" as string]: items.length }}>
      {items.map((x) => { const In = <><dt className="is-m text-[15px] font-bold leading-[1.6]">{x.k}</dt><dd className={`text-[clamp(25px,2.200vw,33px)] font-black leading-[1.35] tabular-nums ${x.hot ? "ip-hot" : ""}`}>{busy ? "…" : x.v}</dd>{x.s && <dd className="is-m text-[14.500px] font-bold leading-[1.6]">{x.s}</dd>}</>;
        return x.go ? <div key={x.k} role="button" tabIndex={0} aria-pressed={!!x.on} onClick={x.go} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); x.go!(); } }} className={`ip-stat ip-stat--go rounded-[22px] px-4 py-3 ${x.on ? "ip-stat--on" : ""}`}>{In}</div> : <div key={x.k} className="ip-stat rounded-[22px] px-4 py-3">{In}</div>; })}
    </dl>
  );
}

/* ───────── زراير وخانات ───────── */
type BtnT = { children?: ReactNode; I?: typeof PiCheckBold; tone?: "pri" | "soft" | "yel" | "bad"; onClick?: () => void; type?: "button" | "submit"; disabled?: boolean; small?: boolean; label?: string; className?: string; href?: string };
export function Btn({ children, I, tone = "soft", onClick, type = "button", disabled, small, label, className = "", href }: BtnT) {
  const c = `ip-btn ip-btn--${tone} inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-black ${children ? (small ? "h-10 px-4 text-[15px]" : "h-12 px-5 text-[16px]") : small ? "h-10 w-10" : "h-12 w-12"} ${className}`, In = <>{I && <I size={small ? 18 : 20} />}{children}</>;
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} onClick={(e) => e.stopPropagation()} className={c}>{In}</a> : <button type={type} disabled={disabled} aria-label={label} title={label} onClick={onClick} className={c}>{In}</button>;
}
export const Search = ({ value, onChange, ph, className = "" }: { value: string; onChange: (v: string) => void; ph: string; className?: string }) => (
  <label className={`ip-field flex h-12 min-w-0 items-center gap-2.5 rounded-full px-4 ${className}`}><PiMagnifyingGlassBold size={19} className="shrink-0" /><input data-raw="" value={value} onChange={(e) => onChange(e.target.value)} placeholder={ph} aria-label={ph} className="is-raw h-full min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none" />{value && <button type="button" onClick={() => onChange("")} aria-label="امسح البحث" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"><PiXBold size={15} /></button>}</label>
);
export const Pick = ({ value, onChange, items, label, className = "" }: { value: string; onChange: (v: string) => void; items: [string, string][]; label: string; className?: string }) => (
  <span className={`ip-field ip-pick relative inline-flex h-12 min-w-0 items-center rounded-full ${value ? "ip-pick--on" : ""} ${className}`}><select data-raw="" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="is-raw h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pl-10 pr-4 text-[16px] font-bold outline-none">{items.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-4 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8.500L12 16L20 8.500" /></svg></span>
);
export function Chips<T extends string>({ items, value, onChange, className = "" }: { items: [T, string, number?][]; value: T; onChange: (v: T) => void; className?: string }) {
  const id = useId();
  return <div role="tablist" className={`no-scrollbar flex gap-1.5 overflow-x-auto max-md:-mx-1 max-md:px-1 ${className}`}>{items.map(([k, t, n]) => { const on = k === value; return <button key={k} type="button" role="tab" aria-selected={on} onClick={() => onChange(k)} className={`relative h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[15.500px] font-black ${on ? "ip-chip--on" : "ip-chip"}`}>{on && <motion.i layoutId={id} className="ip-pill absolute inset-0 block rounded-full" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}<span className="relative">{t}{n !== undefined && <bdi className="mr-1.5 tabular-nums opacity-70">{num(n)}</bdi>}</span></button>; })}</div>;
}
export const Switch = ({ on, set, label, busy }: { on: boolean; set: (v: boolean) => void; label: string; busy?: boolean }) => <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => set(!on)} className={`relative h-[32px] w-[56px] shrink-0 rounded-full transition-colors duration-300 ${on ? "bg-[#1E9A64]" : "ip-off"}`}><motion.i initial={false} animate={{ x: on ? 0 : 24 }} transition={{ type: "spring", stiffness: 500, damping: 34 }} className="absolute left-1 top-1 block h-6 w-6 rounded-full bg-[#FFFFFF]" /></button>;
export const Field = ({ label, children, hint, bad }: { label: string; children: ReactNode; hint?: ReactNode; bad?: string }) => <label className="block min-w-0"><span className="mb-1.5 block text-[15.500px] font-extrabold leading-[1.6]">{label}</span>{children}{(bad || hint) && <span className={`mt-1 block text-[14.500px] font-bold leading-[1.6] ${bad ? "ip-hot" : "is-m"}`}>{bad || hint}</span>}</label>;
export const Tag = ({ tone = "mute", children }: { tone?: "good" | "warn" | "bad" | "pri" | "mute"; children: ReactNode }) => <span className={`ip-tag ip-tag--${tone} inline-flex h-[30px] items-center whitespace-nowrap rounded-full px-3 text-[14px] font-extrabold`}>{children}</span>;
const HUE = [["#EACD2C", "#17112B"], ["#6323E6", "#FFFFFF"], ["#17112B", "#EACD2C"], ["#4814B0", "#FFFFFF"]];
export const Av = ({ name, pic, size = 44, i }: { name?: string | null; pic?: string | null; size?: number; i?: number }) => { const [bad, setBad] = useState(false), h = HUE[(i ?? [...(name || "")].reduce((n, c) => n + c.charCodeAt(0), 0)) % 4]; return <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-black ${h[0] === "#17112B" ? "ip-av-ink" : ""}`} style={{ width: size, height: size, background: h[0], color: h[1], fontSize: size * 0.42 }}>{pic && !bad ? <img src={pic} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" /> : (name || "ط").trim()[0]}</span>; };
export const Who = ({ name, sub, pic, size }: { name?: string | null; sub?: ReactNode; pic?: string | null; size?: number }) => <span className="flex min-w-0 items-center gap-3"><Av name={name} pic={pic} size={size} /><span className="min-w-0"><b className="block truncate text-[16.500px] font-black leading-[1.55]">{name || "طالب"}</b>{sub && <span className="is-m block truncate text-[14.500px] font-bold leading-[1.55]">{sub}</span>}</span></span>;
export const Bar = ({ v, tone }: { v: number; tone?: "good" | "bad" }) => <span className="ip-track block h-2.5 w-full overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, v))}%` }} transition={{ duration: 0.8, ease: EASE }} className={`block h-full rounded-full ${tone === "good" ? "bg-[#1E9A64]" : tone === "bad" ? "bg-[#D8443B]" : "ip-fill"}`} /></span>;
export const Bones = ({ n = 5, h = 66 }: { n?: number; h?: number }) => <div aria-hidden className="space-y-2">{Array.from({ length: n }, (_, i) => <div key={i} className="ip-in animate-pulse rounded-[20px]" style={{ height: h }} />)}</div>;
/** فاضي: دورق فيه فقاعات */
export const Empty = ({ t, s, children }: { t: string; s?: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center px-4 py-10 text-center"><svg aria-hidden viewBox="0 0 120 120" className="ip-art h-[92px] w-[92px]" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M45 12H75M50 12V44L23 92A12 12 0 0 0 33.500 110H86.500A12 12 0 0 0 97 92L70 44V12" /><path d="M35 78Q48 70 60 78T86 78" stroke="#EACD2C" /><circle className="ip-b1" cx="54" cy="94" r="4" fill="#EACD2C" stroke="none" /><circle className="ip-b2" cx="69" cy="90" r="3" fill="#EACD2C" stroke="none" /></svg><b className="mt-3 text-[19px] font-black leading-[1.6]">{t}</b>{s && <p className="is-m max-w-[440px] text-[16px] font-bold leading-[1.8]">{s}</p>}{children && <div className="mt-4">{children}</div>}</div>
);
export const Fail = ({ again }: { again: () => void }) => <Empty t="البيانات ماحمّلتش" s="اتأكد من النت وجرّب تاني"><Btn tone="pri" onClick={again}>جرّب تاني</Btn></Empty>;

/* ───────── الجدول ───────── */
export type Col<T> = {
  h: string;
  cell: (r: T, i: number) => ReactNode;
  /** قيمة الترتيب. من غيرها العمود مبيترتبش */
  by?: (r: T) => string | number;
  /** عرض العمود في الشبكة */
  w?: string;
  /** بيختفي تحت المقاس ده، وعلى الفون بيبقى سطر جوه الكارت إلا لو hide */
  min?: "lg" | "xl";
  /** على الفون: main العنوان، end على الشمال، hide مش بيظهر، bit جنب بعض في سطر واحد، والعادي سطر باسم العمود */
  sm?: "main" | "end" | "hide" | "row" | "bit";
  end?: boolean;
};
export type Act<T> = { t: string; I: typeof PiCheckBold; go: (r: T) => void; bad?: boolean; if?: (r: T) => boolean };
export function Table<T>({ rows, cols, id, go, acts, size = 12, empty, sel, setSel, first, dim, busy }: {
  rows: T[]; cols: Col<T>[]; id: (r: T) => string | number; go?: (r: T) => void; acts?: Act<T>[]; size?: number; empty?: ReactNode;
  sel?: Set<string | number>; setSel?: (s: Set<string | number>) => void; first?: { i: number; up: boolean }; dim?: (r: T) => boolean; busy?: boolean;
}) {
  const [sort, setSort] = useState<{ i: number; up: boolean } | null>(first || null), [page, setPage] = useState(0), top = useRef<HTMLDivElement>(null);
  const list = useMemo(() => { const f = sort && cols[sort.i]?.by; if (!f) return rows; const k = sort!.up ? 1 : -1; return [...rows].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === "string" || typeof y === "string" ? String(x).localeCompare(String(y), "ar") : x - y) * k; }); }, [rows, sort, cols]);
  const last = Math.max(0, Math.ceil(list.length / size) - 1), at = Math.min(page, last), show = list.slice(at * size, at * size + size);
  useEffect(() => { setPage(0); }, [rows.length]);
  const turn = (d: number) => { setPage(at + d); top.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  const grid = `${setSel ? "44px " : ""}${cols.filter((c) => c.min !== "xl" && c.min !== "lg").map((c) => c.w || "minmax(0,1fr)").join(" ")}${acts ? " 48px" : ""}`, full = (m: "lg" | "xl") => `${setSel ? "44px " : ""}${cols.filter((c) => m === "xl" || c.min !== "xl").map((c) => c.w || "minmax(0,1fr)").join(" ")}${acts ? " 48px" : ""}`;
  const all = !!sel && show.length > 0 && show.every((r) => sel.has(id(r)));
  const flip = (k: string | number) => { const s = new Set(sel); if (!s.delete(k)) s.add(k); setSel!(s); };
  if (busy) return <Bones />;
  if (!rows.length) return <>{empty || <Empty t="مفيش حاجة هنا" />}</>;
  return (
    <div ref={top} role="table" className="ip-t scroll-mt-28" style={{ ["--g" as string]: grid, ["--gl" as string]: full("lg"), ["--gx" as string]: full("xl") }}>
      <div role="row" className="ip-tr ip-th is-m max-md:!hidden">
        {setSel && <Check on={all} label="اختار كل الصفحة" flip={() => { const s = new Set(sel); show.forEach((r) => (all ? s.delete(id(r)) : s.add(id(r)))); setSel(s); }} />}
        {cols.map((c, i) => <span key={c.h + i} role="columnheader" aria-sort={sort?.i === i ? (sort.up ? "ascending" : "descending") : undefined} className={`${c.min ? `ip-${c.min}` : ""} ${c.end ? "text-left" : ""}`}>{c.by ? <button type="button" onClick={() => setSort(sort?.i === i ? (sort.up ? { i, up: false } : null) : { i, up: true })} className={`inline-flex items-center gap-1.5 ${sort?.i === i ? "ip-srt" : ""}`}>{c.h}{sort?.i === i && (sort.up ? <PiArrowUpBold size={13} /> : <PiArrowDownBold size={13} />)}</button> : c.h}</span>)}
        {acts && <span />}
      </div>
      <div role="rowgroup" className="space-y-1.5">
        {show.map((r, i) => { const k = id(r); return (
          <div key={k} role="row" onClick={go ? (e) => { if (!(e.target as HTMLElement).closest("button, a, input, select, label")) go(r); } : undefined} className={`ip-tr ip-row ${go ? "cursor-pointer" : ""} ${sel?.has(k) ? "ip-row--on" : ""} ${dim?.(r) ? "ip-dim" : ""}`}>
            {setSel && <Check on={!!sel?.has(k)} label="اختار" flip={() => flip(k)} />}
            {cols.map((c, j) => <span key={j} role="cell" data-h={c.h} className={`ip-c ip-c--${c.sm || (j === 0 ? "main" : "row")} ${c.min ? `ip-${c.min}` : ""} ${c.end ? "md:text-left" : ""}`}>{go && j === 0 ? <button type="button" onClick={() => go(r)} className="block w-full min-w-0 text-right">{c.cell(r, at * size + i)}</button> : c.cell(r, at * size + i)}</span>)}
            {acts && <Menu items={acts.filter((a) => !a.if || a.if(r)).map((a) => ({ ...a, go: () => a.go(r) }))} />}
          </div>); })}
      </div>
      {last > 0 && <div className="mt-3 flex items-center justify-between gap-3 px-1"><span className="is-m text-[15px] font-bold tabular-nums">{at * size + 1} لـ {Math.min(list.length, at * size + size)} من {num(list.length)}</span><span className="flex items-center gap-1.5"><Btn small I={PiCaretRightBold} label="الصفحة اللي قبلها" disabled={!at} onClick={() => turn(-1)} className="ip-btn--in" /><b className="px-2 text-[15px] font-black tabular-nums">{at + 1} / {last + 1}</b><Btn small I={PiCaretLeftBold} label="الصفحة اللي بعدها" disabled={at === last} onClick={() => turn(1)} className="ip-btn--in" /></span></div>}
    </div>
  );
}
export const Check = ({ on, flip, label }: { on: boolean; flip: () => void; label: string }) => <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={flip} className={`ip-check flex h-7 w-7 items-center justify-center rounded-[9px] ${on ? "ip-check--on" : ""}`}>{on && <PiCheckBold size={16} />}</button>;

/** قايمة الثلاث نقط: بتتفتح فوق كل حاجة فمبتتقصش جوه الجدول */
export function Menu({ items, label = "خيارات" }: { items: { t: string; I: typeof PiCheckBold; go: () => void; bad?: boolean }[]; label?: string }) {
  const b = useRef<HTMLButtonElement>(null), [at, setAt] = useState<{ x: number; y: number; up: boolean } | null>(null);
  useEffect(() => { if (!at) return; const off = (e: Event) => { if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return; setAt(null); }; window.addEventListener("scroll", off, true); window.addEventListener("resize", off); window.addEventListener("keydown", off); return () => { window.removeEventListener("scroll", off, true); window.removeEventListener("resize", off); window.removeEventListener("keydown", off); }; }, [at]);
  if (!items.length) return <span />;
  const open = () => { const r = b.current!.getBoundingClientRect(), h = items.length * 48 + 16, up = r.bottom + h > window.innerHeight - 12 && r.top > h; setAt({ x: Math.min(Math.max(10, r.left), window.innerWidth - 230), y: up ? r.top - 6 : r.bottom + 6, up }); };
  return (
    <span className="ip-menu flex justify-end"><button ref={b} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={!!at} onClick={() => (at ? setAt(null) : open())} className="ip-dots flex h-10 w-10 items-center justify-center rounded-full"><PiDotsThreeBold size={25} /></button>
      {createPortal(<AnimatePresence>{at && <><i className="fixed inset-0 z-[118]" onPointerDown={() => setAt(null)} /><motion.div role="menu" dir="rtl" initial={{ opacity: 0, scale: 0.94, y: at.up ? "-100%" : 0 }} animate={{ opacity: 1, scale: 1, y: at.up ? "-100%" : 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16, ease: EASE }} className="ip-pop fixed z-[119] w-[220px] rounded-[22px] p-2" style={{ left: at.x, top: at.y, transformOrigin: at.up ? "bottom left" : "top left" }}>{items.map((x) => <button key={x.t} type="button" role="menuitem" onClick={() => { setAt(null); x.go(); }} className={`flex h-12 w-full items-center gap-3 rounded-[15px] px-3.5 text-[16px] font-extrabold ${x.bad ? "ip-hot" : ""}`}><x.I size={21} className="shrink-0" /> {x.t}</button>)}</motion.div></>}</AnimatePresence>, document.body)}
    </span>
  );
}

/* ───────── نافذة ───────── */
export function Sheet({ title, onClose, children, foot, wide, form }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode; wide?: boolean; form?: () => void }) {
  const box = useRef<HTMLDivElement>(null), out = useRef(onClose); out.current = onClose;
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null, el = box.current;
    if (window.innerWidth > 767) (el?.querySelector<HTMLElement>("[data-first], input:not([type=hidden]), textarea, select") || el)?.focus(); else el?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-ask]")) out.current(); };
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); old?.focus?.(); };
  }, []);
  const In = <><div className="flex shrink-0 items-center justify-between gap-4 px-5 pb-2 pt-4 md:px-7 md:pt-6"><h2 className="min-w-0 text-[22px] font-black leading-[1.5] md:text-[24px]">{title}</h2><button type="button" onClick={onClose} aria-label="اقفل" className="ip-x flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiXBold size={18} /></button></div><div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-1 md:px-7">{children}</div>{foot && <div className="ip-foot flex shrink-0 flex-wrap items-center gap-2.5 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pb-6">{foot}</div>}</>;
  return createPortal(
    <MotionConfig reducedMotion="user"><motion.div dir="rtl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onPointerDown={(e) => e.target === e.currentTarget && onClose()} className="is ip-dim-bg fixed inset-0 z-[100] flex items-end justify-center md:items-center md:p-6">
      <motion.div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} initial={{ y: 46 }} animate={{ y: 0 }} transition={{ duration: 0.3, ease: EASE }} className={`ip-sheet flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[32px] outline-none md:max-h-[88dvh] md:rounded-[34px] ${wide ? "md:max-w-[820px]" : "md:max-w-[560px]"}`}>
        {form ? <form onSubmit={(e) => { e.preventDefault(); form(); }} className="flex min-h-0 flex-1 flex-col">{In}</form> : In}
      </motion.div>
    </motion.div></MotionConfig>, document.body);
}
/** سؤال تأكيد: if (await ask({...})) */
type AskT = { t: string; s?: string; yes?: string; bad?: boolean };
let put: ((a: (AskT & { done: (v: boolean) => void }) | null) => void) | null = null;
export const ask = (a: AskT) => new Promise<boolean>((done) => { if (put) put({ ...a, done }); else done(window.confirm(`${a.t}\n${a.s || ""}`)); });
export function AskHost() {
  const [a, setA] = useState<(AskT & { done: (v: boolean) => void }) | null>(null), yes = useRef<HTMLButtonElement>(null);
  useEffect(() => { put = setA; return () => { put = null; }; }, []);
  const end = (v: boolean) => { a?.done(v); setA(null); };
  useEffect(() => { if (!a) return; yes.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") { a.done(false); setA(null); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [a]);
  return createPortal(<AnimatePresence>{a && <motion.div data-ask="" dir="rtl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onPointerDown={(e) => e.target === e.currentTarget && end(false)} className="is ip-dim-bg fixed inset-0 z-[130] flex items-center justify-center p-5"><motion.div role="alertdialog" aria-modal="true" aria-label={a.t} initial={{ scale: 0.94 }} animate={{ scale: 1 }} transition={{ duration: 0.22, ease: EASE }} className="ip-sheet w-full max-w-[430px] rounded-[32px] p-6 text-center md:p-7"><h2 className="text-[23px] font-black leading-[1.5]">{a.t}</h2>{a.s && <p className="is-m mt-1 text-[16.500px] font-bold leading-[1.8]">{a.s}</p>}<div className="mt-6 grid grid-cols-2 gap-2.5"><button ref={yes} type="button" onClick={() => end(true)} className={`ip-btn h-[52px] rounded-full text-[17px] font-black ${a.bad ? "ip-btn--bad" : "ip-btn--pri"}`}>{a.yes || "أيوه"}</button><button type="button" onClick={() => end(false)} className="ip-btn ip-btn--soft h-[52px] rounded-full text-[17px] font-black">لأ</button></div></motion.div></motion.div>}</AnimatePresence>, document.body);
}

/* ───────── رسمة أعمدة بتتداس ───────── */
export function Columns({ data, at, setAt, h = 180, fmt }: { data: { k: string; t: string; v: number; say?: string }[]; at: number; setAt: (i: number) => void; h?: number; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((x) => x.v));
  return <div className="flex items-end gap-1 md:gap-2" style={{ height: h }}>{data.map((x, i) => <button key={x.k} type="button" onClick={() => setAt(i)} onMouseEnter={() => setAt(i)} aria-pressed={i === at} aria-label={x.say || `${x.t}: ${fmt ? fmt(x.v) : x.v}`} className="ip-col flex h-full min-w-0 flex-1 flex-col justify-end gap-2"><motion.i initial={{ height: "3%" }} animate={{ height: `${Math.max(3, (x.v / max) * 100)}%` }} transition={{ duration: 0.65, delay: i * 0.02, ease: EASE }} className={`block min-h-0 w-full rounded-[8px] md:rounded-[11px] ${i === at ? "bg-[#EACD2C]" : "ip-colb"}`} /><span className={`whitespace-nowrap text-center text-[12.500px] font-extrabold tabular-nums tracking-tight md:text-[14px] ${i === at ? "text-[#EACD2C]" : ""}`}>{x.t}</span></button>)}</div>;
}

export const KitStyle = () => <style>{`
  .ip-h { color: #6323E6; } html.dark .ip-h { color: #FFFFFF; }
  .ip-card { background: var(--card); --f: var(--in); } .ip-in { background: var(--in); } .ip-pur { background: #6323E6; } html.dark .ip-pur { background: #4E18BF; } .ip-ink { background: #17112B; } html.dark .ip-ink { background: #1B1B20; } .ip-yel { background: #EACD2C; }
  .ip-hot { color: #C2321F; } html.dark .ip-hot { color: #F87171; } .ip-good { color: #157A4C; } html.dark .ip-good { color: #4ADE80; } .ip-line { border-top: 1.5px solid var(--line); } .ip-pri { color: #6323E6; } html.dark .ip-pri { color: #EACD2C; }
  .ip-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } @media (min-width: 768px) { .ip-stats { grid-template-columns: repeat(min(3, var(--n)), minmax(0, 1fr)); } } @media (min-width: 1100px) { .ip-stats { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); } } @media (max-width: 767px) { .ip-stats:not(.ip-stats--3) > :last-child:nth-child(odd) { grid-column: span 2; } .ip-stats--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } .ip-stats--3 .ip-stat { padding-inline: 10px; } .ip-stats--3 dd:first-of-type { font-size: 23px; } }
  .ip-stat { transition: background-color .2s; } .ip-stat--go { cursor: pointer; } @media (hover: hover) { .ip-stat--go:hover { background: var(--hov); } } .ip-stat--on, .ip-stat--on:hover { background: #6323E6 !important; color: #FFFFFF; } .ip-stat--on * { color: #FFFFFF !important; } html.dark .ip-stat--on { background: #4E18BF !important; }
  .ip-btn { transition: background-color .2s, transform .25s cubic-bezier(.34,1.56,.64,1); } .ip-btn:active { transform: scale(.96); } .ip-btn:disabled { opacity: .45; }
  .ip-btn--pri { background: #6323E6; color: #FFFFFF; } .ip-btn--pri:not(:disabled):hover { background: #5219C8; } .ip-btn--yel { background: #EACD2C; color: #17112B; } .ip-btn--yel:not(:disabled):hover { background: #DDBF1F; } .ip-btn--bad { background: #D13B2E; color: #FFFFFF; } .ip-btn--soft { background: var(--card); color: var(--t); } .ip-btn--soft:not(:disabled):hover { background: var(--hov); } :is(.ip-card, .ip-sheet) .ip-btn--soft, .ip-btn--in { background: var(--in); } .ip-sheet .ip-btn--soft { background: var(--card); } html.dark .ip-sheet .ip-btn--soft { background: #2A2A30; }
  .ip-field { background: var(--card); color: var(--t); } .ip-card .ip-field { background: var(--in); } .ip-field:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .ip-field:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; } .ip-field :is(input, select):focus-visible { outline: none !important; } .ip-field input::placeholder { color: var(--m); opacity: 1; } .ip-pick--on { background: #17112B !important; color: #FFFFFF; } html.dark .ip-pick--on { background: #F5F5F7 !important; color: #17112B; } .ip-pick option { background: #FFFFFF; color: #17112B; } html.dark .ip-pick option { background: #232328; color: #F5F5F7; }
  .ip-inp { display: block; width: 100%; min-height: 50px; border-radius: 17px; background: var(--card) !important; color: var(--t); padding: 10px 16px; font-size: 16.5px; font-weight: 700; outline: none; } .ip-card .ip-inp { background: var(--in) !important; } html.dark .ip-sheet .ip-inp { background: #26262C !important; } .ip-inp:focus { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .ip-inp:focus { box-shadow: inset 0 0 0 2.5px #EACD2C; } .is .ip-inp:focus-visible { outline: none; } textarea.ip-inp { line-height: 1.8; resize: vertical; } html.dark .ip-inp { color-scheme: dark; } .ip-inp::placeholder { color: var(--m); opacity: 1; }
  .ip-chip { color: var(--t); background: var(--card); } .ip-card .ip-chip { background: var(--in); } .ip-chip:hover { background: var(--hov); } .ip-chip--on { color: #FFFFFF; } html.dark .ip-chip--on { color: #17112B; } .ip-pill { background: #17112B; } html.dark .ip-pill { background: #EACD2C; } .ip-off { background: #B9B9C1; } html.dark .ip-off { background: #45454E; }
  .ip-tag--good { background: #DDF3E7; color: #0F6A40; } .ip-tag--warn { background: #FBF1BF; color: #6B5800; } .ip-tag--bad { background: #FBE1DD; color: #A32517; } .ip-tag--pri { background: #6323E6; color: #FFFFFF; } .ip-tag--mute { background: var(--card); color: var(--m); } .ip-row .ip-tag--mute { background: var(--card); }
  html.dark .ip-tag--good { background: #12382A; color: #6EE7B0; } html.dark .ip-tag--warn { background: #3A330E; color: #F3DE6B; } html.dark .ip-tag--bad { background: #3D1713; color: #FCA5A5; } html.dark .ip-row .ip-tag--mute { background: #33333A; color: #C9C9D1; } html.dark .ip-tag--pri { background: #4E18BF; }
  html.dark .ip-av-ink { background: #35108A !important; } .ip-track { background: var(--line); } html.dark .ip-row .ip-track { background: #3A3A42; } .ip-fill { background: #6323E6; } html.dark .ip-fill { background: #EACD2C; } .ip-art { color: #6323E6; } html.dark .ip-art { color: #F5F5F7; }
  .ip-check { background: var(--card); box-shadow: inset 0 0 0 2px var(--line); color: #FFFFFF; } .ip-th .ip-check { background: var(--in); } html.dark .ip-check { box-shadow: inset 0 0 0 2px #4A4A54; } .ip-check--on, .ip-th .ip-check--on { background: #6323E6 !important; box-shadow: none !important; } .ip-dots:hover { background: var(--card); } html.dark .ip-dots:hover { background: #33333A; }
  .ip-pop, .ip-sheet { --card: #F4F4F5; --in: #FFFFFF; --m: #5D5D66; --hov: #EBEBED; --t: #17112B; background: #FFFFFF; color: #17112B; } .ip-pop { box-shadow: 0 18px 50px -12px rgba(23,17,43,.32), 0 0 0 1px rgba(23,17,43,.06); } .ip-pop button:hover { background: #F4F4F5; } html.dark :is(.ip-pop, .ip-sheet) { --card: #232328; --in: #2A2A30; --m: #A3A3AD; --hov: #2F2F36; --t: #F5F5F7; background: #18181C; color: #F5F5F7; } html.dark .ip-pop { box-shadow: 0 18px 50px -12px #000, 0 0 0 1px #33333A; } html.dark .ip-pop button:hover { background: #26262C; } .ip-dim-bg { background: rgba(10,8,18,.62) !important; } .ip-x { background: var(--card); } .ip-x:hover { background: var(--hov); }
  /* الجدول */
  .ip-tr { display: grid; grid-template-columns: var(--g); align-items: center; gap: 0 16px; } .ip-th { padding: 4px 16px 10px; font-size: 15px; font-weight: 800; } .ip-th button { font-weight: 800; } .ip-th button:hover, .ip-srt { color: var(--t); }
  .ip-row { background: var(--in); border-radius: 20px; min-height: 66px; padding: 10px 16px; font-size: 16px; font-weight: 700; transition: background-color .2s, transform .3s cubic-bezier(.22,.8,.24,1), box-shadow .2s; } .ip-c { min-width: 0; } .ip-t .ip-row--on { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .ip-t .ip-row--on { box-shadow: inset 0 0 0 2.5px #EACD2C; } .ip-dim > :not(.ip-menu) { opacity: .5; }
  @media (hover: hover) and (min-width: 768px) { .ip-row.cursor-pointer:hover { transform: translateX(-5px); box-shadow: inset -5px 0 0 #EACD2C; } }
  @media (min-width: 768px) and (max-width: 1099px) { .ip-lg, .ip-xl { display: none; } } @media (min-width: 1100px) and (max-width: 1399px) { .ip-tr { grid-template-columns: var(--gl); } .ip-xl { display: none; } } @media (min-width: 1400px) { .ip-tr { grid-template-columns: var(--gx); } }
  @media (max-width: 767px) { .ip-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 12px 14px; position: relative; } .ip-row > .ip-check { order: 0; } .ip-c--main { flex: 1 1 0; order: 1; } .ip-c--end { order: 2; flex-shrink: 0; } .ip-row > .ip-menu { order: 3; margin-left: -8px; } .ip-c--row { order: 4; display: flex; flex: 1 1 100%; align-items: center; justify-content: space-between; gap: 14px; font-size: 15.5px; } .ip-c--row::before { content: attr(data-h); color: var(--m); flex-shrink: 0; } .ip-c--bit { order: 3; font-size: 15px; } .ip-row:has(> .ip-c--bit) > .ip-menu { order: 2; } .ip-row > .ip-c--bit { flex: none; } .ip-c--hide, .ip-c--row:empty { display: none; } .ip-row::after { content: ""; order: 2; flex: 0 0 100%; height: 0; } .ip-row:not(:has(> .ip-c--bit))::after { display: none; } }
  .ip-colb { background: #4A4268; transition: background-color .2s; } html.dark .ip-colb { background: #45454E; } .ip-pur .ip-colb { background: #8A57F0; } html.dark .ip-pur .ip-colb { background: #7A4BE0; } @media (hover: hover) { .ip-col:hover .ip-colb { background: #6A618B; } }
  @media (prefers-reduced-motion: no-preference) { .ip-b1, .ip-b2 { animation: ip-b 2.6s ease-in infinite; } .ip-b2 { animation-delay: 1.1s; } } @keyframes ip-b { 0% { opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-34px); opacity: 0; } }
`}</style>;
