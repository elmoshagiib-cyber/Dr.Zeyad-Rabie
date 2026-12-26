/** سؤال في دقيقة عند المستر: يحط سؤال لأي يوم جاي، لصف معين أو للكل، ويشوف كام طالب جاوب. واليوم الفاضي بتعرض فيه المنصة سؤال جاهز */
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiCheckBold, PiPencilSimpleFill, PiPlusBold, PiTrashFill, PiUsersThreeFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { Chem } from "@/features/daily/Chem";
import { missing, today } from "@/features/daily/store";
import { ask, Bar, Bones, Btn, Card, EASE, Empty, Fail, Field, GRADES, Page, pc, Pick, Sheet, shortG, students, Tag } from "@/features/instructor/ui/kit";

type Row = { id: string; day: string; grade: string | null; title: string; choices: string[]; correct: number; note: string | null };
type Stat = { n: number; ok: number; picks: number[] };
type Draft = { id?: string; day: string; grade: string; title: string; choices: string[]; correct: number; note: string };
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const nice = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "UTC", ...o });
const name = (d: string, t: string) => (d === t ? "النهارده" : d === plus(t, 1) ? "بكرة" : nice(d, { weekday: "long", day: "numeric", month: "long" }));
const forWho = (g: string | null) => (g ? shortG(g) : "كل الصفوف");

function Editor({ first, onClose, onDone }: { first: Draft; onClose: () => void; onDone: () => void }) {
  const [d, setD] = useState(first), [busy, setBusy] = useState(false), t = today();
  const full = d.choices.filter((c) => c.trim()), twice = new Set(full.map((c) => c.trim())).size < full.length, ok = d.title.trim().length >= 3 && full.length >= 2 && !twice && !!d.choices[d.correct]?.trim() && d.day >= t;
  const save = async () => {
    if (!ok || busy) return; setBusy(true);
    const right = d.choices[d.correct].trim(), choices = full.map((c) => c.trim()), v = { day: d.day, grade: d.grade || null, title: d.title.trim(), choices, correct: choices.indexOf(right) + 1, note: d.note.trim() || null };
    const { data, error } = d.id ? await supabase.from("daily_questions").update(v).eq("id", d.id).select("id") : await supabase.from("daily_questions").insert(v).select("id"); setBusy(false);
    if (error?.code === "23505") return void toast.error("فيه سؤال محطوط لنفس اليوم ونفس الصف. عدّله أو اختار يوم تاني");
    if (error || !data?.length) return void toast.error("السؤال ماتحفظش. جرّب تاني");
    toast.success(d.day === t ? "السؤال ظهر للطلاب" : "السؤال اتحفظ لميعاده"); onDone(); onClose();
  };
  return (
    <Sheet wide form={save} title={d.id ? "تعديل السؤال" : "سؤال جديد"} onClose={onClose} foot={<Btn tone="pri" type="submit" disabled={!ok || busy} I={PiCheckBold} className="flex-1 md:flex-none">{busy ? "ثانية واحدة" : d.day === t ? "انزّله دلوقتي" : "احفظه"}</Btn>}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="اليوم"><input type="date" value={d.day} min={t} onChange={(e) => e.target.value && setD({ ...d, day: e.target.value })} className="ip-field h-[54px] w-full rounded-[18px] px-4 text-[17px] font-bold outline-none" /></Field>
        <Field label="لمين"><Pick value={d.grade} onChange={(g) => setD({ ...d, grade: g })} label="الصف" className="w-full" items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} /></Field>
      </div>
      <div className="mt-4"><Field label="السؤال" hint="اكتب المعادلات عادي زي H2SO4 و Fe2+ وهتظهر للطالب مظبوطة"><textarea data-first value={d.title} rows={2} maxLength={300} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="مثلًا: مين أعلى عنصر في السالبية الكهربية؟" className="ip-field w-full resize-none rounded-[18px] px-4 py-3 text-[18px] font-extrabold leading-[1.7] outline-none" /></Field></div>
      <p className="mb-1.5 mt-4 text-[15.500px] font-extrabold leading-[1.6]">الاختيارات، ودوس على الدايرة اللي جنب الصح</p>
      <div className="grid gap-2.5 md:grid-cols-2">{d.choices.map((c, i) => { const on = d.correct === i; return <span key={i} className={`ip-field flex h-[56px] min-w-0 items-center gap-2 rounded-[18px] pl-3 pr-2 ${on ? "dl-ok" : ""}`}><button type="button" role="radio" aria-checked={on} aria-label={`الاختيار ${i + 1} هو الصح`} onClick={() => setD({ ...d, correct: i })} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${on ? "bg-[#1E9A64] text-white" : "dl-ring"}`}>{on && <PiCheckBold size={18} />}</button><input value={c} maxLength={120} onChange={(e) => setD({ ...d, choices: d.choices.map((x, k) => (k === i ? e.target.value : x)) })} placeholder={i > 1 ? `الاختيار ${i + 1} (مش لازم)` : `الاختيار ${i + 1}`} aria-label={`الاختيار ${i + 1}`} className="is-raw h-full w-full min-w-0 bg-transparent text-[17px] font-bold outline-none" /></span>; })}</div>
      {twice && <p className="ip-hot mt-2 text-[15px] font-extrabold">فيه اختيارين زي بعض</p>}
      <div className="mt-4"><Field label="ليه دي الإجابة؟" hint="بيظهر للطالب بعد ما يجاوب، ومش لازم"><textarea value={d.note} rows={2} maxLength={400} onChange={(e) => setD({ ...d, note: e.target.value })} className="ip-field w-full resize-none rounded-[18px] px-4 py-3 text-[17px] font-bold leading-[1.7] outline-none" /></Field></div>
    </Sheet>
  );
}

export default function InstructorDaily() {
  const [rows, setRows] = useState<Row[] | null>(null), [st, setSt] = useState<Record<string, Stat>>({}), [err, setErr] = useState<"" | "off" | "net">(""), [edit, setEdit] = useState<Draft | null>(null), [show, setShow] = useState(10), t = today();
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([supabase.from("daily_questions").select("id, day, grade, title, choices, correct, note").order("day", { ascending: false }).limit(400), supabase.rpc("daily_stats")]);
    if (a.error) return setErr(missing(a.error) ? "off" : "net"); setErr(""); setRows(a.data as Row[]); if (!b.error) setSt((b.data || {}) as Record<string, Stat>);
  }, []);
  useEffect(() => { load(); }, [load]);
  const next = useMemo(() => (rows || []).filter((r) => r.day >= t).sort((a, b) => a.day.localeCompare(b.day)), [rows, t]), past = (rows || []).filter((r) => r.day < t);
  const fresh = (day = t): Draft => ({ day, grade: "", title: "", choices: ["", "", "", ""], correct: 0, note: "" });
  const open = (r: Row): void => setEdit({ id: r.id, day: r.day, grade: r.grade || "", title: r.title, choices: [...r.choices, "", "", ""].slice(0, 4), correct: r.correct - 1, note: r.note || "" });
  const drop = async (r: Row) => { if (!(await ask({ t: "تمسح السؤال ده؟", s: r.title, yes: "امسحه", bad: true }))) return; const { error } = await supabase.from("daily_questions").delete().eq("id", r.id); if (error) return void toast.error("ماتمسحش. جرّب تاني"); setRows((x) => x!.filter((y) => y.id !== r.id)); toast.success("اتمسح"); };
  const Line = ({ r }: { r: Row }) => {
    const s = st[r.id], done = !!s?.n;
    return (
      <li className="dl-row flex flex-wrap items-start gap-x-5 gap-y-3 py-5">
        <div className="min-w-[230px] flex-1"><div className="mb-1.5 flex flex-wrap items-center gap-2"><Tag tone={r.day === t ? "good" : r.day > t ? "pri" : "mute"}>{name(r.day, t)}</Tag><span className="is-m text-[15px] font-bold">{forWho(r.grade)}</span></div>
          <b className="block text-[19px] font-black leading-[1.6]"><Chem t={r.title} /></b>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">{r.choices.map((c, i) => <li key={i} className={`ip-in flex min-h-[42px] items-center gap-2 rounded-[14px] px-3.5 py-1.5 text-[16px] font-bold leading-[1.5] ${i + 1 === r.correct ? "dl-ok" : ""}`}><span className="min-w-0 flex-1"><Chem t={c} /></span>{i + 1 === r.correct && <PiCheckBold size={16} className="shrink-0 text-[#1E9A64]" />}{done && <bdi className="is-m shrink-0 text-[14.500px] font-extrabold tabular-nums">{s.picks[i] || 0}</bdi>}</li>)}</ul></div>
        <div className="flex w-full items-center gap-4 md:w-[230px] md:flex-col md:items-stretch"><div className="min-w-0 flex-1">{done ? <><p className="mb-1.5 flex items-baseline justify-between gap-2 text-[15.500px] font-extrabold"><span>{students(s.n)}</span><span>{pc(Math.round((s.ok / s.n) * 100))} صح</span></p><Bar v={(s.ok / s.n) * 100} tone={s.ok / s.n >= 0.5 ? "good" : "bad"} /></> : <p className="is-m flex items-center gap-2 text-[15.500px] font-bold"><PiUsersThreeFill size={20} />{r.day > t ? "لسه ماظهرش" : "لسه محدش جاوب"}</p>}</div>
          <div className="flex gap-2">{r.day >= t && !done && <Btn small I={PiPencilSimpleFill} onClick={() => open(r)}>عدّل</Btn>}<Btn small I={PiTrashFill} label="امسح السؤال" onClick={() => drop(r)} /></div></div>
      </li>
    );
  };
  return (
    <Page title="سؤال في دقيقة" sub="سؤال كل يوم في رئيسية الطالب، وقدامه 60 ثانية يجاوب" side={!err && <Btn tone="pri" I={PiPlusBold} onClick={() => setEdit(fresh(Array.from({ length: 30 }, (_, i) => plus(t, i)).find((d) => !next.some((r) => r.day === d && !r.grade)) || t))}>سؤال جديد</Btn>}>
      {err === "off" ? <Card><Empty t="الجزء ده لسه مش متفعّل في قاعدة البيانات" s="لحد ما يتفعّل، الطلاب بيشوفوا سؤال جاهز كل يوم"><Btn onClick={load}>جرّب تاني</Btn></Empty></Card> : err ? <Card><Fail again={load} /></Card> : !rows ? <Card><Bones n={4} /></Card> : <>
        {/* الأسبوع الجاي: يوم متحط فيه سؤال، ويوم هيمشي بالجاهز */}
        <div className="no-scrollbar -mx-4 mb-5 flex gap-2.5 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-7 md:gap-3 md:px-0">{Array.from({ length: 7 }, (_, i) => plus(t, i)).map((d, i) => { const list = next.filter((r) => r.day === d), has = list.length > 0; return <motion.button key={d} type="button" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04, ease: EASE }} onClick={() => (list.length === 1 && !st[list[0].id]?.n ? open(list[0]) : setEdit(fresh(d)))} className={`flex min-h-[128px] w-[128px] shrink-0 flex-col items-start rounded-[26px] p-4 text-right md:w-auto ${has ? (d === t ? "bg-[#EACD2C] text-[#17112B]" : "bg-[#6323E6] text-white") : "ip-card"}`}><span className="text-[15px] font-extrabold leading-[1.5]">{i < 2 ? name(d, t) : nice(d, { weekday: "long" })}</span><b className="text-[31px] font-black leading-[1.25] tabular-nums">{nice(d, { day: "numeric" })}</b><span className="mt-auto flex items-center gap-1.5 text-[14.500px] font-extrabold leading-[1.5]">{has ? <><PiCheckBold size={15} /> {list.length === 1 ? forWho(list[0].grade) : `${list.length} أسئلة`}</> : <><PiPlusBold size={14} /> حط سؤال</>}</span></motion.button>; })}</div>
        <Card title="الجاي">{next.length ? <ul>{next.map((r) => <Line key={r.id} r={r} />)}</ul> : <Empty t="مفيش أسئلة منك لسه" s="المنصة بتعرض سؤال جاهز كل يوم. حط سؤالك وهيظهر مكانه"><Btn tone="pri" I={PiPlusBold} onClick={() => setEdit(fresh())}>حط سؤال النهارده</Btn></Empty>}</Card>
        {past.length > 0 && <Card title="اللي فات" className="mt-5"><ul>{past.slice(0, show).map((r) => <Line key={r.id} r={r} />)}</ul>{past.length > show && <Btn onClick={() => setShow(show + 20)} className="w-full">اعرض كمان</Btn>}</Card>}
      </>}
      <AnimatePresence>{edit && <Editor key="e" first={edit} onClose={() => setEdit(null)} onDone={load} />}</AnimatePresence>
      <style>{`.dl-ok { box-shadow: inset 0 0 0 2.5px #1E9A64 !important; } .dl-ring { box-shadow: inset 0 0 0 2.5px #B4B4BD; } .dl-row + .dl-row { border-top: 1.5px solid #E3E3E7; } html.dark .dl-row + .dl-row { border-top-color: #2A2A30; } .dl-row:first-child { padding-top: 6px; }`}</style>
    </Page>
  );
}
