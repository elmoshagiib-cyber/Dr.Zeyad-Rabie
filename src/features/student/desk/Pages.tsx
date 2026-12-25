/** محتوى صفحات لوحة الطالب على التابلت والكمبيوتر. البيانات بتيجي من الصفحة نفسها */
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowLeftBold, PiCaretDownBold, PiCheckBold, PiCheckFatFill, PiClockCountdownFill, PiCrownFill, PiExamFill, PiFilmSlateFill, PiHourglassMediumFill, PiMegaphoneFill, PiNotePencilFill, PiPlayFill, PiPushPinFill, PiQrCodeBold, PiSwordFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { Flask } from "@/components/ui/ChemDoodles";
import { readCache } from "@/lib/cached";
import { dueLabel, type WorkItem } from "@/lib/studentWork";
import { COURSE_CATEGORIES } from "@/lib/courseCategories";
import CourseTile from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import { Bones, Chips, day, Desk, EASE, Fill, H2, Nothing, Panel, Ring } from "./kit";

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
const src = (t?: string | null) => (t ? (/^https?:\/\//i.test(t) ? t : `${R2}/${t}`) : "");
const Go = ({ children, onClick, tone = "y" }: { children: ReactNode; onClick: () => void; tone?: "y" | "p" | "w" }) => <button type="button" onClick={onClick} className={`dk-press inline-flex h-[56px] shrink-0 items-center gap-3 rounded-full px-6 text-[17px] md:px-8 md:text-[17.5px] font-black ${tone === "y" ? "bg-[#EACD2C] text-[#17112B]" : tone === "w" ? "bg-white text-[#17112B]" : "dk-btn"}`}>{children}</button>;
const More = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} className="dk-chip mx-auto mt-5 block h-12 rounded-full px-8 text-[16px] font-black">هات كمان</button>;

/** نرجع لصفحة فتحناها قبل كده: آخر نسخة بتظهر على طول لحد ما الجديد يوصل، من غير مربعات تحميل */
const kept: Record<string, Record<string, unknown>> = {};
function keep<P extends object>(name: string, View: ComponentType<P>, busy: (p: P) => boolean) {
  return function Kept(p: P) {
    const { user } = useApp();
    const key = `${name}:${user?.studentId}`, wait = busy(p);
    useEffect(() => { if (!wait) kept[key] = p as Record<string, unknown>; });
    const old = wait ? kept[key] : null;
    return <View {...p} {...(old ? Object.fromEntries(Object.entries(old).filter(([, v]) => typeof v !== "function")) : null)} />;
  };
}

/* ───────── لوحتي ───────── */
type Week = { day: string; current: number; previous: number }[];
const SHORT: Record<string, string> = { "الأحد": "حد", "الإثنين": "اتنين", "الثلاثاء": "تلات", "الأربعاء": "أربع", "الخميس": "خميس", "الجمعة": "جمعة", "السبت": "سبت" };
function HomeView({ loading, done, total, courses, views, seconds, exams, week, scores }: { loading: boolean; done: number; total: number; courses: number; views: number; seconds: number; exams: number; week: Week; scores: { day: string; score: number }[] }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const last = readCache<{ lessonId: string; courseId: string; title: string }[] | null>(`last:${user?.studentId}`)?.[0];
  const pct = total ? Math.round((done / total) * 100) : 0, max = Math.max(1, ...week.flatMap((d) => [d.current, d.previous]));
  const w = week.length ? [week[6], ...week.slice(0, 6)] : [], s = scores.length ? [scores[6], ...scores.slice(0, 6)] : [], any = s.some((d) => d.score > 0), now = w.reduce((a, d) => a + d.current, 0), was = w.reduce((a, d) => a + d.previous, 0);
  const h = Math.floor(seconds / 3600), m = Math.round((seconds % 3600) / 60);
  if (loading) return <Desk><div className="dk-card h-[290px] animate-pulse rounded-[36px]" /><div className="mt-5 grid gap-5 md:grid-cols-2"><Bones n={1} h={280} /><Bones n={1} h={280} /></div></Desk>;
  return (
    <Desk className="dk-in space-y-5 lg:space-y-6">
      <Panel className="px-5 py-6 md:px-8 md:py-7 lg:px-11">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          <div className="min-w-0">
            <span className="block text-[16px] font-extrabold leading-[1.7] md:text-[18px]">{total ? `خلّصت ${done} من ${total} درس` : "لسه مفيش دروس معاك"}</span>
            <b className="block text-[clamp(31px,4.4vw,60px)] font-black leading-[1.4]">{pct >= 100 ? <>خلّصت {kashida("المنهج", 1)}</> : pct >= 50 ? <>عدّيت {kashida("النص", 1)}</> : pct > 0 ? <>ماشي {kashida("كويس", 1)}</> : <>يلا {kashida("نبدأ", 1)}</>}</b>
            <div className="mt-5"><Go onClick={() => navigate(last ? `/courses/${last.courseId}?lesson=${last.lessonId}` : "/dashboard/courses")}><PiPlayFill size={18} />{last ? <><span className="whitespace-nowrap md:hidden">كمّل الدرس</span><span className="hidden max-w-[340px] truncate md:block">كمّل {last.title}</span></> : "افتح كورساتك"}</Go></div>
          </div>
          <div className="relative shrink-0"><Fill v={pct} className="h-[148px] md:h-[210px] lg:h-[236px]" /><b className="absolute inset-x-0 bottom-[17%] text-center text-[25px] font-black tabular-nums md:text-[34px] text-[#17112B]">{pct > 34 ? `${pct}%` : ""}</b>{pct <= 34 && <b className="absolute inset-x-0 bottom-[42%] text-center text-[25px] font-black tabular-nums md:text-[34px]">{pct}%</b>}</div>
        </div>
      </Panel>
      <dl className="dk-card grid grid-cols-2 gap-y-5 rounded-[30px] py-6 md:grid-cols-4">
        {[[h ? `${h} س` : `${m} د`, h && m ? `و${m} دقيقة مذاكرة` : "مذاكرة"], [views, "مرة فتحت فيديو"], [exams, "امتحان خلّصته"], [courses, "كورس معاك"]].map(([n, t], i) => <div key={i} className={`px-3 text-center ${i ? (i === 2 ? "dk-sep dk-sep-m" : "dk-sep") : ""}`}><dt className="dk-p text-[clamp(28px,3vw,40px)] font-black leading-[1.35] tabular-nums">{n}</dt><dd className="dk-m text-[15.5px] font-extrabold leading-[1.7]">{t}</dd></div>)}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        <section className="dk-card rounded-[30px] p-5 md:rounded-[34px] md:p-7">
          <H2 side={<span className="dk-m text-[15.5px] font-extrabold">{now > was ? `أكتر من اللي فات بـ ${now - was}` : now === was ? "زي اللي فات" : `أقل من اللي فات بـ ${was - now}`}</span>}>دروس الأسبوع</H2>
          <div className="flex h-[190px] items-end gap-1.5 md:gap-3">{w.map((d, i) => <div key={d.day} className="flex h-full flex-1 flex-col justify-end text-center"><div className="flex flex-1 items-end justify-center gap-[5px]">{([["dk-bar2", d.previous], ["dk-bar", d.current]] as const).map(([c, v], q) => <motion.i key={q} title={`${v} درس`} initial={{ height: 0 }} animate={{ height: `${Math.max(v ? 14 : 4, (v / max) * 100)}%` }} transition={{ duration: 0.7, delay: 0.12 + i * 0.04, ease: EASE }} className={`${c} block w-[clamp(9px,1.300vw,18px)] rounded-full`} />)}</div><span className="dk-m mt-2.5 text-[13.5px] font-extrabold">{SHORT[d.day]}</span></div>)}</div>
          <p className="dk-m mt-4 flex gap-5 text-[14px] font-bold"><span className="flex items-center gap-2"><i className="dk-bar block h-3 w-3 rounded-full" /> الأسبوع ده</span><span className="flex items-center gap-2"><i className="dk-bar2 block h-3 w-3 rounded-full" /> اللي فات</span></p>
        </section>
        <section className="dk-card flex flex-col rounded-[30px] p-5 md:rounded-[34px] md:p-7">
          <H2 side={<button type="button" onClick={() => navigate("/dashboard/exams")} className="dk-p flex items-center gap-2 text-[15.5px] font-black">كل النتايج <PiArrowLeftBold size={14} /></button>}>درجات الأسبوع</H2>
          {any ? <div className="flex min-h-[190px] flex-1 items-end gap-1.5 md:gap-3">{s.map((d, i) => <div key={d.day} className="flex h-full flex-1 flex-col justify-end text-center">{d.score > 0 && <b className="dk-t mb-1.5 text-[15px] font-black tabular-nums">{d.score}%</b>}<motion.i initial={{ height: 0 }} animate={{ height: d.score ? `${d.score * 0.72}%` : 8 }} transition={{ duration: 0.7, delay: 0.12 + i * 0.04, ease: EASE }} className={`mx-auto block w-full max-w-[46px] rounded-[14px] ${d.score ? "bg-[#EACD2C]" : "dk-track"}`} /><span className="dk-m mt-2.5 text-[13.5px] font-extrabold">{SHORT[d.day]}</span></div>)}</div>
            : <div className="flex flex-1 flex-col items-center justify-center text-center"><b className="dk-t text-[21px] font-black leading-[1.7]">ماامتحنتش الأسبوع ده</b><p className="dk-m mb-4 text-[16px] font-bold">امتحان واحد هيعرّفك واقف فين</p><Go tone="p" onClick={() => navigate("/dashboard/exams")}>شوف الامتحانات</Go></div>}
        </section>
      </div>
      <style>{`@media (max-width: 767px) { .dk .dk-sep-m { border: 0; } } .dk-sep { border-right: 1.5px solid #E2E2E6; } html.dark .dk-sep { border-right-color: #2B2B31; }`}</style>
    </Desk>
  );
}

/* ───────── كورساتي ───────── */
function CoursesView({ loading, enrolled, browse, done }: { loading: boolean; enrolled: any[]; browse: any[]; done: Set<string> }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("mine");
  const mine = new Set(enrolled.map((c) => String(c.id))), rest = browse.filter((c) => !mine.has(String(c.id)));
  const cats = COURSE_CATEGORIES.filter((k) => rest.some((c) => c.category === k.value) || enrolled.some((c) => c.category === k.value));
  const tabs: [string, string, number?][] = [["mine", "كورساتي", enrolled.length], ["rest", "كورسات تانية", rest.length], ...(cats.length > 1 ? cats.map((k) => [k.value, k.label] as [string, string]) : [])];
  const own = tab === "mine" ? enrolled : tab === "rest" ? [] : enrolled.filter((c) => c.category === tab), other = tab === "mine" ? [] : tab === "rest" ? rest : rest.filter((c) => c.category === tab);
  if (loading) return <Desk><div className="grid gap-6 md:grid-cols-2"><Bones n={1} h={380} /><Bones n={1} h={380} /></div></Desk>;
  return (
    <Desk className="dk-in">
      <Chips value={tab} onChange={setTab} items={tabs} />
      <div key={tab} className="mt-6">
        {tab === "mine" && !enrolled.length ? <Nothing title="لسه مفيش كورسات" text="شوف كورسات صفّك واختار اللي تبدأ بيه."><Go onClick={() => setTab("rest")}>شوف الكورسات</Go></Nothing> : !own.length && !other.length ? <p className="dk-m py-20 text-center text-[19px] font-bold">مفيش كورسات هنا دلوقتي</p> : null}
        {own.length > 0 && <div className={`grid gap-5 lg:gap-6 ${own.length > 1 ? "md:grid-cols-2" : ""}`}>
          {own.map((c, i) => {
            const vids = (c.course_sections || []).flatMap((s: any) => (s.course_items || []).filter((x: any) => x.type === "video")), d = vids.filter((v: any) => done.has(String(v.id))).length, p = vids.length ? Math.round((d / vids.length) * 100) : 0, one = own.length === 1;
            return (
              <motion.button key={c.id} type="button" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, delay: i * 0.06, ease: EASE }} onClick={() => navigate(`/courses/${c.id}`)} className={`dk-card group rounded-[34px] p-3 text-right ${one ? "grid w-full items-center gap-4 lg:grid-cols-[1.25fr_1fr]" : "flex flex-col"}`}>
                <span className="dk-in2 relative block aspect-[16/9] overflow-hidden rounded-[25px]"><span aria-hidden className="dk-m absolute inset-0 m-auto h-20 w-20 opacity-30"><Flask /></span>{src(c.thumbnail) && <img src={src(c.thumbnail)} alt="" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
                <span className="block px-2.5 pb-2.5 pt-4 md:px-4 md:pb-4 md:pt-5">
                  <b className={`dk-t line-clamp-2 block font-black leading-[1.5] ${one ? "text-[26px] md:text-[34px]" : "text-[23px] md:text-[25px]"}`}>{c.title}</b>
                  <span className="dk-m block text-[16px] font-bold leading-[1.7]">{vids.length ? `خلّصت ${d} من ${vids.length} محاضرة` : "المحاضرات هتنزل قريب"}</span>
                  <span className="mt-4 flex items-center gap-4"><span className="dk-track block h-[12px] flex-1 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }} className="dk-bar block h-full rounded-full" /></span><b className="dk-t text-[18px] font-black tabular-nums">{p}%</b></span>
                  <span className="dk-btn mt-5 flex h-[56px] items-center justify-center gap-3 rounded-full text-[18px] font-black">{p >= 100 ? "راجعه تاني" : d ? "كمّل" : "ابدأ"} <PiArrowLeftBold size={18} className="transition-transform duration-300 group-hover:-translate-x-1.5" /></span>
                </span>
              </motion.button>
            );
          })}
        </div>}
        {other.length > 0 && <div className={`grid gap-5 md:grid-cols-2 ${own.length ? "mt-6" : ""} ${other.length > 2 ? "xl:grid-cols-3" : ""}`}>{other.map((c, i) => <CourseTile key={c.id} c={c} i={i} />)}</div>}
      </div>
      <WebStyle />
    </Desk>
  );
}

/* ───────── الواجبات ───────── */
type HwState = "not_submitted" | "submitted" | "corrected";
function HomeworkView({ loading, list, state }: { loading: boolean; list: any[]; state: (h: any) => HwState }) {
  const navigate = useNavigate();
  const [f, setF] = useState<"all" | HwState>("all"), [show, setShow] = useState(10);
  const n = (s: HwState) => list.filter((h) => state(h) === s).length, wait = n("not_submitted"), sent = n("submitted"), ok = n("corrected");
  const graded = list.filter((h) => state(h) === "corrected"), pc = (h: any) => Math.round((h.submission.grade / (h.total_score || 100)) * 100), avg = graded.length ? Math.round(graded.reduce((a, h) => a + pc(h), 0) / graded.length) : null;
  const rows = useMemo(() => list.filter((h) => f === "all" || state(h) === f).sort((a, b) => Number(state(a) !== "not_submitted") - Number(state(b) !== "not_submitted") || (state(a) === "not_submitted" ? +new Date(a.due_date || 8e15) - +new Date(b.due_date || 8e15) : 0)), [list, f]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Desk><Bones n={4} /></Desk>;
  if (!list.length) return <Desk><Nothing title="مفيش واجبات" text="أول ما المستر ينزّل واجب في كورس معاك هتلاقيه هنا." /></Desk>;
  return (
    <Desk className="dk-in">
      <Panel className="px-5 py-6 md:px-8 md:py-7 lg:px-10">
        <div className="flex gap-5 max-md:flex-col md:items-center md:gap-8">
          <div className="min-w-0 flex-1">
            <b className="block text-[clamp(30px,3.4vw,44px)] font-black leading-[1.45]">{wait ? <>{wait === 1 ? "واجب واحد" : wait === 2 ? "واجبين" : wait <= 10 ? `${wait} واجبات` : `${wait} واجب`} {kashida("مستنيك", 1)}</> : <>خلّصت كل {kashida("واجباتك", 1)}</>}</b>
            <span className="mt-4 flex h-[14px] gap-1.5">{([["#EACD2C", ok], ["#FFFFFF", sent], ["#2E0A75", wait]] as const).filter(([, v]) => v).map(([c, v]) => <motion.i key={c} initial={{ flexGrow: 0 }} animate={{ flexGrow: v }} transition={{ duration: 0.8, ease: EASE }} className="block rounded-full" style={{ background: c, flexBasis: 14 }} />)}</span>
            <span className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[16px] font-extrabold">{([["#EACD2C", ok, "اتصحّح"], ["#FFFFFF", sent, "مستني التصحيح"], ["#2E0A75", wait, "لسه عليك"]] as const).map(([c, v, t]) => <span key={t} className="flex items-center gap-2.5"><i className="block h-3 w-3 rounded-full" style={{ background: c }} />{v} {t}</span>)}</span>
          </div>
          {avg !== null && <div className="shrink-0 max-md:order-first max-md:flex max-md:items-baseline max-md:gap-3 md:text-center"><b className="block text-[clamp(48px,5.4vw,74px)] font-black leading-[1.15] tabular-nums text-[#EACD2C]">{avg}%</b><span className="text-[16px] font-extrabold">متوسط درجاتك</span></div>}
        </div>
      </Panel>
      <div className="mt-6"><Chips value={f} onChange={(v) => { setF(v); setShow(10); }} items={[["all", "الكل", list.length], ["not_submitted", "لسه عليك", wait], ["submitted", "مستني التصحيح", sent], ["corrected", "اتصحّح", ok]]} /></div>
      <ul className="mt-5 space-y-3">
        {rows.slice(0, show).map((h) => { const s = state(h), d = s === "not_submitted" ? dueLabel(h.due_date) : null; return (
          <li key={h.id}><button type="button" onClick={() => navigate(`/dashboard/homework/${h.course_item_id}`)} className="dk-card dk-row flex w-full items-center gap-3.5 rounded-[26px] p-4 text-right max-md:flex-wrap md:gap-5 md:rounded-[28px] md:p-5">
            {s === "corrected" ? <Ring v={pc(h)} size={68} /> : <span className={`flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full md:h-[68px] md:w-[68px] ${s === "submitted" ? "dk-in2 dk-p" : "bg-[#EACD2C] text-[#17112B]"}`}>{s === "submitted" ? <PiHourglassMediumFill size={32} /> : <PiNotePencilFill size={34} />}</span>}
            <span className="min-w-0 flex-1 max-md:min-w-[calc(100%-90px)]"><b className="dk-t block truncate text-[18.5px] font-black leading-[1.6] md:text-[21px]">{h.title}</b><span className="dk-m block truncate text-[16px] font-bold leading-[1.7]">{h.courseTitle}{s !== "not_submitted" && h.submission?.submitted_at ? `، سلّمته ${day(h.submission.submitted_at)}` : ""}</span></span>
            {d && <span className={`flex items-center gap-2 text-[16px] font-black max-md:flex-1 ${d.tone === "late" ? "dk-low" : "dk-t"}`}><PiClockCountdownFill size={20} />{d.text}</span>}
            {s === "not_submitted" ? <span className="dk-btn flex h-[50px] shrink-0 items-center gap-2.5 rounded-full px-7 text-[17px] font-black">حلّه <PiArrowLeftBold size={16} /></span> : s === "corrected" ? <b className="dk-t shrink-0 text-[19px] font-black tabular-nums"><bdi>{h.submission.grade} / {h.total_score || 100}</bdi></b> : <span className="dk-m shrink-0 text-[16px] font-extrabold">وصل للمستر</span>}
          </button></li>); })}
        {!rows.length && <li className="dk-m py-14 text-center text-[18px] font-bold">مفيش واجبات هنا</li>}
      </ul>
      {show < rows.length && <More onClick={() => setShow(show + 10)} />}
    </Desk>
  );
}

/* ───────── الامتحانات ───────── */
const pctOf = (a: any): number => Math.round(a.percentage != null ? Number(a.percentage) : a.totalQ ? ((Number(a.correct_answers) || 0) / a.totalQ) * 100 : Number(a.score) || 0);
function ExamsView({ loading, todo, attempts }: { loading: boolean; todo: WorkItem[]; attempts: any[] }) {
  const navigate = useNavigate();
  const [show, setShow] = useState(8);
  const line = [...attempts].slice(0, 8).reverse().map(pctOf), avg = attempts.length ? Math.round(attempts.reduce((a, x) => a + pctOf(x), 0) / attempts.length) : 0, best = attempts.length ? Math.max(...attempts.map(pctOf)) : 0;
  const X = (i: number) => (line.length < 2 ? 300 : 570 - (i / (line.length - 1)) * 540), Y = (v: number) => 178 - v * 1.45;
  if (loading) return <Desk><Bones n={4} /></Desk>;
  if (!attempts.length && !todo.length) return <Desk><Nothing title="مفيش امتحانات لسه" text="أول ما ينزل امتحان في كورس معاك هتلاقيه هنا، ونتيجتك بعده على طول." /></Desk>;
  return (
    <Desk className="dk-in space-y-9">
      {attempts.length > 0 && (
        <Panel className="px-5 py-6 md:px-8 md:py-7 lg:px-10">
          <div className="grid items-center gap-4 md:gap-8 md:grid-cols-[auto_1fr] lg:gap-14">
            <div className="flex items-end gap-9 md:flex-col md:items-start md:gap-4">{([[avg, "متوسطك"], [best, "أحسن نتيجة"]] as const).map(([v, t], i) => <div key={t}><b className={`block font-black leading-[1.2] tabular-nums ${i ? "text-[38px]" : "text-[clamp(58px,6.4vw,86px)] text-[#EACD2C]"}`}>{v}%</b><span className="text-[17px] font-extrabold">{t}</span></div>)}</div>
            {line.length > 1 && <svg viewBox="0 0 600 214" className="h-auto w-full" fill="none" role="img" aria-label="آخر نتايجك">
              {[0, 50, 100].map((v) => <path key={v} d={`M24 ${Y(v)}H576`} stroke="#FFFFFF" strokeOpacity=".22" strokeWidth="2" />)}
              <motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: EASE }} d={line.map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join("")} stroke="#EACD2C" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              {line.map((v, i) => <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.1 }}><circle cx={X(i)} cy={Y(v)} r="11" fill="#FFFFFF" stroke="#EACD2C" strokeWidth="6" /><text x={X(i)} y={Y(v) + (v > 82 ? 38 : -22)} textAnchor="middle" fontSize="20" fontWeight="900" fill="#FFFFFF">{v}%</text></motion.g>)}
            </svg>}
          </div>
        </Panel>
      )}
      {todo.length > 0 && <section><H2>مستنيينك</H2><div className={`grid grid-cols-1 gap-4 ${todo.length > 1 ? "lg:grid-cols-2" : ""}`}>{todo.map((e) => { const d = dueLabel(e.due); return <button key={e.key} type="button" onClick={() => navigate(e.to)} className="dk-press flex items-center gap-4 rounded-[28px] bg-[#EACD2C] p-5 text-right text-[#17112B]"><PiExamFill size={42} className="shrink-0" /><span className="min-w-0 flex-1"><b className="block truncate text-[20px] font-black leading-[1.6]">{e.title}</b><span className="block truncate text-[15.5px] font-bold leading-[1.6]">{[e.course, d?.text].filter(Boolean).join("، ")}</span></span><PiArrowLeftBold size={20} className="shrink-0" /></button>; })}</div></section>}
      {attempts.length > 0 && <section><H2 side={<span className="dk-m text-[16px] font-extrabold">{attempts.length} محاولة</span>}>نتايجك</H2>
        <ul className="space-y-3">{attempts.slice(0, show).map((a) => (
          <li key={a.id} className="dk-card flex items-center gap-3.5 rounded-[26px] p-4 md:gap-5 md:rounded-[28px] md:p-5"><Ring v={pctOf(a)} size={68} /><span className="min-w-0 flex-1"><b className="dk-t block truncate text-[18.5px] font-black leading-[1.6] md:text-[21px]">{a.examTitle}</b><span className="dk-m block truncate text-[16px] font-bold leading-[1.7]">{a.courseTitle}{Number(a.attempt_number) > 1 ? `، المحاولة ${a.attempt_number}` : ""}</span></span><span className="shrink-0 text-left"><b className="dk-t block text-[16.5px] font-black md:text-[18px]">{a.correct_answers ?? 0}<span className="max-md:hidden"> صح</span> من {a.totalQ}</b><span className="dk-m block text-[15px] font-bold">{day(a.submitted_at || a.completed_at || a.started_at)}</span></span></li>))}</ul>
        {show < attempts.length && <More onClick={() => setShow(show + 8)} />}</section>}
    </Desk>
  );
}

/* ───────── البطولة ───────── */
export function DeskForum() {
  const navigate = useNavigate();
  const { user } = useApp();
  const me = (user?.name || "أنت").trim().split(/\s+/)[0];
  return (
    <Desk className="dk-in space-y-6">
      <Panel className="px-5 py-8 md:px-8 md:py-10 lg:px-12 lg:py-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="max-lg:text-center"><span className="rounded-full bg-[#EACD2C] px-5 text-[17px] font-black leading-[2.1] text-[#17112B] inline-block">قريب</span><b className="mt-4 block text-[clamp(31px,4.8vw,66px)] font-black leading-[1.4]">سؤال واحد، {kashida("ومين", 1)} الأسرع؟</b><p className="mt-1 text-[19px] font-bold leading-[1.85]">انت وزميل من صفّك قدام نفس السؤال. اللي يجاوب صح الأول ياخد النقطة.</p><div className="mt-7"><Go onClick={() => navigate("/dashboard/mistakes")}>استعد وصلّح أخطاءك <PiArrowLeftBold size={17} /></Go></div></div>
          {/* المواجهة */}
          <div aria-hidden className="relative mx-auto grid w-full max-w-[520px] grid-cols-2 gap-4">
            {[[me, "#EACD2C", "#17112B", "fv-a", 3], ["زميلك", "#FFFFFF", "#17112B", "fv-b", 2]].map(([n, bg, fg, c, p]) => <div key={String(c)} className={`${c} rounded-[30px] px-5 pb-5 pt-7 text-center`} style={{ background: String(bg), color: String(fg) }}><span className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#17112B] text-[32px] font-black text-white">{String(n)[0]}</span><b className="mt-3 block truncate text-[22px] font-black">{String(n)}</b><span className="mt-4 flex justify-center gap-2">{[0, 1, 2, 3].map((i) => <i key={i} className="block h-[13px] w-[13px] rounded-full" style={{ background: i < Number(p) ? "#6323E6" : "rgba(23,17,43,.16)" }} />)}</span></div>)}
            <span className="fv-x absolute left-1/2 top-[34%] flex h-[74px] w-[74px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#17112B] text-[#EACD2C]"><PiSwordFill size={36} /></span>
            <div className="fv-q col-span-2 rounded-[26px] bg-[#17112B] px-6 py-5"><b className="block text-[19px] font-black">أعلى حالة تأكسد للمنجنيز؟</b><span dir="ltr" className="mt-3 grid grid-cols-3 gap-2.5 text-center text-[19px] font-black">{["+2", "+4", "+7"].map((x) => <i key={x} className={`rounded-[15px] py-2 not-italic ${x === "+7" ? "fv-ok" : "bg-[#332B4D]"}`}>{x}</i>)}</span></div>
          </div>
        </div>
        <style>{`.fv-ok { background: #332B4D; } @media (prefers-reduced-motion: no-preference) { .fv-a { animation: fv-a 5s ease-in-out infinite; } .fv-b { animation: fv-b 5s ease-in-out infinite; } .fv-x { animation: fv-x 5s ease-in-out infinite; } .fv-ok { animation: fv-ok 5s linear infinite; } }
          @keyframes fv-a { 50% { transform: translateY(-9px) rotate(1.500deg); } } @keyframes fv-b { 50% { transform: translateY(9px) rotate(-1.500deg); } } @keyframes fv-x { 45%, 55% { rotate: 0deg; } 50% { rotate: 16deg; scale: 1.12; } } @keyframes fv-ok { 0%, 48% { background: #332B4D; color: #FFFFFF; } 54%, 94% { background: #EACD2C; color: #17112B; } }`}</style>
      </Panel>
    </Desk>
  );
}

/* ───────── الأبطال ───────── */
type Row = { student_id: number; full_name: string; avatar_url: string | null; school_name: string | null; points: number; rank_in_grade: number };
const two = (n?: string) => (n || "").trim().split(/\s+/).slice(0, 2).join(" ");
const Face = ({ r, size, ring }: { r?: Row; size: number; ring?: boolean }) => <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-black ${ring ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#17112B] text-white"}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>{r?.avatar_url ? <img src={r.avatar_url} alt="" className="h-full w-full object-cover" /> : r ? r.full_name.trim()[0] : "؟"}</span>;
function LeadersView({ rows, me, ahead }: { rows: Row[] | null; me: Row | null; ahead: Row | null }) {
  const navigate = useNavigate();
  if (!rows) return <Desk><Bones n={2} h={260} /></Desk>;
  if (!rows.length) return <Desk><Nothing title="المركز الأول لسه فاضي" text="اجمع 50 نقطة من الدروس والامتحانات والواجبات، وخلّي اسمك أول اسم يظهر."><Go onClick={() => navigate("/dashboard/courses")}>ابدأ مذاكرة</Go></Nothing></Desk>;
  const top = Math.max(1, rows[0].points);
  return (
    <Desk className="dk-in">
      <Panel className="px-3 pt-7 md:px-6 md:pt-9 lg:px-12">
        <div className="mx-auto flex max-w-[820px] items-end justify-center gap-2 md:gap-4 lg:gap-6">
          {([[rows[1], 2, 150], [rows[0], 1, 208], [rows[2], 3, 112]] as const).map(([r, p, h], i) => (
            <div key={p} className="flex min-w-0 flex-1 flex-col items-center">
              {p === 1 && <PiCrownFill size={44} className="mb-1 text-[#EACD2C]" />}<Face r={r} size={p === 1 ? 92 : 70} ring={p === 1} />
              <b className="mt-3 block w-full truncate text-center text-[clamp(16.500px,1.900vw,25px)] font-black leading-[1.5]">{r ? two(r.full_name) : "مستنيك"}</b><span className="text-[16px] font-extrabold tabular-nums">{r ? `${Math.round(r.points)} نقطة` : ""}</span>
              <motion.div initial={{ height: 0 }} animate={{ height: h }} transition={{ duration: 0.8, delay: [0.15, 0.3, 0][i], ease: EASE }} className={`mt-4 w-full overflow-hidden rounded-t-[30px] pt-4 text-center text-[58px] font-black leading-none ${p === 1 ? "bg-[#EACD2C] text-[#17112B]" : "bg-white text-[#6323E6]"}`}>{p}</motion.div>
            </div>))}
        </div>
      </Panel>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <ul className="space-y-2.5">{rows.slice(3, 20).map((r, i) => { const mine = me && r.student_id === me.student_id; return <li key={r.student_id} className={`flex items-center gap-4 rounded-[25px] p-4 ${mine ? "dk-panel text-white" : "dk-card"}`}><b className={`w-9 text-center text-[21px] font-black tabular-nums ${mine ? "" : "dk-m"}`}>{r.rank_in_grade ?? i + 4}</b><Face r={r} size={54} ring={!!mine} /><span className="min-w-0 flex-1"><b className={`block truncate text-[18.5px] font-black leading-[1.6] ${mine ? "" : "dk-t"}`}>{r.full_name}</b><span className={`mt-1.5 block h-[7px] overflow-hidden rounded-full ${mine ? "bg-[#4814B0]" : "dk-track"}`}><i className={`block h-full rounded-full ${mine ? "bg-[#EACD2C]" : "dk-bar"}`} style={{ width: `${(r.points / top) * 100}%` }} /></span></span><b className={`text-[20px] font-black tabular-nums ${mine ? "" : "dk-t"}`}>{Math.round(r.points)}</b></li>; })}
          {rows.length <= 3 && <li className="dk-m py-8 text-center text-[17px] font-bold">باقي الأماكن فاضية ومستنية أبطال</li>}</ul>
        <div className="space-y-4">
          <Panel yellow className="p-7"><span className="block text-[17px] font-extrabold">ترتيبك في صفّك</span><b className="block text-[68px] font-black leading-[1.25] tabular-nums">{me ? <bdi>#{me.rank_in_grade}</bdi> : "لسه"}</b><p className="text-[17px] font-bold leading-[1.75]">{me ? (ahead ? `فاضلك ${Math.max(1, Math.ceil(ahead.points - me.points))} نقطة وتعدّي ${two(ahead.full_name)}` : "انت الأول، حافظ على مكانك") : "اجمع 50 نقطة وهتظهر على اللوحة"}</p></Panel>
          <div className="dk-card rounded-[32px] p-7"><b className="dk-t text-[21px] font-black">النقط بتيجي منين؟</b>{[[PiFilmSlateFill, "كمّل دروسك"], [PiExamFill, "حل امتحاناتك"], [PiNotePencilFill, "سلّم واجباتك"]].map(([I, t]) => { const Ic = I as typeof PiExamFill; return <p key={String(t)} className="dk-t mt-3.5 flex items-center gap-3.5 text-[18px] font-extrabold"><Ic size={28} className="dk-p" /> {String(t)}</p>; })}</div>
          <button type="button" onClick={() => navigate("/leaderboard")} className="dk-chip flex h-[56px] w-full items-center justify-center gap-3 rounded-full text-[17px] font-black">لوحة كل الصفوف <PiArrowLeftBold size={16} /></button>
        </div>
      </div>
    </Desk>
  );
}

/* ───────── الإشعارات ───────── */
function NewsView({ loading, list, onRead, onAll }: { loading: boolean; list: any[]; onRead: (id: number) => void; onAll: () => void }) {
  const [f, setF] = useState<"all" | "new" | "pin">("all"), [open, setOpen] = useState<number | null>(null);
  const rows = list.filter((a) => a.notifications), fresh = rows.filter((a) => !a.read_at).length, pins = rows.filter((a) => a.notifications.is_pinned).length;
  const icon = (n: any) => { const t = `${n.type || ""} ${n.title || ""}`; return /exam|quiz|امتحان/i.test(t) ? PiExamFill : /homework|واجب/i.test(t) ? PiNotePencilFill : /lesson|video|درس|فيديو|محاضر/i.test(t) ? PiPlayFill : PiMegaphoneFill; };
  const when = (s: string) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(s).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? "النهارده" : d === 1 ? "امبارح" : d < 7 ? "الأسبوع ده" : "أقدم"; };
  const groups = useMemo(() => { const m = new Map<string, any[]>(); rows.filter((a) => f === "all" || (f === "new" ? !a.read_at : a.notifications.is_pinned)).sort((a, b) => Number(!!b.notifications.is_pinned) - Number(!!a.notifications.is_pinned) || +new Date(b.notifications.created_at) - +new Date(a.notifications.created_at)).forEach((a) => { const k = a.notifications.is_pinned ? "مثبّت" : when(a.notifications.created_at); m.set(k, [...(m.get(k) || []), a]); }); return [...m]; }, [list, f]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Desk><Bones n={4} h={96} /></Desk>;
  if (!rows.length) return <Desk><Nothing title="مفيش إشعارات" text="أي درس أو امتحان أو إعلان جديد هيوصلك هنا." /></Desk>;
  return (
    <Desk className="dk-in">
      <div className="flex flex-wrap items-center justify-between gap-3"><Chips value={f} onChange={setF} items={[["all", "الكل", rows.length], ["new", "جديد", fresh], ...(pins ? [["pin", "مثبّت", pins] as [any, string, number]] : [])]} />{fresh > 0 && <button type="button" onClick={onAll} className="dk-p flex h-12 items-center gap-2.5 text-[16.5px] font-black"><PiCheckBold size={19} /> اقرا الكل</button>}</div>
      {!groups.length && <p className="dk-m py-20 text-center text-[19px] font-bold">قريت كل حاجة</p>}
      {groups.map(([k, items]) => (
        <section key={k} className="mt-7"><h2 className="dk-m mb-3 text-[18px] font-black">{k}</h2>
          <ul className="space-y-3">{items.map((a) => { const n = a.notifications, I = icon(n), nw = !a.read_at, on = open === a.id, long = n.content && n.content !== n.title; return (
            <li key={a.id}><button type="button" aria-expanded={on} onClick={() => { setOpen(on ? null : a.id); if (nw) onRead(a.id); }} className="dk-card flex w-full items-start gap-3.5 rounded-[26px] p-4 text-right md:gap-5 md:rounded-[28px] md:p-5">
              <span className={`flex h-[50px] w-[50px] shrink-0 md:h-[60px] md:w-[60px] items-center justify-center rounded-[21px] ${nw ? "bg-[#EACD2C] text-[#17112B]" : "dk-in2 dk-p"}`}><I size={29} /></span>
              <span className="min-w-0 flex-1 pt-1"><span className="flex items-baseline gap-4 max-md:flex-col max-md:gap-0"><b className={`dk-t min-w-0 flex-1 text-[18px] font-black leading-[1.6] md:text-[20px] ${on ? "" : "md:truncate"}`}>{n.title}</b><span className="dk-m flex shrink-0 items-center gap-2 text-[15px] font-bold">{n.is_pinned && <PiPushPinFill size={17} className="dk-p" />}{day(n.created_at)}</span></span>
                {long && !on && <span className="dk-m block truncate text-[16.5px] font-bold leading-[1.75]">{n.content}</span>}
                <AnimatePresence initial={false}>{long && on && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="dk-t block overflow-hidden whitespace-pre-line text-[17.5px] font-bold leading-[1.95]">{n.content}</motion.span>}</AnimatePresence></span>
              {long && <PiCaretDownBold size={18} className={`dk-m mt-3 shrink-0 transition-transform duration-300 ${on ? "rotate-180" : ""}`} />}
            </button></li>); })}</ul>
        </section>))}
    </Desk>
  );
}

/* ───────── حضوري ───────── */
type Ses = { id: string; title: string; opens_at: string; closes_at: string; scanned_at: string | null; status: "present" | "late" | "absent" | "open" | "upcoming" };
const ST: Record<Ses["status"], [string, string]> = { present: ["حضرت", "dk-good"], late: ["اتأخرت", "dk-t"], absent: ["غبت", "dk-low"], open: ["مفتوحة دلوقتي", "dk-p"], upcoming: ["جاية", "dk-m"] };
const time = (s: string) => new Date(s).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
function AttendView({ list, p, l, a, center, ready }: { list: Ses[]; p: number; l: number; a: number; center: boolean; ready: boolean }) {
  const navigate = useNavigate();
  const [f, setF] = useState<"all" | "present" | "late" | "absent">("all");
  if (!ready) return <Desk><Bones n={3} h={140} /></Desk>;
  if (!center) return <Desk><Nothing title="حسابك أونلاين" text="تسجيل الحضور بالكود لطلاب السنتر بس. متابعتك بتتحسب من الدروس والامتحانات." /></Desk>;
  const total = p + l + a, pct = total ? Math.round(((p + l) / total) * 100) : 0, open = list.find((s) => s.status === "open"), rows = f === "all" ? list : list.filter((s) => s.status === f);
  return (
    <Desk className="dk-in">
      <Panel className="px-5 py-6 md:px-8 md:py-7 lg:px-11"><div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        <b className="text-[clamp(64px,7.500vw,104px)] font-black leading-[1.1] tabular-nums text-[#EACD2C]">{total ? `${pct}%` : "0"}</b>
        <div className="min-w-[240px] flex-1"><b className="block text-[clamp(26px,2.800vw,36px)] font-black leading-[1.5]">{total ? `حضرت ${p + l} من ${total} حصة` : "لسه مفيش حصص"}</b><span className="mt-3 flex h-[14px] gap-1.5">{([["#EACD2C", p], ["#FFFFFF", l], ["#2E0A75", a]] as const).filter(([, v]) => v).map(([c, v]) => <motion.i key={c} initial={{ flexGrow: 0 }} animate={{ flexGrow: v }} transition={{ duration: 0.8, ease: EASE }} className="block rounded-full" style={{ background: c, flexBasis: 14 }} />)}</span></div>
        <Go tone={open ? "y" : "w"} onClick={() => navigate("/attendance/scan")}><PiQrCodeBold size={24} /> {open ? "الحصة مفتوحة، سجّل" : "سجّل حضورك"}</Go>
      </div></Panel>
      <div className="mt-6"><Chips value={f} onChange={setF} items={[["all", "الكل", list.length], ["present", "حضرت", p], ["late", "اتأخرت", l], ["absent", "غبت", a]]} /></div>
      <ul className="mt-5 space-y-3">{rows.map((s) => <li key={s.id} className="dk-card flex items-center gap-3.5 rounded-[26px] p-4 md:gap-5 md:rounded-[28px] md:p-5"><span className="dk-in2 flex h-[64px] w-[64px] shrink-0 flex-col items-center justify-center rounded-[23px]"><b className="dk-p text-[27px] font-black leading-none tabular-nums">{new Date(s.opens_at).getDate()}</b><span className="dk-m mt-1 text-[13px] font-extrabold">{new Date(s.opens_at).toLocaleDateString("ar-EG", { month: "long" })}</span></span><span className="min-w-0 flex-1"><b className="dk-t block truncate text-[18px] font-black leading-[1.6] md:text-[20px]">{s.title}</b><span className="dk-m block text-[16px] font-bold">{s.scanned_at ? `سجّلت ${time(s.scanned_at)}` : `من ${time(s.opens_at)} لـ ${time(s.closes_at)}`}</span></span><b className={`flex shrink-0 items-center gap-2 text-[16px] font-black md:text-[18px] ${ST[s.status][1]}`}>{s.status === "present" && <PiCheckFatFill size={20} />}{ST[s.status][0]}</b></li>)}{!rows.length && <li className="dk-m py-14 text-center text-[18px] font-bold">مفيش حصص هنا</li>}</ul>
    </Desk>
  );
}

export const DeskHome = keep("home", HomeView, (p) => p.loading);
export const DeskCourses = keep("courses", CoursesView, (p) => p.loading);
export const DeskHomework = keep("homework", HomeworkView, (p) => p.loading);
export const DeskExams = keep("exams", ExamsView, (p) => p.loading);
export const DeskLeaders = keep("leaders", LeadersView, (p) => !p.rows);
export const DeskNews = keep("news", NewsView, (p) => p.loading);
export const DeskAttend = keep("attend", AttendView, (p) => !p.ready);
