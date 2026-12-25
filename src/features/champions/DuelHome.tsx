/** صفحة البطولة: الدعوة للنزال، وأرقام الطالب، وأبطال النزالات، وآخر نزالاته */
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiCrownFill, PiSwordFill, PiTrophyFill } from "react-icons/pi";
import { Chem } from "@/components/ui/Chem";
import { kashida } from "@/components/ui/KTitle";
import { useApp } from "@/context/AppContext";
import { readCache, writeCache } from "@/lib/cached";
import { Arena } from "./Arena";
import { ChampStyle, Face, NUM } from "./bits";
import { call, isOff, points, type DuelHome as Home, type Outcome } from "./store";

const WORD: Record<Outcome, [string, string]> = { win: ["كسبت", "bg-[#EACD2C] text-[#17112B]"], loss: ["خسرت", "cb-in cb-m"], draw: ["تعادل", "cb-in cb-t"], solo: ["تدريب", "cb-in cb-t"] };
export function Duels({ soon }: { soon: ReactNode }) {
  const { user } = useApp(), navigate = useNavigate(), key = `duel:${user?.studentId}`, me = (user?.name || "أنت").trim().split(/\s+/)[0];
  const [h, setH] = useState<Home | null>(() => readCache(key) || null), [off, setOff] = useState(false), [play, setPlay] = useState(false);
  const load = useCallback(() => { if (user?.studentId) call<Home>("duel_home").then((x) => { if (x) { setH(x); writeCache(key, x); } }, (e) => isOff(e) && setOff(true)); }, [key, user?.studentId]);
  useEffect(() => { if (play) return; load(); const t = setInterval(() => !document.hidden && load(), 20000); return () => clearInterval(t); }, [load, play]);
  if (off) return <>{soon}</>;
  const shut = h && !h.open, none = h && h.questions < 5, ready = !shut && !none, other = h?.last.find((x) => x.opp && x.kind !== "solo");
  return (
    <MotionConfig reducedMotion="user"><div dir="rtl" className="cb dk-in flex flex-col gap-3 md:gap-5">
      <section className="cb-p relative overflow-hidden rounded-[32px] md:rounded-[44px]"><Chem o={0.13} k={1.2} />
        <div className="relative grid items-center gap-8 px-5 pb-6 pt-7 md:px-10 md:py-11 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div className="max-lg:text-center">
            {h?.waiting && ready && <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#17112B] px-4 text-[15.500px] font-black leading-[2.3]"><i className="dh-dot block h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />فيه زميل مستني دلوقتي</span>}
            <b className="block text-[clamp(33px,4.500vw,62px)] font-black leading-[1.4]">سؤال واحد، {kashida("ومين", 1)} الأسرع؟</b>
            <p className="mt-1 text-[17.500px] font-bold leading-[1.8] md:text-[19.500px]">5 أسئلة قدام زميل من صفّك. الإجابة الصح بـ10 نقط، والسرعة بتزوّدهم لحد 15، والكسبان بياخد 20 فوقهم.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3 max-lg:justify-center">{ready ? <button type="button" onClick={() => setPlay(true)} className="dh-go flex h-[66px] items-center gap-3 rounded-full bg-[#EACD2C] px-10 text-[21px] font-black text-[#17112B] max-md:w-full max-md:justify-center"><PiSwordFill size={27} /> ابدأ النزال</button>
              : <span className="rounded-[24px] bg-[#17112B] px-6 py-3.5 text-[17.500px] font-black leading-[1.7]">{shut ? "المستر قافل البطولة دلوقتي" : "المستر بيجهّز أسئلة صفّك"}</span>}</div>
          </div>
          <div aria-hidden className="relative mx-auto grid w-full max-w-[460px] grid-cols-2 gap-3 md:gap-4">
            {([[me, user?.avatar_url, "bg-[#EACD2C]", "dh-a", 4], [other?.opp || "زميلك", other?.pic, "bg-white", "dh-b", 3]] as const).map(([n, pic, bg, c, p]) => <div key={c} className={`${c} ${bg} flex min-w-0 flex-col items-center rounded-[30px] px-3 pb-5 pt-6 text-[#17112B] md:rounded-[38px] md:pb-7 md:pt-9`}><Face name={n} pic={pic} size={78} className={c === "dh-a" ? "bg-[#17112B] text-white" : "bg-[#6323E6] text-white"} /><b className="mt-3 w-full truncate text-center text-[20px] font-black md:text-[23px]">{n}</b><span className="mt-3 flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <i key={i} className="block h-3 w-3 rounded-full" style={{ background: i < p ? "#6323E6" : "rgba(23,17,43,.15)" }} />)}</span></div>)}
            <span className="dh-x absolute left-1/2 top-1/2 flex h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#17112B] text-[34px] text-[#EACD2C] md:h-[78px] md:w-[78px]"><PiSwordFill /></span>
          </div>
        </div>
      </section>
      {h && <div className="grid grid-cols-3 gap-2.5 md:gap-5">{([[h.wins, "كسبت"], [h.played, "لعبت"], [`${h.today}/10`, "محسوبين النهارده"]] as const).map(([v, t]) => <div key={t} className="cb-card rounded-[26px] px-3 py-4 text-center md:rounded-[34px] md:py-6"><b className="cb-t block text-[clamp(30px,4vw,50px)] font-extrabold leading-[1.15] tabular-nums" style={NUM}><bdi>{v}</bdi></b><span className="cb-m text-[15px] font-extrabold leading-[1.5] md:text-[17px]">{t}</span></div>)}</div>}
      <div className="grid items-start gap-3 md:gap-5 lg:grid-cols-2">
        <section className="cb-card rounded-[32px] px-5 py-5 md:rounded-[44px] md:px-8 md:py-7"><h2 className="cb-t text-[23px] font-black leading-[1.5] md:text-[27px]">أسياد {kashida("الساحة", 1)} الشهر ده</h2>
          {h?.top.length ? <ul className="mt-1">{h.top.map((r, i) => <li key={i} className="cb-line flex items-center gap-3.5 py-3"><Face name={r.name} pic={r.pic} size={50} className={i ? undefined : "bg-[#EACD2C] text-[#17112B]"} /><b className="cb-t min-w-0 flex-1 truncate text-[18px] font-black">{r.name}{r.me && <span className="cb-ac mr-2 text-[15px]">انت</span>}</b>{!i && <PiCrownFill size={26} className="text-[#D9B90F]" />}<b className="cb-t text-[17px] font-black">{r.wins === 1 ? "فوز" : r.wins === 2 ? "فوزين" : r.wins <= 10 ? `${r.wins} مرات` : `${r.wins} مرة`}</b></li>)}</ul>
            : <p className="cb-m py-6 text-[17px] font-bold leading-[1.8]">الساحة فاضية. أول واحد يكسب نزال اسمه هيبقى هنا.</p>}
          <button type="button" onClick={() => navigate("/dashboard/leaderboard")} className="cb-in cb-t mt-3 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[17px] font-black"><PiTrophyFill size={21} className="cb-ac" /> لوحة الأبطال <PiArrowLeftBold size={16} /></button></section>
        <section className="cb-card rounded-[32px] px-5 py-5 md:rounded-[44px] md:px-8 md:py-7"><h2 className="cb-t text-[23px] font-black leading-[1.5] md:text-[27px]">آخر {kashida("نزالاتك", 1)}</h2>
          {h?.last.length ? <ul className="mt-1">{h.last.map((r, i) => <li key={i} className="cb-line flex items-center gap-3.5 py-3"><Face name={r.kind === "solo" ? "⏱" : r.opp} pic={r.pic} size={50} /><span className="min-w-0 flex-1"><b className="cb-t block truncate text-[17.500px] font-black leading-[1.5]">{r.kind === "solo" ? "قدام الساعة" : r.opp}</b><span className="cb-m block text-[15px] font-bold leading-[1.5]"><bdi dir="ltr" className="tabular-nums">{r.kind === "solo" ? r.score : `${r.score} - ${r.os}`}</bdi>{r.pts ? `، خدت ${points(r.pts)}` : ""}</span></span><b className={`rounded-full px-4 text-[15px] font-black leading-[2.3] ${WORD[r.outcome][1]}`}>{WORD[r.outcome][0]}</b></li>)}</ul>
            : <p className="cb-m py-6 text-[17px] font-bold leading-[1.8]">لسه ملعبتش. أول نزال بيدّيك شارة «أول نزال».</p>}</section>
      </div>
      <AnimatePresence>{play && <Arena key="a" onClose={() => setPlay(false)} />}</AnimatePresence>
      <ChampStyle />
      <style>{`.dh-go { transition: transform .3s cubic-bezier(.34,1.56,.64,1); } @media (hover: hover) { .dh-go:hover { transform: scale(1.04); } } .dh-go:active { transform: scale(.97); } .dh-a { transform: rotate(2deg); } .dh-b { transform: rotate(-2deg); }
        @media (prefers-reduced-motion: no-preference) { .dh-a { animation: dh-a 5s ease-in-out infinite; } .dh-b { animation: dh-b 5s ease-in-out infinite; } .dh-x { animation: dh-x 5s ease-in-out infinite; } .dh-dot { animation: dh-dot 1.4s ease-in-out infinite; } }
        @keyframes dh-a { 0%, 100% { transform: rotate(2deg); } 50% { transform: translateY(-9px) rotate(3.500deg); } } @keyframes dh-b { 0%, 100% { transform: rotate(-2deg); } 50% { transform: translateY(9px) rotate(-3.500deg); } } @keyframes dh-x { 45%, 55% { rotate: 0deg; } 50% { rotate: 18deg; scale: 1.12; } } @keyframes dh-dot { 50% { opacity: .3; } }`}</style>
    </div></MotionConfig>
  );
}
