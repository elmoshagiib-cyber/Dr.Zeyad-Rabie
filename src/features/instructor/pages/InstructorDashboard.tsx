/** الرئيسية: يومك في سطر، اللي مستنيك، النشاط والفلوس، والطلاب اللي محتاجين متابعة. كل الأرقام من قاعدة البيانات */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold, PiBellRingingFill, PiBroadcastFill, PiCheckCircleFill, PiHandCoinsFill, PiKeyFill, PiNotePencilFill, PiPlusBold, PiQuestionFill, PiSealCheckFill, PiSwordFill, PiWalletFill, PiWhatsappLogoFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { useToFix } from "@/features/instructor/layout/toFix";
import { pages, seen, useStudents, type Stu } from "@/features/instructor/layout/students";
import { ago, Bar, Btn, Card, Chips, Columns, Empty, Fail, few, hm, num, Page, Panel, shortG, Stats, students, Tag, wa, Who } from "@/features/instructor/ui/kit";
import { DAY, daysLeft, leftText, live, paid, useCore } from "@/features/instructor/ui/data";
import { kashida } from "@/components/ui/KTitle";
import { readCache, writeCache } from "@/lib/cached";

type D = { visits: [string, string][]; pays: { amount: number; at: string }[]; center: number; duel: number };
const DAYS = 14, key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
async function load(): Promise<D> {
  const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - DAYS + 1);
  const [v, p, w, q] = await Promise.all([
    pages<{ visitor_id: string; created_at: string }>((a, b) => supabase.from("site_visits").select("visitor_id, created_at").gte("created_at", from.toISOString()).order("created_at").range(a, b)).catch(() => []),
    supabase.from("subscription_payments").select("id, amount, created_at").eq("payment_status", "verified").order("id", { ascending: false }).limit(1000),
    supabase.from("wallets").select("student_id", { count: "exact", head: true }).eq("center_ok", false).gt("balance", 0),
    supabase.from("duel_questions").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);
  if (p.error) throw p.error;
  return { visits: v.map((x) => [x.created_at, x.visitor_id]), pays: ((p.data || []) as { amount: number; created_at: string }[]).map((x) => ({ amount: Number(x.amount), at: x.created_at })), center: w.count || 0, duel: q.error ? 5 : q.count || 0 };
}
type What = "visits" | "fresh" | "cash";
type Who2 = "ending" | "free" | "away";

export function InstructorDashboard() {
  const go = useNavigate(), { user } = useApp(), asks = useOpenQuestions(), fix = useToFix(), all = useStudents(), { d: core, bad } = useCore();
  const [d, setD] = useState<D | undefined>(() => readCache<D>("ins-home4")), [fail, setFail] = useState(false), [day, setDay] = useState(DAYS - 1), [what, setWhat] = useState<What>("visits"), [who, setWho] = useState<Who2>("ending"), [n, setN] = useState(0);
  useEffect(() => { let on = true; load().then((x) => { if (on) { setD(x); setFail(false); writeCache("ins-home4", x); } }, () => on && setFail(true)); return () => { on = false; }; }, [n]);
  // حصة شغالة دلوقتي أو خلال 24 ساعة
  const [next, setNext] = useState<{ id: string; title: string; status: string; starts_at: string } | null>(null);
  useEffect(() => { supabase.from("live_sessions").select("id, title, status, starts_at").in("status", ["live", "scheduled"]).lte("starts_at", new Date(Date.now() + DAY).toISOString()).gte("starts_at", new Date(Date.now() - DAY).toISOString()).order("starts_at").limit(10).then(({ data }) => { const l = (data || []) as { id: string; title: string; status: string; starts_at: string }[]; setNext(l.find((x) => x.status === "live") || l.find((x) => +new Date(x.starts_at) > Date.now() - 3 * 36e5) || null); }); }, []);
  const now = Date.now(), m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0); const p0 = new Date(m0); p0.setMonth(p0.getMonth() - 1);
  const cash = (a: number, b: number) => (d?.pays || []).reduce((x, p) => { const t = +new Date(p.at); return t >= a && t < b ? x + p.amount : x; }, 0);
  const month = cash(+m0, Infinity), before = cash(+p0, +m0);

  const days = useMemo(() => {
    const out = Array.from({ length: DAYS }, (_, i) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - DAYS + 1 + i); return { d: x, k: key(x), visits: 0, who: new Set<string>(), fresh: 0, cash: 0 }; }), at = new Map(out.map((x) => [x.k, x]));
    d?.visits.forEach(([t, v]) => { const x = at.get(key(new Date(t))); if (x) { x.visits++; x.who.add(v); } }); d?.pays.forEach((p) => { const x = at.get(key(new Date(p.at))); if (x) x.cash += p.amount; }); all?.forEach((s) => { const x = s.created_at && at.get(key(new Date(s.created_at))); if (x) x.fresh++; });
    return out;
  }, [d, all]);
  const sel = days[day], today = days[DAYS - 1], isToday = day === DAYS - 1;

  const f = useMemo(() => {
    if (!core || !all) return null;
    const by = new Map(all.map((s) => [s.id, s])), c = new Map(core.courses.map((x) => [x.id, x])), watched = new Map<number, number>(), done = new Set<number>();
    core.prog.forEach((p) => { if (p.at) watched.set(p.student_id, Math.max(watched.get(p.student_id) || 0, +new Date(p.at))); if (p.is_completed || p.progress_percent >= 85) done.add(p.student_id); });
    const last = (s: Stu) => Math.min(Date.now(), Math.max(seen(s), watched.get(s.id) || 0)), on = core.subs.filter(live), cash = on.filter((x) => paid(x, c.get(x.course_id))), rich = new Set(cash.map((x) => x.student_id)), ever = new Set(core.subs.filter((x) => paid(x, c.get(x.course_id))).map((x) => x.student_id));
    const ending = core.subs.filter((x) => paid(x, c.get(x.course_id)) && x.expires_at && daysLeft(x) >= -7 && daysLeft(x) <= 7 && by.has(x.student_id)).sort((a, b) => +new Date(a.expires_at!) - +new Date(b.expires_at!)).map((x) => ({ s: by.get(x.student_id)!, c: c.get(x.course_id)?.title || "الكورس", left: daysLeft(x) }));
    const free = [...new Set(on.map((x) => x.student_id))].filter((id) => !ever.has(id) && by.has(id)).map((id) => ({ s: by.get(id)!, done: done.has(id), at: last(by.get(id)!) })).sort((a, b) => Number(b.done) - Number(a.done) || b.at - a.at);
    const away = all.filter((s) => rich.has(s.id) && now - last(s) > 7 * DAY).map((s) => ({ s, at: last(s) })).sort((a, b) => a.at - b.at);
    const active = all.filter((s) => now - last(s) < 7 * DAY).length;
    const top = core.courses.map((x) => ({ ...x, n: on.filter((y) => y.course_id === x.id).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
    return { ending, free, away, active, top, rich: rich.size, onlyFree: free.length };
  }, [core, all]); // eslint-disable-line react-hooks/exhaustive-deps

  const todo = [
    { n: next ? 1 : 0, t: next?.status === "live" ? "البث المباشر شغال، افتح غرفة التحكم" : `بث «${next?.title}» ${next ? hm(next.starts_at) : ""}`, to: `/instructor/live/${next?.id}`, I: PiBroadcastFill },
    { n: asks, t: few(asks, "سؤال واحد مستني ردك", "سؤالين مستنيين ردك", "أسئلة مستنية ردك", "سؤال مستني ردك"), to: "/instructor/questions", I: PiQuestionFill },
    { n: fix, t: few(fix, "واجب واحد عايز تصحيح", "واجبين عايزين تصحيح", "واجبات عايزة تصحيح", "واجب عايز تصحيح"), to: "/instructor/submissions", I: PiNotePencilFill },
    { n: d?.center || 0, t: few(d?.center || 0, "طالب سنتر مستني تأكيدك", "طالبين سنتر مستنيين تأكيدك", "طلاب سنتر مستنيين تأكيدك", "طالب سنتر مستنيين تأكيدك"), to: "/instructor/wallets", I: PiSealCheckFill },
    { n: d && d.duel < 5 ? 1 : 0, t: "البطولة ناقصها أسئلة عشان تشتغل", to: "/instructor/forum", I: PiSwordFill },
  ].filter((x) => x.n > 0);
  const hour = new Date().getHours(), name = (user?.name || "").replace(/^(مستر|أ\.?|د\.?)\s+/, "").split(" ")[0];
  const pct = all?.length && f ? Math.round((f.active / all.length) * 100) : 0, first = (s: Stu) => s.full_name.trim().split(" ")[0];
  const line = [few(today.visits, "زيارة واحدة", "زيارتين", "زيارات", "زيارة"), today.fresh ? few(today.fresh, "طالب جديد", "طالبين جداد", "طلاب جداد", "طالب جديد") : "", today.cash ? `${num(today.cash)} جنيه` : ""].filter(Boolean);
  const WA = ({ s, t }: { s: Stu; t: string }) => <Btn small I={PiWhatsappLogoFill} href={wa(s.phone, t)} label={`كلّم ${s.full_name} على واتساب`} className="ip-wa" />;
  const Row = ({ s, sub, side, t }: { s: Stu; sub: string; side?: React.ReactNode; t: string }) => <li className="ip-in flex min-h-[64px] items-center gap-3 rounded-[20px] px-3.5 py-2"><button type="button" onClick={() => go(`/instructor/students/${s.id}`)} className="min-w-0 flex-1 text-right"><Who name={s.full_name} pic={s.avatar_url} sub={sub} /></button>{side}<WA s={s} t={t} /></li>;
  const lists: Record<Who2, { k: string; n: number; s: string; rows: React.ReactNode; to: string }> = {
    ending: { k: "بيخلصوا", n: f?.ending.length || 0, s: "اشتراكاتهم بتخلص الأسبوع ده أو لسه خلصانة", to: "/instructor/subscriptions?f=ending", rows: f?.ending.slice(0, 5).map((x, i) => <Row key={i} s={x.s} sub={x.c} side={<Tag tone={x.left < 0 ? "bad" : x.left <= 2 ? "warn" : "mute"}>{leftText(x.left)}</Tag>} t={`السلام عليكم ${first(x.s)}، اشتراكك في «${x.c}» ${x.left < 0 ? "خلص" : "قرب يخلص"}. تحب تجدد؟`} />) },
    free: { k: "في المجاني بس", n: f?.free.length || 0, s: "شافوا المجاني ولسه ماشتركوش. اللي كمّله فوق", to: "/instructor/students?f=free", rows: f?.free.slice(0, 5).map((x) => <Row key={x.s.id} s={x.s} sub={shortG(x.s.grade)} side={x.done ? <Tag tone="good">كمّل درس</Tag> : <span className="is-m text-[14.500px] font-bold max-sm:hidden">{x.at ? ago(new Date(x.at).toISOString()) : "مادخلش"}</span>} t={`السلام عليكم ${first(x.s)}، إيه رأيك في الحصة المجانية؟ باقي الشرح في كورس الشهر، ولو محتاج أي مساعدة في الاشتراك كلمني.`} />) },
    away: { k: "غايبين", n: f?.away.length || 0, s: "مشتركين بفلوس ومافتحوش المنصة من أسبوع أو أكتر", to: "/instructor/watch-progress?f=away", rows: f?.away.slice(0, 5).map((x) => <Row key={x.s.id} s={x.s} sub={shortG(x.s.grade)} side={<span className="is-m text-[14.500px] font-bold">{x.at ? ago(new Date(x.at).toISOString()) : "ولا مرة"}</span>} t={`السلام عليكم ${first(x.s)}، بقالك فترة مافتحتش المنصة. فيه حاجة واقفة معاك؟`} />) },
  };
  if ((fail && !d) || bad) return <Page title="الرئيسية"><Card><Fail again={() => location.reload()} /></Card></Page>;

  const L = lists[who], cards: Record<What, { h: string; v: number; s: string; u?: string }> = { visits: { h: "زيارات", v: sel.visits, s: `من ${few(sel.who.size, "زائر واحد", "زائرين", "زوار مختلفين", "زائر مختلف")}` }, fresh: { h: "طلاب جداد", v: sel.fresh, s: "سجّلوا في المنصة" }, cash: { h: "دخل", v: sel.cash, s: "جنيه من الاشتراكات" } };
  return (
    <DashWrap>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Panel className="min-h-[210px]"><div className="flex h-full items-center justify-between gap-4 p-5 md:p-8">
          <div className="min-w-0 flex-1"><p className="text-[16px] font-bold leading-[1.7]">{new Date().toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}</p><h1 className="text-[clamp(29px,3.300vw,46px)] font-black leading-[1.5]">{hour < 12 ? "صباح" : "مساء"} الخير يا {kashida("مستر", 1)} {name}</h1><p className="mt-1 text-[17px] font-bold leading-[1.8]">النهارده لحد دلوقتي: {d ? line.join("، ") : "…"}</p>
            <div className="mt-5 flex flex-wrap gap-2.5"><Btn tone="yel" I={PiPlusBold} onClick={() => go("/instructor/courses")}>ضيف حصة</Btn><button type="button" onClick={() => go("/instructor/notifications?new=1")} className="ip-ghost flex h-12 items-center gap-2 rounded-full px-5 text-[16px] font-black"><PiBellRingingFill size={20} /> ابعت إشعار</button></div></div>
          <div className="shrink-0 text-center max-sm:hidden"><Flask v={pct} /><b className="mt-1 block text-[16px] font-black leading-[1.5]">{f ? `${num(f.active)} من ${num(all!.length)}` : "…"}</b><span className="block text-[14.500px] font-bold leading-[1.5]">دخلوا آخر أسبوع</span></div>
        </div></Panel>
        <Card title="مستنيك" className="flex flex-col" side={todo.length > 0 && <Tag tone="warn">{todo.length}</Tag>}>
          {todo.length ? <ul className="space-y-2">{todo.map((x) => <li key={x.to}><button type="button" onClick={() => go(x.to)} className="ip-in ip-todo flex min-h-[60px] w-full items-center gap-3 rounded-[20px] p-2.5 text-right"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#EACD2C] text-[#17112B]"><x.I size={22} /></span><b className="min-w-0 flex-1 text-[16px] font-black leading-[1.55]">{x.t}</b><PiArrowLeftBold size={16} className="shrink-0" /></button></li>)}</ul>
            : <div className="flex flex-1 flex-col items-center justify-center py-4 text-center"><PiCheckCircleFill size={52} className="ip-good" /><b className="mt-2 text-[18px] font-black">كله تمام</b><span className="is-m text-[16px] font-bold">مفيش حاجة مستنياك دلوقتي</span></div>}
        </Card>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section className="ip-ink rounded-[28px] p-5 text-white md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3"><div><h2 className="text-[16.500px] font-extrabold leading-[1.6]">{cards[what].h} {isToday ? "النهارده" : sel.d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" })}</h2><b className="block text-[clamp(38px,3.800vw,54px)] font-black leading-[1.2] tabular-nums">{num(cards[what].v)}</b><p className="text-[15.500px] font-bold">{cards[what].s}</p></div>
            <div className="ip-seg flex rounded-full p-1">{([["visits", "الزيارات"], ["fresh", "الطلاب"], ["cash", "الدخل"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={what === k} onClick={() => setWhat(k)} className={`h-9 rounded-full px-3.5 text-[15px] font-black ${what === k ? "bg-[#EACD2C] text-[#17112B]" : ""}`}>{t}</button>)}</div></div>
          <div className="mt-5"><Columns key={what} at={day} setAt={setDay} h={168} data={days.map((x) => ({ k: x.k, t: String(x.d.getDate()), v: x[what], say: `${x.d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" })}: ${num(x[what])}` }))} /></div>
        </section>
        <Card className="flex flex-col justify-between"><div><h2 className="text-[16.500px] font-extrabold leading-[1.6]">دخل الشهر ده</h2><b className="block text-[clamp(38px,3.800vw,54px)] font-black leading-[1.25] tabular-nums">{d ? num(month) : "…"}<small className="mr-2 text-[18px]">جنيه</small></b><p className="is-m text-[15.500px] font-bold leading-[1.7]">{before ? `${month >= before ? "زيادة" : "أقل"} ${num(Math.abs(month - before))} عن الشهر اللي فات` : "أول شهر فيه دخل"}</p></div>
          <div className="mt-5 grid gap-2"><Btn tone="pri" I={PiWalletFill} onClick={() => go("/instructor/wallets")}>اشحن لطالب</Btn><div className="grid grid-cols-2 gap-2"><Btn I={PiKeyFill} onClick={() => go("/instructor/subscription-codes")}>أكواد</Btn><Btn I={PiHandCoinsFill} onClick={() => go("/instructor/reports")}>التقارير</Btn></div></div></Card>
      </div>

      <Stats busy={!all || !f} items={[{ k: "كل الطلاب", v: num(all?.length || 0), go: () => go("/instructor/students") }, { k: "مشتركين بفلوس", v: num(f?.rich || 0), go: () => go("/instructor/students?f=paid") }, { k: "في المجاني بس", v: num(f?.onlyFree || 0), go: () => go("/instructor/students?f=free") }, { k: "سنتر", v: num(all?.filter((s) => s.type === "center").length || 0), go: () => go("/instructor/students?t=center") }, { k: "أونلاين", v: num(all?.filter((s) => s.type !== "center").length || 0), go: () => go("/instructor/students?t=online") }]} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card title="محتاجين متابعة" side={<Btn small className="ip-btn--in" onClick={() => go(L.to)}>الكل</Btn>}>
          <Chips value={who} onChange={setWho} items={(["ending", "free", "away"] as const).map((k) => [k, lists[k].k, lists[k].n])} />
          <p className="is-m my-2.5 text-[15.500px] font-bold leading-[1.7]">{L.s}</p>
          {!f ? <Empty t="بنحمّل" /> : L.n ? <motion.ul key={who} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-1.5">{L.rows}</motion.ul> : <Empty t="محدش هنا" s="كويس، مفيش حد محتاج متابعة في القايمة دي" />}
        </Card>
        <div className="space-y-4">
          <Card title="آخر اللي سجّلوا" side={<Btn small className="ip-btn--in" onClick={() => go("/instructor/students?s=new")}>الكل</Btn>}><ul className="space-y-1.5">{[...(all || [])].sort((a, b) => +new Date(b.created_at || 0) - +new Date(a.created_at || 0)).slice(0, 4).map((s) => <li key={s.id}><button type="button" onClick={() => go(`/instructor/students/${s.id}`)} className="ip-in ip-todo flex min-h-[62px] w-full items-center gap-3 rounded-[20px] px-3.5 py-2 text-right"><span className="min-w-0 flex-1"><Who name={s.full_name} pic={s.avatar_url} sub={`${shortG(s.grade)}، ${s.type === "center" ? "سنتر" : "أونلاين"}`} /></span><span className="is-m shrink-0 text-[14.500px] font-bold">{ago(s.created_at)}</span></button></li>)}</ul></Card>
          <Card title="الكورسات" side={<Btn small className="ip-btn--in" onClick={() => go("/instructor/courses")}>الكل</Btn>}>{f?.top.length ? <ul className="space-y-3.5 pb-1">{f.top.map((c) => <li key={c.id}><span className="mb-1.5 flex items-baseline justify-between gap-4"><b className="min-w-0 truncate text-[16px] font-black leading-[1.6]">{c.title}</b><span className="shrink-0 text-[15px] font-black">{students(c.n)}</span></span><Bar v={(c.n / f.top[0].n) * 100} /></li>)}</ul> : <Empty t="لسه محدش اشترك" />}</Card>
        </div>
      </div>
    </DashWrap>
  );
}
const DashWrap = ({ children }: { children: React.ReactNode }) => <PageBare>{children}<style>{`.ip-ghost { background: rgba(255,255,255,.17); color: #FFFFFF; } .ip-ghost:hover { background: rgba(255,255,255,.26); } .ip-seg { background: rgba(255,255,255,.1); } .ip-todo { transition: transform .3s cubic-bezier(.22,.8,.24,1), box-shadow .2s; } @media (hover: hover) { .ip-todo:hover { transform: translateX(-5px); box-shadow: inset -5px 0 0 #EACD2C; } } .ip-card .ip-btn.ip-wa { background: var(--card); color: #157A4C; } html.dark .ip-card .ip-btn.ip-wa { color: #4ADE80; }`}</style></PageBare>;
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
const PageBare = ({ children }: { children: React.ReactNode }) => <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}><div className="ip space-y-4">{children}</div></DashboardLayout>;

/** دورق بيتملي على قد نسبة الطلاب النشيطين */
function Flask({ v }: { v: number }) {
  const y = 214 - (Math.max(5, Math.min(100, v)) / 100) * 146, B = "M82 14V82L22 188A24 24 0 0 0 43 224H177A24 24 0 0 0 198 188L138 82V14Z";
  return (
    <span className="relative inline-block"><svg aria-hidden viewBox="0 0 220 240" className="h-[118px] w-[110px]" fill="none" strokeLinecap="round" strokeLinejoin="round"><defs><clipPath id="ins-fl"><path d={B} /></clipPath></defs><path d={B} fill="#FFFFFF" fillOpacity=".12" /><g clipPath="url(#ins-fl)"><motion.g initial={{ y: 150 }} animate={{ y: 0 }} transition={{ duration: 1.2, ease: [0.22, 0.8, 0.24, 1] }}><path className="ins-wv" d={`M-80 ${y}q20 -9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V240H-80Z`} fill="#EACD2C" /></motion.g></g><path d={B} stroke="#FFFFFF" strokeWidth="8" /><path d="M68 14H152" stroke="#FFFFFF" strokeWidth="11" /></svg>
      <b className="absolute inset-x-0 bottom-[17px] text-center text-[23px] font-black tabular-nums" style={{ color: v > 26 ? "#17112B" : "#FFFFFF" }}>{v}%</b><style>{`@media (prefers-reduced-motion: no-preference) { .ins-wv { animation: ins-wv 3.6s linear infinite; } } @keyframes ins-wv { to { transform: translateX(80px); } }`}</style></span>
  );
}
