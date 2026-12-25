/** البطولة عند المستر: يفتحها ويقفلها، ويضيف الأسئلة (واحد واحد، أو مرة واحدة، أو الجاهزة)، ويشوف النزالات */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiCheckBold, PiEyeFill, PiEyeSlashFill, PiListPlusBold, PiMagicWandFill, PiPencilSimpleFill, PiPlusBold, PiTrashFill, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { ask } from "@/features/instructor/ui/kit";
import { DashboardLayout } from "@/features/instructor/layout/DashboardLayout";
import { PACK } from "@/features/champions/pack";
import { call, isOff, type DuelAdmin, type Question } from "@/features/champions/store";

export const GRADES = ["الصف الثالث الثانوي", "الصف الثاني الثانوي", "الصف الأول الثانوي", "الصف الثالث الإعدادي", "الصف الثاني الإعدادي", "الصف الأول الإعدادي"];
export const shortG = (g: string) => g.replace("الصف ", "");
const EASE = [0.22, 0.8, 0.24, 1] as const;
type Draft = { id?: string; title: string; choices: string[]; correct: number; note: string };
const fresh = (): Draft => ({ title: "", choices: ["", "", "", ""], correct: 1, note: "" });
/** سطر لكل سؤال: السؤال | الصح | غلط | غلط */
export const parseBulk = (t: string) => t.split("\n").map((l) => l.split(/[|\t]/).map((x) => x.trim()).filter(Boolean)).filter((p) => p.length).map((p) => ({ title: p[0], choices: p.slice(1, 5), ok: p.length >= 3 && p[0].length >= 3 }));
export const clock = (s: string) => new Date(s).toLocaleString("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function Editor({ first, onClose, onSave }: { first: Draft; onClose: () => void; onSave: (d: Draft) => Promise<boolean> }) {
  const [d, setD] = useState(first), [busy, setBusy] = useState(false), full = d.choices.filter((c) => c.trim()), ok = d.title.trim().length >= 3 && full.length >= 2 && !!d.choices[d.correct - 1]?.trim();
  const save = async () => { if (!ok || busy) return; setBusy(true); const right = d.choices[d.correct - 1].trim(), list = d.choices.map((c) => c.trim()).filter(Boolean); if (await onSave({ ...d, title: d.title.trim(), choices: list, correct: list.indexOf(right) + 1 }) && !d.id) setD(fresh()); setBusy(false); };
  return (
    <motion.form initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28, ease: EASE }} onSubmit={(e) => { e.preventDefault(); save(); }} className="tc-card mb-6 rounded-[32px] p-5 md:p-8">
      <div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-[24px] font-black leading-[1.5]">{d.id ? "تعديل السؤال" : "سؤال جديد"}</h2><button type="button" onClick={onClose} aria-label="اقفل" className="tc-in flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={17} /></button></div>
      <input autoFocus value={d.title} maxLength={300} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="السؤال" aria-label="السؤال" className="is-raw tc-in h-[62px] w-full rounded-[20px] px-5 text-[19px] font-black outline-none" />
      <p className="is-m mb-2 mt-5 text-[15.500px] font-bold">الاختيارات، ودوس على العلامة اللي جنب الصح</p>
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">{d.choices.map((c, i) => { const on = d.correct === i + 1; return <span key={i} className={`tc-in flex h-[60px] min-w-0 items-center gap-2 rounded-[20px] pl-4 pr-2 ${on ? "tc-right" : ""}`}><button type="button" role="radio" aria-checked={on} aria-label={`الاختيار ${i + 1} هو الصح`} onClick={() => setD({ ...d, correct: i + 1 })} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${on ? "bg-[#1E9A64] text-white" : "tc-card tc-dim"}`}><PiCheckBold size={20} /></button><input value={c} maxLength={90} onChange={(e) => setD({ ...d, choices: d.choices.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={i > 1 ? `اختيار ${i + 1} (مش لازم)` : `اختيار ${i + 1}`} aria-label={`اختيار ${i + 1}`} className="is-raw h-full min-w-0 flex-1 bg-transparent text-[18px] font-bold outline-none" /></span>; })}</div>
      <input value={d.note} maxLength={300} onChange={(e) => setD({ ...d, note: e.target.value })} placeholder="ليه دي الإجابة؟ بتظهر للطالب بعد السؤال (مش لازم)" aria-label="توضيح" className="is-raw tc-in mt-2.5 h-[56px] w-full rounded-[20px] px-5 text-[17px] font-bold outline-none" />
      <button type="submit" disabled={!ok || busy} className={`mt-4 h-[58px] w-full rounded-full text-[18.500px] font-black md:w-[260px] ${ok ? "bg-[#6323E6] text-white" : "tc-in is-m"}`}>{busy ? "ثانية واحدة" : d.id ? "احفظ التعديل" : "ضيف السؤال"}</button>
    </motion.form>
  );
}
function Bulk({ onClose, onSave }: { onClose: () => void; onSave: (r: { title: string; choices: string[] }[]) => Promise<boolean> }) {
  const [t, setT] = useState(""), [busy, setBusy] = useState(false), rows = useMemo(() => parseBulk(t), [t]), good = rows.filter((r) => r.ok), bad = rows.length - good.length;
  return (
    <motion.form initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28, ease: EASE }} onSubmit={async (e) => { e.preventDefault(); if (!good.length || busy) return; setBusy(true); if (await onSave(good)) onClose(); setBusy(false); }} className="tc-card mb-6 rounded-[32px] p-5 md:p-8">
      <div className="mb-3 flex items-center justify-between gap-4"><h2 className="text-[24px] font-black leading-[1.5]">أسئلة كتير مرة واحدة</h2><button type="button" onClick={onClose} aria-label="اقفل" className="tc-in flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={17} /></button></div>
      <p className="is-m mb-3 text-[16px] font-bold leading-[1.8]">كل سؤال في سطر، وبين كل حاجة والتانية علامة | وأول اختيار هو الصح</p>
      <textarea autoFocus value={t} onChange={(e) => setT(e.target.value)} rows={7} placeholder={"أعلى حالة تأكسد للمنجنيز؟ | +7 | +6 | +4 | +2\nالغاز اللي بيعكّر ماء الجير؟ | CO₂ | O₂ | H₂"} aria-label="الأسئلة" className="is-raw tc-in w-full resize-y rounded-[22px] px-5 py-4 text-[17px] font-bold leading-[1.9] outline-none" />
      <div className="mt-3 flex flex-wrap items-center gap-4"><button type="submit" disabled={!good.length || busy} className={`h-[58px] rounded-full px-10 text-[18.500px] font-black ${good.length ? "bg-[#6323E6] text-white" : "tc-in is-m"}`}>{busy ? "ثانية واحدة" : good.length ? `ضيف ${good.length} سؤال` : "ضيفهم"}</button>{bad > 0 && <span className="tc-red text-[16px] font-extrabold">{bad === 1 ? "سطر ناقص" : `${bad} سطور ناقصين`}: لازم سؤال واختيارين على الأقل</span>}</div>
    </motion.form>
  );
}

export const Off = ({ title, again }: { title: string; again: () => void }) => <><h1 className="mb-5 ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">{title}</h1><div className="tc-card rounded-[30px] px-6 py-16 text-center text-[20px] font-black leading-[1.8]">{title} لسه مش متفعّلة في قاعدة البيانات<button type="button" onClick={again} className="mx-auto mt-4 block h-12 rounded-full bg-[#6323E6] px-7 text-[16px] text-white">جرّب تاني</button></div></>;
export const Stat = ({ v, t }: { v: ReactNode; t: string }) => <div className="tc-card rounded-[26px] px-5 py-4 md:rounded-[30px] md:px-7 md:py-5"><b className="block text-[clamp(30px,3vw,44px)] font-black leading-[1.2] tabular-nums">{v}</b><span className="is-m text-[15.500px] font-bold leading-[1.5] md:text-[16.500px]">{t}</span></div>;

export function InstructorForum() {
  const [g, setG] = useState(GRADES[0]), [qs, setQs] = useState<Question[] | null>(null), [a, setA] = useState<DuelAdmin | null>(null), [off, setOff] = useState(false), [edit, setEdit] = useState<Draft | "bulk" | null>(null), [show, setShow] = useState(20);
  const load = useCallback(async () => {
    call<DuelAdmin>("duel_admin").then((x) => { setA(x); setOff(false); }, (e) => (isOff(e) ? setOff(true) : toast.error("الأرقام ماحمّلتش")));
    const { data, error } = await supabase.from("duel_questions").select("id, grade, title, choices, correct, note, is_active").order("created_at", { ascending: false }).limit(2000);
    if (!error) setQs(data as Question[]);
  }, []);
  useEffect(() => { load(); }, [load]);
  const list = (qs || []).filter((q) => q.grade === g), live = list.filter((q) => q.is_active).length, names = new Set(list.map((q) => q.title)), pack = (PACK[g] || []).filter((p) => !names.has(p[0]));
  const add = async (rows: { title: string; choices: string[]; correct?: number; note?: string }[]) => {
    const { error } = await supabase.from("duel_questions").insert(rows.map((r) => ({ grade: g, title: r.title, choices: r.choices, correct: r.correct || 1, note: r.note?.trim() || null })));
    if (error) { toast.error("الأسئلة ماتحفظتش. جرّب تاني"); return false; }
    toast.success(rows.length === 1 ? "السؤال اتضاف" : `اتضاف ${rows.length} سؤال`); await load(); return true;
  };
  const save = async (d: Draft) => {
    if (!d.id) return add([d]);
    const { data, error } = await supabase.from("duel_questions").update({ title: d.title, choices: d.choices, correct: d.correct, note: d.note.trim() || null }).eq("id", d.id).select("id");
    if (error || !data?.length) { toast.error("التعديل ماتحفظش"); return false; }
    toast.success("اتحفظ"); setEdit(null); await load(); return true;
  };
  const flip = async (q: Question) => { setQs((x) => x!.map((y) => (y.id === q.id ? { ...y, is_active: !q.is_active } : y))); const { error } = await supabase.from("duel_questions").update({ is_active: !q.is_active }).eq("id", q.id); if (error) { toast.error("ماتحفظش"); load(); } };
  const drop = async (q: Question) => { if (!(await ask({ t: "تمسح السؤال ده؟", s: q.title, yes: "امسحه", bad: true }))) return; const { error } = await supabase.from("duel_questions").delete().eq("id", q.id); if (error) return void toast.error("ماتمسحش"); setQs((x) => x!.filter((y) => y.id !== q.id)); };
  const door = async () => { const v = !a!.open; setA({ ...a!, open: v }); const { error } = await supabase.from("duel_settings").update({ is_open: v }).eq("one", true); if (error) { setA({ ...a!, open: !v }); toast.error("ماتحفظش"); } else toast.success(v ? "البطولة اتفتحت للطلاب" : "البطولة اتقفلت"); };
  const ib = "tc-in flex h-11 w-11 shrink-0 items-center justify-center rounded-full";
  return (
    <DashboardLayout type="instructor" sidebarOpen={false} setSidebarOpen={() => {}}><div dir="rtl" className="tc">
      {off ? <Off title="البطولة" again={load} /> : <>
        <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1 className="ip-h text-[clamp(27px,2.700vw,38px)] font-black leading-[1.5]">البطولة</h1>
          {a && <button type="button" role="switch" aria-checked={a.open} onClick={door} className="tc-card flex h-[56px] items-center gap-3.5 rounded-full pl-2.5 pr-6 text-[17.500px] font-black">{a.open ? "مفتوحة للطلاب" : "مقفولة"}<span className={`relative block h-9 w-[62px] rounded-full transition-colors ${a.open ? "bg-[#1E9A64]" : "tc-tr"}`}><i className={`absolute top-1 block h-7 w-7 rounded-full bg-white transition-[left] duration-300 ${a.open ? "left-1" : "left-[31px]"}`} /></span></button>}</header>
        <div className="mb-6 grid grid-cols-3 gap-2.5 md:gap-4"><Stat v={a?.today ?? "…"} t="نزال النهارده" /><Stat v={a?.month ?? "…"} t="نزال الشهر ده" /><Stat v={a?.players ?? "…"} t="طالب لعب الشهر ده" /></div>
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">{GRADES.map((x) => <button key={x} type="button" aria-pressed={x === g} onClick={() => { setG(x); setShow(20); setEdit(null); }} className={`h-12 shrink-0 rounded-full px-5 text-[16.500px] font-extrabold ${x === g ? "tc-on" : "tc-card"}`}>{shortG(x)} <bdi className="mr-1 tabular-nums opacity-70">{(qs || []).filter((q) => q.grade === x).length}</bdi></button>)}</div>
        <div className="mb-5 flex flex-wrap gap-2.5"><button type="button" onClick={() => setEdit(fresh())} className="flex h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#6323E6] px-7 max-md:flex-1 max-md:px-4 text-[17.500px] font-black text-white"><PiPlusBold size={19} /> سؤال جديد</button><button type="button" onClick={() => setEdit("bulk")} className="tc-card flex h-[56px] items-center justify-center gap-2.5 rounded-full px-6 text-[17px] font-black max-md:flex-1 max-md:px-4"><PiListPlusBold size={22} /> <span>أسئلة كتير<span className="max-md:hidden"> مرة واحدة</span></span></button>
          {pack.length > 0 && <button type="button" onClick={async () => (await ask({ t: `تضيف ${pack.length} سؤال جاهز؟`, s: `هيتضافوا لـ${shortG(g)} ويظهروا للطلاب على طول. راجعهم، وتقدر تعدّل أو تمسح أي واحد.`, yes: "ضيفهم" })) && add(pack.map((p) => ({ title: p[0], choices: p.slice(1) })))} className="flex h-[56px] items-center justify-center gap-2.5 rounded-full bg-[#EACD2C] max-md:w-full px-6 text-[17px] font-black text-[#17112B]"><PiMagicWandFill size={21} /> ضيف {pack.length} سؤال جاهز</button>}</div>
        <AnimatePresence initial={false} mode="wait">{edit === "bulk" ? <Bulk key="b" onClose={() => setEdit(null)} onSave={add} /> : edit && <Editor key={edit.id || "n"} first={edit} onClose={() => setEdit(null)} onSave={save} />}</AnimatePresence>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <section className="tc-card rounded-[32px] px-4 py-4 md:px-7 md:py-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1"><h2 className="text-[23px] font-black leading-[1.6]">الأسئلة</h2>{list.length > 0 && <span className={`text-[16px] font-extrabold ${live < 5 ? "tc-red" : "is-m"}`}>{live < 5 ? `شغال ${live}، ولازم 5 على الأقل عشان الصف يلعب` : `${live} شغالين`}</span>}</div>
            {!qs ? <div className="tc-in my-4 h-[220px] animate-pulse rounded-[24px]" /> : !list.length ? <p className="is-m px-1 py-10 text-center text-[17.500px] font-bold leading-[1.8]">لسه مفيش أسئلة للصف ده. ضيف 5 على الأقل عشان الطلاب يقدروا يلعبوا.</p>
              : <ul>{list.slice(0, show).map((q) => { const s = a?.hard[q.id], pc = s ? Math.round((s.ok / s.n) * 100) : null; return <li key={q.id} className={`tc-line flex flex-wrap items-center gap-x-4 gap-y-3 py-4 ${q.is_active ? "" : "opacity-50"}`}><div className="min-w-[220px] flex-1"><b className="block text-[18px] font-black leading-[1.6]">{q.title}</b><span className="mt-1.5 flex flex-wrap gap-1.5">{q.choices.map((c, i) => <bdi key={i} className={`rounded-full px-3.5 text-[15.500px] font-bold leading-[2.1] ${i + 1 === q.correct ? "bg-[#1E9A64] text-white" : "tc-in"}`}>{c}</bdi>)}</span></div>{pc !== null && <span className="text-center"><b className="block text-[20px] font-black leading-[1.3] tabular-nums">{pc}%</b><span className="is-m text-[14px] font-bold">جاوبوا صح</span></span>}<span className="flex gap-2"><button type="button" onClick={() => flip(q)} aria-label={q.is_active ? "وقّف السؤال" : "شغّل السؤال"} title={q.is_active ? "وقّفه" : "شغّله"} className={ib}>{q.is_active ? <PiEyeFill size={20} /> : <PiEyeSlashFill size={20} />}</button><button type="button" onClick={() => { setEdit({ id: q.id, title: q.title, choices: [...q.choices, "", "", "", ""].slice(0, 4), correct: q.correct, note: q.note || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="عدّل" title="عدّل" className={ib}><PiPencilSimpleFill size={19} /></button><button type="button" onClick={() => drop(q)} aria-label="امسح" title="امسح" className={`${ib} tc-red`}><PiTrashFill size={19} /></button></span></li>; })}</ul>}
            {show < list.length && <button type="button" onClick={() => setShow(show + 30)} className="tc-in mt-2 h-[52px] w-full rounded-full text-[17px] font-black">اعرض كمان</button>}
          </section>
          <section className="tc-card rounded-[32px] px-5 py-4 md:px-7 md:py-6"><h2 className="text-[23px] font-black leading-[1.6]">آخر النزالات</h2>
            {!a?.last.length ? <p className="is-m py-10 text-center text-[17.500px] font-bold">لسه محدش لعب</p> : <ul>{a.last.map((x, i) => <li key={i} className="tc-line flex items-center gap-3 py-3.5"><span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{x.a} {x.b && x.kind !== "solo" ? <span className="is-m font-bold">ضد</span> : <span className="is-m font-bold">لعب لوحده</span>} {x.kind !== "solo" && x.b}</b><span className="is-m block text-[14.500px] font-bold leading-[1.6]">{shortG(x.grade)}، {clock(x.at)}</span></span><bdi dir="rtl" className="shrink-0 text-[19px] font-black tabular-nums">{x.kind === "solo" ? x.sa : `${x.sa} : ${x.sb}`}</bdi></li>)}</ul>}</section>
        </div></>}
      <TeacherStyle />
    </div></DashboardLayout>
  );
}
export const TeacherStyle = () => <style>{`
  .tc-card { background: #F4F4F5; } html.dark .tc-card { background: #17171B; } .tc-in { background: #FFFFFF; color: inherit; } html.dark .tc-in { background: #26262C; } .tc-on { background: #6323E6; color: #FFFFFF; } html.dark .tc-on { background: #EACD2C; color: #17112B; }
  .tc-dim { color: #B4B4BD; } html.dark .tc-dim { color: #62626C; } .tc-tr { background: #CFCFD6; } html.dark .tc-tr { background: #3A3A43; } .tc-red { color: #C2261C; } html.dark .tc-red { color: #FF8A80; } .tc-right { box-shadow: inset 0 0 0 2.5px #1E9A64; }
  .tc-line + .tc-line { border-top: 1px solid #E3E3E7; } html.dark .tc-line + .tc-line { border-top-color: #2A2A30; } .tc-in:focus-within, input.tc-in:focus, textarea.tc-in:focus { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark :is(.tc-in:focus-within, input.tc-in:focus, textarea.tc-in:focus) { box-shadow: inset 0 0 0 2.5px #EACD2C; } button.tc-in:focus-within { box-shadow: none; }
  .tc button { cursor: pointer; } .tc button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
`}</style>;
