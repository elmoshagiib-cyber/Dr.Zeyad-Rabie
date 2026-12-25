/** اشتراك طالب في كورس أو تجديده من إيد المستر، ومعاه فاتورة لو فيه فلوس اتدفعت */
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabase";
import { match, useStudents, type Stu } from "@/features/instructor/layout/students";
import { DAY, reloadCore, useCore, type Sub } from "@/features/instructor/ui/data";
import { Btn, Chips, dmy, Field, num, Pick, Search, Sheet, shortG, Who } from "@/features/instructor/ui/kit";

/** رقم الفاتورة اللي بعد آخر واحدة */
async function nextInvoice() {
  const { data } = await supabase.from("subscription_payments").select("invoice_number").like("invoice_number", "INV-%").order("invoice_number", { ascending: false }).limit(1);
  const n = parseInt(String(data?.[0]?.invoice_number || "").replace(/\D/g, ""), 10) || 0;
  return `INV-${String(n + 1).padStart(5, "0")}`;
}
export async function subscribe(a: { s: Stu; course: string; days: number; amount: number; method: string; from?: string }) {
  const { data: old, error: e0 } = await supabase.from("student_courses").select("id, active, expires_at, subscription_type").eq("student_id", a.s.id).eq("course_id", a.course).order("id", { ascending: false }).limit(1);
  if (e0) throw e0;
  const row = (old as { id: number; active: boolean; expires_at: string | null; subscription_type: string | null }[] | null)?.[0], now = Date.now();
  // لسه شغال؟ المدة الجديدة بتتضاف على اللي فاضل، فالطالب مايخسرش أيام
  const start = row?.active && row.expires_at ? Math.max(now, +new Date(row.expires_at)) : now, end = a.days ? new Date(start + a.days * DAY).toISOString() : null;
  const v = { active: true, expires_at: end, subscription_type: a.amount > 0 ? "كود اشتراك" : "إداري" };
  const { data, error } = row ? await supabase.from("student_courses").update(v).eq("id", row.id).select("id") : await supabase.from("student_courses").insert({ student_id: a.s.id, course_id: a.course, ...v }).select("id");
  if (error || !data?.length) throw error || new Error("no row");
  if (a.amount > 0) {
    const pay = { student_id: a.s.id, course_id: a.course, student_type: a.s.type === "center" ? "center" : "online", subscription_type: "monthly", amount: a.amount, payment_method: a.method, payer_phone: a.from?.trim() || null, payment_status: "verified", payment_verified_at: new Date().toISOString(), subscription_start_date: new Date().toISOString().slice(0, 10), subscription_end_date: (end || new Date(now + 3650 * DAY).toISOString()).slice(0, 10), notes: "المستر ضافه بإيده" };
    for (let i = 0; ; i++) { const { error } = await supabase.from("subscription_payments").insert({ ...pay, invoice_number: await nextInvoice() }); if (!error) break; if (error.code === "23505" && i < 3) continue;
      // الفاتورة مانفعتش؟ نرجّع الاشتراك زي ما كان، عشان المحاولة التانية ماتبقاش شهرين
      if (row) await supabase.from("student_courses").update({ active: row.active, expires_at: row.expires_at, subscription_type: row.subscription_type }).eq("id", row.id); else await supabase.from("student_courses").delete().eq("id", data[0].id);
      throw error; }
  }
  await supabase.from("students").update({ subscription_status: "active", subscription_end_date: end }).eq("id", a.s.id);
  await reloadCore();
  return end;
}
export async function stopSub(id: number, active: boolean) {
  const { data, error } = await supabase.from("student_courses").update({ active }).eq("id", id).select("id");
  if (error || !data?.length) { toast.error("ماتحفظش، جرّب تاني"); return false; }
  await reloadCore(); toast.success(active ? "الاشتراك رجع يشتغل" : "الاشتراك اتوقف"); return true;
}

export function SubSheet({ student, course, sub, onClose, onDone }: { student?: Stu; course?: string; sub?: Sub; onClose: () => void; onDone?: () => void }) {
  const all = useStudents(), { d } = useCore();
  const [s, setS] = useState<Stu | undefined>(student), [q, setQ] = useState(""), [c, setC] = useState(course || sub?.course_id || ""), [days, setDays] = useState("30"), [until, setUntil] = useState(""), [sum, setSum] = useState<string | null>(null), [way, setWay] = useState("vodafone_cash"), [from, setFrom] = useState(""), [busy, setBusy] = useState(false);
  const list = useMemo(() => (d?.courses || []).filter((x) => !s || x.grade === s.grade || x.id === c), [d, s, c]), cur = d?.courses.find((x) => x.id === c), price = Number(cur?.is_free ? 0 : cur?.price || 0), amount = sum === null ? price : Number(sum) || 0;
  const mine = s && d?.subs.find((x) => x.student_id === s.id && x.course_id === c && x.active && x.expires_at && +new Date(x.expires_at) > Date.now());
  const n = days === "date" ? Math.max(0, Math.ceil((+new Date(until + "T23:59:59") - (mine ? +new Date(mine.expires_at!) : Date.now())) / DAY)) : Number(days), end = n ? new Date((mine ? +new Date(mine.expires_at!) : Date.now()) + n * DAY) : null, ok = !!s && !!c && !busy && (days !== "date" || (!!until && n > 0));
  const hits = q.trim() ? (all || []).filter((x) => match(x, q)).slice(0, 6) : [];
  const save = async () => { if (!ok) return; setBusy(true); try { await subscribe({ s: s!, course: c, days: n, amount, method: way, from }); toast.success(`${s!.full_name.split(" ")[0]} اشترك في ${cur?.title}`); onDone?.(); onClose(); } catch (e) { console.error(e); toast.error("الاشتراك ماتحفظش. اتأكد من النت وجرّب تاني"); } finally { setBusy(false); } };
  return (
    <Sheet title={mine ? "تجديد اشتراك" : "اشتراك لطالب"} onClose={onClose} form={save} foot={<><Btn tone="pri" type="submit" disabled={!ok} className="flex-1">{busy ? "ثانية واحدة" : amount > 0 ? `سجّل الاشتراك بـ ${num(amount)} جنيه` : ok ? "سجّله من غير فلوس" : "سجّل الاشتراك"}</Btn></>}>
      <div className="space-y-5">
        {!s ? <div><Search value={q} onChange={setQ} ph="اسم الطالب أو رقمه" className="!h-[52px]" /><ul className="mt-2 space-y-1">{hits.map((x) => <li key={x.id}><button type="button" onClick={() => setS(x)} className="ip-opt w-full rounded-[18px] p-2.5 text-right"><Who name={x.full_name} pic={x.avatar_url} sub={`${shortG(x.grade)}، ${x.phone}`} /></button></li>)}{q.trim() && all && !hits.length && <li className="is-m py-5 text-center text-[16px] font-bold">مفيش طالب بالاسم أو الرقم ده</li>}</ul></div>
          : <div className="ip-opt ip-opt--on flex items-center justify-between gap-3 rounded-[20px] p-3"><Who name={s.full_name} pic={s.avatar_url} sub={`${shortG(s.grade)}، ${s.type === "center" ? "سنتر" : "أونلاين"}`} />{!student && <Btn small onClick={() => setS(undefined)}>غيّره</Btn>}</div>}
        {s && <>
          <Field label="الكورس"><Pick label="الكورس" value={c} onChange={(v) => { setC(v); setSum(null); }} className="w-full !rounded-[17px]" items={[["", "اختار الكورس"], ...list.map((x) => [x.id, `${x.title}${x.is_free ? " (مجاني)" : ""}`] as [string, string])]} /></Field>
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">المدة</span><Chips value={days} onChange={setDays} items={[["30", "شهر"], ["90", "3 شهور"], ["180", "6 شهور"], ["0", "مفتوح"], ["date", "ليوم معين"]]} />{days === "date" && <input type="date" value={until} min={new Date().toLocaleDateString("en-CA")} onChange={(e) => setUntil(e.target.value)} aria-label="بيخلص يوم" className="ip-inp mt-2" />}{c && <p className="is-m mt-2 text-[15px] font-bold leading-[1.7]">{end ? `هيخلص ${dmy(end.toISOString(), true)}${mine ? "، بعد ما ضفنا الأيام اللي فاضلاله" : ""}` : days === "date" ? "اختار اليوم" : "مش هيخلص"}</p>}</div>
          <Field label="دفع كام؟" hint="اكتب 0 لو مجاني، ومش هتتعمله فاتورة"><input inputMode="numeric" value={sum ?? (c ? String(price) : "")} onChange={(e) => setSum(e.target.value.replace(/[٠-٩]/g, (x) => String("٠١٢٣٤٥٦٧٨٩".indexOf(x))).replace(/\D/g, "").slice(0, 6))} placeholder="المبلغ بالجنيه" className="ip-inp" /></Field>
          {amount > 0 && <div className="grid gap-4 sm:grid-cols-2"><div><span className="mb-1.5 block text-[15.500px] font-extrabold">دفع إزاي؟</span><Chips value={way} onChange={setWay} items={[["vodafone_cash", "فودافون كاش"], ["instapay", "إنستاباي"]]} /></div><Field label="الرقم اللي حوّل منه"><input inputMode="tel" dir="ltr" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="مش لازم" className="ip-inp text-right" /></Field></div>}
        </>}
      </div>
      <style>{`.ip-opt { background: var(--card); } .ip-opt:not(.ip-opt--on):hover { background: var(--hov); }`}</style>
    </Sheet>
  );
}
