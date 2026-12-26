/** محتوى صفحات لوحة الطالب على التابلت والكمبيوتر. البيانات بتيجي من الصفحة نفسها */
import { TeacherFace } from "@/components/ui/TeacherFace";
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiArrowLeftBold, PiBookOpenTextFill, PiBroadcastFill, PiCaretDownBold, PiCheckBold, PiCheckFatFill, PiClockCountdownFill, PiExamFill, PiHourglassMediumFill, PiNotePencilFill, PiPlayFill, PiPushPinFill, PiQrCodeBold, PiSwordFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { readCache } from "@/lib/cached";
import { dueLabel, type WorkItem } from "@/lib/studentWork";
import { COURSE_CATEGORIES } from "@/lib/courseCategories";
import CourseTile from "@/features/web/CourseTile";
import { WebStyle } from "@/features/web/WebStyle";
import { Quiet } from "@/components/ui/Quiet";
import { Bones, Chips, day, Desk, EASE, H2, Nothing, Panel, Ring } from "./kit";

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
/** أنبوبة نايمة بتتملي من اليمين على قد الدروس اللي خلصت، وكل علامة عليها درس */
function Tube({ v, n }: { v: number; n: number }) {
  const w = v <= 0 ? 7 : Math.min(100, Math.max(9, v)), marks = n > 1 && n <= 24 ? n - 1 : 0;
  return (
    <div aria-hidden className="relative mt-3 h-[30px] md:mt-4 md:h-[38px]">
      <span className="absolute inset-y-[3px] left-[5px] right-0 overflow-hidden rounded-r-full bg-white/10">
        <motion.i initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ duration: 1.3, ease: EASE }} className="absolute inset-y-0 right-0 block overflow-hidden rounded-l-[14px] bg-[#EACD2C]">{[[18, 24, 6, 0], [46, 56, 4, 1.2], [70, 34, 5, 2.1]].map(([x, y, z, d]) => <b key={x} className="dk-bb2 absolute rounded-full bg-white" style={{ right: `${x}%`, top: `${y}%`, width: z, height: z, animationDelay: `-${d}s` }} />)}</motion.i>
        {Array.from({ length: marks }, (_, i) => <i key={i} className="absolute top-0 block h-[32%] w-[2px] rounded-b-full bg-white/70" style={{ right: `${((i + 1) / n) * 100}%` }} />)}
      </span>
      <span className="absolute inset-y-[3px] left-[5px] right-0 rounded-r-full border-[3px] border-l-0 border-white" /><i className="absolute inset-y-0 left-0 block w-[6px] rounded-full bg-white" />
      <style>{`.dk-bb2 { opacity: .8; } @media (prefers-reduced-motion: no-preference) { .dk-bb2 { animation: dk-bb2 3.4s ease-in-out infinite; } } @keyframes dk-bb2 { 50% { transform: translate(-7px, -5px); } }`}</style>
    </div>
  );
}
/** أيام الأسبوع: كل يوم عمود، والشرطة الرمادي مكان الأسبوع اللي فات */
function Week({ rows, bar }: { rows: { day: string; v: number; top: number; was: number; label: string }[]; bar: string }) {
  const today = new Date().toLocaleDateString("ar-EG", { weekday: "long" }).replace("الاثنين", "الإثنين").replace("الاحد", "الأحد");
  return (
    <div className="flex gap-2 md:gap-3">{rows.map((d, i) => { const now = d.day === today; return (
      <div key={d.day} className="min-w-0 flex-1 text-center">
        <b className="dk-t block h-7 text-[15px] font-black leading-[1.6] tabular-nums">{d.label}</b>
        <div className="dh-day relative mx-auto h-[168px] w-full max-w-[52px] overflow-hidden rounded-[16px]">
          <motion.i initial={{ height: 0 }} animate={{ height: d.v ? `${Math.max(12, d.top * 100)}%` : 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.04, ease: EASE }} className={`${bar} absolute inset-x-0 bottom-0 block rounded-[16px]`} />
          {d.was > 0 && <i className="dh-was absolute inset-x-[22%] block h-[4px] rounded-full" style={{ bottom: `min(${d.was * 100}%, calc(100% - 12px))` }} />}
        </div>
        <span className={`mt-2 block text-[14px] font-extrabold leading-[1.6] ${now ? "dh-now" : "dk-m"}`}>{now ? "النهارده" : SHORT[d.day]}</span>
      </div>); })}</div>
  );
}
function HomeView({ loading, done, total, courses, views, seconds, exams, week, scores }: { loading: boolean; done: number; total: number; courses: number; views: number; seconds: number; exams: number; week: Week; scores: { day: string; score: number }[] }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const last = readCache<{ lessonId: string; courseId: string; title: string }[] | null>(`last:${user?.studentId}`)?.[0];
  const pct = total ? Math.round((done / total) * 100) : 0, max = Math.max(3, ...week.flatMap((d) => [d.current, d.previous]));
  const w = week.length ? [week[6], ...week.slice(0, 6)] : [], s = scores.length ? [scores[6], ...scores.slice(0, 6)] : [], any = s.some((d) => d.score > 0), now = w.reduce((a, d) => a + d.current, 0), was = w.reduce((a, d) => a + d.previous, 0);
  const h = Math.floor(seconds / 3600), m = Math.round((seconds % 3600) / 60);
  const Resume = ({ className }: { className: string }) => <button type="button" onClick={() => navigate(last ? `/courses/${last.courseId}?lesson=${last.lessonId}` : "/dashboard/courses")} className={`dk-press flex h-[48px] min-w-0 shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#EACD2C] px-6 text-[16px] font-black text-[#17112B] ${className}`}><PiPlayFill size={16} className="shrink-0" /><span className="max-w-[260px] truncate">{last ? `كمّل ${last.title}` : "افتح كورساتك"}</span></button>;
  if (loading) return <Desk><div className="dk-card h-[230px] animate-pulse rounded-[36px]" /><div className="mt-5 grid gap-5 md:grid-cols-2"><Bones n={1} h={280} /><Bones n={1} h={280} /></div></Desk>;
  return (
    <Desk className="dk-in space-y-5 lg:space-y-6">
      <Panel className="dh">
        <div className="flex items-center gap-4 md:gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="sr-only">لوحتي</h1>
            <b className="dh-t block font-black">{pct >= 100 ? <>خلّصت {kashida("المنهج", 1)}</> : pct >= 50 ? <>عدّيت {kashida("النص", 1)}</> : pct > 0 ? <>ماشي {kashida("كويس", 1)}</> : <>يلا {kashida("نبدأ", 1)}</>}</b>
            <span className="block text-[15px] font-bold leading-[1.65] md:text-[17px]">{total ? `خلّصت ${done} من ${total} درس` : "لسه مفيش دروس معاك"}</span>
          </div>
          <Resume className="max-md:hidden" />
          <bdi className="dh-n shrink-0 font-black tabular-nums text-[#EACD2C]">{pct}%</bdi>
        </div>
        <Tube v={pct} n={total} />
        <Resume className="mt-3.5 w-full md:hidden" />
        <dl className="mt-3 grid grid-cols-2 gap-2 md:mt-4 md:grid-cols-4 md:gap-3">
          {([[PiClockCountdownFill, h ? `${h} س${m ? ` ${m} د` : ""}` : `${m} د`, "مذاكرة"], [PiPlayFill, views, "فيديو فتحته"], [PiExamFill, exams, "امتحان خلّصته"], [PiBookOpenTextFill, courses, "كورس معاك"]] as const).map(([I, n, t]) => <div key={t} className="dh-s flex min-w-0 items-center gap-2.5 rounded-[16px] px-3 py-1.5 md:rounded-[18px] md:px-4 md:py-2"><I size={21} className="shrink-0 text-[#EACD2C]" /><span className="flex min-w-0 flex-1 flex-row-reverse items-baseline justify-end gap-2 max-lg:flex-col-reverse max-lg:items-stretch max-lg:gap-0"><dt className="truncate text-[13.5px] font-bold leading-[1.5] md:text-[14.5px]">{t}</dt><dd className="shrink-0 whitespace-nowrap text-[19px] font-black leading-[1.35] tabular-nums md:text-[22px]">{n}</dd></span></div>)}
        </dl>
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        <section className="dk-card rounded-[30px] p-5 md:rounded-[34px] md:p-7">
          <H2 side={<span className="dk-m text-[15.5px] font-extrabold">{!now && !was ? "" : now > was ? `أكتر بـ ${now - was}` : now === was ? "زي اللي فات" : `أقل بـ ${was - now}`}</span>}>دروس الأسبوع</H2>
          {now || was ? <><Week rows={w.map((d) => ({ day: d.day, v: d.current, top: d.current / max, was: d.previous / max, label: d.current ? `${d.current}` : "" }))} bar="dk-bar" />
          {was > 0 && <p className="dk-m mt-4 flex gap-5 text-[14.5px] font-bold"><span className="flex items-center gap-2"><i className="dk-bar block h-3 w-3 rounded-full" /> الأسبوع ده</span><span className="flex items-center gap-2"><i className="dh-was block h-[4px] w-4 rounded-full" /> اللي فات</span></p>}</>
            : <div className="flex min-h-[220px] flex-col items-center justify-center text-center"><b className="dk-t text-[21px] font-black leading-[1.7]">أسبوعك لسه فاضي</b><p className="dk-m mb-4 text-[16px] font-bold">أول درس تفتحه هيظهر هنا</p><Go tone="p" onClick={() => navigate("/dashboard/courses")}>افتح كورساتك</Go></div>}
        </section>
        <section className="dk-card flex flex-col rounded-[30px] p-5 md:rounded-[34px] md:p-7">
          <H2 side={<button type="button" onClick={() => navigate("/dashboard/exams")} className="dk-p flex items-center gap-2 text-[15.5px] font-black">كل النتايج <PiArrowLeftBold size={14} /></button>}>درجات الأسبوع</H2>
          {any ? <Week rows={s.map((d) => ({ day: d.day, v: d.score, top: d.score / 100, was: 0, label: d.score ? `${d.score}%` : "" }))} bar="bg-[#EACD2C]" />
            : <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center text-center"><b className="dk-t text-[21px] font-black leading-[1.7]">ماامتحنتش الأسبوع ده</b><p className="dk-m mb-4 text-[16px] font-bold">امتحان واحد هيعرّفك واقف فين</p><Go tone="p" onClick={() => navigate("/dashboard/exams")}>شوف الامتحانات</Go></div>}
        </section>
      </div>
      <style>{`
        .dh { padding: 16px; } .dh-t { font-size: 25px; line-height: 1.45; white-space: nowrap; } .dh-n { font-size: 40px; line-height: 1.2; } .dh-s { background: #35108A; } html.dark .dh-s { background: #15063D; }
        @media (min-width: 768px) { .dh { padding: 20px 26px 22px; } .dh-t { font-size: 34px; } .dh-n { font-size: 56px; } } @media (min-width: 1024px) { .dh { padding: 22px 30px 26px; } }
        .dh-day { background: #E9E9EC; } html.dark .dh-day { background: #222227; } .dh-was { background: #8C8C96; } .dh-now { color: #6323E6; } html.dark .dh-now { color: #EACD2C; }
      `}</style>
    </Desk>
  );
}

/* ───────── كورساتي ───────── */
function CoursesView({ loading, enrolled, browse, done }: { loading: boolean; enrolled: any[]; browse: any[]; done: Set<string> }) {
  const [tab, setTab] = useState("mine");
  const mine = new Set(enrolled.map((c) => String(c.id))), rest = browse.filter((c) => !mine.has(String(c.id)));
  const cats = COURSE_CATEGORIES.filter((k) => rest.some((c) => c.category === k.value) || enrolled.some((c) => c.category === k.value));
  const tabs: [string, string, number?][] = [["mine", "كورساتي", enrolled.length], ["rest", "كورسات تانية", rest.length], ...(cats.length > 1 ? cats.map((k) => [k.value, k.label] as [string, string]) : [])];
  const own = tab === "mine" ? enrolled : tab === "rest" ? [] : enrolled.filter((c) => c.category === tab), other = tab === "mine" ? (enrolled.length && enrolled.length < 3 ? rest.slice(0, 3) : []) : tab === "rest" ? rest : rest.filter((c) => c.category === tab);
  if (loading) return <Desk><div className="grid gap-6 md:grid-cols-2"><Bones n={1} h={380} /><Bones n={1} h={380} /></div></Desk>;
  return (
    <Desk className="dk-in">
      <Chips value={tab} onChange={setTab} items={tabs} />
      <div key={tab} className="mt-6">
        {tab === "mine" && !enrolled.length ? <Nothing title="لسه مفيش كورسات" text="شوف كورسات صفّك واختار اللي تبدأ بيه."><Go onClick={() => setTab("rest")}>شوف الكورسات</Go></Nothing> : !own.length && !other.length ? <p className="dk-m py-20 text-center text-[19px] font-bold">مفيش كورسات هنا دلوقتي</p> : null}
        {own.length > 0 && <div className={`grid gap-5 lg:gap-6 ${own.length > 1 ? "md:grid-cols-2" : ""} ${own.length > 2 ? "xl:grid-cols-3" : ""}`}>
          {own.map((c, i) => {
            const vids = (c.course_sections || []).flatMap((s: any) => (s.course_items || []).filter((x: any) => x.type === "video")), d = vids.filter((v: any) => done.has(String(v.id))).length;
            return <CourseTile key={c.id} c={c} i={i} wide={own.length === 1} prog={{ pct: vids.length ? Math.round((d / vids.length) * 100) : 0, text: vids.length ? `خلّصت ${d} من ${vids.length} محاضرة` : "المحاضرات هتنزل قريب" }} />;
          })}
        </div>}
        {tab === "mine" && own.length > 0 && other.length > 0 && <div className="mb-4 mt-10 flex items-end justify-between gap-4 md:mb-5 md:mt-14"><h2 className="wb-h text-[24px] font-black leading-[1.5] md:text-[31px]">كورسات تانية ليك</h2>{rest.length > other.length && <button type="button" onClick={() => setTab("rest")} className="dk-m h-11 shrink-0 cursor-pointer text-[16.5px] font-black">عرض الكل</button>}</div>}
        {other.length > 0 && <div className={`grid gap-5 md:grid-cols-2 ${own.length && tab !== "mine" ? "mt-6" : ""} ${other.length > 2 ? "xl:grid-cols-3" : ""}`}>{other.map((c, i) => <CourseTile key={c.id} c={c} i={i} />)}</div>}
      </div>
      <WebStyle />
    </Desk>
  );
}

/* ───────── الواجبات ───────── */
type HwState = "not_submitted" | "submitted" | "corrected";
const R2 = import.meta.env.VITE_R2_PUBLIC_URL, pic = (t?: string | null) => (t ? (/^https?:\/\//i.test(t) ? t : `${R2}/${t}`) : "");
function HomeworkView({ loading, list, state }: { loading: boolean; list: any[]; state: (h: any) => HwState }) {
  const navigate = useNavigate();
  const [f, setF] = useState<"all" | HwState>("all"), [show, setShow] = useState(10);
  const n = (s: HwState) => list.filter((h) => state(h) === s).length, wait = n("not_submitted"), sent = n("submitted"), ok = n("corrected");
  const graded = list.filter((h) => state(h) === "corrected"), pc = (h: any) => Math.round((h.submission.grade / (h.total_score || 100)) * 100), avg = graded.length ? Math.round(graded.reduce((a, h) => a + pc(h), 0) / graded.length) : null;
  const rows = useMemo(() => list.filter((h) => f === "all" || state(h) === f).sort((a, b) => Number(state(a) !== "not_submitted") - Number(state(b) !== "not_submitted") || (state(a) === "not_submitted" ? +new Date(a.due_date || 8e15) - +new Date(b.due_date || 8e15) : 0)), [list, f]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <Desk><Bones n={4} /></Desk>;
  if (!list.length) return <Desk><Nothing title="مفيش واجبات دلوقتي" text="أول ما المستر ينزّل واجب في كورس معاك هتلاقيه هنا" /></Desk>;
  const open = (h: any) => navigate(`/dashboard/homework/${h.course_item_id}`, { state: { hw: { title: h.title, course: h.courseTitle } } });
  return (
    <Desk className="dk-in">
      {/* الأرقام هي نفسها الفلتر: دوسة بتعرض النوع ده، ودوسة تانية بترجّع الكل */}
      <div className="grid grid-cols-3 gap-2.5 md:gap-4">
        {([["not_submitted", "لسه عليك", wait, ""], ["submitted", "مستني التصحيح", sent, ""], ["corrected", "اتصحّح", ok, avg !== null ? `متوسطك ${avg}%` : ""]] as const).map(([k, t, v, x]) => { const on = f === k; return (
          <button key={k} type="button" aria-pressed={on} onClick={() => { setF(on ? "all" : k); setShow(10); }} className={`hl-s flex min-w-0 flex-col justify-center rounded-[26px] px-3 py-4 text-center md:flex-row md:items-center md:justify-start md:gap-5 md:rounded-[32px] md:px-7 md:py-6 md:text-right ${on ? "hl-on" : k === "not_submitted" && v ? "hl-hot" : ""}`}>
            <b className="text-[36px] font-black leading-[1.2] tabular-nums md:text-[clamp(46px,4.8vw,68px)]">{v}</b><span className="min-w-0"><span className="block text-[14.5px] font-black leading-[1.6] md:text-[18.5px]">{t}</span>{x && <span className="block text-[13px] font-bold leading-[1.5] opacity-80 md:text-[15.5px]">{x}</span>}</span>
          </button>); })}
      </div>
      <ul className="mt-4 space-y-3 md:mt-6 md:space-y-4">
        {rows.slice(0, show).map((h) => { const s = state(h), d = s === "not_submitted" ? dueLabel(h.due_date) : null, img = pic(h.course_sections?.courses?.thumbnail); return (
          <li key={h.id}><button type="button" onClick={() => open(h)} className={`dk-card dk-row flex w-full items-center gap-3.5 rounded-[26px] p-2.5 text-right md:gap-6 md:rounded-[32px] md:p-3.5 ${s === "not_submitted" ? "max-md:flex-wrap" : ""}`}>
            <span className="hl-pic relative flex aspect-[16/10] w-[104px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] md:aspect-[16/9] md:w-[212px] md:rounded-[22px]"><PiNotePencilFill size={36} />{img && <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>
            <span className={`min-w-0 flex-1 ${s === "not_submitted" ? "max-md:min-w-[calc(100%-130px)]" : ""}`}><b className="dk-t line-clamp-2 text-[18px] font-black leading-[1.55] md:text-[24px]">{h.title}</b><span className="dk-m block truncate text-[15.5px] font-bold leading-[1.7] md:text-[17px]">{h.courseTitle}{s !== "not_submitted" && h.submission?.submitted_at && <span className="max-md:hidden">، سلّمته {day(h.submission.submitted_at)}</span>}</span>
              {d && <span className={`mt-0.5 flex items-center gap-2 text-[15.5px] font-black md:text-[17px] ${d.tone === "late" ? "dk-low" : "dk-p"}`}><PiClockCountdownFill size={20} />{d.text}</span>}</span>
            {s === "not_submitted" ? <span className="dk-btn flex h-[52px] shrink-0 items-center justify-center gap-2.5 rounded-full px-8 text-[17.5px] font-black max-md:w-full md:ml-3">حلّه <PiArrowLeftBold size={17} /></span>
              : s === "corrected" ? <span className="shrink-0 px-2 md:ml-4 md:text-center"><b className="dk-t block text-[24px] font-black leading-[1.35] tabular-nums md:text-[32px]"><bdi dir="ltr">{h.submission.grade}<small className="dk-m text-[.6em]"> / {h.total_score || 100}</small></bdi></b></span>
              : <span className="dk-m flex shrink-0 items-center gap-2 px-2 text-[15.5px] font-extrabold md:ml-4 md:text-[17px]"><PiHourglassMediumFill size={21} /><span className="max-md:hidden">وصل للمستر</span></span>}
          </button></li>); })}
      </ul>
      {!rows.length && <Quiet small title={f === "not_submitted" ? "مفيش واجبات عليك، عاش" : f === "submitted" ? "مفيش واجب مستني التصحيح" : "لسه مفيش واجب اتصحّح"} />}
      {show < rows.length && <More onClick={() => setShow(show + 10)} />}
      <style>{`.hl-s { background: #F5F5F6; color: #14101F; transition: background-color .25s, color .25s; } html.dark .hl-s { background: #151518; color: #F5F5F7; } .hl-s.hl-hot b { color: #6323E6; } html.dark .hl-s.hl-hot b { color: #EACD2C; } .hl-s.hl-on { background: #6323E6; color: #FFFFFF; } html.dark .hl-s.hl-on { background: #EACD2C; color: #17112B; } .hl-pic { background: #EACD2C; color: #17112B; }`}</style>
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
      {todo.length > 0 && <section><H2>مستنيينك</H2><div className={`grid grid-cols-1 gap-4 ${todo.length > 1 ? "lg:grid-cols-2" : ""}`}>{todo.map((e) => { const d = dueLabel(e.due); return <button key={e.key} type="button" onClick={() => navigate(e.to)} className="dk-press flex items-center gap-4 rounded-[28px] bg-[#EACD2C] p-5 text-right text-[#17112B]"><PiExamFill size={42} className="shrink-0" /><span className="min-w-0 flex-1"><b className="line-clamp-2 text-[19px] font-black leading-[1.5] md:text-[20px]">{e.title}</b><span className="block truncate text-[15.5px] font-bold leading-[1.6]">{[e.course, d?.text].filter(Boolean).join("، ")}</span></span><PiArrowLeftBold size={20} className="shrink-0" /></button>; })}</div></section>}
      {attempts.length > 0 && <section><H2 side={<span className="dk-m text-[16px] font-extrabold">{attempts.length} محاولة</span>}>نتايجك</H2>
        <ul className="space-y-3">{attempts.slice(0, show).map((a) => (
          <li key={a.id} className="dk-card flex items-center gap-3.5 rounded-[26px] p-4 md:gap-5 md:rounded-[28px] md:p-5"><Ring v={pctOf(a)} size={68} /><span className="min-w-0 flex-1"><b className="dk-t line-clamp-2 text-[17.5px] font-black leading-[1.5] md:text-[21px]">{a.examTitle}</b><span className="dk-m block truncate text-[16px] font-bold leading-[1.7]">{a.courseTitle}{Number(a.attempt_number) > 1 ? `، المحاولة ${a.attempt_number}` : ""}</span></span><span className="shrink-0 text-left"><b className="dk-t block text-[16.5px] font-black md:text-[18px]">{a.correct_answers ?? 0}<span className="max-md:hidden"> صح</span> من {a.totalQ}</b><span className="dk-m block text-[15px] font-bold">{day(a.submitted_at || a.completed_at || a.started_at)}</span></span></li>))}</ul>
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
    <div className="dk dk-in space-y-6">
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
    </div>
  );
}

/* ───────── الإشعارات ───────── */
function NewsView({ loading, list, onRead, onAll }: { loading: boolean; list: any[]; onRead: (id: number) => void; onAll: () => void }) {
  const go = useNavigate(), [f, setF] = useState<"all" | "new" | "pin">("all"), [open, setOpen] = useState<number | null>(null);
  const rows = list.filter((a) => a.notifications), fresh = rows.filter((a) => !a.read_at).length, pins = rows.filter((a) => a.notifications.is_pinned).length;
  const icon = (n: any) => { const t = `${n.type || ""} ${n.title || ""}`; return n.type === "live" ? PiBroadcastFill : /exam|quiz|امتحان/i.test(t) ? PiExamFill : /homework|واجب/i.test(t) ? PiNotePencilFill : /lesson|video|درس|فيديو|محاضر/i.test(t) ? PiPlayFill : null; };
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
            <li key={a.id}><button type="button" aria-expanded={on} onClick={() => { if (nw) onRead(a.id); if (n.type === "live") return go("/dashboard/live"); setOpen(on ? null : a.id); }} className="dk-card flex w-full items-start gap-3.5 rounded-[26px] p-4 text-right md:gap-5 md:rounded-[28px] md:p-5">
              {I ? <span className={`flex h-[50px] w-[50px] shrink-0 md:h-[60px] md:w-[60px] items-center justify-center rounded-[21px] ${nw ? "bg-[#EACD2C] text-[#17112B]" : "dk-in2 dk-p"}`}><I size={29} /></span> : <span className="shrink-0"><TeacherFace size={54} /></span>}
              <span className="min-w-0 flex-1 pt-1"><span className="flex items-baseline gap-4 max-md:flex-col max-md:gap-0"><b className={`dk-t min-w-0 flex-1 text-[18px] font-black leading-[1.6] md:text-[20px] ${on ? "" : "md:truncate"}`}>{n.title}</b><span className="dk-m flex shrink-0 items-center gap-2 text-[15px] font-bold">{n.is_pinned && <PiPushPinFill size={17} className="dk-p" />}{day(n.created_at)}</span></span>
                {long && !on && <span className="dk-m block truncate text-[16.5px] font-bold leading-[1.75]">{n.content}</span>}
                <AnimatePresence initial={false}>{long && on && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="dk-t block overflow-hidden whitespace-pre-line text-[17.5px] font-bold leading-[1.95]">{n.content}</motion.span>}</AnimatePresence></span>
              {n.type === "live" ? <PiArrowLeftBold size={18} className="dk-p mt-3 shrink-0" /> : long && <PiCaretDownBold size={18} className={`dk-m mt-3 shrink-0 transition-transform duration-300 ${on ? "rotate-180" : ""}`} />}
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
        <div className="min-w-[240px] flex-1"><b className="block text-[clamp(26px,2.800vw,36px)] font-black leading-[1.5]">{total ? `حضرت ${p + l} من ${total} حصة` : "لسه مفيش حصص"}</b><span className="mt-3 flex h-[14px] gap-1.5">{([["#EACD2C", p], ["#FFFFFF", l], ["rgba(255,255,255,.28)", a]] as const).filter(([, v]) => v).map(([c, v]) => <motion.i key={c} initial={{ flexGrow: 0 }} animate={{ flexGrow: v }} transition={{ duration: 0.8, ease: EASE }} className="block rounded-full" style={{ background: c, flexBasis: 14 }} />)}</span></div>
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
export const DeskNews = keep("news", NewsView, (p) => p.loading);
export const DeskAttend = keep("attend", AttendView, (p) => !p.ready);
