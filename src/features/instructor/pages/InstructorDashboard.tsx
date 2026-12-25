/** نظرة عامة: اللي مستني المدرس دلوقتي، الزيارات، الفلوس، والطلاب الجداد. كل الأرقام من قاعدة البيانات */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold, PiHourglassMediumFill, PiNotePencilFill, PiQuestionFill, PiSealCheckFill, PiWalletFill, PiWhatsappLogoFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { pages, short, useStudents } from "@/features/instructor/layout/students";
import { readCache, writeCache } from "@/lib/cached";
import { kashida } from "@/components/ui/KTitle";
import { money } from "@/features/wallet/store";

type Pay = { id: number; student_id: number; course_id: string; amount: number; created_at: string; subscription_end_date: string };
type D = { days: { d: string; n: number; u: number }[]; fix: number; pays: Pay[]; courses: { id: string; title: string }[]; fresh: { id: number; full_name: string; grade: string; type: string; phone: string; created_at: string }[]; check: number; news: { id: number; course_id: string }[] };
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, DAYS = 14;
const plural = (n: number, one: string, two: string, few: string, many: string) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;

async function load(): Promise<D> {
  const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - DAYS + 1);
  const [visits, fix, pays, courses, fresh, wal, mine] = await Promise.all([
    pages<{ visitor_id: string; created_at: string }>((a, b) => supabase.from("site_visits").select("visitor_id, created_at").gte("created_at", from.toISOString()).order("created_at").range(a, b)).catch(() => []),
    supabase.from("homework_submissions").select("id, status, grade").is("grade", null).limit(1000),
    supabase.from("subscription_payments").select("id, student_id, course_id, amount, created_at, subscription_end_date").eq("payment_status", "verified").order("id", { ascending: false }).limit(1000),
    supabase.from("courses").select("id, title"),
    supabase.from("students").select("id, full_name, grade, type, phone, created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("wallets").select("student_id", { count: "exact", head: true }).eq("center_ok", false).gt("balance", 0),
    supabase.from("student_courses").select("id, course_id").eq("active", true).limit(1000),
  ]);
  const by = new Map<string, Set<string>>(), n = new Map<string, number>();
  visits.forEach((v) => { const k = key(new Date(v.created_at)); n.set(k, (n.get(k) || 0) + 1); (by.get(k) || by.set(k, new Set()).get(k)!).add(v.visitor_id); });
  return {
    days: Array.from({ length: DAYS }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return { d: d.toISOString(), n: n.get(key(d)) || 0, u: by.get(key(d))?.size || 0 }; }),
    fix: ((fix.data || []) as { status: string }[]).filter((x) => x.status !== "graded").length, pays: (pays.data || []) as Pay[], courses: (courses.data || []) as D["courses"], fresh: (fresh.data || []) as D["fresh"], check: wal.count || 0, news: (mine.data || []) as D["news"],
  };
}

export function InstructorDashboard() {
  const navigate = useNavigate(), { user } = useApp(), asks = useOpenQuestions(), all = useStudents();
  const [d, setD] = useState<D | undefined>(() => readCache<D>("ins-home3")), [bad, setBad] = useState(false), [day, setDay] = useState(DAYS - 1);
  useEffect(() => { let on = true; load().then((x) => { if (on) { setD(x); writeCache("ins-home3", x); } }, () => on && setBad(true)); return () => { on = false; }; }, []);
  const now = Date.now(), month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const prev = new Date(month); prev.setMonth(prev.getMonth() - 1);
  const sum = (a: number, b: number) => (d?.pays || []).filter((p) => { const t = +new Date(p.created_at); return t >= a && t < b; }).reduce((n, p) => n + Number(p.amount), 0);
  const cash = sum(+month, Infinity), before = sum(+prev, +month);
  // آخر اشتراك للطالب في الكورس هو اللي بيتحسب، فاللي جدّد مش بيظهر إنه هيخلص
  const newest = new Map<string, Pay>(); (d?.pays || []).forEach((p) => { const k = `${p.student_id}:${p.course_id}`, o = newest.get(k); if (!o || p.subscription_end_date > o.subscription_end_date) newest.set(k, p); });
  const ending = [...newest.values()].map((p) => ({ ...p, left: Math.ceil((+new Date(p.subscription_end_date) - now) / 864e5) })).filter((p) => p.left >= 0 && p.left <= 7).sort((a, b) => a.left - b.left);
  const todo = [
    { n: asks, t: plural(asks, "سؤال واحد مستني ردك", "سؤالين مستنيين ردك", "أسئلة مستنية ردك", "سؤال مستني ردك"), b: "رد عليهم", to: "/instructor/questions", I: PiQuestionFill },
    { n: d?.fix || 0, t: plural(d?.fix || 0, "واجب واحد مستني التصحيح", "واجبين مستنيين التصحيح", "واجبات مستنية التصحيح", "واجب مستني التصحيح"), b: "صحّح", to: "/instructor/submissions", I: PiNotePencilFill },
    { n: ending.length, t: plural(ending.length, "اشتراك واحد هيخلص الأسبوع ده", "اشتراكين هيخلصوا الأسبوع ده", "اشتراكات هتخلص الأسبوع ده", "اشتراك هيخلص الأسبوع ده"), b: "شوفهم", to: "#ending", I: PiHourglassMediumFill },
  ].filter((x) => x.n > 0);
  const max = Math.max(1, ...(d?.days || []).map((x) => x.n)), sel = d?.days[day];
  const center = (all || []).filter((s) => s.type === "center").length, top = (d?.courses || []).map((c) => ({ ...c, n: d!.news.filter((x) => x.course_id === c.id).length })).filter((c) => c.n).sort((a, b) => b.n - a.n).slice(0, 5);
  const name = (id: number) => all?.find((s) => s.id === id), title = (id: string) => (d?.courses.find((c) => c.id === id)?.title || "كورس").trim();
  const wa = (phone: string, t: string) => `https://wa.me/2${phone.replace(/^\+?2(?=01)/, "")}?text=${encodeURIComponent(t)}`;
  const hour = new Date().getHours();

  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}>
      <div className="io">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6"><h1 className="text-[clamp(28px,3vw,42px)] font-black leading-[1.5]">{hour < 12 ? "صباح الخير" : "مساء الخير"} يا {kashida("مستر", 1)} {(user?.name || "").replace(/^(مستر|أ\.?|د\.?)\s+/, "").split(" ")[0]}</h1><p className="is-m text-[17px] font-bold">{new Date().toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}</p></header>
        {!d ? bad ? <div className="io-card rounded-[28px] py-16 text-center text-[19px] font-black">البيانات ماحمّلتش، اتأكد من النت وافتح الصفحة تاني</div> : <div aria-hidden className="grid gap-4 lg:grid-cols-[2fr_1fr]"><div className="io-card h-[360px] animate-pulse rounded-[28px]" /><div className="io-card h-[360px] animate-pulse rounded-[28px]" /></div> : <>
          {todo.length > 0 && <div className="mb-4 grid gap-2.5 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] md:gap-4">{todo.map((x) => <button key={x.to} type="button" onClick={() => (x.to[0] === "#" ? document.getElementById("ending")?.scrollIntoView({ behavior: "smooth", block: "start" }) : navigate(x.to))} className="io-do flex items-center gap-3.5 rounded-[26px] bg-[#EACD2C] p-3.5 text-right text-[#17112B] md:p-4"><span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[18px] bg-[#17112B] text-[#EACD2C]"><x.I size={27} /></span><b className="min-w-0 flex-1 text-[17px] font-black leading-[1.55]">{x.t}</b><span className="flex shrink-0 items-center gap-1.5 text-[15.5px] font-black max-xl:hidden">{x.b} <PiArrowLeftBold size={15} /></span></button>)}</div>}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {/* الزيارات */}
            <section className="io-ink flex flex-col rounded-[28px] p-5 text-white md:p-7">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1"><div><h2 className="text-[18px] font-extrabold">{day === DAYS - 1 ? "زيارات النهارده" : `زيارات ${new Date(sel!.d).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}`}</h2><b className="block text-[clamp(52px,5vw,74px)] font-black leading-[1.15] tabular-nums">{money(sel!.n)}</b></div><p className="pb-2 text-[17px] font-bold">من {money(sel!.u)} زائر مختلف</p></div>
              <div className="mt-6 flex h-[190px] items-end gap-[5px] md:h-[210px] md:gap-2.5">{d.days.map((x, i) => <button key={x.d} type="button" onClick={() => setDay(i)} onMouseEnter={() => setDay(i)} aria-label={`${new Date(x.d).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" })}، ${x.n} زيارة`} aria-pressed={i === day} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2 overflow-hidden text-center"><motion.i initial={{ height: "3%" }} animate={{ height: `${Math.max(3, (x.n / max) * 100)}%` }} transition={{ duration: 0.7, delay: i * 0.025, ease: [0.22, 0.8, 0.24, 1] }} className={`block min-h-0 w-full rounded-[9px] md:rounded-[13px] ${i === day ? "bg-[#EACD2C]" : "io-bar"}`} /><span className={`text-[13px] font-extrabold tabular-nums md:text-[15px] ${i === day ? "text-[#EACD2C]" : ""}`}>{new Date(x.d).getDate()}</span></button>)}</div>
            </section>
            {/* الفلوس */}
            <section className="io-pur relative flex flex-col justify-between rounded-[28px] p-5 text-white md:p-7">
              <div><h2 className="text-[18px] font-extrabold">دخل الشهر ده</h2><b className="block text-[clamp(48px,4.4vw,66px)] font-black leading-[1.2] tabular-nums">{money(cash)}<small className="mr-2 text-[19px]">جنيه</small></b><p className="text-[17px] font-bold leading-[1.7]">الشهر اللي فات {money(before)} جنيه</p></div>
              <div className="mt-6 space-y-2.5"><button type="button" onClick={() => navigate("/instructor/wallets")} className="flex h-[58px] w-full items-center justify-center gap-2.5 rounded-full bg-[#EACD2C] text-[17.5px] font-black text-[#17112B]"><PiWalletFill size={24} /> اشحن لطالب</button><button type="button" onClick={() => navigate("/instructor/subscription-codes")} className="io-pb h-[54px] w-full rounded-full text-[16.5px] font-black">اعمل أكواد</button></div>
            </section>
          </div>
          {/* الأرقام */}
          <dl className="io-card mt-4 grid grid-cols-2 rounded-[28px] px-5 py-3 md:grid-cols-4 md:px-7 md:py-5">{([["كل الطلاب", all?.length ?? 0], ["سنتر", center], ["أونلاين", (all?.length ?? 0) - center], ["اشتراكات شغالة", d.news.length]] as const).map(([k, v]) => <div key={k} className="py-2"><dt className="is-m text-[16px] font-bold">{k}</dt><dd className="text-[clamp(32px,3vw,44px)] font-black leading-[1.3] tabular-nums">{all ? money(v) : "…"}</dd></div>)}</dl>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
            <section className="io-card rounded-[28px] p-5 md:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-[23px] font-black leading-[1.5]">آخر اللي سجّلوا</h2><button type="button" onClick={() => navigate("/instructor/students")} className="io-more">كل الطلاب</button></div>
              <ul>{d.fresh.map((s) => <li key={s.id} className="io-line"><button type="button" onClick={() => navigate(`/instructor/students/${s.id}`)} className="flex w-full items-center gap-3 py-3 text-right"><span className="io-av">{s.full_name.trim()[0]}</span><span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{s.full_name}</b><span className="is-m block text-[15px] font-bold">{short(s.grade)}، {s.type === "center" ? "سنتر" : "أونلاين"}</span></span><span className="is-m shrink-0 text-[15px] font-bold">{new Date(s.created_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" })}</span></button></li>)}</ul></section>
            <div className="space-y-4">
              {ending.length > 0 && <section id="ending" className="io-card scroll-mt-4 rounded-[28px] p-5 md:p-6"><h2 className="text-[23px] font-black leading-[1.5]">اشتراكات هتخلص</h2><ul>{ending.slice(0, 6).map((p) => { const s = name(p.student_id); return <li key={p.id} className="io-line flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{s?.full_name || "طالب"}</b><span className="is-m block truncate text-[15px] font-bold">{title(p.course_id)}</span></span><b className={`shrink-0 text-[16px] font-black ${p.left <= 2 ? "io-hot" : ""}`}>{p.left === 0 ? "النهارده" : p.left === 1 ? "بكرة" : p.left === 2 ? "بعد يومين" : `بعد ${p.left} أيام`}</b>{s?.phone && <a href={wa(s.phone, `السلام عليكم ${s.full_name.split(" ")[0]}، اشتراكك في «${title(p.course_id)}» قرب يخلص. تحب تجدد؟`)} target="_blank" rel="noopener noreferrer" aria-label={`كلّم ${s.full_name} على واتساب`} className="io-wa flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><PiWhatsappLogoFill size={23} /></a>}</li>; })}</ul></section>}
              <section className="io-card rounded-[28px] p-5 md:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-[23px] font-black leading-[1.5]">الكورسات بالمشتركين</h2><button type="button" onClick={() => navigate("/instructor/courses")} className="io-more">الكورسات</button></div>
                {top.length ? <ul className="mt-2 space-y-4 pb-1">{top.map((c) => <li key={c.id}><span className="flex items-baseline justify-between gap-4"><b className="min-w-0 truncate text-[17px] font-black leading-[1.7]">{c.title}</b><b className="shrink-0 text-[20px] font-black tabular-nums">{c.n}</b></span><span className="io-track mt-1 block h-3 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${(c.n / top[0].n) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }} className="io-fill block h-full rounded-full" /></span></li>)}</ul> : <p className="py-8 text-center text-[17px] font-black">لسه محدش اشترك</p>}</section>
              {d.check > 0 && <button type="button" onClick={() => navigate("/instructor/wallets")} className="io-card flex w-full items-center gap-3 rounded-[28px] p-5 text-right"><PiSealCheckFill size={28} className="shrink-0 text-[#6323E6] dark:text-[#EACD2C]" /><b className="flex-1 text-[17px] font-black leading-[1.6]">فيه طلاب معاهم رصيد ومستنيين تأكيد السنتر</b><PiArrowLeftBold size={17} /></button>}
            </div>
          </div></>}
        <style>{`
          .io-card { background: var(--card); } .io-ink { background: #17112B; } html.dark .io-ink { background: #1C1730; } .io-bar { background: #4A4268; } @media (hover: hover) { button:hover > .io-bar { background: #6A618B; } } .io-pur { background: #6323E6; } html.dark .io-pur { background: #4E18BF; } .io-pb { background: #4814B0; } html.dark .io-pb { background: #35108A; }
          .io-line + .io-line { border-top: 1.5px solid var(--line); } .io-av { display: flex; height: 48px; width: 48px; flex-shrink: 0; align-items: center; justify-content: center; border-radius: 16px; background: var(--in); color: var(--pri); font-size: 19px; font-weight: 900; } html.dark .io-av { color: #EACD2C; } .io-more { height: 42px; border-radius: 999px; background: var(--in); padding: 0 18px; font-size: 15.5px; font-weight: 800; }
          .io-track { background: var(--line); } .io-fill { background: #6323E6; } html.dark .io-fill { background: #EACD2C; } .io-wa { background: var(--in); color: #157A4C; } html.dark .io-wa { color: #4ADE80; } .io-hot { color: #C2321F; } html.dark .io-hot { color: #F87171; } .io-do { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } @media (hover: hover) { .io-do:hover { transform: translateY(-3px); } }
        `}</style>
      </div>
    </DashboardLayout>
  );
}
