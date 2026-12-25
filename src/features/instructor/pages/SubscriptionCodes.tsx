/** أكواد الاشتراك: تعملها، تطبعها كروت تتقص وتتباع، وتعرف كل كود مين استعمله */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowCounterClockwiseBold, PiCopyBold, PiDownloadSimpleBold, PiPlusBold, PiPrinterBold, PiProhibitBold, PiTrashBold, PiUserBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { pages } from "@/features/instructor/layout/students";
import { useCore } from "@/features/instructor/ui/data";
import { ask, Btn, Card, Chips, dmy, Empty, Fail, few, Field, GRADES, num, Page, Pick, saveCsv, Search, Sheet, shortG, Stats, Table, Tag } from "@/features/instructor/ui/kit";
import { printCards } from "@/features/instructor/ui/printCards";

type C = { id: string; code: string; course_id: string; duration_days: number; status: "active" | "used" | "expired" | "cancelled"; student_id: number | null; used_at: string | null; created_at: string; amount: number | null; courses?: { title: string } | null; students?: { full_name: string; phone: string } | null };
const ST = { active: ["جاهز", "good"], used: ["اتستعمل", "pri"], expired: ["خلص", "warn"], cancelled: ["ملغي", "bad"] } as const, codesN = (n: number) => few(n, "كود واحد", "كودين", "أكواد", "كود");
/** المفتوح = 10 سنين. الصفر كان بيخلّي الاشتراك يخلص في نفس اللحظة */
const TIMES: [string, string][] = [["30", "شهر"], ["90", "3 شهور"], ["180", "6 شهور"], ["365", "سنة"], ["3650", "مفتوح"]], time = (d: number) => TIMES.find(([k]) => Number(k) === d)?.[1] || (d ? few(d, "يوم", "يومين", "أيام", "يوم") : "مفتوح");
const AZ = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", make = () => { const c = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => AZ[x % 32]).join(""); return `${c.slice(0, 4)}-${c.slice(4)}`; };

export default function SubscriptionCodes() {
  const go = useNavigate(), [url, setUrl] = useSearchParams(), { d } = useCore();
  const [rows, setRows] = useState<C[] | null>(null), [bad, setBad] = useState(false), [q, setQ] = useState(""), [open, setOpen] = useState(false), [sel, setSel] = useState<Set<string | number>>(new Set()), [fresh, setFresh] = useState<C[] | null>(null);
  const f = url.get("f") || "", course = url.get("c") || "", put = (k: string, v: string) => { const p = new URLSearchParams(url); if (v) p.set(k, v); else p.delete(k); setUrl(p, { replace: true }); setSel(new Set()); };
  const load = useCallback(() => pages<C>((a, b) => supabase.from("subscription_codes").select("*, courses(title), students(full_name, phone)").order("created_at", { ascending: false }).order("id").range(a, b)).then((x) => { setRows(x); setBad(false); }, () => setBad(true)), []);
  useEffect(() => { load(); }, [load]);
  const base = useMemo(() => (rows || []).filter((c) => !course || c.course_id === course), [rows, course]), t = q.trim().toLowerCase(), show = base.filter((c) => (!f || c.status === f) && (!t || c.code.toLowerCase().includes(t) || (c.students?.full_name || "").includes(q.trim()) || (c.students?.phone || "").includes(t)));
  const n = (k: string) => base.filter((c) => c.status === k).length, ready = base.filter((c) => c.status === "active"), picked = (rows || []).filter((c) => sel.has(c.id));
  const title = (c: C) => (c.courses?.title || d?.courses.find((x) => x.id === c.course_id)?.title || "كورس").trim();
  const copy = (l: C[]) => navigator.clipboard.writeText(l.map((c) => c.code).join("\n")).then(() => toast.success(l.length > 1 ? `اتنسخ ${codesN(l.length)}` : "الكود اتنسخ"), () => toast.error("النسخ مانفعش"));
  const print = (l: C[]) => { const x = l.filter((c) => c.status === "active"); if (!x.length) return void toast.error("مفيش أكواد جاهزة تتطبع"); if (!printCards(x.map((c) => ({ code: c.code, title: title(c), time: time(c.duration_days), price: Number(c.amount || 0) })))) toast.error("المتصفح قفل شاشة الطباعة"); };
  const csv = (l: C[]) => saveCsv("الأكواد", ["الكود", "الكورس", "المدة", "السعر", "الحالة", "الطالب", "الموبايل", "اتعمل يوم", "اتستعمل يوم"], l.map((c) => [c.code, title(c), time(c.duration_days), Number(c.amount || 0), ST[c.status]?.[0] || c.status, c.students?.full_name || "", c.students?.phone || "", dmy(c.created_at, true), dmy(c.used_at, true)]));
  const set = async (ids: string[], status: C["status"]) => { const { error } = await supabase.from("subscription_codes").update({ status }).in("id", ids); if (error) return void toast.error("ماتحفظش، جرّب تاني"); toast.success(status === "active" ? "الكود بقى جاهز" : `اتلغى ${codesN(ids.length)}`); setSel(new Set()); load(); };
  const del = async (l: C[]) => { const used = l.filter((c) => c.status === "used").length; if (!(await ask({ t: `تمسح ${codesN(l.length)}؟`, s: used ? "الطالب اللي استعمله هيفضل مشترك، بس مش هتعرف بعد كده مين استعمله." : "مش هيشتغل مع أي طالب بعد كده.", yes: "امسح", bad: true }))) return; const { error } = await supabase.from("subscription_codes").delete().in("id", l.map((c) => c.id)); if (error) return void toast.error("المسح مانفعش"); toast.success("اتمسح"); setSel(new Set()); load(); };
  if (bad) return <Page title="أكواد الاشتراك"><Card><Fail again={load} /></Card></Page>;
  return (
    <Page title="أكواد الاشتراك" side={<><Btn tone="pri" I={PiPlusBold} onClick={() => setOpen(true)}>اعمل أكواد</Btn><Btn I={PiPrinterBold} disabled={!ready.length} onClick={() => print(sel.size ? picked : ready)}>اطبع الجاهز</Btn><Btn I={PiDownloadSimpleBold} disabled={!show.length} onClick={() => csv(show)}>إكسل</Btn></>}>
      <Stats busy={!rows} items={[{ k: "الكل", v: num(base.length), on: !f, go: () => put("f", "") }, { k: "جاهزة", v: num(n("active")), s: `بـ ${num(ready.reduce((a, c) => a + Number(c.amount || 0), 0))} جنيه`, on: f === "active", go: () => put("f", "active") }, { k: "اتستعملت", v: num(n("used")), s: `بـ ${num(base.filter((c) => c.status === "used").reduce((a, c) => a + Number(c.amount || 0), 0))} جنيه`, on: f === "used", go: () => put("f", "used") }, { k: "ملغية", v: num(n("cancelled") + n("expired")), on: f === "cancelled", go: () => put("f", "cancelled") }]} />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2.5"><Search value={q} onChange={setQ} ph="الكود أو الطالب اللي استعمله" className="min-w-[220px] flex-1 max-md:basis-full" /><Pick label="الكورس" value={course} onChange={(v) => put("c", v)} items={[["", "كل الكورسات"], ...(d?.courses || []).filter((c) => !c.is_free).map((c) => [c.id, c.title] as [string, string])]} className="max-w-[240px] max-md:max-w-none max-md:flex-1" /></div>
        <Table busy={!rows} rows={show} id={(c) => c.id} sel={sel} setSel={setSel} size={15} dim={(c) => c.status === "cancelled" || c.status === "expired"} empty={<Empty t={rows?.length ? "مفيش كود كده" : "لسه معملتش أكواد"} s={rows?.length ? undefined : "اعمل أول دفعة واطبعها كروت تتباع في السنتر"}>{!rows?.length && <Btn tone="pri" I={PiPlusBold} onClick={() => setOpen(true)}>اعمل أكواد</Btn>}</Empty>}
          cols={[
            { h: "الكود", w: "minmax(150px,1.1fr)", cell: (c) => <span className="flex items-center gap-1.5"><bdi dir="ltr" className="whitespace-nowrap text-[18px] font-black tracking-[.04em]">{c.code}</bdi><button type="button" onClick={() => copy([c])} aria-label="انسخ الكود" className="ip-dots flex max-md:hidden h-9 w-9 items-center justify-center rounded-full"><PiCopyBold size={17} /></button></span> },
            { h: "الحالة", w: "106px", sm: "end", by: (c) => c.status, cell: (c) => <Tag tone={ST[c.status]?.[1]}>{ST[c.status]?.[0] || c.status}</Tag> },
            { h: "الكورس", w: "minmax(130px,1.2fr)", sm: "bit", by: title, cell: (c) => <span className="block truncate">{title(c)}</span> },
            { h: "المدة والسعر", w: "minmax(110px,.9fr)", min: "lg", sm: "bit", by: (c) => Number(c.amount || 0), cell: (c) => <span>{time(c.duration_days)}، <b className="tabular-nums">{num(Number(c.amount || 0))}</b> جنيه</span> },
            { h: "مين استعمله", w: "minmax(130px,1.2fr)", min: "lg", sm: "bit", by: (c) => c.students?.full_name || "ي", cell: (c) => (c.students ? <button type="button" onClick={() => c.student_id && go(`/instructor/students/${c.student_id}`)} className="block max-w-full truncate text-right font-black underline-offset-4 hover:underline">{c.students.full_name}<span className="is-m block text-[14px] font-bold max-md:hidden">{dmy(c.used_at)}</span></button> : <span className="is-m max-md:hidden">لسه</span>) },
          ]}
          acts={[{ t: "انسخه", I: PiCopyBold, go: (c) => copy([c]) }, { t: "اطبعه", I: PiPrinterBold, if: (c) => c.status === "active", go: (c) => print([c]) }, { t: "افتح ملف الطالب", I: PiUserBold, if: (c) => !!c.student_id, go: (c) => go(`/instructor/students/${c.student_id}`) }, { t: "الغيه", I: PiProhibitBold, if: (c) => c.status === "active", go: (c) => set([c.id], "cancelled") }, { t: "خلّيه جاهز تاني", I: PiArrowCounterClockwiseBold, if: (c) => c.status !== "active", go: async (c) => { if (c.status !== "used" || (await ask({ t: "ترجّع كود مستعمل؟", s: `${c.students?.full_name || "الطالب"} هيفضل مشترك، وأي طالب تاني هيقدر يستعمل نفس الكود.`, yes: "رجّعه" }))) set([c.id], "active"); } }, { t: "امسحه", I: PiTrashBold, bad: true, go: (c) => del([c]) }]} />
      </Card>
      <AnimatePresence>{sel.size > 0 && <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="sticky bottom-0 z-30 mx-auto w-full max-w-[820px]"><div className="ip-ink flex flex-wrap items-center gap-2 rounded-[26px] p-3 text-white shadow-[0_18px_44px_-16px_rgba(0,0,0,.6)]"><b className="px-2 text-[16.500px] font-black">{codesN(sel.size)}</b><span className="flex flex-1 flex-wrap items-center gap-1.5">{([["اطبعهم", PiPrinterBold, () => print(picked)], ["انسخهم", PiCopyBold, () => copy(picked)], ["الغيهم", PiProhibitBold, () => set(picked.filter((c) => c.status === "active").map((c) => c.id), "cancelled")], ["امسحهم", PiTrashBold, () => del(picked)]] as const).map(([x, I, fn]) => <button key={x} type="button" onClick={fn} className="ip-bk flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-black"><I size={18} /> {x}</button>)}</span><button type="button" onClick={() => setSel(new Set())} aria-label="شيل الاختيار" className="ip-bk flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={17} /></button></div></motion.div>}</AnimatePresence>
      <AnimatePresence>{open && <New onClose={() => setOpen(false)} onDone={(l) => { setOpen(false); setFresh(l); load(); }} />}{fresh && <Sheet key="f" title={`اتعمل ${codesN(fresh.length)}`} onClose={() => setFresh(null)} foot={<><Btn tone="pri" I={PiPrinterBold} className="flex-1" onClick={() => print(fresh)}>اطبعهم كروت</Btn><Btn I={PiCopyBold} className="flex-1" onClick={() => copy(fresh)}>انسخهم</Btn></>}><ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">{fresh.map((c) => <li key={c.code} className="rounded-[15px] py-2.5 text-center text-[17px] font-black tracking-[.04em]" style={{ background: "var(--card)" }}><bdi dir="ltr">{c.code}</bdi></li>)}</ul></Sheet>}</AnimatePresence>
      <style>{`.ip-bk { background: rgba(255,255,255,.12); transition: background-color .2s; } .ip-bk:hover { background: rgba(255,255,255,.22); }`}</style>
    </Page>
  );
}

function New({ onClose, onDone }: { onClose: () => void; onDone: (l: C[]) => void }) {
  const { d } = useCore(), list = (d?.courses || []).filter((c) => !c.is_free);
  const [grade, setGrade] = useState(""), [c, setC] = useState(""), [n, setN] = useState("10"), [t, setT] = useState("30"), [sum, setSum] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const cur = list.find((x) => x.id === c), price = sum === null ? Number(cur?.price || 0) : Number(sum) || 0, count = Number(n) || 0, ok = !!c && count > 0 && count <= 500 && price > 0 && !busy, dig = (v: string, m: number) => v.replace(/[٠-٩]/g, (x) => String("٠١٢٣٤٥٦٧٨٩".indexOf(x))).replace(/\D/g, "").slice(0, m);
  const save = async () => {
    if (!ok) return; setBusy(true);
    const set = new Set<string>(); while (set.size < count) set.add(make());
    const { data, error } = await supabase.from("subscription_codes").insert([...set].map((code) => ({ code, course_id: c, duration_days: Number(t), status: "active", amount: price }))).select("*, courses(title)");
    setBusy(false); if (error) return void toast.error("الأكواد ماتعملتش، جرّب تاني"); onDone((data || []) as C[]);
  };
  return <Sheet title="أكواد جديدة" onClose={onClose} form={save} foot={<Btn tone="pri" type="submit" disabled={!ok} className="flex-1">{busy ? "ثانية واحدة" : ok ? `اعمل ${codesN(count)} بـ ${num(count * price)} جنيه` : "اعمل الأكواد"}</Btn>}><div className="space-y-5">
    {new Set(list.map((x) => x.grade)).size > 1 && <Field label="الصف"><Pick label="الصف" value={grade} onChange={setGrade} items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} className="w-full !rounded-[17px]" /></Field>}
    <Field label="الكورس"><Pick label="الكورس" value={c} onChange={(v) => { setC(v); setSum(null); }} items={[["", "اختار الكورس"], ...list.filter((x) => !grade || x.grade === grade).map((x) => [x.id, x.title] as [string, string])]} className="w-full !rounded-[17px]" /></Field>
    <div><span className="mb-1.5 block text-[15.500px] font-extrabold">الاشتراك هيقعد قد إيه؟</span><Chips value={t} onChange={setT} items={TIMES} /></div>
    <div><span className="mb-1.5 block text-[15.500px] font-extrabold">عدد الأكواد</span><div className="flex flex-wrap gap-2"><Chips value={n} onChange={setN} items={[["10", "10"], ["25", "25"], ["50", "50"], ["100", "100"]]} /><input inputMode="numeric" aria-label="عدد تاني" value={n} onChange={(e) => setN(dig(e.target.value, 3))} className="ip-inp !min-h-0 !w-[92px] text-center" style={{ height: 44 }} /></div>{count > 500 && <span className="ip-hot mt-1 block text-[14.500px] font-bold">500 كود بالكتير في المرة</span>}</div>
    <Field label="سعر الكود بالجنيه" hint="ده اللي بيتكتب في الفاتورة لما الطالب يستعمله"><input inputMode="numeric" value={sum ?? (c ? String(price || "") : "")} onChange={(e) => setSum(dig(e.target.value, 5))} className="ip-inp" /></Field>
  </div></Sheet>;
}
