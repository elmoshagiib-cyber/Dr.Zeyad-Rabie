/** ملف الطالب: كل حاجة عنه في صفحة واحدة، وكل اللي المستر محتاج يعمله معاه */
import { pushNote } from "@/features/live/store";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowsClockwiseBold, PiBellRingingBold, PiCaretDownBold, PiCheckBold, PiCheckCircleFill, PiCopyBold, PiDeviceMobileFill, PiFlagFill, PiKeyBold, PiLaptopFill, PiLockOpenBold, PiPauseBold, PiPencilSimpleBold, PiPlayBold, PiPlusBold, PiProhibitBold, PiTrashBold, PiUserBold, PiUsersBold, PiWalletFill, PiWhatsappLogoFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import type { Stu } from "@/features/instructor/layout/students";
import { seen } from "@/features/instructor/layout/students";
import { ago, ask, Av, Bar, Bones, Btn, Card, Chips, dmy, Empty, few, Field, hm, Menu, num, Page, Panel, Sheet, shortG, Stats, Table, Tag, wa } from "@/features/instructor/ui/kit";
import { daysLeft, leftText, live, paid, reloadCore, useCore, type Sub } from "@/features/instructor/ui/data";
import { stopSub, SubSheet } from "@/features/instructor/ui/SubSheet";
import { isOff, removeStudents, setOff } from "@/features/instructor/pages/InstructorStudents";
import { wayName } from "@/features/instructor/pages/InstructorSubscriptions";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type D = { s: Stu & { school_name?: string | null }; lessons: { id: string; title: string; course: string }[]; prog: Any[]; exams: Any[]; hw: Any[]; att: Any[]; pays: Any[]; asks: Any[]; ins: Any[]; w: { number: string; balance: number; center_ok: boolean } | null; moves: Any[] };
type Tab = "courses" | "marks" | "money" | "asks" | "logins";
const PAY = { verified: ["مدفوع", "good"], pending: ["مستني تأكيد", "warn"], rejected: ["مرفوض", "bad"], cancelled: ["ملغي", "mute"] } as const;

async function load(id: number): Promise<D | null> {
  const { data: s } = await supabase.from("students").select("*").eq("id", id).single();
  if (!s) return null;
  const list = async (q: PromiseLike<{ data: unknown }>) => { try { return ((await q).data || []) as Any[]; } catch { return []; } };
  const [prog, exams, hw, att, pays, asks, ins, w, moves, items] = await Promise.all([
    list(supabase.from("lesson_progress").select("*").eq("student_id", id)), list(supabase.from("exam_results").select("*, exams(title)").eq("student_id", id).order("submitted_at", { ascending: false })), list(supabase.from("homework_submissions").select("*, homeworks(title, total_score)").eq("student_id", id).order("submitted_at", { ascending: false })),
    list(supabase.from("attendance_records").select("*, attendance_sessions(title, opens_at)").eq("student_id", id).order("scanned_at", { ascending: false })), list(supabase.from("subscription_payments").select("*").eq("student_id", id).order("id", { ascending: false })), list(supabase.from("lesson_questions").select("*").eq("student_id", id).order("created_at", { ascending: false })), list(supabase.from("student_login_sessions").select("*").eq("student_id", id).order("last_activity_at", { ascending: false }).limit(20)),
    list(supabase.from("wallets").select("student_id, number, balance, center_ok").eq("student_id", id)), list(supabase.from("wallet_moves").select("*").eq("student_id", id).order("id", { ascending: false }).limit(60)), list(supabase.from("course_items").select("id, title, type, sort_order, course_sections(course_id, sort_order)").eq("type", "video").order("sort_order")),
  ]);
  return { s: s as D["s"], prog, exams, hw, att, pays, asks, ins, w: (w[0] as D["w"]) || null, moves, lessons: items.filter((x) => x.course_sections).sort((a, b) => (a.course_sections.sort_order || 0) - (b.course_sections.sort_order || 0) || (a.sort_order || 0) - (b.sort_order || 0)).map((x) => ({ id: x.id, title: x.title, course: x.course_sections.course_id })) };
}

export function StudentDetails() {
  const { id } = useParams(), sid = Number(id), go = useNavigate(), { d: core } = useCore();
  const [d, setD] = useState<D | null | undefined>(), [tab, setTab] = useState<Tab>("courses"), [add, setAdd] = useState<true | Sub | null>(null), [msg, setMsg] = useState(false), [pass, setPass] = useState(false), [flag, setFlag] = useState<Sub | null>(null), [open, setOpen] = useState<number | null>(null);
  const again = useCallback(() => load(sid).then(setD, () => setD(null)), [sid]);
  useEffect(() => { setD(undefined); again(); }, [again]);
  const cs = useMemo(() => new Map((core?.courses || []).map((c) => [c.id, c])), [core]);
  const mine = useMemo(() => (core?.subs || []).filter((x) => x.student_id === sid).map((x) => {
    const ls = (d?.lessons || []).filter((l) => l.course === x.course_id).map((l) => ({ ...l, p: d!.prog.find((p) => p.lesson_id === l.id) })), v = ls.length ? Math.round(ls.reduce((n, l) => n + Math.min(100, Number(l.p?.progress_percent || 0)), 0) / ls.length) : 0;
    return { sub: x, c: cs.get(x.course_id), ls, v, done: ls.filter((l) => l.p?.is_completed).length, on: live(x), left: daysLeft(x), cash: paid(x, cs.get(x.course_id)) };
  }).sort((a, b) => Number(b.on) - Number(a.on) || Number(b.cash) - Number(a.cash) || +new Date(b.sub.created_at) - +new Date(a.sub.created_at)), [core, d, sid, cs]);

  if (d === null) return <Page title="ملف الطالب"><Card><Empty t="الطالب ده مش موجود" s="ممكن يكون اتمسح"><Btn tone="pri" onClick={() => go("/instructor/students")}>كل الطلاب</Btn></Empty></Card></Page>;
  if (!d) return <Page title="ملف الطالب"><Card><Bones n={6} h={90} /></Card></Page>;
  const { s } = d, off = isOff(s), at = Math.min(Date.now(), Math.max(seen(s), ...d.prog.map((p) => +new Date(p.last_watched_at || 0)), 0)), first = s.full_name.trim().split(/\s+/)[0];
  const best = new Map<string, number>(); d.exams.forEach((e) => { const k = String(e.exam_id), v = Number(e.percentage || 0); best.set(k, Math.max(best.get(k) || 0, v)); });
  const avg = best.size ? Math.round([...best.values()].reduce((a, b) => a + b, 0) / best.size) : null, watched = mine.filter((m) => m.on && m.ls.length), see = watched.length ? Math.round(watched.reduce((a, b) => a + b.v, 0) / watched.length) : null, marked = d.hw.filter((h) => h.grade !== null && h.grade !== undefined), spent = d.pays.filter((p) => p.payment_status === "verified").reduce((a, p) => a + Number(p.amount), 0);
  const copy = (t: string, say: string) => navigator.clipboard.writeText(t).then(() => toast.success(say), () => toast.error("النسخ مانفعش"));
  const free = async () => {
    if (!(await ask({ t: "تفك حظر التسجيل؟", s: "لو جرّب يسجّل كذا مرة غلط والمنصة وقفته، ده بيخليه يجرّب تاني.", yes: "فكّه" }))) return;
    const n = s.phone.replace(/\D/g, "").replace(/^(20|0)/, ""), all = [...new Set([s.phone, n, `0${n}`, `20${n}`, `+20${n}`])]; let hit = 0, bad = false;
    for (const p of all) { const { data, error } = await supabase.rpc("clear_register_attempts", { p_identifier: p }); if (error) bad = true; else hit += Number(data) || 0; }
    if (hit) toast.success("اتفك، يقدر يجرّب دلوقتي"); else if (bad) toast.error("ماقدرناش نفكه، جرّب تاني"); else toast("الرقم ده مش محظور أصلًا");
  };
  const delPay = async (p: Any) => {
    const last = p.payment_status === "verified" && !d.pays.some((x) => x.id !== p.id && x.course_id === p.course_id && x.payment_status === "verified");
    if (!(await ask({ t: `تمسح الفاتورة ${p.invoice_number || ""}؟`, s: last ? "دي الفاتورة الوحيدة للكورس ده، فاشتراكه فيه هيقف كمان." : "هتتشال من التقارير، والاشتراك هيفضل شغال.", yes: "امسحها", bad: true }))) return;
    const { data, error } = await supabase.from("subscription_payments").delete().eq("id", p.id).select("id"); if (error || !data?.length) return void toast.error("المسح مانفعش");
    if (last) await supabase.from("student_courses").update({ active: false }).eq("student_id", sid).eq("course_id", p.course_id);
    toast.success("الفاتورة اتمسحت"); again(); reloadCore();
  };
  const setPay = async (p: Any, ok: boolean) => { const { data, error } = await supabase.from("subscription_payments").update({ payment_status: ok ? "verified" : "rejected", payment_verified_at: ok ? new Date().toISOString() : null }).eq("id", p.id).select("id"); if (error || !data?.length) return void toast.error("ماتحفظش"); if (ok) { const row = core?.subs.find((x) => x.student_id === sid && x.course_id === p.course_id), v = { active: true, expires_at: p.subscription_end_date ? new Date(p.subscription_end_date).toISOString() : null, subscription_type: "كود اشتراك" }; await (row ? supabase.from("student_courses").update(v).eq("id", row.id) : supabase.from("student_courses").insert({ student_id: sid, course_id: p.course_id, ...v })); } toast.success(ok ? "الدفع اتأكد والاشتراك اشتغل" : "اترفض"); again(); reloadCore(); };
  const delSub = async (x: Sub, t: string) => { if (!(await ask({ t: "تمسح الاشتراك؟", s: `«${t}» هيتشال من عند ${first}. مشاهداته ودرجاته هتفضل محفوظة.`, yes: "امسحه", bad: true }))) return; const { error } = await supabase.from("student_courses").delete().eq("id", x.id); if (error) return void toast.error("المسح مانفعش"); toast.success("الاشتراك اتمسح"); reloadCore(); };
  const Info = ({ k, v, tap }: { k: string; v?: ReactNode; tap?: string }) => v ? <li className="ip-in flex min-h-[52px] items-center justify-between gap-4 rounded-[17px] px-4 py-2"><span className="is-m shrink-0 text-[15px] font-bold">{k}</span>{tap ? <button type="button" onClick={() => copy(tap, "اتنسخ")} className="flex min-w-0 items-center gap-2 text-[16px] font-black"><bdi dir="ltr" className="truncate">{v}</bdi><PiCopyBold size={16} className="shrink-0" /></button> : <b className="min-w-0 truncate text-[16px] font-black">{v}</b>}</li> : null;

  return (
    <Page title="ملف الطالب" side={<><Btn I={PiPencilSimpleBold} onClick={() => go(`/instructor/students/edit/${sid}`)}>عدّل بياناته</Btn><Menu label="خيارات الطالب" items={[{ t: "كلمة سر جديدة", I: PiKeyBold, go: () => setPass(true) }, { t: "فك حظر التسجيل", I: PiLockOpenBold, go: free }, off ? { t: "رجّعه يدخل", I: PiUserBold, go: async () => { if (await setOff([sid], false)) again(); } } : { t: "وقّفه", I: PiProhibitBold, go: async () => { if (await ask({ t: `توقف ${first}؟`, s: "مش هيقدر يدخل المنصة لحد ما ترجّعه.", yes: "وقّفه", bad: true }) && (await setOff([sid], true))) again(); } }, { t: "امسحه", I: PiTrashBold, bad: true, go: async () => { if (await removeStudents([sid], s.full_name)) go("/instructor/students", { replace: true }); } }]} /></>}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Panel><div className="flex h-full flex-col justify-between gap-5 p-5 md:p-7"><div className="flex items-center gap-4 md:gap-5"><Av name={s.full_name} pic={s.avatar_url} size={84} i={0} /><div className="min-w-0"><h2 className="text-[clamp(23px,2.400vw,33px)] font-black leading-[1.45]">{s.full_name}</h2><p className="text-[16.500px] font-bold leading-[1.7]">{shortG(s.grade)}، {s.type === "center" ? "سنتر" : "أونلاين"}{off && <b className="mr-2 rounded-full bg-[#FFFFFF] px-3 py-1 text-[14px] font-black text-[#A32517]">موقوف</b>}</p></div></div>
          <div className="flex flex-wrap gap-2.5"><Btn tone="yel" I={PiWhatsappLogoFill} href={wa(s.phone, `السلام عليكم ${first}، `)}>كلّم الطالب</Btn>{s.parent_phone && <Btn I={PiUsersBold} href={wa(s.parent_phone, `السلام عليكم، مع حضرتك منصة الكيميائي بخصوص ${s.full_name}. `)} className="ip-gh">كلّم ولي الأمر</Btn>}<Btn I={PiBellRingingBold} onClick={() => setMsg(true)} className="ip-gh">إشعار ليه</Btn></div></div></Panel>
        <Panel tone="ink"><div className="flex h-full flex-col justify-between gap-4 p-5 md:p-7"><div><p className="text-[16px] font-extrabold">محفظته</p><b className="block text-[44px] font-black leading-[1.25] tabular-nums">{num(Number(d.w?.balance || 0))}<small className="mr-2 text-[17px]">جنيه</small></b><p className="text-[15px] font-bold">دفع {num(spent)} جنيه من أول ما اشترك</p></div><Btn tone="yel" I={PiWalletFill} onClick={() => go(`/instructor/wallets?student=${sid}`)}>اشحن محفظته</Btn></div></Panel>
      </div>
      <Stats items={[{ k: "آخر دخول", v: <span className="text-[21px]">{at ? ago(new Date(at).toISOString()) : "ولا مرة"}</span> }, { k: "المشاهدة", v: see === null ? "لسه" : `${see}%`, s: see === null ? "مفيش كورس" : "من حصص كورساته" }, { k: "الامتحانات", v: avg === null ? "لسه" : `${avg}%`, s: best.size ? few(best.size, "امتحان واحد", "امتحانين", "امتحانات", "امتحان") : "ماحلش امتحان" }, { k: "الواجبات", v: d.hw.length ? num(d.hw.length) : "لسه", s: d.hw.length > marked.length ? `${d.hw.length - marked.length} مستني تصحيح` : "سلّمها" }, ...(s.type === "center" || d.att.length ? [{ k: "الحضور", v: num(d.att.filter((a) => a.status !== "absent").length), s: "حصة" }] : [])]} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><Chips value={tab} onChange={setTab} items={[["courses", "الكورسات", mine.length], ["marks", "الدرجات"], ["money", "الفلوس"], ["asks", "أسئلته", d.asks.length], ["logins", "الأجهزة"]]} />{tab === "courses" && <Btn small tone="pri" I={PiPlusBold} onClick={() => setAdd(true)}>ضيفه لكورس</Btn>}</div>
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {tab === "courses" && (mine.length ? <ul className="space-y-2.5">{mine.map(({ sub: x, c, ls, v, done, on, left, cash }) => <li key={x.id} className={`ip-in rounded-[24px] p-4 ${on ? "" : "ip-dimc"}`}>
              <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><b className="block truncate text-[18px] font-black leading-[1.6]">{c?.title || "كورس اتمسح"}</b><div className="mt-1 flex flex-wrap items-center gap-1.5">{!x.active ? <Tag tone="bad">موقوف</Tag> : <Tag tone={left < 0 ? "bad" : left <= 7 ? "warn" : "good"}>{left < 0 ? `خلص ${dmy(x.expires_at)}` : left === Infinity ? "شغال" : `بيخلص ${leftText(left)}`}</Tag>}<Tag>{cash ? "بفلوس" : "مجاني"}</Tag>{x.needs_followup && <Tag tone="warn"><PiFlagFill size={14} className="ml-1.5" /> {x.followup_note || "محتاج متابعة"}</Tag>}</div></div>
                <Menu items={[{ t: left < 0 ? "جدّده" : "مدّ الاشتراك", I: PiArrowsClockwiseBold, go: () => setAdd(x) }, { t: x.needs_followup ? "شيل علامة المتابعة" : "علّمه للمتابعة", I: PiFlagFill, go: async () => { if (!x.needs_followup) return setFlag(x); await supabase.from("student_courses").update({ needs_followup: false, followup_note: null, followup_flagged_at: null }).eq("id", x.id); reloadCore(); } }, x.active ? { t: "وقّفه", I: PiPauseBold, go: async () => { if (await ask({ t: "توقف الاشتراك؟", s: `${first} مش هيقدر يفتح «${c?.title}» لحد ما ترجّعه.`, yes: "وقّفه", bad: true })) stopSub(x.id, false); } } : { t: "رجّعه يشتغل", I: PiPlayBold, go: () => stopSub(x.id, true) }, { t: "امسحه", I: PiTrashBold, bad: true, go: () => delSub(x, c?.title || "الكورس") }]} /></div>
              {ls.length > 0 && <button type="button" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)} className="mt-3 flex w-full items-center gap-3"><span className="min-w-0 flex-1"><Bar v={v} /></span><b className="shrink-0 text-[15.500px] font-black">خلّص {done} من {ls.length}</b><PiCaretDownBold size={16} className={`shrink-0 transition-transform duration-300 ${open === x.id ? "rotate-180" : ""}`} /></button>}
              <AnimatePresence initial={false}>{open === x.id && <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden">{ls.map((l) => { const p = Math.round(Number(l.p?.progress_percent || 0)); return <li key={l.id} className="ip-line mt-2.5 flex items-center gap-3 pt-2.5"><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${l.p?.is_completed ? "bg-[#1E9A64] text-white" : "ip-card"}`}>{l.p?.is_completed ? <PiCheckBold size={16} /> : <PiPlayBold size={14} />}</span><span className="min-w-0 flex-1"><b className="block truncate text-[16px] font-black leading-[1.6]">{l.title}</b><span className="is-m text-[14.500px] font-bold">{l.p ? `آخر مرة ${ago(l.p.last_watched_at || l.p.updated_at)}، اتفرج ${few(Math.round(Number(l.p.watched_seconds || 0) / 60), "دقيقة", "دقيقتين", "دقايق", "دقيقة")}` : "لسه مافتحهاش"}</span></span><b className="shrink-0 text-[16px] font-black tabular-nums">{p}%</b></li>; })}</motion.ul>}</AnimatePresence>
            </li>)}</ul> : <Empty t="مش مشترك في أي كورس" s="تقدر تضيفه لكورس من هنا على طول"><Btn tone="pri" I={PiPlusBold} onClick={() => setAdd(true)}>ضيفه لكورس</Btn></Empty>)}

            {tab === "marks" && (d.exams.length || d.hw.length || d.att.length ? <div className="space-y-6">
              {d.exams.length > 0 && <div><h3 className="mb-2 text-[18px] font-black">الامتحانات</h3><Table rows={d.exams} id={(e) => e.id} size={8} cols={[{ h: "الامتحان", w: "minmax(140px,1.6fr)", by: (e) => e.exams?.title || "", cell: (e) => <b className="block truncate font-black">{e.exams?.title || "امتحان"}</b> }, { h: "الدرجة", w: "84px", sm: "end", by: (e) => Number(e.percentage || 0), cell: (e) => { const v = Math.round(Number(e.percentage || 0)); return <Tag tone={v >= 85 ? "good" : v >= 50 ? "warn" : "bad"}>{v}%</Tag>; } }, { h: "صح", w: "80px", sm: "bit", cell: (e) => <span className="tabular-nums">{e.correct_answers ?? 0} من {e.total_questions ?? 0}</span> }, { h: "إمتى", w: "minmax(90px,.8fr)", sm: "bit", by: (e) => +new Date(e.submitted_at || e.created_at), cell: (e) => <span className="is-m">{ago(e.submitted_at || e.created_at)}</span> }]} /></div>}
              {d.hw.length > 0 && <div><h3 className="mb-2 text-[18px] font-black">الواجبات</h3><Table rows={d.hw} id={(h) => h.id} size={8} go={(h) => go(`/instructor/submissions?s=${h.id}`)} cols={[{ h: "الواجب", w: "minmax(140px,1.6fr)", by: (h) => h.homeworks?.title || "", cell: (h) => <b className="block truncate font-black">{h.homeworks?.title || "واجب"}</b> }, { h: "الدرجة", w: "120px", sm: "end", cell: (h) => (h.grade === null || h.grade === undefined ? <Tag tone="warn">مستني تصحيح</Tag> : <Tag tone="good">{h.grade} من {h.homeworks?.total_score || 10}</Tag>) }, { h: "سلّمه", w: "minmax(90px,.8fr)", sm: "bit", by: (h) => +new Date(h.submitted_at), cell: (h) => <span className="is-m">{ago(h.submitted_at)}</span> }]} /></div>}
              {d.att.length > 0 && <div><h3 className="mb-2 text-[18px] font-black">الحضور</h3><ul className="space-y-1.5">{d.att.slice(0, 12).map((a) => <li key={a.id} className="ip-in flex min-h-[54px] items-center justify-between gap-3 rounded-[17px] px-4"><b className="min-w-0 truncate text-[16px] font-black">{a.attendance_sessions?.title || dmy(a.scanned_at)}</b><span className="flex shrink-0 items-center gap-3"><span className="is-m text-[14.500px] font-bold">{dmy(a.scanned_at)}، {hm(a.scanned_at)}</span><Tag tone={a.status === "late" ? "warn" : a.status === "absent" ? "bad" : "good"}>{a.status === "late" ? "متأخر" : a.status === "absent" ? "غايب" : "حضر"}</Tag></span></li>)}</ul></div>}
            </div> : <Empty t="لسه مفيش درجات" s="أول ما يحل امتحان أو يسلّم واجب هتلاقي درجته هنا" />)}

            {tab === "money" && (d.pays.length || d.moves.length ? <div className="space-y-6">
              {d.pays.length > 0 && <div><h3 className="mb-2 text-[18px] font-black">الفواتير</h3><Table rows={d.pays} id={(p) => p.id} size={8} cols={[{ h: "الفاتورة", w: "minmax(130px,1.4fr)", cell: (p) => <span><b className="block truncate font-black leading-[1.5]">{cs.get(p.course_id)?.title || "كورس"}</b><bdi dir="ltr" className="is-m block text-right text-[14px]">{p.invoice_number}</bdi></span> }, { h: "المبلغ", w: "minmax(100px,.9fr)", sm: "end", by: (p) => Number(p.amount), cell: (p) => <span><b className="font-black tabular-nums">{num(Number(p.amount))}</b> جنيه</span> }, { h: "دفع بـ", w: "minmax(90px,.8fr)", min: "lg", sm: "bit", cell: (p) => wayName(p.payment_method, p.subscription_code) }, { h: "يوم", w: "minmax(84px,.7fr)", sm: "bit", by: (p) => +new Date(p.created_at), cell: (p) => <span className="is-m">{dmy(p.created_at)}</span> }, { h: "الحالة", w: "110px", min: "lg", sm: "bit", cell: (p) => { const x = PAY[p.payment_status as keyof typeof PAY]; return <Tag tone={x?.[1]}>{x?.[0] || p.payment_status}</Tag>; } }]} acts={[{ t: "أكّد الدفع", I: PiCheckCircleFill, if: (p) => p.payment_status === "pending", go: (p) => setPay(p, true) }, { t: "ارفضه", I: PiProhibitBold, if: (p) => p.payment_status === "pending", go: (p) => setPay(p, false) }, { t: "امسحها", I: PiTrashBold, bad: true, go: delPay }]} /></div>}
              {d.moves.length > 0 && <div><h3 className="mb-2 text-[18px] font-black">حركات المحفظة</h3><ul className="space-y-1.5">{d.moves.slice(0, 15).map((m) => <li key={m.id} className="ip-in flex min-h-[58px] items-center justify-between gap-3 rounded-[17px] px-4 py-2"><span className="min-w-0"><b className="block truncate text-[16px] font-black leading-[1.5]">{m.kind === "buy" ? `اشترك في ${m.course_title || "كورس"}` : m.kind === "take" ? "خصم" : "شحن رصيد"}</b><span className="is-m block truncate text-[14.500px] font-bold">{[m.method, m.note, dmy(m.created_at)].filter(Boolean).join("، ")}</span></span><bdi dir="ltr" className={`shrink-0 text-[18px] font-black tabular-nums ${m.amount > 0 ? "ip-good" : ""}`}>{m.amount > 0 ? "+" : "−"}{num(Math.abs(Number(m.amount)))}</bdi></li>)}</ul></div>}
            </div> : <Empty t="لسه مادفعش حاجة" />)}

            {tab === "asks" && (d.asks.length ? <ul className="space-y-2">{d.asks.map((q) => <li key={q.id}><button type="button" onClick={() => go("/instructor/questions")} className="ip-in block w-full rounded-[20px] p-4 text-right"><span className="flex items-center justify-between gap-3"><span className="is-m min-w-0 truncate text-[14.500px] font-bold">{q.lesson_title || "سؤال عام"}</span><Tag tone={q.answered_at ? "good" : "warn"}>{q.answered_at ? "رديت" : "مستني ردك"}</Tag></span><b className="mt-1 block text-[17px] font-black leading-[1.7]">{q.body || (q.photos?.length ? "سؤال بصورة" : q.video_path ? "سؤال بفيديو" : "سؤال بصوته")}</b>{q.answer && <p className="is-m mt-1 text-[16px] font-bold leading-[1.8]">{q.answer}</p>}</button></li>)}</ul> : <Empty t="ماسألش أي سؤال" />)}

            {tab === "logins" && (d.ins.length ? <ul className="space-y-1.5">{d.ins.map((x) => { const phone = /mobile|phone|android|ios/i.test(`${x.device_type} ${x.os}`); return <li key={x.id} className="ip-in flex min-h-[64px] items-center gap-3 rounded-[20px] px-4 py-2">{phone ? <PiDeviceMobileFill size={27} className="ip-pri shrink-0" /> : <PiLaptopFill size={27} className="ip-pri shrink-0" />}<span className="min-w-0 flex-1"><b className="block truncate text-[16px] font-black leading-[1.55]">{[x.device_name && x.device_name !== "Unknown" ? x.device_name : phone ? "موبايل" : "كمبيوتر", x.os].filter(Boolean).join("، ")}</b><span className="is-m block truncate text-[14.500px] font-bold">{x.browser}</span></span><span className="is-m shrink-0 text-[14.500px] font-bold">{ago(x.last_activity_at || x.created_at)}</span></li>; })}</ul> : <Empty t="لسه مادخلش من أي جهاز" />)}
          </motion.div>
        </Card>
        <Card title="بياناته"><ul className="space-y-1.5"><Info k="موبايله" v={s.phone} tap={s.phone} /><Info k="ولي الأمر" v={s.parent_phone} tap={s.parent_phone || ""} /><Info k="المحافظة" v={[s.governorate, s.city].filter(Boolean).join("، ")} /><Info k="المدرسة" v={s.school_name} /><Info k="رقم المحفظة" v={d.w?.number} tap={d.w?.number} /><Info k="سجّل يوم" v={dmy(s.created_at, true)} /></ul></Card>
      </div>
      <AnimatePresence>
        {add && <SubSheet key="a" student={s} course={add === true ? undefined : add.course_id} onClose={() => setAdd(null)} onDone={again} />}
        {msg && <Msg key="m" s={s} onClose={() => setMsg(false)} />}
        {pass && <Pass key="p" s={s} onClose={() => setPass(false)} />}
        {flag && <Flag key="f" x={flag} onClose={() => setFlag(null)} />}
      </AnimatePresence>
      <style>{`.ip .ip-gh { background: rgba(255,255,255,.17); color: #FFFFFF; } .ip .ip-gh:hover { background: rgba(255,255,255,.27); } .ip-dimc > div > div:first-child > b { opacity: .6; } .ip-head .ip-dots { height: 48px; width: 48px; background: var(--card); } .ip-in .ip-tag--mute { background: var(--card); } html.dark .ip-in .ip-tag--mute { background: #33333A; }`}</style>
    </Page>
  );
}

function Flag({ x, onClose }: { x: Sub; onClose: () => void }) {
  const [t, setT] = useState("");
  const save = async () => { const { error } = await supabase.from("student_courses").update({ needs_followup: true, followup_note: t.trim() || null, followup_flagged_at: new Date().toISOString() }).eq("id", x.id); if (error) return void toast.error("ماتحفظش"); reloadCore(); onClose(); };
  return <Sheet title="علّمه للمتابعة" onClose={onClose} form={save} foot={<Btn tone="pri" type="submit" className="flex-1">علّمه</Btn>}><Field label="ليه؟" hint="ليك إنت بس، الطالب مش هيشوفها"><input value={t} maxLength={60} onChange={(e) => setT(e.target.value)} placeholder="مثلًا: محتاج مراجعة الباب الأول" className="ip-inp" /></Field></Sheet>;
}
function Msg({ s, onClose }: { s: Stu; onClose: () => void }) {
  const [t, setT] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => {
    if (!t.trim() || busy) return; setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from("notifications").insert({ title: "رسالة من المستر", content: t.trim(), type: "announcement", target_type: "student", target_value: String(s.id), recipient_count: 1, created_by: user?.id, is_sent: true, sent_at: new Date().toISOString(), is_pinned: false, is_active: true, icon: "bell", color: "#10B981" }).select("id").single();
    const { error: e2 } = error || !data ? { error: error || true } : await supabase.from("notification_reads").insert({ notification_id: data.id, student_id: s.id, read_at: null });
    if (data && e2) await supabase.from("notifications").delete().eq("id", data.id);
    setBusy(false); if (error || e2) return void toast.error("الرسالة ماتبعتتش، جرّب تاني"); if (data) pushNote(data.id); toast.success("وصلت"); onClose();
  };
  return <Sheet title={`إشعار لـ ${s.full_name.split(" ")[0]}`} onClose={onClose} form={send} foot={<Btn tone="pri" type="submit" disabled={!t.trim() || busy} className="flex-1">{busy ? "بنبعت" : "ابعت"}</Btn>}><Field label="الرسالة" hint="هتظهرله في الإشعارات، وعلى موبايله لو سامح بيها"><textarea rows={5} maxLength={500} value={t} onChange={(e) => setT(e.target.value)} className="ip-inp" /></Field></Sheet>;
}
function Pass({ s, onClose }: { s: Stu; onClose: () => void }) {
  const [p, setP] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const make = async () => {
    setBusy(true); setBad("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const r = await fetch("https://ffkuhskhzmhjwrbyswjm.supabase.co/functions/v1/admin-reset-password", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ phone: s.phone }) }), x = await r.json();
      if (!r.ok) setBad(x.error || "ماقدرناش نعمل كلمة سر جديدة"); else setP(x.new_password);
    } catch { setBad("النت فصل، جرّب تاني"); }
    setBusy(false);
  };
  return <Sheet title="كلمة سر جديدة" onClose={onClose} foot={p ? <><Btn tone="pri" I={PiCopyBold} className="flex-1" onClick={() => navigator.clipboard.writeText(p).then(() => toast.success("اتنسخت"))}>انسخها</Btn><Btn I={PiWhatsappLogoFill} className="flex-1" href={wa(s.phone, `كلمة السر الجديدة لحسابك على منصة الكيميائي: ${p}`)}>ابعتهاله</Btn></> : <Btn tone="pri" disabled={busy} onClick={make} className="flex-1">{busy ? "ثانية واحدة" : "اعمل كلمة سر جديدة"}</Btn>}>{p ? <p className="rounded-[20px] py-6 text-center text-[32px] font-black tracking-[.06em]" style={{ background: "var(--card)" }}><bdi dir="ltr">{p}</bdi></p> : <p className="is-m text-[16.500px] font-bold leading-[1.9]">كلمة السر القديمة بتاعة {s.full_name.split(" ")[0]} مش هتشتغل بعدها، فابعتله الجديدة على طول.</p>}{bad && <p className="ip-hot mt-3 text-[16px] font-extrabold">{bad}</p>}</Sheet>;
}
