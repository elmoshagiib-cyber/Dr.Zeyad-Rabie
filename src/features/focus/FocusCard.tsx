/** كارت جلسة التركيز: شريط العناصر (اللي جمعه، واللي هيكسبه، واللي جاي)، والمدة، وابدأ. ولو شغالة بيعرض الوقت */
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { PiCornersOutBold, PiPlayFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { Cell, clock, FocusRoom, Table } from "./FocusRoom";
import { begin, finish, leftOf, LIST, prize, useFocus } from "./store";

const wins = (n: number) => (n === 1 ? "عنصر" : n === 2 ? "عنصرين" : `${n} عناصر`);
export function FocusCard() {
  const s = useFocus(), [min, setMin] = useState(25), [open, setOpen] = useState(false), [table, setTable] = useState(false), [, tick] = useState(0);
  useEffect(() => { if (!s.run || s.run.paused) return; const f = () => { if (finish()) setOpen(true); else tick((n) => n + 1); }; f(); const t = setInterval(f, 500); return () => clearInterval(t); }, [s.run]);
  const next = LIST[s.got], p = s.run ? 1 - leftOf(s.run) / (s.run.min * 6e4) : 0, win = prize(s.run?.min ?? min);
  // اللي هيكسبه في النص: قبله آخر اللي جمعه، وبعده اللي لسه
  const from = Math.max(0, Math.min(s.got - 2, LIST.length - 6)), strip = LIST.slice(from, from + 6);
  return (
    <div className="fk relative flex flex-col overflow-hidden rounded-[24px] p-4 text-white md:rounded-[34px] md:p-5"><div className="fk-in flex flex-1 flex-col">
      <div className="fk-a">
        <h2 className="fk-h font-black leading-[1.5]">{kashida("جلسة تركيز", 2)}</h2>
        <p className="fk-p font-bold leading-[1.7] text-white/85">{s.run ? (s.run.what ? `بتذاكر ${s.run.what}` : "الجلسة شغالة، كمّل") : next ? <>كل جلسة بتكسّبك عناصر <span className="fk-lg">لحد ما تقفل</span><span className="fk-sm">من</span> الجدول الدوري</> : "جمعت الجدول الدوري كله، عاش"}</p>
      </div>
      <button type="button" onClick={() => setTable(true)} aria-label={`العناصر اللي جمعتها، ${s.got} من ${LIST.length}`} className="fk-s">
        <span className="fk-row">{strip.map((e, i) => { const k = from + i, got = k < s.got, hit = k >= s.got && k < s.got + win; return <span key={e.number} className={`fk-e ${hit ? "fk-hit" : ""}`}><Cell e={e} size={74} tone={got ? "y" : hit ? "p" : "off"} /></span>; })}</span>
        <span className="fk-pr flex items-center gap-3 font-extrabold"><span className="fk-b relative block h-2.5 flex-1 overflow-hidden rounded-full"><i className="absolute inset-y-0 right-0 block rounded-full bg-[#EACD2C]" style={{ width: `${Math.max(s.got ? 2 : 0, (s.got / LIST.length) * 100)}%` }} /></span><span className="tabular-nums">{s.got} من {LIST.length}</span></span>
      </button>
      {s.run ? (
        <button type="button" onClick={() => setOpen(true)} className="fk-c fk-run relative flex h-[60px] w-full @min-[480px]:h-[78px] items-center justify-between gap-4 overflow-hidden rounded-[24px] px-6"><i aria-hidden className="absolute inset-y-0 right-0 block bg-[#6323E6] transition-[width] duration-500" style={{ width: `${p * 100}%` }} /><b dir="ltr" role="timer" className="relative text-[29px] font-black @min-[480px]:text-[36px] leading-none tabular-nums">{clock(leftOf(s.run))}</b><span className="relative flex items-center gap-2.5 text-[17px] font-black">{s.run.paused ? "واقفة، كمّل" : "افتحها"} <PiCornersOutBold size={20} /></span></button>
      ) : (
        <div className="fk-c">
          <div role="group" aria-label="مدة الجلسة" className="fk-ch flex gap-1 rounded-[18px] p-1 @min-[480px]:gap-1.5 @min-[480px]:rounded-[24px] @min-[480px]:p-1.5">{[25, 45, 60].map((m) => <button key={m} type="button" aria-pressed={min === m} onClick={() => setMin(m)} className={`h-[46px] min-w-0 flex-1 rounded-[14px] leading-[1.3] @min-[480px]:h-[60px] @min-[480px]:rounded-[18px] ${min === m ? "bg-white text-[#17112B]" : ""}`}><b className="block text-[15px] font-black tabular-nums @min-[480px]:text-[18px]">{m} دقيقة</b><span className="block text-[13px] font-extrabold @min-[480px]:text-[14.5px]">{wins(prize(m))}</span></button>)}</div>
          <button type="button" onClick={() => { begin(min); setOpen(true); }} className="fk-go flex h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#EACD2C] text-[16.5px] @min-[480px]:h-[62px] @min-[480px]:gap-3 @min-[480px]:text-[20px] font-black text-[#17112B]"><PiPlayFill /> ابدأ الجلسة</button>
        </div>
      )}</div>
      <AnimatePresence>{(open || s.win) && <FocusRoom key="r" onClose={() => setOpen(false)} onTable={() => setTable(true)} />}{table && <Table key="t" got={s.got} total={s.total} onClose={() => setTable(false)} />}</AnimatePresence>
      <style>{`.fk { background: #17112B; container-type: inline-size; } html.dark .fk { background: #1A1A1E; --fr-soft: #2A2A30; } .fk-in { gap: 10px; } .fk-h { font-size: 20px; } .fk-p { font-size: 14px; } .fk-pr { margin-top: 10px; font-size: 14px; } .fk-lg { display: none; } @container (min-width: 480px) { .fk-in { gap: 16px; } .fk-h { font-size: 25px; } .fk-p { font-size: 16.5px; } .fk-pr { margin-top: 14px; font-size: 15.5px; } .fk-lg { display: inline; } .fk-sm { display: none; } } .fk-c { margin-top: auto; display: flex; flex-direction: column; gap: 8px; } .fk .fk-run { flex-direction: row; } .fk-s { display: block; width: 100%; }
        .fk-row { display: flex; justify-content: space-between; gap: 8px; } .fk-e { position: relative; flex: 0 0 auto; transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .fk-e > span { transition: background-color .3s, color .3s; } .fk-e:nth-child(n+6) { display: none; } @container (min-width: 480px) { .fk-e:nth-child(n+5) { display: none; } } @container (max-width: 479.9px) { .fk-e { zoom: .66; } } .fk-hit { transform: translateY(-5px); border-radius: 18px; box-shadow: 0 0 0 3px #17112B, 0 0 0 6px #EACD2C; } html.dark .fk-hit { box-shadow: 0 0 0 3px #1A1A1E, 0 0 0 6px #EACD2C; } .fk-s { padding-top: 11px; } .fk-row { padding-inline: 6px; }
        .fk-b, .fk-run, .fk-ch { background: #2C2447; } html.dark :is(.fk-b, .fk-run, .fk-ch) { background: #2A2A30; } .fk button { cursor: pointer; } .fk-go, .fk-run { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } .fk :is(.fk-go, .fk-run):active { transform: scale(.98); } @media (hover: hover) { .fk-s:hover .fk-e:not(.fk-hit) { transform: translateY(-4px); } .fk-go:hover { transform: translateY(-3px); } }
        @container (min-width: 700px) { .fk-in { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr); column-gap: 48px; row-gap: 18px; align-items: center; } .fk-a { grid-column: 1; } .fk-c { grid-column: 1; margin: 0; } .fk-s { grid-column: 2; grid-row: 1 / span 2; } .fk-a h2 { font-size: 31px; } .fk-a p { font-size: 18px; } .fk-e:nth-child(n+5) { display: block; } .fk-row { padding-inline: 8px; } }
        @container (min-width: 700px) and (max-width: 940px) { .fk-e:nth-child(n+5) { display: none; } }`}</style>
    </div>
  );
}
