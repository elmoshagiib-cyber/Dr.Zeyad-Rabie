/** كورس جديد: الأساسيات بس، والمعاينة قدامك زي ما الطالب هيشوفها. بعدها على طول صفحة المحتوى */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiCheckBold, PiFlaskFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/lib/r2";
import { COURSE_CATEGORIES } from "@/lib/courseCategories";
import { reloadCore } from "@/features/instructor/ui/data";
import { Drop } from "@/features/instructor/ui/Drop";
import { Btn, Card, Chips, Field, GRADES, guard, num, Page, Pick, shortG, Switch } from "@/features/instructor/ui/kit";

const PRICES = [100, 150, 200, 300];
export function CreateCourse() {
  const go = useNavigate();
  const [title, setTitle] = useState(""), [desc, setDesc] = useState(""), [grade, setGrade] = useState(""), [cat, setCat] = useState("term1"), [price, setPrice] = useState(""), [free, setFree] = useState(false), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [up, setUp] = useState<number | undefined>(), [try_, setTry] = useState(false);
  const pic = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic); }, [pic]);
  const dirty = !!(title || desc || grade || price || file), bad = { title: title.trim() ? "" : "اكتب اسم الكورس", grade: grade ? "" : "اختار الصف", price: free || Number(price) > 0 ? "" : "اكتب السعر أو خلّيه مجاني" }, ok = !bad.title && !bad.grade && !bad.price;
  useEffect(() => { guard.on = dirty && !busy; const f = (e: BeforeUnloadEvent) => { if (guard.on) { e.preventDefault(); e.returnValue = ""; } }; window.addEventListener("beforeunload", f); return () => { guard.on = false; window.removeEventListener("beforeunload", f); }; }, [dirty, busy]);
  const setF = (v: boolean) => { setFree(v); setCat(v ? "free" : cat === "free" ? "term1" : cat); };
  const save = async () => {
    setTry(true); if (!ok || busy) return; setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser(); if (!user) throw new Error("no user");
      const { data: me, error: e0 } = await supabase.from("instructors").select("id").eq("auth_id", user.id).single(); if (e0) throw e0;
      let thumbnail = ""; if (file) { setUp(0); thumbnail = (await uploadToR2(file, "course-thumbnails", (a, b) => setUp(Math.round((a / b) * 100)))).key; }
      const { data, error } = await supabase.from("courses").insert({ teacher_id: me.id, title: title.trim(), slug: `c-${Date.now()}`, description: desc.trim(), grade, category: cat, price: free ? 0 : Number(price), thumbnail, is_free: free, is_published: false }).select("id").single();
      if (error) throw error; guard.on = false; reloadCore(); toast.success("الكورس اتعمل، ضيف أول حصة"); go(`/instructor/courses/edit/${data.id}`, { replace: true });
    } catch (e) { console.error(e); toast.error(up !== undefined ? "الصورة ماترفعتش، جرّب تاني" : "الكورس ماتعملش، جرّب تاني"); } finally { setBusy(false); setUp(undefined); }
  };
  const list = [["الاسم", !!title.trim()], ["الصف", !!grade], ["السعر", free || Number(price) > 0], ["الوصف", desc.trim().length >= 20], ["الصورة", !!file]] as const;
  return (
    <Page title="كورس جديد">
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card><div className="space-y-6">
          <Field label="اسم الكورس" bad={try_ ? bad.title : ""}><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="مثلًا: كورس الشهر الثاني" className="ip-inp" /></Field>
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">الصف</span><Chips value={grade} onChange={setGrade} items={GRADES.map((g) => [g, shortG(g)])} className="flex-wrap" />{try_ && bad.grade && <span className="ip-hot mt-1 block text-[14.500px] font-bold">{bad.grade}</span>}</div>
          <div><div className="mb-1.5 flex items-center justify-between"><span className="text-[15.500px] font-extrabold">السعر أونلاين</span><span className="flex items-center gap-2.5 text-[15.500px] font-extrabold">مجاني <Switch label="مجاني" on={free} set={setF} /></span></div>{!free && <div className="flex flex-wrap gap-2"><input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 5))} placeholder="بالجنيه" aria-label="السعر" className="ip-inp !w-[150px]" />{PRICES.map((x) => <button key={x} type="button" onClick={() => setPrice(String(x))} className={`h-[50px] rounded-[17px] px-4 text-[17px] font-black tabular-nums ${price === String(x) ? "bg-[#EACD2C] text-[#17112B]" : "ip-in"}`}>{x}</button>)}</div>}{try_ && bad.price && <span className="ip-hot mt-1 block text-[14.500px] font-bold">{bad.price}</span>}</div>
          <Field label="بيظهر في قسم" hint="القسم اللي الكورس هيبقى تحته في صفحة الصف"><Pick label="القسم" value={cat} onChange={(v) => { setCat(v); setFree(v === "free"); }} items={COURSE_CATEGORIES.map((c) => [c.value, c.label])} className="cc-pk w-full !rounded-[17px]" /></Field>
          <Field label="الوصف" hint="الطالب بيقراه قبل ما يشترك"><textarea rows={4} maxLength={600} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="هيتعلم إيه في الكورس ده؟" className="ip-inp" /></Field>
          <div><span className="mb-1.5 block text-[15.500px] font-extrabold">صورة الكورس</span><Drop image accept="image/*" pic={pic} busy={up} t="ارفع صورة" s="بالعرض، 16:9، لحد 5 ميجا" go={(f) => (f.size > 5 * 1048576 ? void toast.error("الصورة أكبر من 5 ميجا") : f.type.startsWith("image/") ? setFile(f) : void toast.error("ده مش صورة"))} clear={file ? () => setFile(null) : undefined} /></div>
        </div></Card>
        <div className="space-y-4 lg:sticky lg:top-0">
          <Card title="هيظهر للطالب كده"><div className="ip-in rounded-[22px] p-2.5"><div className="relative aspect-video overflow-hidden rounded-[16px]">{pic ? <img src={pic} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span className="ip-pur absolute inset-0 flex items-center justify-center"><PiFlaskFill size={54} className="text-[#EACD2C]" /></span>}<span className="absolute right-2.5 top-2.5 rounded-full bg-[#FFFFFF] px-3 py-1 text-[15px] font-black text-[#17112B]">{free ? "مجاني" : `${num(Number(price) || 0)} جنيه`}</span></div><b className="mt-2.5 block px-1.5 text-[18px] font-black leading-[1.6]">{title.trim() || "اسم الكورس"}</b><p className="is-m line-clamp-2 px-1.5 pb-1.5 text-[15px] font-bold leading-[1.7]">{[grade && shortG(grade), desc.trim()].filter(Boolean).join("، ") || "الصف والوصف"}</p></div></Card>
          <Card><ul className="flex flex-wrap gap-2">{list.map(([t, on]) => <li key={t} className={`flex h-10 items-center gap-2 rounded-full px-3.5 text-[15px] font-black ${on ? "bg-[#1E9A64] text-white" : "ip-in is-m"}`}>{on && <PiCheckBold size={15} />} {t}</li>)}</ul><Btn tone="pri" type="submit" I={PiArrowLeftBold} disabled={busy} className="mt-4 w-full !h-[54px]">{busy ? (up !== undefined ? "الصورة بتترفع" : "ثانية واحدة") : "كمّل وضيف المحتوى"}</Btn><p className="is-m mt-2.5 text-center text-[15px] font-bold leading-[1.7]">الكورس هيفضل مخفي لحد ما تنشره</p></Card>
        </div>
      </form>
      <style>{`.cc-pk.ip-pick--on { background: var(--in) !important; color: var(--t) !important; }`}</style>
    </Page>
  );
}
