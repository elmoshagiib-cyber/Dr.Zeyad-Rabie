/**
 * الحضور (طلاب السنتر): المستر بيعمل حصة بكود بيتغير، يعرضه على شاشة السنتر، ويتابع مين حضر ومين غاب.
 * ومن الكشف يعدّل بإيده، ويكلم ولي أمر الغايب، وينزّل الكشف إكسل.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "react-qr-code";
import toast from "react-hot-toast";
import { PiArrowsInSimpleBold, PiArrowsOutSimpleBold, PiCalendarXBold, PiCheckBold, PiClockBold, PiCopyBold, PiCopySimpleBold, PiDownloadSimpleBold, PiListChecksBold, PiPencilSimpleBold, PiPlusBold, PiQrCodeBold, PiTrashBold, PiWhatsappLogoFill, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, pages, useStudents } from "@/features/instructor/layout/students";
import { ask, Bar, Bones, Btn, Card, Chips, Empty, Fail, few, Field, GRADES, Menu, num, Page, pc, Pick, saveCsv, Search, Sheet, shortG, Stats, students as stu, Tag, wa, Who } from "@/features/instructor/ui/kit";

type Session = { id: string; title: string; grade: string; opens_at: string; closes_at: string; late_after_minutes: number; rotate_seconds: number; is_cancelled: boolean; created_at: string };
type St = "present" | "late" | "absent";
type Row = { student_id: number; full_name: string; phone: string | null; parent_phone: string | null; status: St; method: string | null; scanned_at: string | null };
type Draft = Partial<Session>;
const pad = (n: number) => String(n).padStart(2, "0"), toDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const day = (s: string) => new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }), time = (s: string) => new Date(s).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
const phase = (s: Session, now = Date.now()) => (s.is_cancelled ? "off" : now < +new Date(s.opens_at) ? "soon" : now <= +new Date(s.closes_at) ? "open" : "over");
const NAME = { present: "حضر", late: "متأخر", absent: "غايب" } as const, TONE = { present: "good", late: "warn", absent: "bad" } as const;

export function InstructorAttendance() {
  const all = useStudents();
  const [rows, setRows] = useState<Session[] | null>(null), [recs, setRecs] = useState<Record<string, number>>({}), [bad, setBad] = useState(false), [grade, setGrade] = useState(""), [form, setForm] = useState<Draft | null>(null), [qr, setQr] = useState<Session | null>(null), [rep, setRep] = useState<Session | null>(null), [, tick] = useState(0);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("attendance_sessions").select("id, title, grade, opens_at, closes_at, late_after_minutes, rotate_seconds, is_cancelled, created_at").order("opens_at", { ascending: false }).limit(200);
    if (error) return setBad(true);
    const l = (data || []) as Session[]; setRows(l); setBad(false);
    if (l.length) { const m: Record<string, number> = {}; (await pages<{ session_id: string }>((a, b) => supabase.from("attendance_records").select("id, session_id").in("session_id", l.map((s) => s.id)).order("id").range(a, b)).catch(() => [])).forEach((r) => { m[r.session_id] = (m[r.session_id] || 0) + 1; }); setRecs(m); }
  }, []);
  useEffect(() => { load(); const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, [load]);
  const center = useMemo(() => { const m: Record<string, number> = {}; (all || []).forEach((s) => { if (s.type === "center") m[s.grade] = (m[s.grade] || 0) + 1; }); return m; }, [all]);
  const show = (rows || []).filter((s) => !grade || s.grade === grade), open = show.filter((s) => phase(s) === "open"), rest = show.filter((s) => phase(s) !== "open"), over = show.filter((s) => phase(s) === "over"), avg = over.length ? Math.round(over.reduce((n, s) => n + (center[s.grade] ? Math.min(1, (recs[s.id] || 0) / center[s.grade]) : 0), 0) / over.length * 100) : null;
  const next = (s: Session): Draft => { const a = new Date(s.opens_at), b = new Date(s.closes_at); a.setDate(a.getDate() + 7); b.setDate(b.getDate() + 7); return { ...s, id: undefined, opens_at: a.toISOString(), closes_at: b.toISOString() }; };
  const del = async (s: Session) => { if (!(await ask({ t: `تمسح «${s.title}»؟`, s: "هيتمسح معاها كشف الحضور بتاعها.", yes: "امسح", bad: true }))) return; const { error } = await supabase.from("attendance_sessions").delete().eq("id", s.id); if (error) return void toast.error("المسح مانفعش"); toast.success("الحصة اتمسحت"); load(); };
  const off = async (s: Session) => { const { error } = await supabase.from("attendance_sessions").update({ is_cancelled: !s.is_cancelled }).eq("id", s.id); if (error) return void toast.error("ماتحفظش"); toast.success(s.is_cancelled ? "الحصة رجعت" : "الحصة اتلغت"); load(); };
  if (bad) return <Page title="الحضور"><Card><Fail again={load} /></Card></Page>;
  return (
    <Page title="الحضور" side={<Btn tone="pri" I={PiPlusBold} onClick={() => setForm({})}>حصة جديدة</Btn>}>
      {(rows?.length || 0) > 0 && <><Stats items={[{ k: "طلاب السنتر", v: num(grade ? center[grade] || 0 : Object.values(center).reduce((a, b) => a + b, 0)) }, { k: "حصص عدّت", v: num(over.length) }, { k: "متوسط الحضور", v: avg === null ? "لسه" : `${avg}%` }]} />{new Set(rows!.map((s) => s.grade)).size > 1 && <Chips value={grade} onChange={setGrade} items={[["", "كل الصفوف"], ...GRADES.filter((g) => rows!.some((s) => s.grade === g)).map((g) => [g, shortG(g)] as [string, string])]} />}</>}
      {open.map((s) => <section key={s.id} className="ip-pur flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[28px] p-5 text-white md:p-7"><div className="min-w-[200px] flex-1"><p className="flex items-center gap-2.5 text-[16px] font-extrabold"><span className="relative flex h-3 w-3"><i className="absolute h-full w-full rounded-full bg-[#EACD2C] motion-safe:animate-ping" /><i className="relative h-3 w-3 rounded-full bg-[#EACD2C]" /></span>شغالة دلوقتي، بتقفل {time(s.closes_at)}</p><h2 className="mt-1 text-[clamp(23px,2.400vw,32px)] font-black leading-[1.5]">{s.title}</h2><p className="text-[16px] font-bold">{shortG(s.grade)}، سجّل {recs[s.id] || 0} من {center[s.grade] || 0}</p></div><div className="flex flex-wrap gap-2.5"><Btn tone="yel" I={PiQrCodeBold} onClick={() => setQr(s)}>اعرض الكود</Btn><Btn I={PiListChecksBold} onClick={() => setRep(s)} className="!bg-white/20 !text-white">الكشف</Btn></div></section>)}
      {!rows ? <Card><Bones /></Card> : !rows.length ? <Card><Empty t="لسه مفيش حصص" s="اعمل حصة واعرض الكود على شاشة السنتر، وكل طالب يصوّره من موبايله ويتسجل حضوره"><Btn tone="pri" I={PiPlusBold} onClick={() => setForm({})}>اعمل أول حصة</Btn></Empty></Card>
        : rest.length > 0 && <Card title={open.length ? "باقي الحصص" : "الحصص"}><ul className="space-y-1.5">{rest.map((s) => { const p = phase(s), n = recs[s.id] || 0, of = center[s.grade] || 0, v = of ? Math.round((n / of) * 100) : 0, d = new Date(s.opens_at); return (
          <li key={s.id} className={`ip-in flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] p-3 pl-2 ${p === "off" ? "opacity-60" : ""}`}><span className="flex h-[58px] w-[58px] shrink-0 flex-col items-center justify-center rounded-[17px] bg-[#EACD2C] text-[#17112B]"><b className="text-[22px] font-black leading-none tabular-nums">{d.getDate()}</b><span className="mt-1 text-[13px] font-extrabold leading-none">{d.toLocaleDateString("ar-EG-u-nu-latn", { month: "short" })}</span></span>
            <button type="button" onClick={() => setRep(s)} className="min-w-[150px] flex-1 text-right"><b className="block truncate text-[17px] font-black leading-[1.55]">{s.title}</b><span className="is-m block text-[14.500px] font-bold leading-[1.6]">{shortG(s.grade)}، {d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long" })} {time(s.opens_at)}</span></button>
            {p === "over" ? <span className="flex items-center gap-3 max-md:order-last max-md:w-full max-md:px-1 md:w-[250px]"><span className="min-w-0 flex-1"><Bar v={v} tone={v >= 75 ? "good" : undefined} /></span><span className="shrink-0 text-[15px] font-black">حضر {n} من {of}</span></span> : <span className="max-md:order-last max-md:w-full max-md:px-1"><Tag tone={p === "off" ? "bad" : "warn"}>{p === "off" ? "ملغية" : "لسه ماجتش"}</Tag></span>}
            <Menu items={[{ t: "كشف الحضور", I: PiListChecksBold, go: () => setRep(s) }, ...(p === "soon" ? [{ t: "اعرض الكود", I: PiQrCodeBold, go: () => setQr(s) }] : []), { t: "عدّلها", I: PiPencilSimpleBold, go: () => setForm(s) }, { t: "نفسها الأسبوع الجاي", I: PiCopySimpleBold, go: () => setForm(next(s)) }, { t: s.is_cancelled ? "رجّعها" : "الغيها", I: s.is_cancelled ? PiCheckBold : PiCalendarXBold, go: () => off(s) }, { t: "امسحها", I: PiTrashBold, bad: true, go: () => del(s) }]} /></li>); })}</ul></Card>}
      <AnimatePresence>{form && <Form key="f" d={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}{qr && <Screen key="q" s={qr} of={center[qr.grade] || 0} onClose={() => { setQr(null); load(); }} />}{rep && <Report key="r" s={rep} onClose={() => { setRep(null); load(); }} />}</AnimatePresence>
    </Page>
  );
}

function Form({ d, onClose, onSaved }: { d: Draft; onClose: () => void; onSaved: () => void }) {
  const o = d.opens_at ? new Date(d.opens_at) : new Date(), c = d.closes_at ? new Date(d.closes_at) : new Date(+o + 2 * 36e5);
  const [title, setTitle] = useState(d.title || ""), [grade, setGrade] = useState(d.grade || GRADES[0]), [date, setDate] = useState(toDate(o)), [from, setFrom] = useState(toTime(o)), [to, setTo] = useState(toTime(c)), [late, setLate] = useState(String(d.late_after_minutes ?? 15)), [rot, setRot] = useState(String(d.rotate_seconds ?? 15)), [busy, setBusy] = useState(false);
  const save = async () => {
    const a = new Date(`${date}T${from}`); let b = new Date(`${date}T${to}`); if (b <= a) b = new Date(+b + 864e5); // حصة بتعدّي نص الليل
    if (Number.isNaN(+a) || Number.isNaN(+b)) return void toast.error("الميعاد مش مظبوط"); setBusy(true);
    const row = { title: title.trim(), grade, opens_at: a.toISOString(), closes_at: b.toISOString(), late_after_minutes: Number(late), rotate_seconds: Number(rot) }, { error } = d.id ? await supabase.from("attendance_sessions").update(row).eq("id", d.id) : await supabase.from("attendance_sessions").insert(row);
    setBusy(false); if (error) return void toast.error("ماتحفظتش، جرّب تاني"); toast.success(d.id ? "الحصة اتعدّلت" : "الحصة جاهزة"); onSaved();
  };
  return <Sheet title={d.id ? "تعديل الحصة" : "حصة جديدة"} onClose={onClose} form={() => title.trim() && !busy && save()} foot={<Btn tone="pri" type="submit" disabled={!title.trim() || busy} className="flex-1">{busy ? "ثانية واحدة" : d.id ? "احفظ" : "اعمل الحصة"}</Btn>}><div className="space-y-5">
    <Field label="اسم الحصة"><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="مثلًا: الباب الأول، مجموعة السبت" className="ip-inp" /></Field>
    <Field label="الصف"><Pick label="الصف" value={grade} onChange={setGrade} items={GRADES.map((g) => [g, shortG(g)])} className="ia-pk w-full !rounded-[17px]" /></Field>
    <Field label="اليوم"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="ip-inp" /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="الحضور يفتح"><input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className="ip-inp" /></Field><Field label="ويقفل"><input type="time" value={to} onChange={(e) => setTo(e.target.value)} className="ip-inp" /></Field></div>
    <div><span className="mb-1.5 block text-[15.500px] font-extrabold">يتحسب متأخر بعد</span><Chips value={late} onChange={setLate} className="flex-wrap" items={[["0", "مفيش تأخير"], ...[5, 10, 15, 20, 30].map((n) => [String(n), few(n, "", "", "دقايق", "دقيقة")] as [string, string])]} /></div>
    <div><span className="mb-1.5 block text-[15.500px] font-extrabold">الكود بيتغير كل</span><Chips value={rot} onChange={setRot} className="flex-wrap" items={[["10", "10 ثواني"], ["15", "15 ثانية"], ["30", "30 ثانية"], ["0", "ثابت"]]} /><p className="is-m mt-1.5 text-[14.500px] font-bold leading-[1.7]">{rot === "0" ? "ينفع تطبعه، بس ممكن يتبعت لحد مش في السنتر" : "عشان محدش يصوّره ويبعته لحد مش في السنتر"}</p></div>
  </div><style>{`.ia-pk.ip-pick--on { background: var(--card) !important; color: var(--t) !important; } html.dark .ia-pk.ip-pick--on { background: #26262C !important; }`}</style></Sheet>;
}

/** شاشة الكود للبروجكتور */
function Screen({ s, of, onClose }: { s: Session; of: number; onClose: () => void }) {
  const [token, setToken] = useState(""), [left, setLeft] = useState<number | null>(null), [n, setN] = useState(0), [full, setFull] = useState(false), [now, setNow] = useState(Date.now()), box = useRef<HTMLDivElement>(null), p = phase(s, now), rot = s.rotate_seconds;
  const get = useCallback(async () => { const { data, error } = await supabase.rpc("attendance_code", { p_session: s.id }); if (error || !data) return; setToken(data.token); setLeft(data.expires_in ?? null); }, [s.id]);
  useEffect(() => { if (p === "open") get(); }, [p, get]);
  useEffect(() => { const t = setInterval(() => { setNow(Date.now()); setLeft((l) => (l === null ? null : l - 1)); }, 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (p === "open" && left !== null && left <= 0) get(); }, [left, p, get]);
  useEffect(() => { const f = async () => { const { count } = await supabase.from("attendance_records").select("id", { count: "exact", head: true }).eq("session_id", s.id); setN(count || 0); }; f(); const t = setInterval(f, 4000); return () => clearInterval(t); }, [s.id]);
  useEffect(() => { const h = () => setFull(!!document.fullscreenElement), k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.fullscreenElement) onClose(); }; document.addEventListener("fullscreenchange", h); window.addEventListener("keydown", k); return () => { document.removeEventListener("fullscreenchange", h); window.removeEventListener("keydown", k); }; }, [onClose]);
  const flip = () => { (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())?.catch?.(() => {}); }, r = rot && left !== null ? Math.max(0, Math.min(1, left / rot)) : 1;
  return (
    <motion.div ref={box} dir="rtl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[110] flex flex-col overflow-y-auto bg-[#6323E6] text-white">
      <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-9 md:py-6"><div className="min-w-0"><h2 className="truncate text-[clamp(21px,2.600vw,36px)] font-black leading-[1.4]">{s.title}</h2><p className="text-[clamp(15px,1.400vw,20px)] font-bold">{shortG(s.grade)}، من {time(s.opens_at)} لـ {time(s.closes_at)}</p></div><div className="flex shrink-0 gap-2"><button type="button" onClick={flip} aria-label="ملء الشاشة" className="hidden h-12 w-12 items-center justify-center rounded-full bg-white/20 md:flex">{full ? <PiArrowsInSimpleBold size={21} /> : <PiArrowsOutSimpleBold size={21} />}</button><button type="button" onClick={onClose} aria-label="اقفل" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20"><PiXBold size={20} /></button></div></div>
      {p === "open" ? <div className="flex flex-1 flex-col items-center justify-center gap-7 px-5 pb-8 lg:flex-row lg:gap-20"><div className="rounded-[36px] bg-[#FFFFFF] p-5 md:p-7">{token ? <QRCode value={token} size={512} level="M" className="h-[min(74vw,60vh)] w-[min(74vw,60vh)]" fgColor="#17112B" /> : <div className="h-[min(74vw,60vh)] w-[min(74vw,60vh)] animate-pulse rounded-[20px] bg-[#EDEDEF]" />}</div>
        <div className="flex items-center gap-9 lg:flex-col lg:items-start lg:gap-8"><div><b className="block text-[clamp(60px,9vw,130px)] font-black leading-none tabular-nums text-[#EACD2C]">{n}</b><p className="mt-2 text-[clamp(16px,1.600vw,24px)] font-black">سجّلوا من {of}</p></div>{rot > 0 && <div className="flex items-center gap-4"><span className="relative flex h-[66px] w-[66px] items-center justify-center"><svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="6" /><circle cx="28" cy="28" r="24" fill="none" stroke="#EACD2C" strokeWidth="6" strokeLinecap="round" strokeDasharray={150.8} strokeDashoffset={150.8 * (1 - r)} style={{ transition: "stroke-dashoffset 1s linear" }} /></svg><b className="text-[21px] font-black tabular-nums">{Math.max(0, left ?? 0)}</b></span><span className="text-[16px] font-extrabold leading-[1.6]">الكود<br />بيتغير</span></div>}<p className="max-w-[270px] text-[17px] font-bold leading-[1.8] max-lg:hidden">افتح المنصة من موبايلك، دوس على «الحضور»، ووجّه الكاميرا على الكود</p></div></div>
        : <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center"><PiClockBold size={72} className="text-[#EACD2C]" /><b className="mt-5 text-[30px] font-black">{p === "soon" ? "الحضور لسه مافتحش" : p === "off" ? "الحصة ملغية" : "الحضور قفل"}</b><p className="mt-1 text-[19px] font-bold leading-[1.8]">{p === "soon" ? `هيفتح ${day(s.opens_at)} الساعة ${time(s.opens_at)}، والكود هيظهر لوحده` : `سجّل ${stu(n)}`}</p></div>}
    </motion.div>
  );
}

function Report({ s, onClose }: { s: Session; onClose: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false), [tab, setTab] = useState<"all" | St>("all"), [q, setQ] = useState(""), [busy, setBusy] = useState(0);
  const load = useCallback(async () => { const { data, error } = await supabase.rpc("attendance_session_report", { p_session: s.id }); if (error) return setBad(true); setRows((data as Row[]) || []); setBad(false); }, [s.id]);
  useEffect(() => { load(); }, [load]);
  const n = (k: St) => (rows || []).filter((r) => r.status === k).length, show = (rows || []).filter((r) => (tab === "all" || r.status === tab) && match({ full_name: r.full_name || "", phone: r.phone || "" }, q)), gone = (rows || []).filter((r) => r.status === "absent");
  const set = async (r: Row, st: St) => {
    if (r.status === st) return; setBusy(r.student_id); const at = r.scanned_at || new Date().toISOString();
    const { error } = st === "absent" ? await supabase.from("attendance_records").delete().eq("session_id", s.id).eq("student_id", r.student_id) : await supabase.from("attendance_records").upsert({ session_id: s.id, student_id: r.student_id, status: st, method: "manual", scanned_at: at }, { onConflict: "session_id,student_id" });
    setBusy(0); if (error) return void toast.error("ماتحفظش، جرّب تاني"); setRows((l) => (l || []).map((x) => (x.student_id === r.student_id ? { ...x, status: st, method: st === "absent" ? null : "manual", scanned_at: st === "absent" ? null : at } : x)));
  };
  const csv = () => saveCsv(`حضور ${s.title.replace(/[\\/:*?"<>|]/g, " ")}`, ["الطالب", "الموبايل", "موبايل ولي الأمر", "الحالة", "سجّل الساعة"], (rows || []).map((r) => [r.full_name, r.phone || "", r.parent_phone || "", NAME[r.status], r.scanned_at ? time(r.scanned_at) : ""]));
  return <Sheet wide title={s.title} onClose={onClose} foot={rows?.length ? <><Btn I={PiDownloadSimpleBold} onClick={csv}>إكسل</Btn>{gone.length > 0 && <Btn I={PiCopyBold} onClick={() => navigator.clipboard.writeText(gone.map((r) => r.parent_phone || r.phone).filter(Boolean).join("\n")).then(() => toast.success("أرقام أولياء أمور الغايبين اتنسخت"))}>أرقام أهالي الغايبين</Btn>}</> : undefined}>
    <p className="is-m -mt-2 mb-4 text-[16px] font-bold">{shortG(s.grade)}، {day(s.opens_at)}، {time(s.opens_at)}{rows?.length ? `، حضر ${pc(Math.round(((n("present") + n("late")) / rows.length) * 100))}` : ""}</p>
    {bad ? <Fail again={load} /> : !rows ? <Bones /> : !rows.length ? <Empty t="مفيش طلاب سنتر في الصف ده" /> : <><Chips value={tab} onChange={setTab} items={[["all", "الكل", rows.length], ["present", "حضروا", n("present")], ["late", "متأخرين", n("late")], ["absent", "غايبين", gone.length]]} /><Search value={q} onChange={setQ} ph="الاسم أو الموبايل" className="mt-3" />
      <ul className="mt-3 space-y-1.5">{show.map((r) => <li key={r.student_id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] p-2.5" style={{ background: "var(--card)" }}><span className="min-w-[150px] flex-1"><Who name={r.full_name} sub={r.scanned_at ? `سجّل ${time(r.scanned_at)}${r.method === "manual" ? "، بإيدك" : ""}` : <bdi dir="ltr">{r.phone}</bdi>} /></span>{r.status === "absent" && (r.parent_phone || r.phone) && <Btn small I={PiWhatsappLogoFill} label="كلّم ولي الأمر" href={wa(r.parent_phone || r.phone!, `السلام عليكم، ${r.full_name} ماحضرش «${s.title}» يوم ${day(s.opens_at)}. نتمنى يكون بخير.`)} />}<span role="radiogroup" aria-label="الحالة" className="flex gap-1">{(["present", "late", "absent"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={r.status === k} disabled={busy === r.student_id} onClick={() => set(r, k)} className={`h-10 rounded-full px-3 text-[14.500px] font-black ${r.status === k ? `ip-tag--${TONE[k]}` : "is-m"}`}>{NAME[k]}</button>)}</span></li>)}</ul>{!show.length && <Empty t="محدش هنا" />}</>}
  </Sheet>;
}
export default InstructorAttendance;
