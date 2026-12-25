/** /dashboard/live/:id للطالب: قبل الحصة كارت وعد تنازلي، وأول ما تبدأ الغرفة بتفتح لوحدها، وبعدها رسالة وتقييم */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiHouseFill, PiStarFill } from "react-icons/pi";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";
import { Blank, EASE, LiveStyle } from "./bits";
import { LiveCard } from "./LiveCard";
import { Files, RoomView } from "./RoomView";
import { mins, patchLive, reloadLives, rpc, say, sync, tick, useLives, useNow, useRoom, type Card, type Enter } from "./store";

const SHY: Record<string, string> = { closed: "المستر قفل التعليقات", muted: "المستر وقّف التعليق عندك في الحصة دي", private: "ماينفعش تكتب أرقام موبايل أو روابط هنا", long: "التعليق طويل", out: "انت خرجت من الحصة. افتح الصفحة تاني" };

/** رد الخروج لازم يوصل حتى والصفحة بتقفل، فبنبعته بـ keepalive */
let token = "";
const bye = (id: string, secs: number) => { const c = supabase as unknown as { supabaseUrl: string; supabaseKey: string }; if (token) fetch(`${c.supabaseUrl}/rest/v1/rpc/live_leave`, { method: "POST", keepalive: true, headers: { apikey: c.supabaseKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_id: id, p_secs: secs }) }).catch(() => {}); };

function Live({ d, back, over }: { d: Enter; back: () => void; over: () => void }) {
  const room = useRoom(d.key!, d.hub), [me, setMe] = useState(d.me), [votes, setVotes] = useState(d.votes || {}), [meter] = useState(() => ({ secs: 0, playing: false })), sent = useRef(0);
  useEffect(() => { if (room.over) over(); }, [room.over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let alive = true, t = 0;
    const take = () => { const n = Math.round(meter.secs - sent.current); sent.current += n; return Math.max(0, n); };
    const beat = async () => {
      clearTimeout(t);
      try {
        const { data } = await supabase.auth.getSession(); token = data.session?.access_token || "";
        const n = take(), r = await rpc<{ status: string; muted?: boolean; hand?: boolean }>("live_beat", { p_id: d.id, p_secs: n }).catch((e) => { sent.current -= n; throw e; });
        if (!alive) return;
        if (r.status === "out") await rpc("live_enter", { p_id: d.id }); else if (r.status !== "live") return over(); else setMe((m) => ({ ...m, muted: !!r.muted, hand: !!r.hand }));
      } catch { /* هنجرب في الدقة الجاية */ }
      if (alive) t = window.setTimeout(beat, 40000 + Math.random() * 10000);
    };
    supabase.auth.getSession().then(({ data }) => { token = data.session?.access_token || ""; });
    t = window.setTimeout(beat, 12000 + Math.random() * 8000);
    const hide = () => bye(d.id, take()), show = (e: PageTransitionEvent) => { if (e.persisted) beat(); };
    window.addEventListener("pagehide", hide); window.addEventListener("pageshow", show);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    let lock: { release: () => Promise<void> } | null = null; const wake = () => { if (!document.hidden) (navigator as any).wakeLock?.request("screen").then((l: any) => { lock = l; }).catch(() => {}); }; wake(); document.addEventListener("visibilitychange", wake);
    return () => { alive = false; clearTimeout(t); window.removeEventListener("pagehide", hide); window.removeEventListener("pageshow", show); document.removeEventListener("visibilitychange", wake); lock?.release().catch(() => {}); document.body.style.overflow = old; bye(d.id, take()); };
  }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <RoomView s={d} video={d.video} provider={d.provider} room={room} me={me} votes={votes} meter={meter} act={{
    back,
    comment: async (t) => {
      try { const r = await rpc<{ id?: number; error?: string; wait?: number }>("live_comment", { p_id: d.id, p_body: t }); if (r.id) { room.poke(); return Math.max(1, room.state?.slow || 3); } if (r.error === "slow") { toast(`استنى ${r.wait} ثواني وابعت تاني`); return null; } if (r.error === "muted") setMe((m) => ({ ...m, muted: true })); toast.error(SHY[r.error || ""] || "التعليق ماتبعتش"); return null; }
      catch { toast.error("النت ضعيف، التعليق ماتبعتش"); return null; }
    },
    react: (k, n) => { rpc("live_react", { p_id: d.id, p_kind: k, p_n: n }).catch(() => {}); },
    hand: (up) => { setMe((m) => ({ ...m, hand: up })); rpc<boolean>("live_hand", { p_id: d.id, p_up: up }).then((v) => { setMe((m) => ({ ...m, hand: v })); if (v) toast.success("المستر شايف إيدك مرفوعة"); }).catch(() => setMe((m) => ({ ...m, hand: !up }))); },
    vote: async (poll, pick) => { try { const r = await rpc<{ pick?: number; error?: string }>("live_vote", { p_poll: poll, p_pick: pick }); if (r.pick) { setVotes((v) => ({ ...v, [poll]: r.pick! })); room.poke(); } else toast.error("السؤال اتقفل"); } catch { toast.error("الإجابة ماوصلتش، جرّب تاني"); } },
  }} />;
}

export function After({ d, onRate, home, demo }: { d: Pick<Enter, "title" | "me" | "files" | "started_at" | "ended_at" | "minutes">; onRate: (n: number, note: string) => Promise<boolean>; home: () => void; demo?: boolean }) {
  const [hot, setHot] = useState(0), [n, setN] = useState(d.me.stars || 0), [note, setNote] = useState(""), [done, setDone] = useState(!!d.me.stars), [busy, setBusy] = useState(false), W = ["", "محتاجة شغل", "مش بطالة", "حلوة", "جامدة", "عشرة على عشرة"];
  return (
    <div className="mx-auto max-w-[760px] space-y-4">
      <section className="lv-panel relative overflow-hidden rounded-[36px] px-5 pb-8 pt-9 text-center text-white md:px-10 md:pb-10">
        <motion.svg initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} aria-hidden viewBox="0 0 120 120" className="mx-auto h-[104px] w-[104px]" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M33 80Q47 72 60 80T87 80L96 95A11 11 0 0 1 86 109H34A11 11 0 0 1 24 95Z" fill="#EACD2C" /><path d="M45 12H75M50 12V44L23 92A12 12 0 0 0 33.500 110H86.500A12 12 0 0 0 97 92L70 44V12" stroke="#FFFFFF" strokeWidth="7" /><path d="M48 91L57 99L74 84" stroke="#17112B" strokeWidth="7" /></motion.svg>
        <h1 className="mt-4 text-[clamp(27px,4.600vw,40px)] font-black leading-[1.5]">{kashida("الحصة خلصت", 1)}</h1>
        <p className="mx-auto max-w-[470px] text-[17.500px] font-bold leading-[1.8]">{d.me.came ? <>شكرًا إنك كنت معانا في «{d.title}»{d.me.watch >= 60 ? <>، اتفرجت على {mins(Math.round(d.me.watch / 60))}</> : ""}.</> : <>«{d.title}» خلصت. تابع البث المباشر عشان متفوتكش الجاية.</>}</p>
        {d.me.came && <div className="mt-6">
          <b className="block text-[18px] font-black">{done ? "وصل تقييمك، شكرًا" : "إيه رأيك في الحصة؟"}</b>
          <div role="radiogroup" aria-label="تقييم الحصة" onMouseLeave={() => setHot(0)} className="mt-2 flex justify-center gap-1">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={n === i} aria-label={`${i} من 5، ${W[i]}`} disabled={done} onMouseEnter={() => !done && setHot(i)} onClick={() => setN(i)} className={`lv-press flex h-[56px] w-[56px] items-center justify-center rounded-full transition-colors ${i <= (hot || n) ? "text-[#EACD2C]" : "text-white/35"}`}><PiStarFill size={42} /></button>)}</div>
          <span aria-hidden className="block h-7 text-[16px] font-extrabold">{W[hot || n]}</span>
          {!done && n > 0 && <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onSubmit={async (e) => { e.preventDefault(); if (demo || busy) return; setBusy(true); if (await onRate(n, note)) setDone(true); setBusy(false); }} className="mx-auto mt-3 flex max-w-[480px] flex-col gap-2.5 sm:flex-row"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="حاجة تحب تقولها للمستر؟" aria-label="ملاحظة للمستر" className="h-[54px] min-w-0 flex-1 rounded-full bg-[#FFFFFF] px-6 text-[16px] font-bold text-[#17112B] outline-none placeholder:text-[#5F5F67]" /><button type="submit" disabled={busy} className="lv-press h-[54px] shrink-0 rounded-full bg-[#EACD2C] px-8 text-[17px] font-black text-[#17112B]">ابعت التقييم</button></motion.form>}
        </div>}
        <button type="button" onClick={home} className="lv-press mx-auto mt-6 flex h-[54px] items-center gap-2.5 rounded-full bg-white/20 px-7 text-[17px] font-black"><PiHouseFill size={20} /> ارجع للرئيسية</button>
      </section>
      {d.files.length > 0 && <section className="lv-card rounded-[32px] p-4 md:p-5"><h2 className="mb-3 px-1 text-[21px] font-black">ملفات الحصة</h2><Files list={d.files} demo={demo} /></section>}
    </div>
  );
}

export default function RoomPage() {
  const { id } = useParams(), navigate = useNavigate(), [d, setD] = useState<Enter | null>(null), [bad, setBad] = useState(""), mine = useLives(d?.me?.id)?.find((x) => x.id === id), t = useNow(5000);
  const load = useCallback(async () => { try { const r = await rpc<Enter>("live_enter", { p_id: id }); sync(r.now); if (r.error) return setBad("missing"); setBad(""); setD(r); } catch { setBad((b) => b || "net"); } }, [id]);
  useEffect(() => { setD(null); setBad(""); if (!/^[0-9a-f-]{36}$/i.test(id || "")) setBad("missing"); else load(); }, [id, load]);
  const wait = d?.status === "scheduled", left = d ? +new Date(d.starts_at) - t : Infinity, near = left < 6 * 60000, soon = left < 60 * 60000;
  // مستني البداية: بنسأل كل شوية، وكل طالب في وقت مختلف. أول ما تبدأ الغرفة بتفتح لوحدها
  useEffect(() => { if (!wait) return; const i = setInterval(() => { if (document.hidden) return; load(); if (near && Math.random() < 0.1) tick(); }, near ? 9000 + Math.random() * 5000 : soon ? 18000 + Math.random() * 8000 : 55000 + Math.random() * 15000); return () => clearInterval(i); }, [wait, near, soon, load]);
  const back = () => navigate("/dashboard/live"), home = () => navigate("/");
  const over = () => { reloadLives(); load(); };
  if (d?.status === "live" && d.key) return <Live key={d.key} d={d} back={back} over={over} />;
  const card: Card | null = d ? { ...d, files: d.files.length, remind: mine?.remind ?? d.remind } : null;
  return (
    <StudentLayout>
      <div className="dk-in lv">
        {bad && !d ? <section className="lv-card flex flex-col items-center rounded-[36px] px-6 py-14 text-center"><Blank t={bad === "net" ? "الصفحة ماحمّلتش" : "الحصة دي مش متاحة ليك"} s={bad === "net" ? "اتأكد من النت وجرّب تاني" : "ممكن تكون لصف تاني أو اتلغت"} /><button type="button" onClick={bad === "net" ? load : back} className="lv-press mt-5 flex h-[54px] items-center gap-2.5 rounded-full bg-[#6323E6] px-7 text-[17px] font-black text-white">{bad === "net" ? "جرّب تاني" : <>كل الحصص <PiArrowLeftBold size={18} /></>}</button></section>
          : !d || !card ? <div className="lv-card h-[340px] animate-pulse rounded-[36px]" />
          : d.status === "ended" ? <After d={d} home={home} onRate={async (n, note) => { try { const ok = await rpc<boolean>("live_rate", { p_id: d.id, p_stars: n, p_note: note }); if (ok) patchLive(d.id, { stars: n }); else toast.error("وقت التقييم خلص"); return ok; } catch (e) { toast.error(say(e)); return false; } }} />
          : d.status === "canceled" ? <section className="lv-card flex flex-col items-center rounded-[36px] px-6 py-14 text-center"><Blank t="الحصة دي اتلغت" s="المستر هيحدد ميعاد جديد ويوصلك إشعار" /><button type="button" onClick={back} className="lv-press mt-5 h-[54px] rounded-full bg-[#6323E6] px-7 text-[17px] font-black text-white">كل الحصص</button></section>
          : <><LiveCard s={card} />{d.details && <section className="lv-card mt-4 rounded-[32px] p-5 md:p-7"><h2 className="text-[21px] font-black leading-[1.6]">هناخد إيه؟</h2><p className="mt-1 whitespace-pre-wrap text-[17px] font-bold leading-[1.9]">{d.details}</p></section>}<p className="lv-m mt-4 px-2 text-center text-[16px] font-bold leading-[1.8]">سيب الصفحة مفتوحة، وأول ما المستر يبدأ الحصة هتفتح لوحدها.</p></>}
      </div>
      <LiveStyle />
    </StudentLayout>
  );
}
