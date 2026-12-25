/** تعديل بيانات طالب */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { PiArrowRightBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { EGYPT_CITIES } from "@/data/egyptCities";
import { patchStudents } from "@/features/instructor/layout/students";
import { Bones, Btn, Card, Chips, Empty, Field, GRADES, Page, Pick, shortG, Switch } from "@/features/instructor/ui/kit";

type V = { full_name: string; phone: string; parent_phone: string; grade: string; governorate: string; city: string; type: string; is_blocked: boolean };
const dig = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 11), okPhone = (s: string) => /^01[0125]\d{8}$/.test(s);

export function EditStudent() {
  const { id } = useParams(), go = useNavigate();
  const [v, setV] = useState<V | null>(null), [old, setOld] = useState<V | null>(null), [lost, setLost] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { supabase.from("students").select("*").eq("id", id).single().then(({ data }) => { if (!data) return setLost(true); const x = { full_name: data.full_name || "", phone: data.phone || "", parent_phone: data.parent_phone || "", grade: data.grade || "", governorate: data.governorate || "", city: data.city || "", type: data.type === "center" ? "center" : "online", is_blocked: !!data.is_blocked }; setV(x); setOld(x); }); }, [id]);
  const set = (x: Partial<V>) => setV((o) => o && { ...o, ...x }), dirty = JSON.stringify(v) !== JSON.stringify(old);
  const e = v && { name: v.full_name.trim().split(/\s+/).length < 2 ? "اكتب الاسم اتنين على الأقل" : "", phone: okPhone(v.phone) ? "" : "الرقم مش مظبوط", parent: !v.parent_phone || okPhone(v.parent_phone) ? "" : "الرقم مش مظبوط" }, ok = !!v && !!e && !e.name && !e.phone && !e.parent && !!v.grade && dirty && !busy;
  const save = async () => {
    if (!ok || !v) return; setBusy(true);
    const row = { ...v, full_name: v.full_name.trim().replace(/\s+/g, " "), city: v.city || null, status: v.is_blocked ? "موقوف" : "نشط" };
    const { data, error } = await supabase.from("students").update(row).eq("id", id).select("id");
    setBusy(false);
    if (error || !data?.length) return void toast.error(error?.code === "23505" ? "الرقم ده مسجّل لطالب تاني" : "ماتحفظش، جرّب تاني");
    patchStudents([Number(id)], row); toast.success("البيانات اتحفظت"); go(`/instructor/students/${id}`);
  };
  if (lost) return <Page title="تعديل البيانات"><Card><Empty t="الطالب ده مش موجود"><Btn tone="pri" onClick={() => go("/instructor/students")}>كل الطلاب</Btn></Empty></Card></Page>;
  const cities = v ? EGYPT_CITIES[v.governorate] || [] : [];
  return (
    <Page title="تعديل البيانات" sub={old?.full_name} side={<Btn I={PiArrowRightBold} onClick={() => go(`/instructor/students/${id}`)}>ملف الطالب</Btn>}>
      {!v || !e ? <Card><Bones n={4} h={84} /></Card> : <form onSubmit={(x) => { x.preventDefault(); save(); }} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card title="بياناته"><div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2"><Field label="الاسم" bad={e.name}><input value={v.full_name} maxLength={80} onChange={(x) => set({ full_name: x.target.value })} className="ip-inp" /></Field></div>
          <Field label="موبايل الطالب" bad={e.phone} hint={old && v.phone !== old.phone ? "الرقم بيتغيّر في بياناته بس. الدخول هيفضل بالرقم القديم." : undefined}><input dir="ltr" inputMode="tel" value={v.phone} onChange={(x) => set({ phone: dig(x.target.value) })} className="ip-inp text-right" /></Field>
          <Field label="موبايل ولي الأمر" bad={e.parent}><input dir="ltr" inputMode="tel" value={v.parent_phone} onChange={(x) => set({ parent_phone: dig(x.target.value) })} className="ip-inp text-right" /></Field>
          <Field label="المحافظة"><Pick label="المحافظة" value={v.governorate} onChange={(x) => set({ governorate: x, city: "" })} className="ip-plain w-full !rounded-[17px]" items={[["", "مش محددة"], ...[...new Set([...Object.keys(EGYPT_CITIES), v.governorate].filter(Boolean))].map((x) => [x, x] as [string, string])]} /></Field>
          <Field label="المدينة أو المركز"><Pick label="المدينة" value={v.city} onChange={(x) => set({ city: x })} className="ip-plain w-full !rounded-[17px]" items={[["", "مش محددة"], ...[...new Set([...cities, v.city].filter(Boolean))].map((x) => [x, x] as [string, string])]} /></Field>
        </div></Card>
        <Card title="حسابه"><div className="space-y-5"><Field label="الصف"><Pick label="الصف" value={v.grade} onChange={(x) => set({ grade: x })} className="ip-plain w-full !rounded-[17px]" items={GRADES.map((g) => [g, shortG(g)])} /></Field>
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">بيحضر فين؟</span><Chips value={v.type} onChange={(x) => set({ type: x })} items={[["center", "سنتر"], ["online", "أونلاين"]]} /></div>
          <div className="ip-in flex items-center justify-between gap-4 rounded-[20px] p-4"><span><b className="block text-[16.500px] font-black leading-[1.6]">{v.is_blocked ? "موقوف" : "يقدر يدخل المنصة"}</b><span className="is-m text-[15px] font-bold leading-[1.7]">{v.is_blocked ? "مش هيقدر يدخل لحد ما ترجّعه" : "اقفله لو عايز توقفه مؤقتًا"}</span></span><Switch label="يقدر يدخل" on={!v.is_blocked} set={(x) => set({ is_blocked: !x })} /></div>
          <Btn tone="pri" type="submit" disabled={!ok} className="w-full !h-[54px]">{busy ? "ثانية واحدة" : dirty ? "احفظ" : "مفيش تعديل"}</Btn></div></Card>
      </form>}
      <style>{`.ip-plain.ip-pick--on { background: var(--in) !important; color: var(--t) !important; }`}</style>
    </Page>
  );
}
