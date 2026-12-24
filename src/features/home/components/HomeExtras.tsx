/**
 * الرئيسية على الموبايل تحت الكورسات و"كمّل من آخر فيديو":
 *  أهم حاجة عليك → الجديد في كورساتك → أسبوعك → نتايجك → جلسة تركيز → سؤال النهارده → أدوات المذاكرة.
 *  اللي موجود في الشريط اللي تحت أو النافبار (واجبات، امتحانات، كورسات، إشعارات) مش بيتكرر هنا.
 */
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiCaretLeftBold, PiQrCodeBold, PiHourglassMediumFill, PiCheckBold, PiCaretDownBold, PiLightbulbFill, PiXBold, PiExamFill, PiNotePencilFill, PiPlayFill, PiFireFill, PiCrownSimpleFill } from "react-icons/pi";
import { ExamTrend, FocusTimer, WhatsNew } from "@/features/home/components/HomeStudy";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";
import { TaalaAfhemak } from "@/components/ui/TaalaAfhemak";
import { Flask } from "@/components/ui/ChemDoodles";
import { FEATURE_SCENES, FeatureSceneStyles } from "@/features/home/components/FeatureScenes";
import { LabBeaker } from "@/features/student/lab/LabBeaker";
import { activeCourseIds, byDue, dueLabel, pendingExams, pendingHomeworks, type WorkItem } from "@/lib/studentWork";

export type HomeStats = { courses: number; homeworks: WorkItem[]; exams: WorkItem[]; expiring: { id: string; title: string; days: number }[] } | null;

export function useHomeStats(): HomeStats {
  const { user } = useApp();
  const [st, setSt] = useState<HomeStats>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const sid = user?.studentId;
      if (!sid) return;
      const ids = await activeCourseIds(sid);
      const [homeworks, exams, subs] = await Promise.all([
        pendingHomeworks(sid, ids).catch(() => [] as WorkItem[]),
        pendingExams(sid, ids).catch(() => [] as WorkItem[]),
        supabase.from("student_courses").select("course_id, active, expires_at, courses(title)").eq("student_id", sid),
      ]);
      const expiring = (subs.data || [])
        .filter((r: any) => r.active && r.expires_at)
        .map((r: any) => ({ id: String(r.course_id), title: r.courses?.title || "الكورس", days: Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / 864e5) }))
        .filter((r) => r.days > 0 && r.days <= 7)
        .sort((a, b) => a.days - b.days);
      if (alive) setSt({ courses: ids.length, homeworks, exams, expiring });
    })();
    return () => {
      alive = false;
    };
  }, [user?.studentId]);
  return st;
}

const EASE = [0.22, 0.8, 0.24, 1] as const;

export const Section = ({ title, action, children }: { title?: string; action?: { label: string; onClick: () => void }; children: ReactNode }) => (
  <motion.section className="mt-9 px-4" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.45, ease: EASE }}>
    {title && (
      <div className="mb-3 flex items-end justify-between">
        <h2 className="hf-title text-[18px] font-black leading-[1.6]">{kashida(title, 2)}</h2>
        {action && <button onClick={action.onClick} className="hf-link flex items-center gap-0.5 py-1 text-[12.5px] font-black">{action.label} <PiCaretLeftBold size={13} /></button>}
      </div>
    )}
    {children}
  </motion.section>
);

/** الوقت اللي فاضل زي مربع في الجدول الدوري: رقم كبير، أو كلمة لو يوم أو يومين */
function dueTile(due: string | null | undefined): { top: string; big: string; unit?: string } | null {
  const l = dueLabel(due);
  if (!due || !l) return null;
  if (l.tone === "late") return { top: "الميعاد", big: "عدّى" };
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const d = new Date(due), n = Math.round((day(d) - day(new Date())) / 864e5);
  if (n <= 0) {
    const h = Math.max(1, Math.ceil((d.getTime() - Date.now()) / 36e5));
    return h === 1 ? { top: "فاضل", big: "ساعة" } : h === 2 ? { top: "فاضل", big: "ساعتين" } : { top: "فاضل", big: String(h), unit: h <= 10 ? "ساعات" : "ساعة" };
  }
  if (n === 1) return { top: "آخره", big: "بكرة" };
  if (n === 2) return { top: "فاضل", big: "يومين" };
  return { top: "فاضل", big: String(n), unit: n <= 10 ? "أيام" : "يوم" };
}

/** كارت "عليك دلوقتي": مربع الوقت، والعنوان، وزرار واحد. وتحته الباقي في نفس الكارت */
const NowCard = ({ tile, tag, title, sub, actions, rest }: { tile: ReactNode; tag?: string; title: string; sub?: string; actions: { t: string; go: () => void }[]; rest?: ReactNode }) => (
  <div className="nc nc--p relative overflow-hidden rounded-[30px]">
    <span aria-hidden className="nc-art pointer-events-none absolute -left-8 -top-6 block w-[150px] rotate-[18deg]"><Flask /></span>
    <div className="relative p-4">
      <div className="flex items-center gap-4">
        <span className="nc-tile flex h-[92px] w-[80px] shrink-0 flex-col items-center justify-center rounded-[22px]">{tile}</span>
        <div className="min-w-0 flex-1">
          {tag && <span className="block text-[13.5px] font-extrabold leading-[1.6]">{tag}</span>}
          <h3 className="line-clamp-2 text-[20px] font-black leading-[1.5]">{title}</h3>
          {sub && <p className="line-clamp-1 text-[13.5px] font-bold leading-[1.7]">{sub}</p>}
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        {actions.map((a, i) => <button key={a.t} type="button" onClick={a.go} className={`${i ? "nc-b2" : "nc-b1"} h-[52px] flex-1 rounded-[18px] text-[16px] font-black active:scale-[.97]`}>{a.t}</button>)}
      </div>
    </div>
    {rest}
  </div>
);
const Due = ({ d }: { d: NonNullable<ReturnType<typeof dueTile>> }) => (
  <><span className="text-[13px] font-extrabold leading-[1.4]">{d.top}</span><b className={d.unit ? "text-[37px] font-black leading-[1.05] tabular-nums" : "text-[24px] font-black leading-[1.5]"}>{d.big}</b>{d.unit && <span className="text-[13px] font-extrabold leading-[1.4]">{d.unit}</span>}</>
);

export function HomeMore({ stats }: { stats: HomeStats }) {
  return (
    <>
      <HomeWork stats={stats} />
      <WhatsNew />
      {!!stats?.courses && <WeekTubes />}
      <ExamTrend />
      <FocusTimer />
      <DailyQuestion />
      <HomeTools />
      <HomeStyle />
    </>
  );
}

/** عليك دلوقتي + الحصة المفتوحة + الاشتراك اللي قرّب يخلص */
export function HomeWork({ stats }: { stats: HomeStats }) {
  const navigate = useNavigate();
  const { user } = useApp();
  const work = stats ? [...stats.homeworks, ...stats.exams].sort(byDue) : [];
  const top = work[0];
  const tile = dueTile(top?.due);

  return (
    <>
      <OpenSessionBanner />

      {/* أهم حاجة عليك، ولو مفيش حاجة القسم كله بيختفي */}
      {!stats ? (
        null
      ) : !stats.courses ? (
        <Section title="ابدأ من هنا">
          <NowCard tile={<PiPlayFill size={34} />} title="اختار كورس وابدأ أول درس" sub="واجباتك وامتحاناتك هتظهر هنا" actions={[{ t: "شوف كورسات صفّي", go: () => navigate(user?.grade ? `/grade/${user.grade}` : "/") }]} />
        </Section>
      ) : top ? (
        <Section title="عليك دلوقتي" action={work.length > 3 ? { label: `الكل (${work.length})`, onClick: () => navigate(top.kind === "exam" ? "/dashboard/exams" : "/dashboard/homework") } : undefined}>
          <NowCard tile={tile ? <Due d={tile} /> : top.kind === "exam" ? <PiExamFill size={38} /> : <PiNotePencilFill size={38} />}
            tag={top.kind === "exam" ? (top.minutes ? `امتحان، ${top.minutes} دقيقة` : "امتحان") : top.title.trim().startsWith("واجب") ? undefined : "واجب"} title={top.title} sub={top.course}
            actions={[{ t: top.kind === "exam" ? "ابدأ الامتحان" : "حلّ الواجب", go: () => navigate(top.to) }]}
            rest={work.length > 1 && (
              <div className="relative bg-[#4814B0] px-4 py-1">
                {work.slice(1, 3).map((w) => (
                  <button key={w.key} type="button" onClick={() => navigate(w.to)} className="nc-row flex w-full items-center gap-3 py-3.5 text-right active:opacity-70">
                    {w.kind === "exam" ? <PiExamFill size={23} className="shrink-0 text-[#EACD2C]" /> : <PiNotePencilFill size={23} className="shrink-0 text-[#EACD2C]" />}
                    <b className="line-clamp-1 min-w-0 flex-1 text-[15px] font-extrabold leading-[1.6]">{w.title}</b>
                    <span className="shrink-0 text-[13px] font-bold">{dueLabel(w.due)?.text || (w.kind === "exam" ? "امتحان" : "واجب")}</span>
                    <PiCaretLeftBold size={14} className="shrink-0" />
                  </button>
                ))}
              </div>
            )} />
        </Section>
      ) : null}

      {/* اشتراك قرّب يخلص */}
      {stats?.expiring.slice(0, 1).map((e) => (
        <section key={e.id} className="mt-2.5 px-4">
          <button onClick={() => navigate(`/courses/${e.id}`, coursePeek(e))} className="hx-soft flex w-full items-center gap-3.5 rounded-[24px] p-4 text-right active:scale-[.985]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiHourglassMediumFill size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="hx-t block text-[15px] font-black">
                {e.days === 1 ? "اشتراكك بيخلص بكرة" : e.days === 2 ? "فاضل يومين على اشتراكك" : `فاضل ${e.days} أيام على اشتراكك`}
              </span>
              <span className="hx-m mt-0.5 line-clamp-1 block text-[13px] font-bold">{e.title}</span>
            </span>
            <PiCaretLeftBold size={17} className="hx-m shrink-0" />
          </button>
        </section>
      ))}
    </>
  );
}

/** أدوات المذاكرة */
export function HomeTools() {
  const navigate = useNavigate();
  const { user } = useApp();
  const rank = useRank(user?.studentId);
  const MistakesScene = FEATURE_SCENES[3];
  const card = "ht-card group relative h-[172px] shrink-0 snap-center cursor-pointer overflow-hidden rounded-[30px] text-right active:scale-[.985]";
  const words = "absolute right-5 top-1/2 w-[46%] -translate-y-1/2 md:inset-x-6 md:top-5 md:w-auto md:translate-y-0";
  return (
    <>
      {/* تلات كروت: على الفون بتتسحب، وعلى الكمبيوتر جنب بعض */}
      <Section title="ذاكر بطريقتك">
        <div className="ht no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
          <button type="button" onClick={() => navigate("/dashboard/chemistry-lab?lab=1")} className={`${card} w-[86%] bg-[#6323E6] text-white`}>
            <span aria-hidden className="absolute bottom-0 left-0 block h-[90%] w-[50%] md:h-[60%] md:w-full"><LabBeaker /></span>
            <span className={words}>
              <b className="block text-[27px] font-black leading-[1.4]">{kashida("المختبر", 2)}</b>
              <span className="block text-[14.5px] font-bold leading-[1.7] [text-wrap:balance]">ارمي صوديوم في الميه وشوف هيحصل إيه</span>
            </span>
          </button>

          <button type="button" onClick={() => navigate("/dashboard/leaderboard")} className={`${card} w-[78%] bg-[#EACD2C] text-[#17112B]`}>
            <span aria-hidden className="absolute bottom-0 left-4 flex h-[80%] w-[40%] items-end gap-1.5 md:inset-x-6 md:h-[54%] md:w-auto">
              {[[2, 54], [1, 74], [3, 38]].map(([n, h], i) => (
                <motion.i key={n} initial={{ height: 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: EASE }} className={`relative flex flex-1 justify-center rounded-t-[16px] pt-2.5 text-[22px] font-black not-italic leading-none ${n === rank ? "bg-[#6323E6] text-white" : "bg-[#17112B] text-[#EACD2C]"}`}>
                  {n === 1 && <PiCrownSimpleFill size={29} className="absolute -top-[33px] text-[#17112B]" />}{n}
                </motion.i>
              ))}
            </span>
            <span className={words}>
              <b className="block text-[27px] font-black leading-[1.4]">{kashida("الأبطال", 2)}</b>
              <span className="block text-[14.5px] font-bold leading-[1.7] [text-wrap:balance]">{rank ? `ترتيبك ${rank} على صفّك` : "مين أوائل صفّك؟"}</span>
            </span>
          </button>

          <button type="button" onClick={() => navigate("/dashboard/mistakes")} className={`${card} ht-ink w-[86%] text-white`}>
            <span aria-hidden className="fa-live absolute inset-y-3 left-2 block w-[50%] md:inset-x-4 md:bottom-3 md:top-auto md:h-[56%] md:w-auto"><MistakesScene /></span>
            <span className={words.replace("w-[46%]", "w-[42%]")}>
              <b className="block text-[27px] font-black leading-[1.4]">{kashida("أخطائي", 2)}</b>
              <span className="block text-[14.5px] font-bold leading-[1.7] [text-wrap:balance]">حلّ اللي غلطت فيه مرة كمان</span>
            </span>
          </button>
        </div>
      </Section>
      <FeatureSceneStyles />
    </>
  );
}

export const HomeStyle = () => (
  <style>{`
        .nc--p { background: #6323E6; color: #FFFFFF; } .nc-art { color: rgba(255,255,255,.17); }
        .nc--p .nc-tile { background: #EACD2C; color: #17112B; }
        .nc--p .nc-b1 { background: #FFFFFF; color: #4814B0; } .nc-b2 { box-shadow: inset 0 0 0 2px currentColor; } .nc button { transition: transform .15s, opacity .15s; } .nc-row + .nc-row { border-top: 1.5px solid #6323E6; }
        .hx-soft { background: #F4F4F5; } html.dark .hx-soft { background: #17171A; }
        .hx-t { color: #14101F; } html.dark .hx-t { color: #F5F5F7; }
        .hx-m { color: #66666E; } html.dark .hx-m { color: #9A9AA3; }
        .hx-i { color: #6323E6; } html.dark .hx-i { color: #EACD2C; }
        .wk-off { background: #E6E6EA; color: #A1A1AA; } html.dark .wk-off { background: #26262B; color: #6C6C75; } .wk-now { color: #6323E6; box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .wk-now { color: #EACD2C; box-shadow: inset 0 0 0 2.5px #EACD2C; }
        .wk-link { background: #D9CBFA; } html.dark .wk-link { background: #35187A; }
        .ht-ink { background: #17112B; } html.dark .ht-ink { background: #1F1F24; } .ht-card { transition: transform .4s cubic-bezier(.22,.8,.24,1); } .ht { scroll-padding: 0 16px; }
        @media (min-width: 768px) { .ht { display: grid; grid-template-columns: 1.3fr 1fr 1.1fr; margin-inline: 0; padding-inline: 0; overflow: visible; } .ht-card { width: auto; height: 278px; } .ht-card:hover { transform: translateY(-8px); } }
        .dqc { background: #6323E6; color: #FFFFFF; transition: background-color .5s, color .5s; } .dqc--ok { background: #EACD2C; color: #17112B; }
        .dqc-tile { background: #EACD2C; color: #17112B; transition: background-color .5s, color .5s; } .dqc--ok .dqc-tile { background: #17112B; color: #EACD2C; }
        .dqc-arrow { background: #4814B0; color: #EACD2C; transition: background-color .5s, color .5s; } .dqc--ok .dqc-arrow { background: #17112B; color: #EACD2C; }
        .dq { background: #4814B0; color: #FFFFFF; transition: background-color .3s, color .3s, opacity .3s, transform .15s; } .dqc--ok .dq { background: #DDBF1F; color: #17112B; }
        @media (hover: hover) { .dq:enabled:hover { background: #FFFFFF; color: #4814B0; } }
        .dqc .dq.dq-ok { background: #15803D; color: #FFFFFF; } .dqc .dq.dq-no { background: #C0362C; color: #FFFFFF; } .dq-off { opacity: .5; }
        .hf button, .ws button { -webkit-tap-highlight-color: transparent; } .hf button:focus-visible, .ws button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
  `}</style>
);

/** ترتيب الطالب على صفّه، لو ليه ترتيب */
function useRank(sid?: number | string | null) {
  const [r, setR] = useState<number | null>(null);
  useEffect(() => {
    if (!sid) return;
    let alive = true;
    supabase.from("leaderboard_view").select("rank_in_grade, points").eq("student_id", sid).limit(1).then(({ data }: any) => {
      const x = data?.[0];
      if (alive) setR(x && Number(x.points) > 0 ? Number(x.rank_in_grade) || null : null);
    });
    return () => { alive = false; };
  }, [sid]);
  return r;
}

/** طالب سنتر وفيه حصة مفتوحة دلوقتي → زرار تسجيل الحضور */
function OpenSessionBanner() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [open, setOpen] = useState<{ title: string } | null>(null);
  useEffect(() => {
    if (user?.studyType !== "center") return;
    let alive = true;
    supabase.rpc("my_attendance").then(({ data }: any) => {
      const o = data?.center ? (data.sessions || []).find((x: any) => x.status === "open") : null;
      if (alive) setOpen(o ? { title: o.title } : null);
    });
    return () => {
      alive = false;
    };
  }, [user?.studyType]);
  if (!open) return null;
  return (
    <section className="mt-8 px-4">
      <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigate("/attendance/scan")} className="flex w-full items-center gap-3 rounded-[24px] bg-[#15803D] p-4 text-right text-white">
        <PiQrCodeBold size={30} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-black">سجّل حضورك دلوقتي</span>
          <span className="mt-0.5 block truncate text-[12.5px] font-bold text-white/85">{open.title}</span>
        </span>
        <PiCaretLeftBold size={16} className="shrink-0" />
      </motion.button>
    </section>
  );
}

/** أسبوعك: أنبوبة اختبار لكل يوم، بتتملي على قد الدروس اللي اتفرجت عليها */
export function WeekTubes() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [d, setD] = useState<{ days: { key: string; n: number; label: string; today: boolean }[]; week: number; done: number; streak: number } | null>(null);
  useEffect(() => {
    if (!user?.studentId) return;
    let alive = true;
    (async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const { data } = await supabase.from("lesson_progress").select("last_watched_at, is_completed")
        .eq("student_id", user.studentId).gte("last_watched_at", since).limit(500);
      const rows: any[] = data || [];
      const k = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
      const per: Record<string, number> = {};
      rows.forEach((r) => { if (r.last_watched_at) { const kk = k(new Date(r.last_watched_at)); per[kk] = (per[kk] || 0) + 1; } });
      const names = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];
      const days = Array.from({ length: 7 }, (_, i) => {
        const x = new Date(Date.now() - (6 - i) * 864e5);
        return { key: k(x), n: per[k(x)] || 0, label: names[x.getDay()], today: i === 6 };
      });
      const weekAgo = Date.now() - 7 * 864e5;
      const wk = rows.filter((r) => new Date(r.last_watched_at).getTime() >= weekAgo);
      let streak = 0;
      for (let i = 0; i < 30; i++) {
        const has = per[k(new Date(Date.now() - i * 864e5))];
        if (has) streak++; else if (i > 0) break;
      }
      if (alive) setD({ days, week: wk.length, done: wk.filter((r) => r.is_completed).length, streak });
    })();
    return () => { alive = false; };
  }, [user?.studentId]);
  if (!d) return null;
  const s = d.streak;
  // الأيام اللي ورا بعض بتتوصل في كبسولة واحدة
  return (
    <Section title="أسبوعك" action={{ label: "إحصائياتي", onClick: () => navigate("/profile") }}>
      <div className="hx-soft rounded-[30px] px-4 pb-4 pt-4">
        <div className="flex items-center gap-3.5 px-1">
          <motion.span aria-hidden initial={{ scale: 0.5, rotate: -20 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className={`flex h-[62px] min-w-[62px] items-center justify-center gap-1 rounded-[21px] px-3 ${s ? "bg-[#EACD2C] text-[#17112B]" : "wk-off"}`}>
            {s > 0 && <b className="text-[32px] font-black leading-none tabular-nums">{s}</b>}<PiFireFill size={s ? 25 : 33} />
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="hx-t text-[20px] font-black leading-[1.55]">{s === 0 ? "ابدأ سلسلتك النهارده" : s === 1 ? "أول يوم في السلسلة" : s === 2 ? "يومين ورا بعض" : `${s} ${s <= 10 ? "أيام" : "يوم"} ورا بعض`}</p>
            <p className="hx-m text-[14px] font-bold leading-[1.65]">{d.week ? `${lessons(d.week)} الأسبوع ده${d.done ? `، خلّصت منهم ${d.done}` : ""}` : "درس واحد يكفي عشان تبدأ"}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-7">
          {d.days.map((x, i) => {
            const on = x.n > 0, right = on && !!d.days[i - 1]?.n, left = on && !!d.days[i + 1]?.n;
            return (
              <div key={x.key} className="flex flex-col items-center" aria-label={`${x.label}: ${x.n ? lessons(x.n) : "مفيش"}`}>
                <span className={`mb-1.5 text-[13px] font-black leading-[1.5] ${x.today ? "hx-i" : "hx-m"}`}>{x.today ? "النهارده" : x.label}</span>
                <span className="relative flex h-[44px] w-full items-center justify-center">
                  {right && <i aria-hidden className="wk-link absolute inset-y-0 right-0 w-1/2" />}{left && <i aria-hidden className="wk-link absolute inset-y-0 left-0 w-1/2" />}
                  <motion.span initial={{ scale: 0.4, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 340, damping: 20, delay: 0.1 + i * 0.05 }}
                    className={`relative flex h-[44px] w-[44px] items-center justify-center rounded-full text-[17px] font-black tabular-nums ${on ? (x.today ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white") : x.today ? "wk-now" : "wk-off"}`}>{on ? x.n : x.today ? <PiPlayFill size={15} /> : ""}</motion.span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
const lessons = (n: number) => (n === 1 ? "درس واحد" : n === 2 ? "درسين" : n <= 10 ? `${n} دروس` : `${n} درس`);

/** سؤال كيميا كل يوم: [السؤال، الاختيارات، رقم الصح، ليه] */
const QUESTIONS: [string, string[], number, string][] = [
  ["الماء بيوصل لأعلى كثافة عند كام درجة؟", ["0°م", "4°م", "100°م"], 1, "عند 4°م، وعشان كده التلج أخف وبيطفو فوق الميه."],
  ["مين أعلى عنصر في السالبية الكهربية؟", ["الفلور", "الأكسجين", "الكلور"], 0, "الفلور حوالي 4 على مقياس باولنج، وده أعلى رقم في الجدول."],
  ["أنهي فلز سائل في درجة حرارة الغرفة؟", ["الصوديوم", "الرصاص", "الزئبق"], 2, "الزئبق فلز سائل، والبروم سائل بس لافلز."],
  ["العامل الحفّاز بيعمل إيه؟", ["بيزود كمية الناتج", "بيقلل طاقة التنشيط", "بيغيّر ثابت الاتزان"], 1, "بيسرّع التفاعل لما بيقلل طاقة التنشيط، ومش بيُستهلك في الآخر."],
  ["إيه اللي بيغيّر قيمة ثابت الاتزان؟", ["درجة الحرارة", "الضغط", "التركيز"], 0, "درجة الحرارة بس. الضغط والتركيز ممكن يحركوا الاتزان من غير ما الثابت يتغير."],
  ["الصوديوم لما يتفاعل مع الماء بيطلّع غاز إيه؟", ["الأكسجين", "ثاني أكسيد الكربون", "الهيدروجين"], 2, "بيتكوّن هيدروكسيد صوديوم ويتصاعد هيدروجين."],
  ["مين أخف فلز في الجدول الدوري؟", ["الألومنيوم", "الليثيوم", "المغنيسيوم"], 1, "الليثيوم أقل الفلزات كثافة، حوالي نص كثافة الماء."],
  ["C₆H₆ دي صيغة إيه؟", ["الهكسان", "الهكسان الحلقي", "البنزين العطري"], 2, "6 كربون في حلقة، وإلكتروناتهم غير المتمركزة هي سر ثباته."],
  ["العدد الذري للحديد كام؟", ["26", "24", "29"], 0, "الحديد 26، والكروم 24، والنحاس 29."],
  ["الماس معمول من أنهي عنصر؟", ["السيليكون", "الكربون", "البورون"], 1, "كربون نقي زي الجرافيت، والفرق في ترتيب الذرات."],
  ["مين فيهم غاز نبيل؟", ["النيتروجين", "الهيدروجين", "الأرجون"], 2, "الأرجون مستقر لأن غلافه الخارجي مكتمل."],
  ["المول الواحد فيه كام جسيم؟", ["6.02 × 10²³", "3.01 × 10²³", "22.4 × 10²³"], 0, "ده عدد أفوجادرو. أما 22.4 فده حجم مول الغاز باللتر في الظروف القياسية."],
  ["الـ pH بتاع الماء النقي عند 25°م كام؟", ["صفر", "7", "14"], 1, "7 يعني متعادل: أقل من كده حمضي وأعلى قلوي."],
  ["صيغة غاز الأوزون إيه؟", ["O₂", "CO₂", "O₃"], 2, "3 ذرات أكسجين، وبيمتص معظم الأشعة فوق البنفسجية."],
];
/** المعادلات: الأرقام الصغيرة بتتكتب صح تحت وفوق (C₆H₆ و 10²³) */
const SMALL = "₀₁₂₃₄₅₆₇₈₉", UPPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const Chem = ({ t }: { t: string }) => (
  <>{t.split(/([A-Z][A-Za-z₀-₉]*[₀-₉][A-Za-z₀-₉]*|[\d.]+ × 10[⁰¹²³⁴-⁹]+)/).map((x, i) => i % 2 === 0 ? x : (
    <bdi key={i} dir="ltr" className="inline-block" style={{ fontFamily: "'Geist Variable', Arial, sans-serif" }}>
      {x.split(/([₀-₉]+|[⁰¹²³⁴-⁹]+)/).map((c, j) => j % 2 === 0 ? c : SMALL.includes(c[0]) ? <sub key={j} className="text-[.68em]">{[...c].map((n) => SMALL.indexOf(n))}</sub> : <sup key={j} className="text-[.68em]">{[...c].map((n) => UPPER.indexOf(n))}</sup>)}
    </bdi>
  ))}</>
);

/** بعد الشرح بيقفل لوحده بعد كده (بالملي ثانية) */
const DQ_CLOSE = 14000;
export function DailyQuestion() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const [q, opts, right, why] = QUESTIONS[day % QUESTIONS.length];
  const [pick, setPick] = useState<number | null>(() => {
    try { const [d, p] = (localStorage.getItem("daily-q") || "").split(":"); return Number(d) === day && p ? Number(p) : null; } catch { return null; }
  });
  const done = pick !== null, ok = pick === right;
  /** مفتوح بالسهم. step: الاختيارات، ولما يجاوب بتتبدل بالشرح في نفس المكان */
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"ask" | "why">(done ? "why" : "ask");
  const [fresh, setFresh] = useState(false);
  const [hold, setHold] = useState(false);
  const choose = (i: number) => {
    if (done) return;
    setPick(i);
    setFresh(true);
    try { localStorage.setItem("daily-q", `${day}:${i}`); } catch { /* مش مهم */ }
  };
  // يشوف الصح والغلط لحظة، وبعدها الشرح
  useEffect(() => {
    if (!done || step === "why") return;
    const t = setTimeout(() => setStep("why"), 1000);
    return () => clearTimeout(t);
  }, [done, step]);
  // نسي يقفله؟ بيقفل لوحده بعد ما يلحق يقرا، ولو إيده عليه بيستنى
  const counting = open && step === "why" && !hold;
  useEffect(() => {
    if (!counting) return;
    const t = setTimeout(() => { setOpen(false); setFresh(false); }, DQ_CLOSE);
    return () => clearTimeout(t);
  }, [counting]);

  return (
    <Section>
      <div onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} className={`dqc overflow-hidden rounded-[28px] ${done && ok ? "dqc--ok" : ""}`}>
        <button type="button" aria-expanded={open} aria-controls="daily-q" onClick={() => { setOpen(!open); setFresh(false); }} className="flex w-full items-center gap-3.5 p-3.5 text-right">
          <span aria-hidden className="dqc-tile flex h-[54px] w-[50px] shrink-0 items-center justify-center rounded-[17px] text-[30px] font-black leading-none">{!done ? "؟" : ok ? <PiCheckBold size={25} /> : <PiLightbulbFill size={27} />}</span>
          <span className="min-w-0 flex-1">
            <b className="block text-[18.5px] font-black leading-[1.55]">{kashida("سؤال النهارده", 2)}</b>
            <span className="block text-[13.5px] font-bold leading-[1.6]">{!done ? "دقيقة واحدة وتعرف معلومة جديدة" : ok ? "جاوبت صح، سؤال جديد بكرة" : "شوف الشرح، وسؤال جديد بكرة"}</span>
          </span>
          <span aria-hidden className="dqc-arrow relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full">
            {/* الحلقة بتخلص، والكارت بيقفل معاها */}
            {counting && <svg viewBox="0 0 42 42" className="absolute inset-0 -rotate-90" fill="none"><motion.circle cx="21" cy="21" r="19.500" stroke="currentColor" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 1 }} animate={{ pathLength: 0 }} transition={{ duration: DQ_CLOSE / 1000, ease: "linear" }} /></svg>}
            <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.4, ease: EASE }}><PiCaretDownBold size={19} /></motion.span>
          </span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div id="daily-q" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="overflow-hidden">
              <div className="px-4 pb-5 pt-1.5">
                <p className="text-[20px] font-black leading-[1.65] [text-wrap:balance]"><Chem t={q} /></p>
                <AnimatePresence initial={false} mode="popLayout">
                  {step === "ask" ? (
                    <motion.div key="ask" exit={{ opacity: 0, transition: { duration: 0.2 } }} className="mt-3.5 space-y-2">
                      {opts.map((o, i) => {
                        const c = !done ? "" : i === right ? "dq-ok" : i === pick ? "dq-no" : "dq-off";
                        return (
                          <motion.button key={o} type="button" disabled={done} onClick={() => choose(i)} animate={c === "dq-no" ? { x: [0, -8, 7, -4, 2, 0] } : undefined} transition={{ duration: 0.4 }} className={`dq flex h-[54px] w-full items-center gap-3 rounded-[18px] px-4 text-right text-[16.5px] font-extrabold enabled:active:scale-[.98] ${c}`}>
                            <span className="min-w-0 flex-1"><Chem t={o} /></span>{c === "dq-ok" ? <PiCheckBold size={20} /> : c === "dq-no" ? <PiXBold size={19} /> : null}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  ) : (
                    <motion.div key="why" role="status" initial={fresh ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                      {ok ? (
                        <p className="mt-1 text-[16px] font-bold leading-[1.85]"><b className="font-black">برافو عليك. </b><Chem t={why} /></p>
                      ) : (
                        <div className="mt-3 flex items-center gap-4">
                          <TaalaAfhemak play={fresh} className="block w-[clamp(112px,35vw,142px)] shrink-0 overflow-visible" />
                          <motion.div initial={fresh ? { opacity: 0, x: -14 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.95, ease: EASE }} className="min-w-0 flex-1">
                            <s className="block text-[14px] font-bold leading-[1.6] decoration-[#EACD2C] decoration-2"><Chem t={opts[pick!]} /></s>
                            <b className="block text-[20px] font-black leading-[1.5] text-[#EACD2C]"><Chem t={opts[right]} /></b>
                            <p className="mt-0.5 text-[14.5px] font-bold leading-[1.75]"><Chem t={why} /></p>
                          </motion.div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Section>
  );
}
