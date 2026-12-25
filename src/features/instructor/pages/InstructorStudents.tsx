/** كل الطلاب: الأرقام فوق بتفلتر، والجدول بيترتب من عناوينه، وقايمة كل طالب فيها كل اللي بيتعمل عليه */
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiCopyBold, PiDownloadSimpleBold, PiPencilSimpleBold, PiProhibitBold, PiTrashBold, PiUserBold, PiUsersBold, PiWhatsappLogoBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, patchStudents, reloadStudents, seen, useStudents, type Stu } from "@/features/instructor/layout/students";
import { ago, ask, Btn, Card, dmy, Empty, few, GRADES, num, Page, Pick, saveCsv, Search, shortG, Stats, students as stu, Table, Tag, wa, Who } from "@/features/instructor/ui/kit";
import { live, paid, useCore } from "@/features/instructor/ui/data";

type F = "" | "paid" | "free" | "none" | "new" | "off";
type Row = Stu & { plan: "paid" | "free" | "none"; list: string[]; at: number };
export const isOff = (s: Stu) => !!s.is_blocked || s.status === "موقوف";
export async function setOff(ids: number[], off: boolean) {
  const v = { status: off ? "موقوف" : "نشط", is_blocked: off };
  const { error } = await supabase.from("students").update(v).in("id", ids);
  if (error) { toast.error("ماتحفظش، جرّب تاني"); return false; }
  patchStudents(ids, v); toast.success(off ? `وقفنا ${stu(ids.length)}` : `رجّعنا ${stu(ids.length)}`); return true;
}
export async function removeStudents(ids: number[], name?: string) {
  if (!(await ask({ t: name ? `تمسح ${name}؟` : `تمسح ${stu(ids.length)}؟`, s: "هيتمسح بكل بياناته ودرجاته واشتراكاته، ومش هيرجع تاني. لو عايز تمنعه من الدخول بس، وقّفه.", yes: "امسح", bad: true }))) return false;
  const { error } = await supabase.from("students").delete().in("id", ids);
  if (error) { toast.error("المسح مانفعش، جرّب تاني"); return false; }
  patchStudents(ids, null); toast.success("اتمسح"); return true;
}

export function InstructorStudents() {
  const go = useNavigate(), [url, setUrl] = useSearchParams(), all = useStudents(), { d: core } = useCore();
  const [q, setQ] = useState(url.get("q") || ""), [sel, setSel] = useState<Set<string | number>>(new Set());
  const f = (url.get("f") || "") as F, grade = url.get("g") || "", type = url.get("t") || "";
  const put = (k: string, v: string) => { const p = new URLSearchParams(url); if (v) p.set(k, v); else p.delete(k); setUrl(p, { replace: true }); setSel(new Set()); };

  const rows = useMemo<Row[]>(() => {
    const c = new Map((core?.courses || []).map((x) => [x.id, x])), by = new Map<number, { p: string[]; f: string[] }>();
    core?.subs.filter(live).forEach((s) => { const o = by.get(s.student_id) || { p: [], f: [] }, k = c.get(s.course_id); (paid(s, k) ? o.p : o.f).push(k?.title || "كورس"); by.set(s.student_id, o); });
    return (all || []).map((s) => { const o = by.get(s.id); return { ...s, plan: o?.p.length ? "paid" : o?.f.length ? "free" : "none", list: o?.p.length ? o.p : o?.f || [], at: seen(s) }; });
  }, [all, core]);
  const week = Date.now() - 7 * 864e5, is: Record<Exclude<F, "">, (s: Row) => boolean> = { paid: (s) => s.plan === "paid", free: (s) => s.plan === "free", none: (s) => s.plan === "none", new: (s) => +new Date(s.created_at || 0) > week, off: isOff };
  const base = rows.filter((s) => (!grade || s.grade === grade) && (!type || (type === "center") === (s.type === "center"))), show = base.filter((s) => (!f || is[f](s)) && (!q.trim() || match(s, q) || (s.email || "").toLowerCase().includes(q.trim().toLowerCase())));
  const n = (k: Exclude<F, "">) => num(base.filter(is[k]).length), stat = (k: F, t: string) => ({ k: t, v: k ? n(k) : num(base.length), on: f === k, go: () => put("f", k) });
  const copy = (list: string[]) => navigator.clipboard.writeText(list.join("\n")).then(() => toast.success(list.length > 1 ? `اتنسخ ${few(list.length, "رقم", "رقمين", "أرقام", "رقم")}` : "الرقم اتنسخ"), () => toast.error("النسخ مانفعش"));
  const csv = (list: Row[]) => saveCsv("الطلاب", ["الاسم", "الموبايل", "موبايل ولي الأمر", "الصف", "النوع", "المحافظة", "المدينة", "الاشتراك", "الكورسات", "الحالة", "سجّل يوم"], list.map((s) => [s.full_name, s.phone, s.parent_phone || "", s.grade, s.type === "center" ? "سنتر" : "أونلاين", s.governorate || "", s.city || "", s.plan === "paid" ? "بفلوس" : s.plan === "free" ? "مجاني" : "مفيش", s.list.join(" / "), isOff(s) ? "موقوف" : "شغال", dmy(s.created_at, true)]));
  const picked = rows.filter((s) => sel.has(s.id)), ids = picked.map((s) => s.id);

  return (
    <Page title="الطلاب" side={<Btn I={PiDownloadSimpleBold} onClick={() => csv(show)} disabled={!show.length}>نزّلهم إكسل</Btn>}>
      <Stats busy={!all || !core} items={[stat("", "الكل"), stat("paid", "مشتركين بفلوس"), stat("free", "في المجاني بس"), stat("none", "من غير اشتراك"), stat("new", "جداد الأسبوع ده"), stat("off", "موقوفين")]} />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2.5"><Search value={q} onChange={setQ} ph="الاسم أو الموبايل" className="min-w-[220px] flex-1 max-md:basis-full" /><Pick label="الصف" value={grade} onChange={(v) => put("g", v)} items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} className="max-md:flex-1" /><Pick label="النوع" value={type} onChange={(v) => put("t", v)} items={[["", "سنتر وأونلاين"], ["center", "سنتر"], ["online", "أونلاين"]]} className="max-md:flex-1" /></div>
        <Table busy={!all} rows={show} id={(s) => s.id} go={(s) => go(`/instructor/students/${s.id}`)} sel={sel} setSel={setSel} dim={isOff} first={url.get("s") === "new" ? { i: 5, up: false } : undefined}
          empty={<Empty t="مفيش طالب كده" s="غيّر البحث أو الفلاتر"><Btn onClick={() => { setQ(""); setUrl({}, { replace: true }); }}>امسح الفلاتر</Btn></Empty>}
          cols={[
            { h: "الطالب", w: "minmax(170px,1.7fr)", by: (s) => s.full_name, cell: (s) => <Who name={s.full_name} pic={s.avatar_url} sub={<bdi dir="ltr">{s.phone}</bdi>} /> },
            { h: "الصف", min: "lg", sm: "bit", by: (s) => GRADES.indexOf(s.grade), cell: (s) => shortG(s.grade) },
            { h: "النوع", w: "92px", min: "lg", sm: "bit", by: (s) => s.type, cell: (s) => (s.type === "center" ? "سنتر" : "أونلاين") },
            { h: "الاشتراك", w: "minmax(100px,1.1fr)", sm: "bit", by: (s) => ({ paid: 0, free: 1, none: 2 })[s.plan], cell: (s) => <span className="flex min-w-0 items-center gap-2">{isOff(s) ? <Tag tone="bad">موقوف</Tag> : <Tag tone={s.plan === "paid" ? "good" : s.plan === "free" ? "warn" : "mute"}>{s.plan === "paid" ? few(s.list.length, "كورس", "كورسين", "كورسات", "كورس") : s.plan === "free" ? "المجاني" : "مفيش"}</Tag>}</span> },
            { h: "آخر دخول", w: "minmax(100px,.9fr)", sm: "bit", by: (s) => s.at, cell: (s) => <span className={s.at ? "" : "is-m"}>{s.at ? ago(new Date(s.at).toISOString()) : "ولا مرة"}</span> },
            { h: "سجّل", w: "minmax(90px,.8fr)", min: "xl", sm: "hide", by: (s) => +new Date(s.created_at || 0), cell: (s) => <span className="is-m">{dmy(s.created_at)}</span> },
          ]}
          acts={[
            { t: "افتح ملفه", I: PiUserBold, go: (s) => go(`/instructor/students/${s.id}`) }, { t: "واتساب الطالب", I: PiWhatsappLogoBold, go: (s) => window.open(wa(s.phone), "_blank") }, { t: "واتساب ولي الأمر", I: PiUsersBold, if: (s) => !!s.parent_phone, go: (s) => window.open(wa(s.parent_phone!), "_blank") }, { t: "انسخ الرقم", I: PiCopyBold, go: (s) => copy([s.phone]) }, { t: "عدّل بياناته", I: PiPencilSimpleBold, go: (s) => go(`/instructor/students/edit/${s.id}`) },
            { t: "وقّفه", I: PiProhibitBold, if: (s) => !isOff(s), go: async (s) => { if (await ask({ t: `توقف ${s.full_name}؟`, s: "مش هيقدر يدخل المنصة لحد ما ترجّعه، وبياناته هتفضل زي ما هي.", yes: "وقّفه", bad: true })) setOff([s.id], true); } }, { t: "رجّعه", I: PiUserBold, if: isOff, go: (s) => setOff([s.id], false) }, { t: "امسحه", I: PiTrashBold, bad: true, go: (s) => removeStudents([s.id], s.full_name) },
          ]} />
      </Card>
      <AnimatePresence>{sel.size > 0 && <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="sticky bottom-0 z-30 mx-auto w-full max-w-[860px]"><div className="ip-ink flex flex-wrap items-center gap-2 rounded-[26px] p-3 text-white shadow-[0_18px_44px_-16px_rgba(0,0,0,.6)]"><b className="px-2 text-[16.500px] font-black">{stu(sel.size)}</b><span className="flex flex-1 flex-wrap items-center gap-1.5">{([["انسخ أرقامهم", PiCopyBold, () => copy(picked.map((s) => s.phone))], ["إكسل", PiDownloadSimpleBold, () => csv(picked)], ["وقّفهم", PiProhibitBold, async () => { if (await ask({ t: `توقف ${stu(ids.length)}؟`, s: "مش هيقدروا يدخلوا المنصة لحد ما ترجّعهم.", yes: "وقّفهم", bad: true }) && (await setOff(ids, true))) setSel(new Set()); }], ["امسحهم", PiTrashBold, async () => { if (await removeStudents(ids)) { setSel(new Set()); reloadStudents(); } }]] as const).map(([t, I, fn]) => <button key={t} type="button" onClick={fn} className="ip-bk flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-black"><I size={18} /> {t}</button>)}</span><button type="button" onClick={() => setSel(new Set())} aria-label="شيل الاختيار" className="ip-bk flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={17} /></button></div></motion.div>}</AnimatePresence>
      <style>{`.ip-bk { background: rgba(255,255,255,.12); transition: background-color .2s; } .ip-bk:hover { background: rgba(255,255,255,.22); }`}</style>
    </Page>
  );
}
