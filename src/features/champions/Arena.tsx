/** ساحة النزال: بيدوّر على زميل، مواجهة، 5 أسئلة بالوقت، والنتيجة. الحساب كله في قاعدة البيانات والشاشة بتعرض بس */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowClockwiseBold, PiCheckBold, PiLightningFill, PiSwordFill, PiTimerFill, PiXBold } from "react-icons/pi";
import { Chem } from "@/components/ui/Chem";
import { kashida } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { ChampStyle, EASE, Face, NUM } from "./bits";
import { call, points, sum, type DuelState, type Side } from "./store";

const LIMIT = 15000, MAX = 75;
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* مش مهم */ } };

/** أنبوبة النقط: بتتملي مع كل إجابة صح */
const Tube = ({ v, color, flat }: { v: number; color: string; flat?: boolean }) => flat
  ? <span className="relative block h-4 w-full overflow-hidden rounded-full border-[3px] border-white bg-white/10"><motion.i initial={false} animate={{ width: `${(v / MAX) * 100}%` }} transition={{ duration: 0.8, ease: EASE }} className="absolute inset-y-0 right-0 block" style={{ background: color }} /></span>
  : <span className="relative block h-[clamp(104px,calc(100dvh-560px),300px)] w-[74px] overflow-hidden rounded-b-[37px] rounded-t-[10px] border-[6px] border-white bg-white/10"><motion.i initial={false} animate={{ height: `${Math.max(5, (v / MAX) * 100)}%` }} transition={{ duration: 0.9, ease: EASE }} className="absolute inset-x-0 bottom-0 block" style={{ background: color }} />{[0, 1, 2, 3, 4].map((i) => <i key={i} className="absolute left-0 block h-[3.500px] rounded-r-full bg-white/80" style={{ bottom: `${18 + i * 17}%`, width: i % 2 ? 20 : 12 }} />)}</span>;
const Dots = ({ m, me }: { m: (number | null)[]; me?: boolean }) => <span className="flex gap-1.5">{m.map((x, i) => <i key={i} className="block h-[11px] w-[11px] rounded-full transition-colors duration-300" style={{ background: x === null ? "rgba(255,255,255,.24)" : x ? (me ? "#EACD2C" : "#FFFFFF") : "#F0625A" }} />)}</span>;
/** اللاعب: عمود على الشاشة الكبيرة، وسطر على الفون */
function Player({ s, me, wait }: { s: Side; me?: boolean; wait?: boolean }) {
  const v = sum(s.marks), color = me ? "#EACD2C" : "#FFFFFF", face = me ? "bg-[#EACD2C] text-[#17112B]" : "bg-white text-[#6323E6]";
  return <>
    <div className="hidden w-[150px] shrink-0 flex-col items-center gap-3 lg:flex"><span className="relative"><Face name={s.name} pic={s.pic} size={82} className={face} />{wait && <i className="absolute -bottom-1 left-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#22A06B] text-white"><PiCheckBold size={17} /></i>}</span><b className="w-full truncate text-center text-[19px] font-black">{s.name}</b><Tube v={v} color={color} /><b className="text-[40px] font-extrabold leading-none tabular-nums" style={NUM}>{v}</b><Dots m={s.marks} me={me} /></div>
    <div className={`flex min-w-0 flex-1 flex-col gap-1.5 lg:hidden ${me ? "" : "items-end"}`}><span className={`flex w-full items-center gap-2 ${me ? "" : "flex-row-reverse"}`}><span className="relative"><Face name={s.name} pic={s.pic} size={44} className={face} />{wait && <i className="absolute -bottom-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#22A06B] text-white"><PiCheckBold size={12} /></i>}</span><b className={`min-w-0 flex-1 truncate text-[15.500px] font-black ${me ? "" : "text-left"}`}><span className="md:hidden">{s.name.split(" ")[0]}</span><span className="max-md:hidden">{s.name}</span></b><b className="text-[25px] font-extrabold leading-none tabular-nums" style={NUM}>{v}</b></span><Tube flat v={v} color={color} /></div>
  </>;
}

function Clock({ left, shut }: { left: number; shut: boolean }) {
  const s = Math.ceil(left / 1000), c = 2 * Math.PI * 34, hot = s <= 5 && !shut;
  return <span role="timer" aria-label={`فاضل ${s} ثانية`} className={`relative flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full md:h-[84px] md:w-[84px] ${hot ? "ar-hot" : ""}`}><svg aria-hidden viewBox="0 0 80 80" className="absolute inset-0 -rotate-90"><circle cx="40" cy="40" r="34" fill="#17112B" stroke="rgba(255,255,255,.22)" strokeWidth="7" /><circle cx="40" cy="40" r="34" fill="none" stroke={hot ? "#F0625A" : "#EACD2C"} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left / LIMIT)} /></svg><b className="relative text-[25px] font-extrabold tabular-nums md:text-[32px]" style={NUM}>{s}</b></span>;
}

export function Arena({ onClose }: { onClose: () => void }) {
  const { user } = useApp(), me = (user?.name || "أنت").trim().split(/\s+/)[0];
  const [st, setSt] = useState<DuelState | null>(null), [bad, setBad] = useState(""), [now, setNow] = useState(() => performance.now()), [pick, setPick] = useState<{ r: number; p: number } | null>(null), [age, setAge] = useState(0);
  const at = useRef(0), id = useRef(""), alive = useRef(true), timer = useRef(0), busy = useRef(false), miss = useRef(0), born = useRef(performance.now()), cur = useRef<DuelState | null>(null);

  const take = useCallback((s: DuelState | null) => {
    if (!alive.current || !s) return;
    if (s.error) { setBad(s.error === "closed" ? "المستر قافل البطولة دلوقتي" : "المستر لسه بيجهّز أسئلة صفّك"); return; }
    miss.current = 0; id.current = s.id; at.current = performance.now(); const old = cur.current;
    if (s.shut && !old?.shut && s.mine !== null) buzz(s.right === s.mine ? 40 : [30, 60, 30]);
    cur.current = s; setSt(s);
  }, []);
  const ask = useCallback(async (fn: string, args?: Record<string, unknown>) => {
    if (busy.current && fn === "duel_state") return;
    busy.current = true;
    try { take(await call<DuelState>(fn, args)); } catch { if (alive.current && ++miss.current >= 6) setBad("النت فصل. اتأكد منه وجرّب تاني"); } finally { busy.current = false; }
  }, [take]);
  const begin = useCallback(() => { setBad(""); setSt(null); setPick(null); cur.current = null; id.current = ""; miss.current = 0; born.current = performance.now(); ask("duel_join"); }, [ask]);

  useEffect(() => {
    alive.current = true; begin();
    // السؤال على السيرفر كل شوية: أسرع وقت اللعب، وبيقف بعد النتيجة
    const loop = () => { const s = cur.current; if (s && (s.status === "live" || s.status === "waiting")) ask("duel_state", { p_id: s.id }); timer.current = window.setTimeout(loop, s?.status === "waiting" ? 1500 : 900); };
    timer.current = window.setTimeout(loop, 1200);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { alive.current = false; clearTimeout(timer.current); document.body.style.overflow = old; const s = cur.current; if (s?.status === "waiting") call("duel_leave", { p_id: s.id }).catch(() => {}); };
  }, [ask, begin]);
  // ساعة الشاشة، والبحث لو طوّل بيلعب قدام آخر نزال لزميل
  useEffect(() => { const t = setInterval(() => { setNow(performance.now()); setAge((performance.now() - born.current) / 1000); }, 100); return () => clearInterval(t); }, []);
  const solo = useRef("");
  const alone = useCallback(() => { const s = cur.current; if (s?.status !== "waiting" || solo.current === s.id) return; solo.current = s.id; ask("duel_solo", { p_id: s.id }); }, [ask]);
  useEffect(() => { if (st?.status === "waiting" && age > 12) alone(); }, [age, st?.status, alone]);
  useEffect(() => { if (st?.status === "gone") begin(); }, [st?.status, begin]);

  const since = now - at.current, starts = st ? Math.max(0, st.starts - since) : 0, left = st ? (st.shut ? st.left : Math.max(0, st.left - Math.max(0, since - st.starts))) : 0;
  const intro = st?.status === "live" && st.round === 0 && starts > 0, q = st?.q, mine = st ? (st.mine ?? (pick && pick.r === st.round ? pick.p : null)) : null;
  // أول ما العد يخلص نجيب السؤال على طول
  const asked = useRef(""); useEffect(() => { if (st?.status === "live" && !st.q && starts <= 0 && asked.current !== `${st.id}${st.round}`) { asked.current = `${st.id}${st.round}`; ask("duel_state", { p_id: st.id }); } }, [st, starts, ask]);
  const answer = useCallback((p: number) => { const s = cur.current; if (!s?.q || s.shut || s.mine !== null || s.status !== "live" || p > s.q.choices.length) return; setPick((o) => { if (o?.r === s.round) return o; buzz(15); ask("duel_answer", { p_id: s.id, p_round: s.round, p_pick: p }); return { r: s.round, p }; }); }, [ask]);
  const quit = useCallback(() => { if (cur.current?.status === "live" && !window.confirm("تخرج من النزال؟ الأسئلة اللي فاضلة هتتحسب عليك.")) return; onClose(); }, [onClose]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") quit(); else if (/^[1-4]$/.test(e.key)) answer(Number(e.key)); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [quit, answer]);

  const res = st?.status === "done" ? st.result : null, mineOk = !!st?.shut && st.right !== null && st.right === mine;
  const title = res ? (res.outcome === "win" ? "كسبت!" : res.outcome === "draw" ? "تعادل" : res.outcome === "solo" ? `${res.correct} من ${st!.total} صح` : "المرة الجاية ليك") : "";
  const got = st?.me?.marks?.[st.round] || 0;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="نزال" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="ar cb fixed inset-0 z-[210] flex flex-col overflow-y-auto overflow-x-hidden text-white">
        <Chem o={0.1} k={1.5} className="fixed inset-0" />
        <div className="relative flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))] md:px-8 md:pt-6">
          <b className="flex items-center gap-2.5 text-[20px] font-black md:text-[25px]"><PiSwordFill className="text-[#EACD2C]" /> {st?.status === "live" && !intro ? <>سؤال <bdi className="tabular-nums">{st.round + 1}</bdi> من <bdi>{st.total}</bdi></> : kashida("البطولة", 2)}</b>
          <button type="button" onClick={quit} aria-label="اخرج" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><PiXBold size={19} /></button>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 md:px-8">
          <AnimatePresence mode="wait">
            {bad ? (
              <motion.div key="bad" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center"><b className="block text-[clamp(25px,4vw,38px)] font-black leading-[1.6]">{bad}</b><div className="mt-6 flex justify-center gap-3"><button type="button" onClick={begin} className="ar-y"><PiArrowClockwiseBold size={20} /> جرّب تاني</button><button type="button" onClick={onClose} className="ar-w">ارجع</button></div></motion.div>
            ) : !st || st.status === "waiting" || st.status === "gone" ? (
              /* ───── البحث ───── */
              <motion.div key="find" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3 }} className="flex flex-col items-center text-center">
                <span className="relative flex h-[min(300px,72vw)] w-[min(300px,72vw)] items-center justify-center"><svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 overflow-visible" fill="none" stroke="#FFFFFF" strokeOpacity=".34" strokeWidth="3">{[0, 60, 120].map((r) => <g key={r} transform={`rotate(${r} 150 150)`}><ellipse cx="150" cy="150" rx="142" ry="54" /><circle r="10" fill="#EACD2C" stroke="none"><animateMotion dur={`${2.6 + r / 90}s`} repeatCount="indefinite" path="M8 150A142 54 0 1 1 292 150A142 54 0 1 1 8 150Z" /></circle></g>)}</svg><Face name={me} pic={user?.avatar_url} size={104} className="bg-[#EACD2C] text-[#17112B]" /></span>
                <b className="mt-5 text-[clamp(25px,4vw,40px)] font-black leading-[1.5]">بندوّرلك على زميل من صفّك</b>
                <p className="text-[17px] font-bold leading-[1.7] md:text-[19px]">{age > 5 ? "لو محدش دخل، هتلعب قدام آخر نزال لزميل ليك" : "ثواني وتبدأ"}</p>
                <button type="button" onClick={alone} disabled={!st || age < 2} className={`ar-w mt-6 transition-opacity ${age < 4 ? "pointer-events-none opacity-0" : ""}`}>ابدأ على طول</button>
              </motion.div>
            ) : intro ? (
              /* ───── المواجهة ───── */
              <motion.div key="vs" exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.25 }} className="flex w-full max-w-[860px] flex-col items-center">
                <div className="relative flex w-full items-stretch justify-center gap-3 md:gap-5">
                  {([[st.me, 90, "bg-[#EACD2C] text-[#17112B]", "bg-[#17112B] text-white"], ...(st.opp ? [[st.opp, -90, "bg-white text-[#17112B]", "bg-[#6323E6] text-white"]] : [])] as [Side, number, string, string][]).map(([s, x, bg, fc], i) => <motion.div key={i} initial={{ x: `${x * 1.4}vw`, rotate: i ? -8 : 8 }} animate={{ x: 0, rotate: i ? -2 : 2 }} transition={{ type: "spring", stiffness: 120, damping: 17 }} className={`flex min-w-0 flex-1 flex-col items-center rounded-[34px] px-3 py-8 md:rounded-[46px] md:py-14 ${bg} ${st.opp ? "" : "max-w-[380px]"}`}><Face name={s.name} pic={s.pic} size={96} className={fc} /><b className="mt-4 w-full truncate text-center text-[clamp(21px,3.600vw,34px)] font-black leading-[1.5]">{s.name}</b></motion.div>)}
                  <motion.span initial={{ scale: 0, rotate: -140 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.45, type: "spring", stiffness: 240, damping: 14 }} className={`absolute top-1/2 flex h-[74px] w-[74px] -translate-y-1/2 items-center justify-center rounded-full bg-[#17112B] text-[38px] text-[#EACD2C] md:h-[96px] md:w-[96px] md:text-[48px] ${st.opp ? "" : "!top-0"}`}>{st.opp ? <PiSwordFill /> : <PiTimerFill />}</motion.span>
                </div>
                <motion.b key={Math.ceil(starts / 1000)} initial={{ scale: 1.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3 }} className="mt-7 text-[72px] font-extrabold leading-none tabular-nums md:text-[96px]" style={NUM}>{Math.min(4, Math.max(1, Math.ceil(starts / 1000)))}</motion.b>
                <p className="mt-2 text-center text-[17px] font-extrabold leading-[1.7] md:text-[20px]">{st.kind === "ghost" ? `${st.opp?.name} مش موجود دلوقتي، هتلعب قدام آخر نزال ليه` : st.kind === "solo" ? "محدش موجود دلوقتي، العب قدام الساعة" : `${st.total} أسئلة، والأسرع بياخد نقط أكتر`}</p>
              </motion.div>
            ) : res ? (
              /* ───── النتيجة ───── */
              <motion.div key="end" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="flex w-full max-w-[620px] flex-col items-center text-center">
                <motion.b initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 13 }} className={`text-[clamp(44px,9vw,92px)] font-black leading-[1.35] ${res.outcome === "win" ? "text-[#EACD2C]" : ""}`}>{title}</motion.b>
                <div className="mt-2 flex w-full items-end justify-center gap-[clamp(26px,9vw,70px)]">{([[st.me, true], ...(st.opp ? [[st.opp, false]] : [])] as [Side, boolean][]).map(([s, m]) => <div key={String(m)} className="flex min-w-0 flex-col items-center gap-2.5"><Face name={s.name} pic={s.pic} size={66} className={m ? "bg-[#EACD2C] text-[#17112B]" : "bg-white text-[#6323E6]"} /><b className="max-w-[140px] truncate text-[17px] font-black">{s.name}</b><Tube v={sum(s.marks)} color={m ? "#EACD2C" : "#FFFFFF"} /><b className="text-[42px] font-extrabold leading-none tabular-nums" style={NUM}>{sum(s.marks)}</b><Dots m={s.marks} me={m} /></div>)}</div>
                <p className="mt-6 rounded-full bg-[#17112B] px-6 py-2.5 text-[18px] font-black leading-[1.6]">{res.pts ? <>خدت <span className="text-[#EACD2C]">{points(res.pts)}</span> في لوحة الأبطال</> : "خلّصت نزالات النهارده المحسوبة. العب للتدريب"}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3"><button type="button" onClick={begin} className="ar-y"><PiSwordFill size={22} /> نزال تاني</button><button type="button" onClick={onClose} className="ar-w">خلاص كده</button></div>
              </motion.div>
            ) : (
              /* ───── السؤال ───── */
              <motion.div key="play" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="flex w-full max-w-[1180px] flex-1 flex-col justify-center gap-5 lg:flex-row lg:items-center lg:gap-10">
                <div className="flex items-center gap-3 lg:contents">
                  <div className="contents lg:order-1 lg:block"><Player s={st.me} me /></div>
                  <span className="lg:hidden"><Clock left={left} shut={st.shut} /></span>
                  <div className="contents lg:order-3 lg:block">{st.opp ? <Player s={st.opp} wait={st.oppDone && !st.shut} /> : <span className="min-w-0 flex-1 text-left text-[15px] font-extrabold lg:hidden">قدام الساعة</span>}</div>
                </div>
                <div className="min-w-0 max-lg:flex max-lg:flex-1 max-lg:flex-col max-lg:justify-center lg:order-2 lg:flex-1">
                  <span className="relative z-10 mx-auto -mb-8 hidden w-fit lg:block"><Clock left={left} shut={st.shut} /></span>
                  <AnimatePresence mode="wait"><motion.div key={st.round} initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} transition={{ duration: 0.28, ease: EASE }}>
                    <div className="flex min-h-[132px] items-center justify-center rounded-[32px] bg-[#17112B] px-5 py-6 text-center md:min-h-[170px] md:rounded-[42px] md:px-10 lg:pt-12"><b className="text-[clamp(22px,2.900vw,36px)] font-black leading-[1.6]">{q?.title || " "}</b></div>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 md:mt-4 md:gap-4">{(q?.choices || ["", "", "", ""]).map((c, i) => { const n = i + 1, on = mine === n, ok = st.shut && st.right === n, no = st.shut && on && !ok, dim = st.shut && !ok && !on; return (
                      <button key={i} type="button" disabled={!q || st.shut || mine !== null} onClick={() => answer(n)} className={`ar-c relative flex min-h-[64px] items-center justify-center rounded-[24px] px-12 py-3 text-center text-[clamp(18px,2vw,25px)] font-black leading-[1.5] md:min-h-[88px] md:rounded-[30px] ${ok ? "ar-ok" : no ? "ar-no" : on ? "ar-on" : ""} ${dim ? "opacity-45" : ""}`}><bdi dir="auto">{c}</bdi>{(ok || no) && <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 16 }} className="absolute right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/25">{ok ? <PiCheckBold size={19} /> : <PiXBold size={17} />}</motion.i>}{st.shut && st.kind === "live" && st.oppPick === n && st.opp && <span className="absolute left-3"><Face name={st.opp.name} pic={st.opp.pic} size={34} className="bg-[#6323E6] text-white ring-2 ring-white" /></span>}</button>); })}</div>
                  </motion.div></AnimatePresence>
                  <p aria-live="polite" className="mt-4 flex min-h-[60px] items-center justify-center gap-2.5 text-center text-[17px] font-extrabold leading-[1.6] md:text-[20px]">{st.shut ? (mine === null ? "الوقت خلص" : mineOk ? <><motion.b initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 12 }} className="flex items-center gap-1 rounded-full bg-[#EACD2C] px-4 text-[20px] font-black leading-[1.9] text-[#17112B]" dir="ltr">+{got}{got >= 14 && <PiLightningFill />}</motion.b>{st.note}</> : st.note || "الإجابة الصح منوّرة قدامك") : mine !== null ? (st.kind === "solo" ? "ثانية واحدة" : `مستنيين ${st.opp?.name || "زميلك"}`) : ""}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <ChampStyle />
        <style>{`
          .ar { background: #6323E6; } html.dark .ar { background: #35108A; }
          .ar-y, .ar-w { display: flex; height: 62px; align-items: center; gap: 10px; border-radius: 99px; padding-inline: 32px; font-size: 19px; font-weight: 900; transition: transform .15s; } .ar-y { background: #EACD2C; color: #17112B; } .ar-w { background: rgba(255,255,255,.16); color: #FFFFFF; } :is(.ar-y, .ar-w):active { transform: scale(.96); }
          .ar-c { background: #FFFFFF; color: #17112B; transition: background-color .25s, color .25s, opacity .25s, transform .15s; } .ar-c:active:not(:disabled) { transform: scale(.97); } @media (hover: hover) { .ar-c:hover:not(:disabled) { background: #F1EBFF; } }
          .ar-on { background: #EACD2C; } .ar-ok { background: #1E9A64; color: #FFFFFF; } .ar-no { background: #D8443B; color: #FFFFFF; }
          @media (prefers-reduced-motion: no-preference) { .ar-hot { animation: ar-hot 1s ease-in-out infinite; } } @keyframes ar-hot { 50% { transform: scale(1.09); } }
        `}</style>
      </motion.div>
    </MotionConfig>, document.body);
}
