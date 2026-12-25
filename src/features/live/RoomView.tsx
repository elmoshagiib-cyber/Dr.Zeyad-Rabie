/**
 * شكل غرفة الحصة. بتاخد كل حاجة جاهزة، فالطالب والمعاينة عند المستر نفس الشاشة بالظبط.
 * كمبيوتر وتابلت: الفيديو وجنبه التعليقات. موبايل: الفيديو فوق ثابت والتعليقات تحته. موبايل بالعرض: جنب بعض.
 */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowRightBold, PiArrowsInSimpleBold, PiArrowsOutSimpleBold, PiCaretDownBold, PiChatCircleTextFill, PiFilePdfFill, PiFolderOpenFill, PiHandPalmFill, PiImageFill, PiPaperPlaneTiltFill, PiSidebarSimpleBold, PiSmileyBold, PiUsersThreeFill } from "react-icons/pi";
import { Blank, EASE, Face, Flies, LiveStyle, Notes, OnAir, Pin, PollCard, useFlies } from "./bits";
import { Player } from "./player";
import { openFile, REACTS, say, type Card, type LiveFile, type Room } from "./store";

export type Acts = { back: () => void; comment: (t: string) => Promise<number | null>; react: (k: string, n: number) => void; hand: (up: boolean) => void; vote: (poll: string, pick: number) => Promise<void> };
type P = { s: Pick<Card, "id" | "title" | "teacher" | "course" | "details">; video?: string | null; provider?: string; room: Room; me: { id: number; muted: boolean; hand: boolean }; votes: Record<string, number>; act: Acts; meter?: { secs: number; playing: boolean }; demo?: boolean };

const mb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1).replace(/\.0$/, "")} ميجا` : `${Math.max(1, Math.round(n / 1024))} كيلو`);
export const Files = ({ list, demo }: { list: LiveFile[]; demo?: boolean }) => <ul className="space-y-2">{list.map((f) => <li key={f.id}><button type="button" onClick={() => !demo && openFile(f.id).catch((e) => toast.error(say(e)))} className="lv-in flex w-full items-center gap-3.5 rounded-[20px] p-3 text-right"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-[#EACD2C] text-[#17112B]">{f.mime === "application/pdf" ? <PiFilePdfFill size={25} /> : <PiImageFill size={25} />}</span><span className="min-w-0 flex-1"><b className="block truncate text-[16.500px] font-black leading-[1.6]">{f.name}</b><span className="lv-m block text-[14.500px] font-bold">{mb(f.size)}</span></span></button></li>)}</ul>;

/** آخر جزء من الشات: التفاعلات ورفع الإيد وكتابة التعليق */
function Compose({ room, me, act, demo, quiet }: Pick<P, "me" | "act" | "demo"> & { room: Room; quiet?: boolean }) {
  const [t, setT] = useState(""), [wait, setWait] = useState(0), [busy, setBusy] = useState(false), [faces, setFaces] = useState(false), fly = useFlies(room.nums.reacts), tally = useRef<Record<string, number>>({}), timer = useRef(0), box = useRef<HTMLInputElement>(null);
  const st = room.state, shut = st ? !st.comments_on : false, stop = shut || me.muted;
  useEffect(() => { if (wait <= 0) return; const i = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(i); }, [wait]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // الدوسات السريعة بتتجمع وتتبعت مرة كل ثانيتين
  const tap = (k: string) => { fly.tap(k); if (demo) return; tally.current[k] = (tally.current[k] || 0) + 1; if (!timer.current) timer.current = window.setTimeout(() => { timer.current = 0; const top = Object.entries(tally.current).sort((a, b) => b[1] - a[1])[0]; tally.current = {}; if (top) act.react(top[0], Math.min(10, top[1])); }, 1800); };
  const send = async () => { const v = t.trim(); if (!v || busy || wait || stop || demo) return; setBusy(true); setT(""); const w = await act.comment(v); setBusy(false); if (w === null) setT(v); else setWait(w); box.current?.focus(); };
  return (
    <div className="relative shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
      <Flies list={fly.list} />
      <AnimatePresence initial={false}>{faces && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 58, opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }} className="flex items-start justify-between overflow-hidden">{REACTS.map(([k, e, n]) => <button key={k} type="button" onClick={() => tap(k)} aria-label={n} className="lv-emo flex h-12 min-w-0 flex-1 items-center justify-center rounded-[16px] text-[27px] leading-none">{e}</button>)}</motion.div>}</AnimatePresence>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2">
        <button type="button" onClick={() => setFaces(!faces)} aria-label="تفاعلات" aria-expanded={faces} className={`lv-press flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full ${faces ? "bg-[#6323E6] text-white" : "lv-in"}`}><PiSmileyBold size={25} /></button>
        <button type="button" onClick={() => act.hand(!me.hand)} disabled={me.muted} aria-pressed={me.hand} aria-label={me.hand ? "نزّل إيدك" : "ارفع إيدك"} title={me.hand ? "نزّل إيدك" : "ارفع إيدك"} className={`lv-hand lv-press flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full ${me.hand ? "lv-up bg-[#EACD2C] text-[#17112B]" : "lv-in"}`}><PiHandPalmFill size={25} /></button>
        {!quiet && <label className="lv-in flex h-[50px] min-w-0 flex-1 items-center rounded-full pl-1.5 pr-5"><input ref={box} value={t} onChange={(e) => setT(e.target.value)} maxLength={300} disabled={stop} enterKeyHint="send" autoComplete="off" placeholder={shut ? "المستر قفل التعليقات" : me.muted ? "التعليق مقفول عندك" : "اكتب تعليق"} aria-label="اكتب تعليق" className="h-full min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none" /><button type="submit" disabled={!t.trim() || busy || wait > 0 || stop} aria-label="ابعت" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-white disabled:opacity-40">{wait ? <b className="text-[15px] font-black tabular-nums">{wait}</b> : <PiPaperPlaneTiltFill size={19} />}</button></label>}
      </form>
    </div>
  );
}

export function RoomView({ s, video, provider, room, me, votes, act, meter, demo }: P) {
  const st = room.state, [tab, setTab] = useState<"chat" | "files">("chat"), [wide, setWide] = useState(false), [full, setFull] = useState(false), [skip, setSkip] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [more, setMore] = useState(false), stage = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null);
  const files = st?.files || [], poll = st?.poll && st.poll.id + st.poll.open !== skip ? st.poll : null, src = st?.video || video, seen = useRef(files.length), [dot, setDot] = useState(false), can = typeof document !== "undefined" && !!document.fullscreenEnabled;
  useEffect(() => { if (files.length > seen.current && tab !== "files") setDot(true); seen.current = files.length; }, [files.length, tab]);
  useEffect(() => { setBad(false); }, [src]);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  // الكيبورد على الموبايل: الغرفة بتاخد المساحة اللي فاضلة بس، فالخانة متستخباش
  useEffect(() => { const v = window.visualViewport, el = root.current; if (!v || !el || demo) return; const f = () => { el.style.setProperty("--vh", `${Math.round(v.height)}px`); if (window.scrollY) window.scrollTo(0, 0); }; f(); v.addEventListener("resize", f); return () => v.removeEventListener("resize", f); }, [demo]);
  const flip = () => { (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen())?.catch(() => {}); };
  const vote = async (i: number) => { if (!poll || demo) return; setBusy(true); await act.vote(poll.id, i); setBusy(false); };
  const Tabs = <div role="tablist" className="flex shrink-0 gap-1.5 px-3 pt-3">{([["chat", "التعليقات", PiChatCircleTextFill], ["files", "الملفات", PiFolderOpenFill]] as const).map(([k, t, I]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); if (k === "files") setDot(false); }} className={`relative flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[16px] font-black ${tab === k ? "lv-tab" : "lv-m"}`}><I size={20} /> {t}{k === "files" && files.length > 0 && <bdi className="tabular-nums">{files.length}</bdi>}{k === "files" && dot && <i className="absolute left-4 top-2.5 h-2.5 w-2.5 rounded-full bg-[#E0312A]" />}</button>)}</div>;
  return (
    <MotionConfig reducedMotion="user">
      <div ref={root} dir="rtl" className={`lv lv-room ${wide ? "lv-wide" : ""} ${demo ? "lv-demo" : ""}`}>
        <header className="lv-top flex items-center gap-3">
          <button type="button" onClick={act.back} aria-label="اخرج من الحصة" className="lv-card flex h-12 w-12 shrink-0 items-center justify-center rounded-full"><PiArrowRightBold size={20} /></button>
          <h1 className="min-w-0 flex-1 text-[17px] font-black leading-[1.6] md:text-[20px]">{s.details ? <><span className="lv-tl block truncate">{st?.title || s.title}</span><button type="button" onClick={() => setMore(!more)} aria-expanded={more} aria-label={`${st?.title || s.title}، اعرض الوصف`} className="lv-tm h-12 max-w-full items-center gap-2"><span className="truncate">{st?.title || s.title}</span><PiCaretDownBold size={16} className={`shrink-0 transition-transform ${more ? "rotate-180" : ""}`} /></button></> : <span className="block truncate">{st?.title || s.title}</span>}</h1>
          <span className="lv-card flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-[15.500px] font-black" title="في الحصة دلوقتي"><PiUsersThreeFill size={20} className="lv-p" /><bdi className="tabular-nums">{Math.max(1, room.nums.on)}</bdi></span><OnAir />
        </header>
        <AnimatePresence initial={false}>{more && s.details && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: EASE }} className="lv-tm lv-desc shrink-0 overflow-hidden"><p className="max-h-[30dvh] w-full overflow-y-auto whitespace-pre-wrap px-5 pb-3 pt-1 text-[16px] font-bold leading-[1.85]">{s.details}</p></motion.div>}</AnimatePresence>
        <div className="lv-stage">
          <div ref={stage} className="lv-video relative overflow-hidden bg-black">{src && !demo ? <Player provider={provider} video={src} title={s.title} meter={meter} onBad={() => setBad(true)} /> : <span className="absolute inset-0 flex items-center justify-center px-6 text-center text-[17px] font-black text-white">{demo ? "هنا الفيديو بتاع يوتيوب" : "الفيديو لسه بيتجهّز"}</span>}</div>
          {bad && <p className="mt-3 rounded-[20px] bg-[#EACD2C] px-5 py-3 text-[16px] font-black leading-[1.7] text-[#17112B]">يوتيوب مش راضي يشغّل الفيديو هنا. كلّم المستر في التعليقات، وجرّب تفتح الصفحة تاني.</p>}
          <div className="lv-info flex items-center gap-3.5"><Face n={s.teacher?.name || "ز"} p={s.teacher?.pic} size={52} boss /><span className="min-w-0 flex-1"><b className="block truncate text-[18px] font-black leading-[1.5]">مستر {(s.teacher?.name || "زياد ربيع").replace(/^مستر\s+/, "")}</b><span className="lv-m block truncate text-[15.500px] font-bold leading-[1.6]">{s.course || "كيمياء"}</span></span>
            {can && <button type="button" onClick={flip} className="lv-card lv-press flex h-12 items-center gap-2.5 rounded-full px-5 text-[16px] font-black">{full ? <PiArrowsInSimpleBold size={20} /> : <PiArrowsOutSimpleBold size={20} />} ملء الشاشة</button>}
            <button type="button" onClick={() => setWide(!wide)} aria-pressed={wide} className="lv-only-side lv-card lv-press h-12 items-center gap-2.5 rounded-full px-5 text-[16px] font-black"><PiSidebarSimpleBold size={20} /> {wide ? "رجّع التعليقات" : "وسّع الفيديو"}</button></div>
          {s.details && <p className="lv-det lv-card whitespace-pre-wrap rounded-[24px] px-5 py-4 text-[16px] font-bold leading-[1.85]">{s.details}</p>}
        </div>
        <aside className="lv-chat lv-card flex min-h-0 flex-col overflow-hidden">
          {Tabs}
          {room.lost && <p role="status" className="mx-3 mt-3 rounded-[16px] bg-[#E0312A] px-4 py-2 text-center text-[15px] font-black text-white">النت ضعيف، بنحاول نرجّع التعليقات</p>}
          <AnimatePresence initial={false}>{poll && <motion.div key={poll.id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="lv-pollbox relative shrink-0 overflow-y-auto overflow-x-hidden"><div className="px-3 pt-3"><PollCard p={poll} mine={votes[poll.id]} vote={vote} busy={busy} />{(!poll.open || votes[poll.id]) && <button type="button" onClick={() => setSkip(poll.id + poll.open)} className="lv-m mx-auto mt-1 block h-10 px-5 text-[15px] font-black">اقفل السؤال</button>}</div></motion.div>}</AnimatePresence>
          {tab === "chat" ? <><div className={poll ? "lv-pinbox" : ""}><Pin p={st?.pin || null} /></div><Notes list={room.notes} me={me.id} empty={<Blank t={st && !st.comments_on ? "التعليقات مقفولة" : "لسه مفيش تعليقات"} s={st && !st.comments_on ? "ركّز مع الشرح، والمستر هيفتحها" : "سلّم على المستر وزمايلك"} />} /></>
            : <div className="min-h-0 flex-1 overflow-y-auto p-3">{files.length ? <Files list={files} demo={demo} /> : <div className="flex h-full flex-col items-center justify-center pb-6 text-center"><Blank t="لسه مفيش ملفات" s="لو المستر نزّل مذكرة أثناء الشرح هتظهر هنا" /></div>}</div>}
          <Compose room={room} me={me} act={act} demo={demo} quiet={tab === "files"} />
        </aside>
        <LiveStyle /><RoomStyle />
      </div>
    </MotionConfig>
  );
}
const RoomStyle = () => <style>{`
  .lv-tl { display: none; } .lv-tm { display: flex; } @media (min-width: 900px) and (min-height: 501px) { .lv-room:not(.pv-ph *) .lv-tl { display: block; } .lv-room:not(.pv-ph *) .lv-tm { display: none; } } @media (max-height: 500px) and (orientation: landscape) { .lv-desc { display: none; } }
  .lv-room { position: fixed; inset: 0; z-index: 60; height: var(--vh, 100dvh); display: flex; flex-direction: column; background: #FFFFFF; overflow: hidden; } html.dark .lv-room { background: #000000; } .lv-demo { position: relative; inset: auto; z-index: 0; height: 100%; }
  .lv-top { flex-shrink: 0; padding: max(8px, env(safe-area-inset-top)) 12px 8px; } .lv-stage { flex-shrink: 0; } .lv-video { width: 100%; aspect-ratio: 16/9; } .lv-info, .lv-only-side, .lv-det { display: none; } .lv-video:fullscreen { aspect-ratio: auto; width: 100vw; height: 100vh; border-radius: 0; }
  .lv-chat { flex: 1; border-radius: 26px 26px 0 0; margin-top: 10px; } .lv-tab { background: #6323E6; color: #FFFFFF; } html.dark .lv-tab { background: #EACD2C; color: #17112B; } .lv-pollbox { max-height: min(56%, 420px); } .lv-pinbox { display: none; } .lv-emo { transition: transform .25s cubic-bezier(.34,1.56,.64,1); } .lv-emo:active { transform: scale(1.35); } @media (hover: hover) { .lv-emo:hover { transform: scale(1.18); } }
  @media (prefers-reduced-motion: no-preference) { .lv-up svg { animation: lv-up 1.3s ease-in-out infinite; transform-origin: 50% 90%; } } @keyframes lv-up { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
  @media (min-width: 900px) and (min-height: 501px) {
    .lv-room { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) clamp(340px, 27vw, 440px); gap: 0 20px; padding: 0 20px 20px; } .lv-top { grid-column: 1 / -1; padding: 14px 0; } .lv-chat { margin: 0; border-radius: 32px; }
    .lv-stage { min-height: 0; overflow-y: auto; scrollbar-width: none; } .lv-video { border-radius: 30px; width: min(100%, calc((var(--vh, 100dvh) - 188px) * 16 / 9)); margin-inline: auto; } .lv-info { display: flex; padding-top: 16px; width: min(100%, calc((var(--vh, 100dvh) - 188px) * 16 / 9)); margin-inline: auto; } .lv-only-side { display: inline-flex; }
    .lv-det { display: block; margin: 16px auto 0; width: min(100%, calc((var(--vh, 100dvh) - 188px) * 16 / 9)); } .lv-pinbox { display: block; } .lv-wide { grid-template-columns: minmax(0, 1fr); } .lv-wide .lv-chat { display: none; }
  }
  @media (max-width: 899.9px) and (min-width: 768px) and (min-height: 501px) { .lv-video { border-radius: 28px; width: calc(100% - 32px); margin-inline: auto; } .lv-info { display: flex; padding: 14px 16px 4px; } .lv-chat { margin: 10px 16px 16px; border-radius: 30px; } .lv-top { padding: 12px 16px; } }
  @media (max-height: 500px) and (orientation: landscape) { .lv-room { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(250px, 34vw); padding-inline: env(safe-area-inset-left); } .lv-top { display: none; } .lv-stage { display: flex; align-items: center; background: #000; } .lv-chat { margin: 0; border-radius: 0; } .lv-chat [role=tablist] { padding-top: 6px; } .lv-hand { display: none; } }
`}</style>;
