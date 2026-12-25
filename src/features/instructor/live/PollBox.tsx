/** التصويت في غرفة التحكم: سؤال جديد، والنتيجة لحظة بلحظة، وتظهر للطلاب وقت ما المستر يحب */
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiCheckBold, PiEyeBold, PiEyeSlashBold, PiLockSimpleBold, PiPaperPlaneTiltFill, PiPlusBold, PiTrashBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { Btn, EASE, Empty, num, Tag } from "@/features/instructor/ui/kit";

export type LP = { id: string; question: string; choices: string[]; correct: number | null; is_open: boolean; shown: boolean; counts: number[] };
const READY: [string, string, string[], number?][] = [["مين معايا؟", "مين معايا ومركّز؟", ["أنا معاك", "سرحت شوية"]], ["فاهمين؟", "الجزء ده واضح؟", ["واضح", "محتاج إعادة", "مش فاهم خالص"]], ["صح ولا غلط", "", ["صح", "غلط"]]];
export function PollBox({ sid, list, load }: { sid: string; list: LP[]; load: () => void }) {
  const [on, setOn] = useState(false), [q, setQ] = useState(""), [ch, setCh] = useState(["", ""]), [ok, setOk] = useState<number | null>(null), [busy, setBusy] = useState(false), real = ch.map((c) => c.trim()).filter(Boolean), open = list.find((p) => p.is_open);
  const start = (t = "", c = ["", ""]) => { setQ(t); setCh(c); setOk(null); setOn(true); };
  const send = async () => {
    if (q.trim().length < 2 || real.length < 2 || busy) return; setBusy(true);
    // سؤال واحد مفتوح في المرة، عشان الطالب مايتلخبطش
    if (open) await supabase.from("live_polls").update({ is_open: false }).eq("id", open.id);
    const right = ok !== null && ch[ok]?.trim() ? ch.slice(0, ok + 1).filter((c) => c.trim()).length : null, { error } = await supabase.from("live_polls").insert({ session_id: sid, question: q.trim(), choices: real, correct: right });
    setBusy(false); if (error) return void toast.error("السؤال ماتبعتش"); setOn(false); toast.success("السؤال ظهر عند الطلاب"); load();
  };
  const upd = async (p: LP, v: object) => { const { error } = await supabase.from("live_polls").update(v).eq("id", p.id); if (error) return void toast.error("ماتحفظش"); load(); };
  const del = async (p: LP) => { const { error } = await supabase.from("live_polls").delete().eq("id", p.id); if (error) return void toast.error("ماتمسحش"); load(); };
  return (
    <div className="space-y-3">
      <AnimatePresence initial={false} mode="popLayout">{on ? <motion.form key="f" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} onSubmit={(e) => { e.preventDefault(); send(); }} className="ip-in space-y-2.5 rounded-[24px] p-4">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="اكتب السؤال" aria-label="السؤال" className="ip-inp" />
        {ch.map((c, i) => <div key={i} className="flex items-center gap-2"><button type="button" onClick={() => setOk(ok === i ? null : i)} aria-pressed={ok === i} aria-label={`الإجابة ${i + 1} هي الصح`} title="دي الإجابة الصح" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${ok === i ? "bg-[#1E9A64] text-white" : "pb-dot"}`}><PiCheckBold size={18} /></button><input value={c} onChange={(e) => setCh(ch.map((x, j) => (j === i ? e.target.value : x)))} maxLength={120} placeholder={`اختيار ${i + 1}`} aria-label={`اختيار ${i + 1}`} className="ip-inp" />{ch.length > 2 && <button type="button" onClick={() => { setCh(ch.filter((_, j) => j !== i)); setOk(ok === null || ok === i ? null : ok > i ? ok - 1 : ok); }} aria-label="شيل الاختيار" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"><PiXBold size={16} /></button>}</div>)}
        <p className="is-m text-[14.500px] font-bold leading-[1.7]">لو السؤال ليه إجابة صح علّم عليها، ولو تصويت سيبها.</p>
        <div className="flex flex-wrap gap-2"><Btn tone="pri" type="submit" I={PiPaperPlaneTiltFill} disabled={q.trim().length < 2 || real.length < 2 || busy}>ابعته للطلاب</Btn>{ch.length < 6 && <Btn I={PiPlusBold} onClick={() => setCh([...ch, ""])}>اختيار</Btn>}<Btn onClick={() => setOn(false)}>إلغاء</Btn></div>
      </motion.form> : <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-2"><Btn tone="pri" I={PiPlusBold} onClick={() => start()}>سؤال جديد</Btn>{READY.map(([t, a, c]) => <Btn key={t} onClick={() => start(a, [...c])}>{t}</Btn>)}</motion.div>}</AnimatePresence>
      {!list.length && !on && <Empty t="لسه مسألتش حاجة" s="سؤال سريع كل شوية بيعرّفك مين مركّز، والإجابات بتتسجل في تقرير الحضور" />}
      {list.map((p) => { const sum = p.counts.reduce((a, b) => a + b, 0); return (
        <section key={p.id} className="ip-in rounded-[24px] p-4"><div className="flex items-start justify-between gap-3"><h3 className="min-w-0 text-[17.500px] font-black leading-[1.6]">{p.question}</h3><Tag tone={p.is_open ? "good" : "mute"}>{p.is_open ? "مفتوح" : "مقفول"}</Tag></div>
          <ul className="mt-2.5 space-y-2">{p.choices.map((c, i) => { const v = sum ? Math.round((p.counts[i] / sum) * 100) : 0; return <li key={i}><span className="flex items-center justify-between gap-3 text-[15.500px] font-extrabold leading-[1.6]"><span className="flex min-w-0 items-center gap-1.5">{p.correct === i + 1 && <PiCheckBold size={16} className="ip-good shrink-0" />}<span dir="auto" className="truncate">{c}</span></span><bdi className="shrink-0 tabular-nums">{num(p.counts[i])}</bdi></span><span className="ip-track mt-1 block h-2.5 overflow-hidden rounded-full"><motion.i initial={false} animate={{ width: `${v}%` }} transition={{ duration: 0.6, ease: EASE }} className={`block h-full rounded-full ${p.correct === i + 1 ? "bg-[#1E9A64]" : "ip-fill"}`} /></span></li>; })}</ul>
          <div className="mt-3.5 flex flex-wrap items-center gap-2"><span className="is-m ml-auto text-[15px] font-bold">{num(sum)} جاوبوا</span>{p.is_open && <Btn small I={PiLockSimpleBold} onClick={() => upd(p, { is_open: false, shown: true })}>اقفله واعرض النتيجة</Btn>}<Btn small I={p.shown ? PiEyeSlashBold : PiEyeBold} onClick={() => upd(p, { shown: !p.shown })}>{p.shown ? "اخفي النتيجة" : "اعرض النتيجة"}</Btn><Btn small I={PiTrashBold} label="امسح السؤال" onClick={() => del(p)} /></div></section>); })}
      <style>{`.pb-dot { background: var(--card); color: var(--m); }`}</style>
    </div>
  );
}
