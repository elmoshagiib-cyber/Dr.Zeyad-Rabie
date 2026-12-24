/** لوحة ولي الأمر على الموبايل: الخلاصة الأول، وبعدها اللي محتاج انتباه، وبعدها التفاصيل */
import { useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowsClockwiseBold, PiBookOpenTextFill, PiCalendarCheckFill, PiCheckCircleFill, PiClockFill, PiExamFill, PiNotebookFill, PiReceiptFill, PiShareNetworkFill, PiSignOutBold, PiWarningFill, PiWhatsappLogoFill } from "react-icons/pi";
import { CapBar } from "@/components/layout/CapBar";
import { LiveFlask } from "@/features/auth/components/AuthFlask";
import { AuthStyles, ChemLayer } from "@/features/auth/components/AuthKit";
import { kashida } from "@/components/ui/KTitle";

const DAY = 864e5;
const EASE = [0.22, 0.8, 0.24, 1] as const;
const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
const day = (d: string) => new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" });
const daysAgo = (d: string) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / DAY));
const ago = (d: string) => { const n = daysAgo(d); return n === 0 ? "النهارده" : n === 1 ? "امبارح" : n === 2 ? "من يومين" : n <= 10 ? `من ${n} أيام` : day(d); };
const daysWord = (n: number) => (n === 1 ? "يوم واحد" : n === 2 ? "يومين" : n <= 10 ? `${n} أيام` : `${n} يوم`);

const verdict = (v: number | null) =>
  v === null ? { t: "لسه مفيش نتايج", s: "أول امتحان أو واجب يتصحح هيظهر هنا" }
  : v >= 80 ? { t: "المستوى ممتاز", s: "النتايج عالية، كمّلوا كده" }
  : v >= 65 ? { t: "المستوى كويس", s: "شدّة بسيطة ويوصل للممتاز" }
  : v >= 50 ? { t: "محتاج شدّة", s: "راجعوا مع بعض الامتحانات اللي تحت" }
  : { t: "محتاج متابعة", s: "الأفضل تكلّموا المستر وتعرفوا نقط الضعف" };

export default function ParentPhone({ students, student, onPick, onExit, onRefresh, refreshing, onInvoice }: {
  students: any[]; student: any; onPick: (id: number) => void; onExit: () => void; onRefresh: () => void; refreshing: boolean; onInvoice: (p: any) => void;
}) {
  const [all, setAll] = useState(false);
  const [allSes, setAllSes] = useState(false);
  const first = (student.full_name || "الطالب").trim().split(/\s+/)[0];

  const d = useMemo(() => {
    const exams = (student.examResults || []).filter((e: any) => e.percentage != null);
    const hw = student.homeworkResults || [];
    const graded = hw.filter((h: any) => h.grade != null);
    const courses = student.courses || [];
    const exam = avg(exams.map((e: any) => Number(e.percentage)));
    const work = avg(graded.map((h: any) => (h.grade / (h.total_score || 100)) * 100));
    const done = courses.reduce((n: number, c: any) => n + (c.completed_lessons || 0), 0);
    const total = courses.reduce((n: number, c: any) => n + (c.total_lessons || 0), 0);
    const minutes = Math.round((student.lessonProgress || []).reduce((n: number, p: any) => n + (p.watched_seconds || 0), 0) / 60);
    const feed = [
      ...(student.examResults || []).map((e: any) => ({ k: `e${e.id}`, exam: true, t: e.exam_title || "امتحان", at: e.submitted_at, v: e.percentage != null ? Math.round(e.percentage) : null })),
      ...hw.map((h: any) => ({ k: `h${h.id}`, exam: false, t: h.homework_title || "واجب", at: h.submitted_at, v: h.grade != null ? Math.round((h.grade / (h.total_score || 100)) * 100) : null })),
    ].filter((x) => x.at).sort((a, b) => +new Date(b.at) - +new Date(a.at));
    const overall = avg([exam, work].filter((x): x is number => x !== null));

    const left = student.subscription_end_date ? Math.ceil((new Date(student.subscription_end_date).getTime() - Date.now()) / DAY) : null;
    const alerts: string[] = [];
    if (student.subscription_status === "expired" && courses.length) alerts.push("الاشتراك خلص، ومحتاج تجديد عشان الكورسات تفضل مفتوحة");
    else if (left !== null && left >= 0 && left <= 7) alerts.push(left === 0 ? "الاشتراك بيخلص النهارده" : `الاشتراك فاضل عليه ${daysWord(left)}`);
    const last = [...exams].sort((a: any, b: any) => +new Date(b.submitted_at || 0) - +new Date(a.submitted_at || 0))[0];
    if (last && last.percentage < 50) alerts.push(`آخر امتحان (${last.exam_title || "امتحان"}) نتيجته ${Math.round(last.percentage)}%`);
    if (feed[0] && daysAgo(feed[0].at) >= 10) alerts.push(`مفيش امتحان ولا واجب اتسلّم من ${daysWord(daysAgo(feed[0].at))}`);
    courses.filter((c: any) => c.active && c.total_lessons > 0 && !c.progress_percent && c.subscribed_at && daysAgo(c.subscribed_at) >= 5).slice(0, 2).forEach((c: any) => alerts.push(`كورس «${c.course_title}» لسه مبدأش`));
    // الحضور لطالب السنتر بس (الأونلاين مبيرجعلوش attendance)
    const a = student.attendance;
    const past = (a?.sessions || []).filter((s: any) => s.status !== "open");
    const att = a ? { came: (a.present || 0) + (a.late || 0), total: (a.present || 0) + (a.late || 0) + (a.absent || 0), present: a.present || 0, late: a.late || 0, absent: a.absent || 0, sessions: a.sessions || [] } : null;
    if (past[0]?.status === "absent") alerts.unshift(past[1]?.status === "absent" ? "غاب عن آخر حصتين في السنتر" : `غاب عن آخر حصة في السنتر (${day(past[0].opens_at)})`);
    const bars = [...exams].filter((e: any) => e.submitted_at).sort((a: any, b: any) => +new Date(a.submitted_at) - +new Date(b.submitted_at)).slice(-7);
    return { exam, work, done, total, minutes, feed, overall, alerts, bars, courses, pays: student.subscriptionPayments || [], left, att };
  }, [student]);

  const v = verdict(d.overall);
  const time = d.minutes >= 60 ? `${Math.floor(d.minutes / 60)}:${String(d.minutes % 60).padStart(2, "0")}` : `${d.minutes}`;
  const report = [`تقرير ${student.full_name} — منصة الكيميائي`, `${v.t}${d.overall !== null ? ` (${d.overall}%)` : ""}`, `الامتحانات: ${d.exam !== null ? `${d.exam}%` : "لسه"}`, `الواجبات: ${d.work !== null ? `${d.work}%` : "لسه"}`, `المحاضرات: ${d.done} من ${d.total}`, ...(d.att?.total ? [`حضور السنتر: ${d.att.came} من ${d.att.total}`] : [])].join("\n");
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: report });
      else window.open(`https://wa.me/?text=${encodeURIComponent(report)}`, "_blank", "noopener");
    } catch { /* قفل نافذة المشاركة */ }
  };
  const stats = [
    { I: PiExamFill, l: "الامتحانات", v: d.exam !== null ? `${d.exam}%` : "—" },
    { I: PiNotebookFill, l: "الواجبات", v: d.work !== null ? `${d.work}%` : "—" },
    { I: PiBookOpenTextFill, l: "محاضرات خلصت", v: `${d.done}`, x: `من ${d.total}` },
    { I: PiClockFill, l: "وقت المذاكرة", v: time, x: d.minutes >= 60 ? "ساعة" : "دقيقة" },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="rw pp relative min-h-[100dvh] pb-[calc(96px+env(safe-area-inset-bottom))]">
        <ChemLayer />
        <header className="sticky top-0 z-30 px-3 pt-[max(8px,env(safe-area-inset-top))]">
          <CapBar title={`متابعة ${first}`} action={<button type="button" onClick={onExit} aria-label="خروج" className="nb-round"><PiSignOutBold size={20} /></button>} />
        </header>

        <main className="relative space-y-3 px-4 pt-4">
          {students.length > 1 && (
            <div role="tablist" aria-label="اختار الطالب" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {students.map((s) => (
                <button key={s.id} type="button" role="tab" aria-selected={s.id === student.id} onClick={() => onPick(s.id)} className={`h-11 shrink-0 rounded-full px-5 text-[15px] font-black ${s.id === student.id ? "pp-tab--on" : "pp-tab"}`}>{(s.full_name || "").split(/\s+/).slice(0, 2).join(" ")}</button>
              ))}
            </div>
          )}

          {/* الخلاصة */}
          <motion.section key={student.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="pp-hero overflow-hidden rounded-[30px] p-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EACD2C] text-[20px] font-black text-[#1F1A05]">{student.avatar_url ? <img src={student.avatar_url} alt="" className="h-full w-full object-cover" /> : first.charAt(0)}</span>
              <span className="min-w-0"><b className="block truncate text-[16.5px] font-black leading-6">{student.full_name}</b><span className="block text-[13px] font-bold leading-5 text-white/85">{student.grade || ""}</span></span>
              <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="حدّث البيانات" className="mr-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4E18BF]"><PiArrowsClockwiseBold size={19} className={refreshing ? "animate-spin" : ""} /></button>
            </div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-[clamp(29px,8.8vw,36px)] font-black leading-[1.35]">{v.t}</h1>
                <p className="mt-1 text-[14.5px] font-bold leading-6 text-white/90">{v.s}</p>
              </div>
              <span className="relative block h-[138px] w-[128px] shrink-0">
                <LiveFlask fill={(d.overall ?? 6) / 100} corked={false} done={false} shake={0} drop={0} />
                {d.overall !== null && <b dir="ltr" className="absolute inset-x-0 bottom-[17px] text-center text-[25px] font-black leading-none text-[#17112B] [text-shadow:0_0_0_#fff]"><span className="rounded-full bg-white px-2.5 py-0.5">{d.overall}%</span></b>}
              </span>
            </div>
            {d.overall !== null && <p className="mt-3 text-[12.5px] font-bold text-white/80">متوسط الامتحانات والواجبات اللي اتصححت</p>}
          </motion.section>

          {/* محتاج انتباهك */}
          {d.alerts.length > 0 ? (
            <section className="pp-warn rounded-[26px] p-4">
              <h2 className="flex items-center gap-2 text-[17px] font-black"><PiWarningFill size={21} /> محتاج انتباهك</h2>
              <ul className="mt-2 space-y-1.5">{d.alerts.map((a) => <li key={a} className="flex gap-2 text-[14.5px] font-bold leading-6"><span aria-hidden className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full bg-current" />{a}</li>)}</ul>
            </section>
          ) : d.feed.length > 0 && (
            <section className="pp-card flex items-center gap-3 rounded-[26px] p-4"><PiCheckCircleFill size={26} className="shrink-0 text-[#16A34A]" /><p className="pp-t text-[15px] font-black">كله تمام، مفيش حاجة محتاجة انتباهك</p></section>
          )}

          <section className="grid grid-cols-2 gap-2.5">
            {stats.map((s) => (
              <div key={s.l} className="pp-card rounded-[24px] p-4">
                <span className="flex items-center gap-1.5 text-[13.5px] font-bold"><s.I size={18} className="pp-ac" /><span className="pp-m">{s.l}</span></span>
                <p className="pp-t mt-1.5 text-[29px] font-black leading-10 tabular-nums">{s.v} {s.x && <small className="pp-m text-[13px] font-bold">{s.x}</small>}</p>
              </div>
            ))}
          </section>

          {/* حضور السنتر */}
          {d.att && (
            <section className="pp-card rounded-[28px] p-5">
              <h2 className="pp-h text-[20px] font-black">{kashida("الحضور", 2)} في السنتر</h2>
              {d.att.sessions.length === 0 ? <p className="pp-m mt-2 text-[14.5px] font-bold leading-6">لسه مفيش حصص اتسجل حضورها. أول حصة هتظهر هنا</p> : (
                <>
                  <p className="pp-t mt-1 text-[29px] font-black leading-[1.5] tabular-nums">{d.att.came} <small className="pp-m text-[15px] font-bold">من {d.att.total} {d.att.total >= 3 && d.att.total <= 10 ? "حصص" : "حصة"} حضرها</small></p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([["في ميعاده", d.att.present, "bg-[#15803D]"], ["متأخر", d.att.late, "bg-[#EACD2C]"], ["غياب", d.att.absent, "bg-[#DC2626]"]] as [string, number, string][]).map(([l, n, c]) => (
                      <div key={l} className="pp-sub rounded-[18px] py-3 text-center">
                        <b className="pp-t block text-[22px] font-black leading-8 tabular-nums">{n}</b>
                        <span className="pp-m flex items-center justify-center gap-1.5 text-[13px] font-bold"><i aria-hidden className={`h-[8px] w-[8px] rounded-full ${c}`} />{l}</span>
                      </div>
                    ))}
                  </div>
                  <ul className="mt-2">
                    {(allSes ? d.att.sessions : d.att.sessions.slice(0, 4)).map((s: any) => {
                      const [t, c] = ({ present: ["حضر", "text-[#15803D] dark:text-[#4ADE80]"], late: ["متأخر", "text-[#8A6A00] dark:text-[#EACD2C]"], absent: ["غاب", "text-[#DC2626] dark:text-[#F87171]"] } as Record<string, string[]>)[s.status] || ["الحصة شغالة", "pp-m"];
                      return (
                        <li key={s.id} className="pp-row flex items-center gap-3 py-3">
                          <span className="pp-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"><PiCalendarCheckFill size={21} /></span>
                          <span className="min-w-0 flex-1"><b className="pp-t block truncate text-[15px] font-black leading-6">{s.title || "حصة"}</b><span className="pp-m block text-[13px] font-bold leading-5">{new Date(s.opens_at).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}{s.scanned_at ? ` · ${new Date(s.scanned_at).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" })}` : ""}</span></span>
                          <b className={`shrink-0 text-[15px] font-black ${c}`}>{t}</b>
                        </li>
                      );
                    })}
                  </ul>
                  {d.att.sessions.length > 4 && <button type="button" onClick={() => setAllSes(!allSes)} className="pp-soft mt-2 h-12 w-full rounded-[16px] text-[14.5px] font-black">{allSes ? "اعرض أقل" : `اعرض الكل (${d.att.sessions.length})`}</button>}
                </>
              )}
            </section>
          )}

          {/* تطور النتايج */}
          {d.bars.length > 1 && (
            <section className="pp-card rounded-[28px] p-5">
              <h2 className="pp-h text-[20px] font-black">{kashida("النتايج", 2)} مع الوقت</h2>
              <p className="pp-m mt-0.5 text-[13px] font-bold">آخر {d.bars.length} امتحانات بالترتيب</p>
              <div className="mt-4 flex h-[150px] items-end gap-2">
                {d.bars.map((b: any, i: number) => {
                  const p = Math.round(b.percentage);
                  return (
                    <div key={b.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                      <b className="pp-t text-[13px] font-black tabular-nums">{p}</b>
                      <motion.span initial={{ height: 0 }} whileInView={{ height: `${Math.max(p, 4)}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.07, ease: EASE }} className={`mt-1 block w-full max-w-[44px] rounded-[12px] ${i === d.bars.length - 1 ? "bg-[#EACD2C]" : "pp-bar"}`} />
                    </div>
                  );
                })}
              </div>
              <div className="pp-m mt-2 flex justify-between text-[12px] font-bold"><span>{day(d.bars[0].submitted_at)}</span><span>{day(d.bars[d.bars.length - 1].submitted_at)}</span></div>
            </section>
          )}

          {/* الكورسات */}
          <section className="pp-card rounded-[28px] p-5">
            <h2 className="pp-h text-[20px] font-black">{kashida("الكورسات", 2)}</h2>
            {d.courses.length === 0 ? <p className="pp-m mt-2 text-[14.5px] font-bold">مفيش اشتراك في كورسات دلوقتي</p> : (
              <div className="mt-3 space-y-4">
                {d.courses.map((c: any) => {
                  const over = c.expires_at && new Date(c.expires_at) < new Date();
                  return (
                    <div key={c.course_id}>
                      <div className="flex items-baseline justify-between gap-3"><b className="pp-t min-w-0 truncate text-[15.5px] font-black">{c.course_title || "كورس"}</b><b className="pp-ac shrink-0 text-[15px] font-black tabular-nums" dir="ltr">{c.progress_percent ?? 0}%</b></div>
                      <span className="pp-off mt-2 block h-[9px] overflow-hidden rounded-full"><motion.span initial={{ width: 0 }} whileInView={{ width: `${c.progress_percent ?? 0}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }} className="pp-bar block h-full rounded-full" /></span>
                      <p className="pp-m mt-1.5 text-[13px] font-bold">{c.completed_lessons || 0} من {c.total_lessons || 0} محاضرة · {over ? "الاشتراك خلص" : c.expires_at ? `لحد ${day(c.expires_at)}` : "اشتراك دايم"}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* آخر النشاط */}
          <section className="pp-card rounded-[28px] p-5">
            <h2 className="pp-h text-[20px] font-black">آخر {kashida("النشاط", 2)}</h2>
            {d.feed.length === 0 ? <p className="pp-m mt-2 text-[14.5px] font-bold">لسه مفيش امتحانات ولا واجبات</p> : (
              <>
                <ul className="mt-2">
                  <AnimatePresence initial={false}>
                    {(all ? d.feed : d.feed.slice(0, 4)).map((f) => (
                      <motion.li key={f.k} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="pp-row overflow-hidden">
                        <div className="flex items-center gap-3 py-3">
                          <span className="pp-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]">{f.exam ? <PiExamFill size={21} /> : <PiNotebookFill size={21} />}</span>
                          <span className="min-w-0 flex-1"><b className="pp-t block truncate text-[15px] font-black leading-6">{f.t}</b><span className="pp-m block text-[13px] font-bold leading-5">{f.exam ? "امتحان" : "واجب"} · {ago(f.at)}</span></span>
                          <b className={`shrink-0 text-[15.5px] font-black tabular-nums ${f.v === null ? "pp-m !text-[13px]" : f.v >= 50 ? "text-[#15803D] dark:text-[#4ADE80]" : "text-[#DC2626] dark:text-[#F87171]"}`} dir={f.v === null ? "rtl" : "ltr"}>{f.v === null ? "بيتصحح" : `${f.v}%`}</b>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                {d.feed.length > 4 && <button type="button" onClick={() => setAll(!all)} className="pp-soft mt-2 h-12 w-full rounded-[16px] text-[14.5px] font-black">{all ? "اعرض أقل" : `اعرض الكل (${d.feed.length})`}</button>}
              </>
            )}
          </section>

          {/* الفواتير */}
          {d.pays.length > 0 && (
            <section className="pp-card rounded-[28px] p-5">
              <h2 className="pp-h text-[20px] font-black">{kashida("الفواتير", 2)}</h2>
              <ul className="mt-1">
                {d.pays.map((p: any) => (
                  <li key={p.id} className="pp-row">
                    <button type="button" onClick={() => onInvoice(p)} className="flex w-full items-center gap-3 py-3 text-right">
                      <span className="pp-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"><PiReceiptFill size={21} /></span>
                      <span className="min-w-0 flex-1"><b className="pp-t block truncate text-[15px] font-black leading-6">{p.course_title || "اشتراك"}</b><span className="pp-m block text-[13px] font-bold leading-5">{p.created_at ? day(p.created_at) : ""} · {({ verified: "اتدفعت", pending: "بتتراجع", rejected: "مرفوضة", cancelled: "ملغية" } as Record<string, string>)[p.payment_status] || "بتتراجع"}</span></span>
                      <b className="pp-t shrink-0 text-[15px] font-black">{p.amount} جنيه</b>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>

        <div className="pp-foot fixed inset-x-0 bottom-0 z-30 grid grid-cols-[1fr_auto] gap-2.5 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
          <a href={`https://wa.me/201109414585?text=${encodeURIComponent(`السلام عليكم، أنا ولي أمر ${student.full_name} (${student.grade || ""})، وحابب أسأل عن المستوى.`)}`} target="_blank" rel="noopener noreferrer" className="rw-cta flex h-[56px] items-center justify-center gap-2.5 rounded-[19px] text-[16.5px] font-black active:scale-[.985]"><PiWhatsappLogoFill size={22} /> اسأل عن مستوى {first}</a>
          <button type="button" onClick={share} aria-label="ابعت التقرير" className="pp-soft flex h-[56px] w-[60px] items-center justify-center rounded-[19px] active:scale-95"><PiShareNetworkFill size={23} /></button>
        </div>
        <AuthStyles />
        <style>{`
          .pp { background: #FFFFFF; } html.dark .pp { background: #000000; }
          .pp-t { color: #14101F; } html.dark .pp-t { color: #F5F5F7; } .pp-m { color: #6B6B73; } html.dark .pp-m { color: #9A9AA4; }
          .pp-h { color: #6323E6; } html.dark .pp-h { color: #FFFFFF; } .pp-ac { color: #6323E6; } html.dark .pp-ac { color: #EACD2C; }
          .pp-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .pp-card { background: #141417; box-shadow: inset 0 0 0 1px #26262B; }
          .pp-hero { background: #6323E6; } .pp-warn { background: #EACD2C; color: #17112B; }
          .pp-tab { background: #F2F2F3; color: #14101F; } html.dark .pp-tab { background: #1A1A1E; color: #F5F5F7; } .pp-tab--on { background: #6323E6; color: #FFFFFF; }
          .pp-soft { background: #F2F2F3; color: #6323E6; } html.dark .pp-soft { background: #1F1F24; color: #EACD2C; }
          .pp-sub { background: #F4F4F5; } html.dark .pp-sub { background: #1C1C20; }
          .pp-bar { background: #6323E6; } .pp-off { background: #EDEDF0; } html.dark .pp-off { background: #26262B; }
          .pp-row + .pp-row { border-top: 1px solid #EDEDF0; } html.dark .pp-row + .pp-row { border-top-color: #222227; }
          .pp-foot { background: #FFFFFF; box-shadow: 0 -1px 0 #EDEDF0; } html.dark .pp-foot { background: #0C0C0E; box-shadow: 0 -1px 0 #222227; }
          .pp .pp-hero .fl-glass { fill: rgba(255,255,255,.14); } .pp .pp-hero .fl-line { stroke: #FFFFFF; stroke-width: 5; } .pp .pp-hero .fl-back { fill: #B89F17; } .pp .pp-hero .fl-liquid { fill: #EACD2C; } .pp .pp-hero .fl-bubble { fill: #FFFFFF; } .pp .pp-hero .fl-mark { stroke: #FFFFFF; }
        `}</style>
      </div>
    </MotionConfig>
  );
}
