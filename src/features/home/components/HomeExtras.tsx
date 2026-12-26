/**
 * الرئيسية على الموبايل تحت الكورسات و"كمّل من آخر فيديو":
 *  أهم حاجة عليك → الجديد في كورساتك → أسبوعك → نتايجك → جلسة تركيز → سؤال النهارده → أدوات المذاكرة.
 *  اللي موجود في الشريط اللي تحت أو النافبار (واجبات، امتحانات، كورسات، إشعارات) مش بيتكرر هنا.
 */
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiCaretLeftBold, PiQrCodeBold, PiHourglassMediumFill, PiCheckBold, PiExamFill, PiNotePencilFill, PiPlayFill, PiFireFill, PiCrownSimpleFill } from "react-icons/pi";
import { ExamTrend, WhatsNew } from "@/features/home/components/HomeStudy";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";
import { useCached } from "@/lib/cached";
import { NotesPeek } from "@/features/notebook/NotesPeek";
import { kashida } from "@/components/ui/KTitle";
import DailyQuestion from "@/features/daily/DailyQuestion";
import { FocusCard } from "@/features/focus/FocusCard";
import { Flask } from "@/components/ui/ChemDoodles";
import { FEATURE_SCENES, FeatureSceneStyles } from "@/features/home/components/FeatureScenes";
import { LabBeaker } from "@/features/student/lab/LabBeaker";
import { activeCourseIds, studentSubs, byDue, dueLabel, pendingExams, pendingHomeworks, type WorkItem } from "@/lib/studentWork";

export type HomeStats = { courses: number; homeworks: WorkItem[]; exams: WorkItem[]; expiring: { id: string; title: string; days: number }[] } | null;

export function useHomeStats(): HomeStats {
  const { user } = useApp();
  const sid = user?.studentId;
  return useCached<NonNullable<HomeStats>>(sid ? `stats:${sid}` : null, async () => {
    const [ids, subs] = await Promise.all([activeCourseIds(sid!), studentSubs(sid!)]);
    const [homeworks, exams] = await Promise.all([
      pendingHomeworks(sid!, ids).catch(() => [] as WorkItem[]),
      pendingExams(sid!, ids).catch(() => [] as WorkItem[]),
    ]);
    const expiring = subs
      .filter((r) => r.active && r.expires_at)
      .map((r) => ({ id: String(r.course_id), title: r.courses?.title || "الكورس", days: Math.ceil((new Date(r.expires_at!).getTime() - Date.now()) / 864e5) }))
      .filter((r) => r.days > 0 && r.days <= 7)
      .sort((x, y) => x.days - y.days);
    return { courses: ids.length, homeworks, exams, expiring };
  }) ?? null;
}

const EASE = [0.22, 0.8, 0.24, 1] as const;

export const Section = ({ title, action, children }: { title?: string; action?: { label: string; onClick: () => void }; children: ReactNode }) => (
  <section className={`px-4 md:mt-9 ${title ? "mt-7" : "mt-3.5"}`}>
    {title && (
      <div className="mb-2.5 md:mb-3 flex items-end justify-between">
        <h2 className="hf-title text-[18px] font-black leading-[1.6]">{kashida(title, 2)}</h2>
        {action && <button onClick={action.onClick} className="hf-link flex items-center gap-0.5 py-1 text-[14px] font-black">{action.label} <PiCaretLeftBold size={13} /></button>}
      </div>
    )}
    {children}
  </section>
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
  <div className="nc nc--p relative overflow-hidden rounded-[24px] md:rounded-[30px]">
    <span aria-hidden className="nc-art pointer-events-none absolute -left-7 -top-6 block w-[112px] md:w-[150px] rotate-[18deg]"><Flask /></span>
    <div className="relative p-3 md:p-4">
      <div className="flex items-center gap-3 md:gap-4">
        <span className="nc-tile flex h-[66px] w-[62px] shrink-0 flex-col items-center justify-center rounded-[18px] max-md:[&>svg]:h-[27px] max-md:[&>svg]:w-[27px] md:h-[92px] md:w-[80px] md:rounded-[22px]">{tile}</span>
        <div className="min-w-0 flex-1">
          {tag && <span className="block text-[13.5px] font-extrabold leading-[1.6]">{tag}</span>}
          <h3 className="line-clamp-2 text-[17.5px] font-black leading-[1.5] md:text-[20px]">{title}</h3>
          {sub && <p className="line-clamp-1 text-[13.5px] font-bold leading-[1.7]">{sub}</p>}
        </div>
      </div>
      <div className="mt-3 flex gap-2 md:mt-4">
        {actions.map((a, i) => <button key={a.t} type="button" onClick={a.go} className={`${i ? "nc-b2" : "nc-b1"} h-[44px] flex-1 rounded-[15px] text-[15.5px] md:h-[52px] md:rounded-[18px] md:text-[16px] font-black active:scale-[.97]`}>{a.t}</button>)}
      </div>
    </div>
    {rest}
  </div>
);
const Due = ({ d }: { d: NonNullable<ReturnType<typeof dueTile>> }) => (
  <><span className="text-[13px] font-extrabold leading-[1.35]">{d.top}</span><b className={d.unit ? "text-[24px] font-black leading-none tabular-nums md:text-[37px] md:leading-[1.05]" : "text-[18.5px] font-black leading-[1.45] md:text-[24px]"}>{d.big}</b>{d.unit && <span className="text-[13px] font-extrabold leading-[1.35]">{d.unit}</span>}</>
);

export function HomeMore({ stats }: { stats: HomeStats }) {
  return (
    <>
      <HomeWork stats={stats} />
      <WhatsNew />
      <NotesPeek />
      {(!stats || stats.courses > 0) && <WeekTubes />}
      <ExamTrend />
      <Section><FocusCard /></Section>
      <Section><DailyQuestion /></Section>
      <HomeTools />
      <HomeStyle />
    </>
  );
}

/** عليك دلوقتي + الحصة المفتوحة + الاشتراك اللي قرّب يخلص */
/** calm: لو مفيش حاجة عليه، بدل الفراغ كارت بيقوله كده وبيقترح يعمل إيه */
export function HomeWork({ stats, calm }: { stats: HomeStats; calm?: boolean }) {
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
              <div className="relative bg-[#4814B0] px-3.5 md:px-4 md:py-1">
                {work.slice(1, 3).map((w) => (
                  <button key={w.key} type="button" onClick={() => navigate(w.to)} className="nc-row flex w-full items-center gap-3 py-2.5 text-right active:opacity-70 md:py-3.5">
                    {w.kind === "exam" ? <PiExamFill size={23} className="shrink-0 text-[#EACD2C]" /> : <PiNotePencilFill size={23} className="shrink-0 text-[#EACD2C]" />}
                    <b className="line-clamp-1 min-w-0 flex-1 text-[15px] font-extrabold leading-[1.6]">{w.title}</b>
                    <span className="shrink-0 text-[13px] font-bold">{dueLabel(w.due)?.text || (w.kind === "exam" ? "امتحان" : "واجب")}</span>
                    <PiCaretLeftBold size={14} className="shrink-0" />
                  </button>
                ))}
              </div>
            )} />
        </Section>
      ) : calm ? (
        <Section title="عليك دلوقتي">
          <NowCard tile={<PiCheckBold size={36} />} title="مفيش حاجة عليك" sub="الجديد هيظهر هنا" actions={[{ t: "راجع أخطائك", go: () => navigate("/dashboard/mistakes") }]} />
        </Section>
      ) : null}

      {/* اشتراك قرّب يخلص */}
      {stats?.expiring.slice(0, 1).map((e) => (
        <section key={e.id} className="mt-2.5 px-4">
          <button onClick={() => navigate(`/courses/${e.id}`, coursePeek(e))} className="hx-soft flex w-full items-center gap-3 rounded-[22px] p-3 text-right active:scale-[.985] md:gap-3.5 md:p-4">
            <span className="flex h-10 w-10 shrink-0 md:h-12 md:w-12 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiHourglassMediumFill size={22} /></span>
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
  const card = "ht-card group relative h-[132px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-[24px] md:rounded-[30px] text-right active:scale-[.985]";
  const words = "absolute right-4 top-1/2 w-[48%] -translate-y-1/2 md:inset-x-6 md:top-5 md:w-auto md:translate-y-0";
  return (
    <>
      {/* تلات كروت: على الفون بتتسحب، وعلى الكمبيوتر جنب بعض */}
      <Section title="ذاكر بطريقتك">
        <div className="ht no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
          <button type="button" onClick={() => navigate("/dashboard/chemistry-lab?lab=1")} className={`${card} w-[76%] bg-[#6323E6] text-white`}>
            <span aria-hidden className="absolute bottom-0 left-0 block h-[90%] w-[50%] md:h-[60%] md:w-full"><LabBeaker /></span>
            <span className={words}>
              <b className="block text-[21px] font-black leading-[1.5] md:text-[27px] md:leading-[1.4]">{kashida("المختبر", 2)}</b>
              <span className="block text-[13.5px] font-bold leading-[1.6] [text-wrap:balance] md:text-[14.5px] md:leading-[1.7]">ارمي صوديوم في الميه وشوف هيحصل إيه</span>
            </span>
          </button>

          <button type="button" onClick={() => navigate("/dashboard/leaderboard")} className={`${card} w-[68%] bg-[#EACD2C] text-[#17112B]`}>
            <span aria-hidden className="absolute bottom-0 left-4 flex h-[80%] w-[40%] items-end gap-1.5 md:inset-x-6 md:h-[54%] md:w-auto">
              {[[2, 54], [1, 74], [3, 38]].map(([n, h], i) => (
                <motion.i key={n} initial={{ height: 0 }} whileInView={{ height: `${h}%` }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: EASE }} className={`relative flex flex-1 justify-center rounded-t-[12px] pt-2 text-[18px] md:rounded-t-[16px] md:pt-2.5 md:text-[22px] font-black not-italic leading-none ${n === rank ? "bg-[#6323E6] text-white" : "bg-[#17112B] text-[#EACD2C]"}`}>
                  {n === 1 && <PiCrownSimpleFill className="absolute -top-[25px] h-[22px] w-[22px] text-[#17112B] md:-top-[33px] md:h-[29px] md:w-[29px]" />}{n}
                </motion.i>
              ))}
            </span>
            <span className={words}>
              <b className="block text-[21px] font-black leading-[1.5] md:text-[27px] md:leading-[1.4]">{kashida("الأبطال", 2)}</b>
              <span className="block text-[13.5px] font-bold leading-[1.6] [text-wrap:balance] md:text-[14.5px] md:leading-[1.7]">{rank ? `ترتيبك ${rank} على صفّك` : "مين أوائل صفّك؟"}</span>
            </span>
          </button>

          <button type="button" onClick={() => navigate("/dashboard/mistakes")} className={`${card} ht-ink w-[76%] text-white`}>
            <span aria-hidden className="fa-live absolute inset-y-3 left-2 block w-[50%] md:inset-x-4 md:bottom-3 md:top-auto md:h-[56%] md:w-auto"><MistakesScene /></span>
            <span className={words.replace("w-[48%]", "w-[44%]")}>
              <b className="block text-[21px] font-black leading-[1.5] md:text-[27px] md:leading-[1.4]">{kashida("أخطائي", 2)}</b>
              <span className="block text-[13.5px] font-bold leading-[1.6] [text-wrap:balance] md:text-[14.5px] md:leading-[1.7]">حلّ اللي غلطت فيه مرة كمان</span>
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
        .hf button, .ws button { -webkit-tap-highlight-color: transparent; } .hf button:focus-visible, .ws button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
  `}</style>
);

/** ترتيب الطالب على صفّه، لو ليه ترتيب */
function useRank(sid?: number | string | null) {
  return useCached<number | null>(sid ? `rank:${sid}` : null, async () => {
    const { data, error } = await supabase.from("leaderboard_view").select("rank_in_grade, points").eq("student_id", sid).limit(1);
    if (error) return undefined;
    const x: any = data?.[0];
    return x && Number(x.points) > 0 ? Number(x.rank_in_grade) || null : null;
  }) ?? null;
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
    <section className="mt-6 px-4 md:mt-8">
      <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigate("/attendance/scan")} className="flex w-full items-center gap-3 rounded-[22px] bg-[#15803D] p-3.5 md:p-4 text-right text-white">
        <PiQrCodeBold size={30} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-black">سجّل حضورك دلوقتي</span>
          <span className="mt-0.5 block truncate text-[14px] font-bold text-white/85">{open.title}</span>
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
  const sid = user?.studentId;
  const rows = useCached<{ last_watched_at: string; is_completed: boolean }[]>(sid ? `week:${sid}` : null, async () => {
    const { data, error } = await supabase.from("lesson_progress").select("last_watched_at, is_completed")
      .eq("student_id", sid).gte("last_watched_at", new Date(Date.now() - 30 * 864e5).toISOString()).limit(500);
    return error ? undefined : data || [];
  });
  const d = useMemo(() => {
    if (!rows) return null;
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
    return { days, week: wk.length, done: wk.filter((r) => r.is_completed).length, streak };
  }, [rows]);
  // المكان محجوز من الأول عشان اللي تحته ما يتحركش
  if (!d) return <Section title="أسبوعك"><div className="hx-soft h-[146px] rounded-[24px] md:h-[190px] md:rounded-[30px]" /></Section>;
  const s = d.streak;
  // الأيام اللي ورا بعض بتتوصل في كبسولة واحدة
  return (
    <Section title="أسبوعك" action={{ label: "إحصائياتي", onClick: () => navigate("/profile") }}>
      <div className="hx-soft rounded-[24px] p-3.5 md:rounded-[30px] md:p-4">
        <div className="flex items-center gap-3 md:gap-3.5 md:px-1">
          <motion.span aria-hidden initial={{ scale: 0.5, rotate: -20 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className={`flex h-[46px] min-w-[46px] items-center justify-center gap-0.5 rounded-[15px] px-2.5 max-md:[&>svg]:h-5 max-md:[&>svg]:w-5 md:h-[62px] md:min-w-[62px] md:gap-1 md:rounded-[21px] md:px-3 ${s ? "bg-[#EACD2C] text-[#17112B]" : "wk-off"}`}>
            {s > 0 && <b className="text-[24px] font-black leading-none tabular-nums md:text-[32px]">{s}</b>}<PiFireFill size={s ? 25 : 33} />
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="hx-t text-[17px] font-black leading-[1.5] md:text-[20px]">{s === 0 ? "ابدأ سلسلتك النهارده" : s === 1 ? "أول يوم في السلسلة" : s === 2 ? "يومين ورا بعض" : `${s} ${s <= 10 ? "أيام" : "يوم"} ورا بعض`}</p>
            <p className="hx-m text-[13.5px] font-bold leading-[1.6] md:text-[14px]">{d.week ? `${lessons(d.week)} الأسبوع ده${d.done ? `، خلّصت منهم ${d.done}` : ""}` : "درس واحد يكفي عشان تبدأ"}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-7 md:mt-5">
          {d.days.map((x, i) => {
            const on = x.n > 0, right = on && !!d.days[i - 1]?.n, left = on && !!d.days[i + 1]?.n;
            return (
              <div key={x.key} className="flex flex-col items-center" aria-label={`${x.label}: ${x.n ? lessons(x.n) : "مفيش"}`}>
                <span className={`mb-1 text-[13px] font-black md:mb-1.5 leading-[1.5] ${x.today ? "hx-i" : "hx-m"}`}>{x.today ? "النهارده" : x.label}</span>
                <span className="relative flex h-[34px] w-full md:h-[44px] items-center justify-center">
                  {right && <i aria-hidden className="wk-link absolute inset-y-0 right-0 w-1/2" />}{left && <i aria-hidden className="wk-link absolute inset-y-0 left-0 w-1/2" />}
                  <motion.span initial={{ scale: 0.4, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 340, damping: 20, delay: 0.1 + i * 0.05 }}
                    className={`relative flex h-[34px] w-[34px] items-center justify-center rounded-full text-[15px] md:h-[44px] md:w-[44px] md:text-[17px] font-black tabular-nums ${on ? (x.today ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white") : x.today ? "wk-now" : "wk-off"}`}>{on ? x.n : x.today ? <PiPlayFill size={15} /> : ""}</motion.span>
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
