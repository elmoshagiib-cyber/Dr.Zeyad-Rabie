/**
 * أخطائي: كل غلطة شوائب في الدورق. الطالب بيحل السؤال تاني من نفس المكان، والصح بيطلّع الحبة والمحلول بيصفى.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowLeftBold, PiCaretDownBold, PiCheckBold, PiExamFill, PiNotePencilFill, PiShuffleBold, PiXBold } from "react-icons/pi";
import toast from "react-hot-toast";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { useCached, writeCache } from "@/lib/cached";
import { FilterFlask } from "@/features/student/mistakes/FilterFlask";
import { loadMistakes, markFixed, type Mistake, type Mistakes } from "@/features/student/mistakes/load";

const EASE = [0.22, 0.8, 0.24, 1] as const;
const many = (n: number) => (n === 1 ? "غلطة واحدة" : n === 2 ? "غلطتين" : n <= 10 ? `${n} غلطات` : `${n} غلطة`);
const again = (n: number) => (n === 2 ? "غلطت فيه مرتين" : n <= 10 ? `غلطت فيه ${n} مرات` : `غلطت فيه ${n} مرة`);

/** السؤال نفسه: يحلّه تاني، ولو صح بيتشال من أخطاءه */
function Card({ m, last, onFix, onNext }: { m: Mistake; last: boolean; onFix: () => void; onNext: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const mcq = m.choices.length > 0 && !!m.right;
  const answered = pick !== null || show, ok = pick !== null && pick === m.right;
  const end = useRef<HTMLDivElement>(null);
  // زرار "اللي بعده" يفضل باين فوق الشريط اللي تحت
  useEffect(() => { if (!answered) return; const t = setTimeout(() => end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 420); return () => clearTimeout(t); }, [answered]);
  const choose = (id: string) => { if (answered) return; setPick(id); if (id === m.right) onFix(); };
  return (
    <div className="mk-card rounded-[30px] p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-extrabold leading-[1.8]">
        <span className="mk-h flex items-center gap-2">{m.type === "exam" ? <PiExamFill size={20} /> : <PiNotePencilFill size={20} />}{m.from}</span>
        {m.times > 1 && <span className="rounded-full bg-[#EACD2C] px-3 text-[#17112B]">{again(m.times)}</span>}
      </div>
      <h3 dir="auto" className="mt-2.5 whitespace-pre-wrap text-[clamp(20px,5.4vw,25px)] font-black leading-[1.75]">{m.title}</h3>
      {m.image && <img src={m.image} alt="صورة السؤال" className="mt-3 max-h-[320px] w-full rounded-[20px] bg-white object-contain" />}
      {mcq ? (
        <div className="mt-4 grid gap-2.5 md:grid-cols-2">
          {m.choices.map((c) => {
            const right = answered && c.id === m.right, wrong = pick === c.id && !right;
            return (
              <button key={c.id} type="button" disabled={answered} onClick={() => choose(c.id)} className={`mk-c flex min-h-[58px] items-center gap-3 rounded-[19px] px-4 py-2.5 text-right text-[17px] font-extrabold leading-[1.6] ${right ? "mk-ok" : wrong ? "mk-no" : answered ? "opacity-55" : ""}`}>
                <span dir="auto" className="min-w-0 flex-1">{c.text}</span>
                {answered && !right && c.id === m.mine && c.id !== pick && <span className="shrink-0 text-[12.5px] font-bold">إجابتك القديمة</span>}
                {right && <PiCheckBold size={21} className="shrink-0" />}{wrong && <PiXBold size={20} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      ) : show && m.answer && <p dir="auto" className="mk-c mt-4 rounded-[19px] px-4 py-3.5 text-[17px] font-extrabold leading-[1.8]">{m.answer}</p>}
      <AnimatePresence initial={false}>
        {answered && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={{ duration: 0.38, ease: EASE }} className="overflow-hidden" role="status">
            <div className="pt-5">
              <b className={`block text-[21px] font-black leading-[1.6] ${ok ? "text-[#15803D] dark:text-[#4ADE80]" : ""}`}>{ok ? `${kashida("صلّحتها", 2)}، المحلول بيصفى` : mcq ? "لسه، بص على الصح وارجعلها" : "راجعها كويس"}</b>
              {m.why && <p dir="auto" className="mt-1 whitespace-pre-wrap text-[16px] font-bold leading-[1.85]">{m.why}</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div ref={end} className="mt-5 flex scroll-mb-[110px] gap-2.5 lg:scroll-mb-8">
        {!mcq && !show ? <button type="button" onClick={() => setShow(true)} className="mk-b1 h-[54px] flex-1 rounded-[19px] text-[17px] font-black">وريني الإجابة</button>
          : !mcq ? <button type="button" onClick={() => { onFix(); onNext(); }} className="mk-b1 h-[54px] flex-1 rounded-[19px] text-[17px] font-black">فهمتها</button> : null}
        {answered && mcq ? <button type="button" onClick={onNext} className="mk-b1 flex h-[54px] flex-1 items-center justify-center gap-2.5 rounded-[19px] text-[17px] font-black">{last && ok ? "تمام" : "اللي بعده"} <PiArrowLeftBold size={18} /></button>
          : !last && <button type="button" onClick={onNext} className="mk-b2 h-[54px] rounded-[19px] px-6 text-[16px] font-black">بعدين</button>}
      </div>
    </div>
  );
}

export function MyMistakesPage() {
  const { user } = useApp();
  const navigate = useNavigate();
  const sid = user?.studentId;
  const key = `mistakes:${sid}`;
  const data = useCached<Mistakes>(sid ? key : null, () => loadMistakes(sid!));
  const [fixed, setFixed] = useState<string[]>([]);
  // ترتيب العرض: اللي يتأجل أو يتغلط فيه تاني بيروح للآخر
  const [queue, setQueue] = useState<string[]>([]);
  const [turn, setTurn] = useState(0);
  const [all, setAll] = useState(false);
  useEffect(() => { if (data) setQueue((q) => { const has = new Set(data.list.map((m) => m.key)); const keep = q.filter((k) => has.has(k)); return [...keep, ...data.list.map((m) => m.key).filter((k) => !keep.includes(k))]; }); }, [data]);
  const by = useMemo(() => new Map((data?.list || []).map((m) => [m.key, m])), [data]);
  const left = (data?.list || []).filter((m) => !fixed.includes(m.key));
  const cur = by.get(queue[0]);
  const done = (data?.fixed || 0) + fixed.length, total = done + left.length;
  const fix = async (m: Mistake) => {
    if (!sid || fixed.includes(m.key)) return;
    setFixed((f) => [...f, m.key]);
    const { error } = await markFixed(sid, m);
    if (error) { setFixed((f) => f.filter((k) => k !== m.key)); toast.error("الإجابة ماتسجلتش، جرّب تاني"); return; }
    if (data) writeCache(key, { list: data.list.filter((x) => x.key !== m.key && !fixed.includes(x.key)), fixed: done + 1 });
  };
  const next = () => { setQueue((q) => (fixed.includes(q[0]) || (by.get(q[0]) && !by.get(q[0])!.choices.length) ? q.slice(1) : [...q.slice(1), q[0]])); setTurn((t) => t + 1); };
  const exam = () => { const ids = left.map((m) => ({ id: m.id, type: m.type })); navigate("/dashboard/mistakes-review", { state: { questionIds: ids, count: Math.min(20, ids.length) } }); };
  const clear = !!data && !cur;

  return (
    <StudentLayout>
      <MotionConfig reducedMotion="user">
        <div className="mk mx-auto max-w-[1060px] pb-6">
          <h1 className="mk-h mb-6 text-[clamp(32px,3.2vw,44px)] font-black leading-[1.5] app:hidden max-md:hidden">{kashida("أخطائي", 2)}</h1>
          <div className={`grid items-start gap-4 lg:gap-6 ${clear || !data ? "" : "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]"}`}>
            {/* الدورق */}
            <section className={`mk-hero relative overflow-hidden rounded-[32px] text-white ${clear ? "px-6 py-9 text-center" : "p-5 xl:p-7"}`}>
              {!data ? <div className="h-[170px]" /> : clear ? (
                <>
                  <FilterFlask keys={[]} clean={1} className="mx-auto h-[clamp(190px,30vh,260px)]" />
                  <h2 className="mt-5 text-[clamp(30px,8.4vw,46px)] font-black leading-[1.5]">محلولك {kashida("صافي", 2)}</h2>
                  <p className="mx-auto max-w-[430px] text-[16.5px] font-bold leading-[1.9]">{done ? `صلّحت ${many(done)}، ومفيش حاجة مستنياك.` : "أي سؤال تغلط فيه في امتحان أو واجب هينزل هنا، تحلّه تاني لحد ما يصفى."}</p>
                  <button type="button" onClick={() => navigate("/dashboard/exams")} className="mt-6 inline-flex h-[56px] items-center gap-3 rounded-full bg-[#EACD2C] px-9 text-[17px] font-black text-[#17112B] active:scale-[.97]">روح للامتحانات <PiArrowLeftBold size={18} /></button>
                </>
              ) : (
                <div className="flex items-center gap-5 xl:flex-col xl:items-stretch xl:gap-6 xl:text-center">
                  <FilterFlask keys={left.map((m) => m.key)} clean={total ? done / total : 0} className="h-[156px] shrink-0 xl:mx-auto xl:h-[270px]" />
                  <div className="min-w-0 flex-1">
                    <b className="block text-[clamp(27px,7.6vw,38px)] font-black leading-[1.45]">{many(left.length)}</b>
                    <p className="text-[15.5px] font-bold leading-[1.75]">حلّها تاني والمحلول يصفى</p>
                    {done > 0 && <><span className="mt-3 block h-[9px] overflow-hidden rounded-full bg-[#4814B0]"><motion.i initial={false} animate={{ width: `${(done / total) * 100}%` }} transition={{ duration: 0.8, ease: EASE }} className="block h-full rounded-full bg-[#EACD2C]" /></span><span className="mt-1.5 block text-[14px] font-extrabold leading-[1.7]">صلّحت {done} من {total}</span></>}
                  </div>
                </div>
              )}
            </section>

            {cur && (
              <div>
                {/* الكارت فوق كومة الباقي */}
                <div className="relative pb-5">
                  {left.length > 2 && <i aria-hidden className="mk-s2 absolute inset-x-8 bottom-0 block h-16 rounded-[28px]" />}{left.length > 1 && <i aria-hidden className="mk-s1 absolute inset-x-4 bottom-[10px] block h-16 rounded-[29px]" />}
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div key={`${cur.key}-${turn}`} initial={{ y: 18, scale: 0.96 }} animate={{ y: 0, scale: 1, x: 0, rotate: 0 }} exit={{ x: "-112%", rotate: -7, opacity: 0 }} transition={{ duration: 0.42, ease: EASE }} className="relative">
                      <Card m={cur} last={queue.length === 1} onFix={() => fix(cur)} onNext={next} />
                    </motion.div>
                  </AnimatePresence>
                </div>
                {left.length > 1 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <button type="button" aria-expanded={all} onClick={() => setAll((x) => !x)} className="mk-h flex h-11 items-center gap-2 text-[16px] font-black">كل أخطائك <PiCaretDownBold size={17} className={`transition-transform duration-300 ${all ? "rotate-180" : ""}`} /></button>
                    <button type="button" onClick={exam} className="mk-h flex h-11 items-center gap-2 text-[16px] font-black"><PiShuffleBold size={19} /> امتحان من {Math.min(20, left.length)} سؤال</button>
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {all && (
                    <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                      {left.map((m) => (
                        <li key={m.key} className="mk-row"><button type="button" onClick={() => { setQueue((q) => [m.key, ...q.filter((k) => k !== m.key)]); setTurn((t) => t + 1); setAll(false); }} className="flex w-full items-center gap-3 py-3.5 text-right">
                          <span className="min-w-0 flex-1"><b dir="auto" className="line-clamp-1 block text-[16px] font-extrabold leading-[1.7]">{m.title}</b><span className="mk-m block truncate text-[14px] font-bold leading-[1.6]">{m.from}{m.times > 1 ? `، ${again(m.times)}` : ""}</span></span><PiArrowLeftBold size={16} className="mk-m shrink-0" />
                        </button></li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </MotionConfig>
      <style>{`
        .mk { color: #17112B; } html.dark .mk { color: #F5F5F7; } .mk-h { color: #6323E6; } html.dark .mk-h { color: #EACD2C; } html.dark h1.mk-h { color: #FFFFFF; } .mk-m { color: #65656E; } html.dark .mk-m { color: #A3A3AD; }
        .mk-hero { background: #6323E6; } html.dark .mk-hero { background: #4E18BF; }
        .mk-card { background: #F4F4F5; } html.dark .mk-card { background: #1A1A1E; } .mk-s1 { background: #E7E7EA; } html.dark .mk-s1 { background: #131316; box-shadow: inset 0 0 0 1px #232327; } .mk-s2 { background: #DADADF; } html.dark .mk-s2 { background: #0D0D0F; box-shadow: inset 0 0 0 1px #1E1E22; }
        .mk-c { background: #FFFFFF; transition: background-color .3s, color .3s, opacity .3s; } html.dark .mk-c { background: #2A2A30; } @media (hover: hover) { .mk-c:enabled:hover { background: #17112B; color: #FFFFFF; } html.dark .mk-c:enabled:hover { background: #F5F5F7; color: #17112B; } }
        html .mk .mk-c.mk-ok { background: #15803D; color: #FFFFFF; } html .mk .mk-c.mk-no { background: #C0362C; color: #FFFFFF; }
        .mk-b1 { background: #6323E6; color: #FFFFFF; } html.dark .mk-b1 { background: #EACD2C; color: #17112B; } .mk-b2 { background: #E3E3E7; } html.dark .mk-b2 { background: #2A2A30; }
        .mk-row + .mk-row { border-top: 1.5px solid #E4E4E8; } html.dark .mk-row + .mk-row { border-top-color: #26262B; }
        .mk button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .mk button:disabled { cursor: default; } .mk button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
      `}</style>
    </StudentLayout>
  );
}
