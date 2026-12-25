/** الإشعارات: تكتبها وتشوفها زي ما هتوصل، وتبعتها لكل الطلاب أو لناس معينة، أو شريط بعد تنازلي فوق الموقع */
import { pushNote } from "@/features/live/store";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { PiBellFill, PiBroadcastFill, PiCopySimpleBold, PiExamFill, PiFilmSlateFill, PiGiftFill, PiMegaphoneFill, PiNotePencilFill, PiPaperPlaneTiltFill, PiPauseBold, PiPencilSimpleBold, PiPlayBold, PiPlusBold, PiPushPinFill, PiTrashBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, pages, useStudents, type Stu } from "@/features/instructor/layout/students";
import { live, paid, useCore } from "@/features/instructor/ui/data";
import { ago, ask, Bones, Btn, Card, Chips, dmy, Empty, Fail, Field, GRADES, hm, Menu, num, Page, Search, Sheet, shortG, Stats, students as stu, Switch, Tag, Who } from "@/features/instructor/ui/kit";

type N = { id: number; title: string; content: string; type: string; target_type: string; target_value: string | null; recipient_count: number; sent_at: string | null; created_at: string; is_pinned: boolean; is_active: boolean; is_banner: boolean; banner_end_at: string | null };
const KIND: Record<string, { t: string; I: typeof PiBellFill; icon: string; color: string }> = { general: { t: "عام", I: PiBellFill, icon: "bell", color: "#6323E6" }, lecture: { t: "حصة جديدة", I: PiFilmSlateFill, icon: "book", color: "#3B82F6" }, exam: { t: "امتحان", I: PiExamFill, icon: "file", color: "#8B5CF6" }, homework: { t: "واجب", I: PiNotePencilFill, icon: "calendar", color: "#F59E0B" }, announcement: { t: "تنبيه", I: PiMegaphoneFill, icon: "bell", color: "#10B981" }, live: { t: "بث مباشر", I: PiBroadcastFill, icon: "live", color: "#6323E6" }, offer: { t: "عرض", I: PiGiftFill, icon: "gift", color: "#8B60F7" } };
const READY = ["نزلت حصة جديدة، ادخل اتفرج عليها قبل ما الدروس تتراكم عليك.", "عندك امتحان جديد على المنصة. راجع الأول وادخل حله.", "آخر ميعاد لتسليم الواجب بكرة، ماتنساش.", "ميعاد الحصة اتغير، شوف الميعاد الجديد في السنتر."];
const LOCK = "التعديل محتاج تشغيل ملف قاعدة البيانات الجديد الأول";

export default function InstructorNotifications() {
  const [url, setUrl] = useSearchParams(), all = useStudents();
  const [rows, setRows] = useState<N[] | null>(null), [reads, setReads] = useState<Map<number, number> | null>(null), [bad, setBad] = useState(false), [q, setQ] = useState(""), [tab, setTab] = useState<"all" | "pin" | "bar">("all"), [form, setForm] = useState<Partial<N> | null>(null);
  const load = useCallback(async () => {
    try {
      const x = await pages<N>((a, b) => supabase.from("notifications").select("*").order("created_at", { ascending: false }).order("id").range(a, b)); setRows(x); setBad(false);
      const r = await pages<{ notification_id: number }>((a, b) => supabase.from("notification_reads").select("id, notification_id").not("read_at", "is", null).order("id").range(a, b)).catch(() => []);
      const m = new Map<number, number>(); r.forEach((y) => m.set(y.notification_id, (m.get(y.notification_id) || 0) + 1)); setReads(r.length ? m : null);
    } catch { setBad(true); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (url.get("new")) { setForm({}); setUrl({}, { replace: true }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo(() => new Map((all || []).map((s) => [String(s.id), s.full_name])), [all]);
  const to = (n: N) => (n.is_banner ? "شريط فوق الموقع" : n.target_type === "all" ? "كل الطلاب" : n.target_type === "student" ? names.get(n.target_value || "") || "طالب واحد" : n.target_type === "grade" ? shortG(n.target_value) : n.target_type === "stage" ? n.target_value : stu(n.recipient_count || 0));
  const upd = async (n: N, v: Partial<N>, say: string) => { const { data, error } = await supabase.from("notifications").update(v).eq("id", n.id).select("id"); if (error || !data?.length) return void toast.error(error ? "ماتحفظش، جرّب تاني" : LOCK); setRows((r) => (r || []).map((x) => (x.id === n.id ? { ...x, ...v } : x))); toast.success(say); };
  const del = async (n: N) => { if (!(await ask({ t: "تمسح الإشعار؟", s: n.is_banner ? "الشريط هيختفي من فوق الموقع." : "هيختفي من عند كل الطلاب اللي وصلهم.", yes: "امسحه", bad: true }))) return; await supabase.from("notification_reads").delete().eq("notification_id", n.id); const { data, error } = await supabase.from("notifications").delete().eq("id", n.id).select("id"); if (error || !data?.length) return void toast.error("المسح مانفعش"); setRows((r) => (r || []).filter((x) => x.id !== n.id)); toast.success("اتمسح"); };
  const show = (rows || []).filter((n) => (tab === "all" || (tab === "pin" ? n.is_pinned : n.is_banner)) && (!q.trim() || `${n.title} ${n.content}`.includes(q.trim()))), week = Date.now() - 7 * 864e5, over = (n: N) => n.is_banner && !!n.banner_end_at && +new Date(n.banner_end_at) < Date.now();
  if (bad) return <Page title="الإشعارات"><Card><Fail again={load} /></Card></Page>;
  return (
    <Page title="الإشعارات" side={<Btn tone="pri" I={PiPlusBold} onClick={() => setForm({})}>إشعار جديد</Btn>}>
      {!!rows?.length && <Stats items={[{ k: "بعت كام", v: num(rows.length) }, { k: "الأسبوع ده", v: num(rows.filter((n) => +new Date(n.sent_at || n.created_at) > week).length) }, { k: "آخر إشعار", v: <span className="text-[21px]">{ago(rows[0].sent_at || rows[0].created_at)}</span> }, { k: "بيوصل لـ", v: num(all?.length || 0), s: "طالب" }]} />}
      <Card>
        {!!rows?.length && <div className="mb-4 flex flex-wrap items-center gap-2.5"><Chips value={tab} onChange={setTab} items={[["all", "الكل", rows.length], ["pin", "المتثبتة", rows.filter((n) => n.is_pinned).length], ["bar", "شريط الموقع", rows.filter((n) => n.is_banner).length]]} /><Search value={q} onChange={setQ} ph="دوّر في الإشعارات" className="min-w-[200px] flex-1" /></div>}
        {!rows ? <Bones /> : !show.length ? <Empty t={rows.length ? "مفيش إشعار كده" : "لسه مبعتش إشعارات"} s={rows.length ? undefined : "الإشعار بيوصل للطالب جوه المنصة على طول"}>{!rows.length && <Btn tone="pri" I={PiPlusBold} onClick={() => setForm({})}>ابعت أول إشعار</Btn>}</Empty>
          : <ul className="space-y-1.5">{show.map((n) => { const k = KIND[n.type] || KIND.general, seen = reads?.get(n.id) || 0, body = (n.content || n.title || "").trim(), head = n.title && n.title.trim() !== body ? n.title : ""; return <li key={n.id} className="ip-in flex items-start gap-3.5 rounded-[22px] p-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#EACD2C] text-[#17112B]"><k.I size={22} /></span><div className="min-w-0 flex-1">{head && <b className="block text-[17px] font-black leading-[1.6]">{head}</b>}<p className={`whitespace-pre-wrap leading-[1.75] ${head ? "is-m text-[16px] font-bold" : "text-[17px] font-black"}`}>{body}</p><div className="mt-2 flex flex-wrap items-center gap-1.5"><Tag>{to(n)}{n.target_type === "student" || n.is_banner ? "" : `، ${num(n.recipient_count || 0)}`}</Tag>{n.is_pinned && <Tag tone="warn"><PiPushPinFill size={14} className="ml-1" /> متثبت</Tag>}{n.is_banner && <Tag tone={over(n) ? "mute" : n.is_active ? "good" : "bad"}>{over(n) ? "خلص" : n.is_active ? `شغال لحد ${dmy(n.banner_end_at)} ${n.banner_end_at ? hm(n.banner_end_at) : ""}` : "واقف"}</Tag>}{!n.is_banner && reads && <Tag tone={seen ? "good" : "mute"}>{seen ? `شافه ${stu(seen)}` : "لسه محدش شافه"}</Tag>}<span className="is-m px-1 text-[14.500px] font-bold">{ago(n.sent_at || n.created_at)}</span></div></div><Menu items={[...(n.is_banner && !over(n) ? [{ t: n.is_active ? "وقّف الشريط" : "شغّل الشريط", I: n.is_active ? PiPauseBold : PiPlayBold, go: () => upd(n, { is_active: !n.is_active }, n.is_active ? "الشريط وقف" : "الشريط اشتغل") }] : []), { t: n.is_pinned ? "شيل التثبيت" : "ثبّته فوق", I: PiPushPinFill, go: () => upd(n, { is_pinned: !n.is_pinned }, n.is_pinned ? "اتشال التثبيت" : "اتثبت") }, { t: "عدّله", I: PiPencilSimpleBold, go: () => setForm(n) }, { t: "ابعته تاني", I: PiCopySimpleBold, go: () => setForm({ ...n, id: undefined }) }, { t: "امسحه", I: PiTrashBold, bad: true, go: () => del(n) }]} /></li>; })}</ul>}
      </Card>
      <AnimatePresence>{form && <Write n={form} all={all || []} onClose={() => setForm(null)} onDone={() => { setForm(null); load(); }} />}</AnimatePresence>
    </Page>
  );
}

type To = "all" | "grade" | "center" | "online" | "paid" | "free" | "student";
function Write({ n, all, onClose, onDone }: { n: Partial<N>; all: Stu[]; onClose: () => void; onDone: () => void }) {
  const { d } = useCore(), edit = !!n.id;
  const [text, setText] = useState(n.content || n.title || ""), [type, setType] = useState(n.type && KIND[n.type] ? n.type : "general"), [to, setTo] = useState<To>(n.target_type === "grade" ? "grade" : n.target_type === "student" ? "student" : "all"), [grade, setGrade] = useState(n.target_type === "grade" ? n.target_value || "" : ""), [who, setWho] = useState<Stu | undefined>(n.target_type === "student" ? all.find((s) => String(s.id) === n.target_value) : undefined), [q, setQ] = useState(""), [pin, setPin] = useState(!!n.is_pinned), [bar, setBar] = useState(!!n.is_banner), [busy, setBusy] = useState(false);
  const local = (s?: string | null) => { if (!s) return ""; const x = new Date(s); return new Date(+x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }, [end, setEnd] = useState(local(n.banner_end_at));
  const rich = useMemo(() => { const c = new Map((d?.courses || []).map((x) => [x.id, x])); return new Set((d?.subs || []).filter((x) => live(x) && paid(x, c.get(x.course_id))).map((x) => x.student_id)); }, [d]);
  const list = to === "all" ? all : to === "grade" ? all.filter((s) => s.grade === grade) : to === "center" ? all.filter((s) => s.type === "center") : to === "online" ? all.filter((s) => s.type !== "center") : to === "paid" ? all.filter((s) => rich.has(s.id)) : to === "free" ? all.filter((s) => !rich.has(s.id)) : who ? [who] : [];
  const late = bar && !!end && +new Date(end) <= Date.now(), ok = !!text.trim() && !busy && (bar ? !!end && !late : edit || list.length > 0), hits = q.trim() ? all.filter((s) => match(s, q)).slice(0, 5) : [], K = KIND[type];
  const send = async () => {
    if (!ok) return; setBusy(true); const t = text.trim();
    // الإشعار بيوصل عن طريق notification_reads، والنوع ده للعرض في السجل بس
    const same = { title: t, content: t, type, icon: K.icon, color: K.color, is_pinned: pin, is_banner: bar, banner_end_at: bar ? new Date(end).toISOString() : null };
    try {
      if (edit) { const { data, error } = await supabase.from("notifications").update(same).eq("id", n.id!).select("id"); if (error) throw error; if (!data?.length) { toast.error(LOCK); setBusy(false); return; } toast.success("الإشعار اتعدّل"); return onDone(); }
      const { data: { user } } = await supabase.auth.getUser(), ids = bar ? [] : list.map((s) => s.id);
      const { data, error } = await supabase.from("notifications").insert({ ...same, target_type: bar || to === "all" ? "all" : to === "grade" ? "grade" : to === "student" ? "student" : "group", target_value: bar || to === "all" ? null : to === "grade" ? grade : to === "student" ? String(who!.id) : to, recipient_count: bar ? all.length : ids.length, created_by: user?.id, is_sent: true, sent_at: new Date().toISOString(), is_active: true }).select("id").single();
      if (error || !data) throw error;
      for (let i = 0; i < ids.length; i += 500) { const { error: e } = await supabase.from("notification_reads").insert(ids.slice(i, i + 500).map((student_id) => ({ notification_id: data.id, student_id, read_at: null }))); if (e) { if (!i) await supabase.from("notifications").delete().eq("id", data.id); throw e; } }
      const phones = bar ? 0 : await pushNote(data.id); toast.success(bar ? "الشريط اشتغل" : `وصل لـ ${stu(ids.length)}${phones ? `، ونبّه موبايل ${stu(phones)}` : ""}`); onDone();
    } catch (e) { console.error(e); toast.error("الإشعار ماتبعتش، جرّب تاني"); setBusy(false); }
  };
  return (
    <Sheet wide title={edit ? "تعديل الإشعار" : "إشعار جديد"} onClose={onClose} form={send} foot={<Btn tone="pri" type="submit" I={PiPaperPlaneTiltFill} disabled={!ok} className="flex-1">{busy ? "بنبعت" : edit ? "احفظ التعديل" : bar ? "شغّل الشريط" : list.length ? `ابعت لـ ${stu(list.length)}` : "اختار هتبعت لمين"}</Btn>}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Field label="هتقولهم إيه؟"><textarea data-first="" rows={4} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className="ip-inp" /></Field>
          {!text && <div className="no-scrollbar -mt-2 flex gap-2 overflow-x-auto">{READY.map((r) => <button key={r} type="button" onClick={() => setText(r)} className="ip-btn ip-btn--soft h-11 shrink-0 rounded-full px-4 text-[14.500px] font-bold">{r.split(/[،.]/)[0]}</button>)}</div>}
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">النوع</span><Chips value={type} onChange={setType} className="flex-wrap" items={Object.entries(KIND).map(([k, v]) => [k, v.t] as [string, string])} /></div>
          {!edit && !bar && <div><span className="mb-1.5 block text-[15.500px] font-extrabold">لمين؟</span><Chips value={to} onChange={setTo} className="flex-wrap" items={[["all", "الكل"], ["grade", "صف"], ["center", "السنتر"], ["online", "الأونلاين"], ["paid", "المشتركين"], ["free", "اللي ماشتركوش"], ["student", "طالب"]]} />
            {to === "grade" && <Chips value={grade} onChange={setGrade} className="mt-2.5 flex-wrap" items={GRADES.map((g) => [g, shortG(g), all.filter((s) => s.grade === g).length])} />}
            {to === "student" && <div className="mt-2.5">{who ? <div className="flex items-center justify-between gap-3 rounded-[18px] p-3" style={{ background: "var(--card)" }}><Who name={who.full_name} pic={who.avatar_url} sub={shortG(who.grade)} /><Btn small onClick={() => setWho(undefined)}>غيّره</Btn></div> : <><Search value={q} onChange={setQ} ph="اسم الطالب أو رقمه" />{hits.map((s) => <button key={s.id} type="button" onClick={() => setWho(s)} className="mt-1.5 block w-full rounded-[18px] p-2.5 text-right" style={{ background: "var(--card)" }}><Who name={s.full_name} pic={s.avatar_url} sub={shortG(s.grade)} /></button>)}</>}</div>}</div>}
        </div>
        <div className="space-y-4">
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">هيوصلهم كده</span><div className="ip-pur rounded-[24px] p-4 text-white"><div className="flex items-start gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#EACD2C] text-[#17112B]"><K.I size={22} /></span><span className="min-w-0"><b className="block break-words text-[16.500px] font-black leading-[1.7]">{text.trim() || "نص الإشعار"}</b><span className="text-[14.500px] font-bold">دلوقتي</span></span></div></div></div>
          <div className="flex items-center justify-between gap-3 rounded-[20px] p-4" style={{ background: "var(--card)" }}><span><b className="block text-[16px] font-black">ثبّته فوق</b><span className="is-m text-[14.500px] font-bold">يفضل أول حاجة عندهم</span></span><Switch label="ثبّته" on={pin} set={setPin} /></div>
          {!edit && <div className="rounded-[20px] p-4" style={{ background: "var(--card)" }}><div className="flex items-center justify-between gap-3"><span><b className="block text-[16px] font-black">شريط فوق الموقع</b><span className="is-m text-[14.500px] font-bold">بيظهر للكل ومعاه عد تنازلي</span></span><Switch label="شريط" on={bar} set={setBar} /></div>{bar && <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="الشريط يخلص إمتى" className="ip-inp mt-3" />}{late && <span className="ip-hot mt-1 block text-[14.500px] font-extrabold">الوقت ده عدى</span>}</div>}
        </div>
      </div>
    </Sheet>
  );
}
