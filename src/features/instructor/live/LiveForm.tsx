/** إنشاء وتعديل بث مباشر، وجنبه كارت الطالب بيتغير مع الكتابة */
import { useState } from "react";
import toast from "react-hot-toast";
import { PiCheckCircleFill, PiEyeBold, PiWarningFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/lib/r2";
import { useApp } from "@/context/AppContext";
import { Drop } from "@/features/instructor/ui/Drop";
import { useCore } from "@/features/instructor/ui/data";
import { ask, Btn, Chips, Field, GRADES, Pick, Sheet, shortG, Switch } from "@/features/instructor/ui/kit";
import { LiveCard } from "@/features/live/LiveCard";
import { videoId } from "@/features/live/player";
import { api, pic, say, tick, type Card } from "@/features/live/store";
import { patchRow, shrink, type Row, type Yt } from "./data";

const pad = (n: number) => String(n).padStart(2, "0"), day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** بكرة الساعة 8 بالليل */
const soon = () => { const d = new Date(Date.now() + 864e5); d.setHours(20, 0, 0, 0); return d; };
export const asCard = (r: Partial<Row>, teacher: string, course: string | null = null, avatar: string | null = null): Card => ({ id: r.id || "x", title: r.title || "عنوان الحصة", details: r.details || null, grade: r.grade || "", cover: r.cover || null, starts_at: r.starts_at || soon().toISOString(), minutes: r.minutes || 90, status: r.status || "scheduled", started_at: null, ended_at: null, course, course_id: r.course_id || null, teacher: { name: teacher, pic: avatar } });

const Line = ({ t, s, on, set }: { t: string; s?: string; on: boolean; set: (v: boolean) => void }) => <div className="ip-field2 flex items-center gap-4 rounded-[20px] p-3.5"><span className="min-w-0 flex-1"><b className="block text-[16.500px] font-black leading-[1.6]">{t}</b>{s && <span className="is-m block text-[14.500px] font-bold leading-[1.6]">{s}</span>}</span><Switch on={on} set={set} label={t} /></div>;

export function LiveForm({ d, yt, onClose, onSaved, onPreview }: { d: Partial<Row>; yt: Yt | null; onClose: () => void; onSaved: (id: string) => void; onPreview: (c: Partial<Row>) => void }) {
  const { user } = useApp(), { d: core } = useCore(), at = d.starts_at ? new Date(d.starts_at) : soon(), edit = !!d.id, live = d.status === "live", linked = !!yt?.channel;
  const [title, setTitle] = useState(d.title || ""), [details, setDetails] = useState(d.details || ""), [grade, setGrade] = useState(d.grade || GRADES[0]), [course, setCourse] = useState(d.course_id || ""), [cover, setCover] = useState(d.cover || ""), [up, setUp] = useState<number>(), [date, setDate] = useState(day(at)), [hour, setHour] = useState(time(at)), [len, setLen] = useState(String(d.minutes || 90));
  const [how, setHow] = useState<"auto" | "link">(edit ? (d.managed ? "auto" : "link") : linked ? "auto" : "link"), [link, setLink] = useState(d.video_ref && !d.managed ? `https://youtu.be/${d.video_ref}` : ""), [seen, setSeen] = useState<{ v: string; ok: boolean | null; title?: string; why?: string } | null>(null);
  const [chat, setChat] = useState(d.comments_on ?? true), [bell, setBell] = useState(d.notify ?? true), [hide, setHide] = useState(d.hide_after ?? false), [busy, setBusy] = useState(false);
  const starts = new Date(`${date}T${hour}`), okTime = !Number.isNaN(+starts), past = okTime && +starts < Date.now() - 60000, vid = videoId(link), badLink = how === "link" && !!link.trim() && !vid, mins = Number(len), courses = (core?.courses || []).filter((c) => !c.grade || c.grade === grade);
  const moved = edit && okTime && Math.abs(+starts - +at) > 59000, ok = title.trim().length > 1 && okTime && !badLink && mins >= 10 && mins <= 600 && up === undefined && !busy && (live || !past || (edit && !moved));
  const now: Partial<Row> = { ...d, title: title.trim(), details: details.trim() || null, grade, course_id: course || null, cover: cover || null, starts_at: okTime ? starts.toISOString() : at.toISOString(), minutes: mins || 90, status: d.status || "scheduled" };
  const check = async (v: string | null) => { if (!v || seen?.v === v) return; try { const r = await api("youtube", { do: "check", video: v }); setSeen({ v, ...r }); } catch { setSeen({ v, ok: null }); } };
  const put = async (f: File) => { if (!f.type.startsWith("image/")) return void toast.error("اختار صورة"); setUp(0); try { const x = await uploadToR2(await shrink(f), "course-thumbnails", (a, b) => setUp(Math.round((a / b) * 100))); setCover(x.key); } catch (e) { toast.error((e as Error).message || "الصورة ماترفعتش"); } finally { setUp(undefined); } };
  const save = async () => {
    if (!ok) return;
    if (moved && !live && !(await ask({ t: "تغيّر الميعاد؟", s: bell ? "الطلاب هيوصلهم إشعار بالميعاد الجديد." : "الطلاب اللي داسوا «ذكرني» هيوصلهم إشعار.", yes: "غيّره" }))) return;
    setBusy(true);
    try {
      const v: Partial<Row> = { title: title.trim(), details: details.trim() || null, grade, course_id: course || null, cover: cover || null, minutes: mins, comments_on: chat, notify: bell, hide_after: hide, ...(live ? {} : { starts_at: starts.toISOString() }) };
      // اتحوّل من بث المنصة لرابط بإيده: البث القديم بيتشال من يوتيوب
      if (edit && d.managed && how === "link") { await api("youtube", { do: "cancel", id: d.id }); v.managed = false; }
      if (how === "link") Object.assign(v, { video_ref: vid, managed: false, auto_status: !!vid && linked });
      let id = d.id;
      if (edit) await patchRow(d.id!, v);
      else {
        const { data: { session } } = await supabase.auth.getSession(), { data: me } = await supabase.from("instructors").select("id").eq("auth_id", session?.user.id || "").maybeSingle();
        const { data, error } = await supabase.from("live_sessions").insert({ ...v, teacher_id: me?.id ?? null }).select("id").single(); if (error || !data) throw error || new Error("none"); id = data.id;
      }
      tick();
      if (how === "auto") {
        try { if (edit && d.managed) await api("youtube", { do: "update", id }); else await api("youtube", { do: "create", id }); }
        catch (e) { toast.error(`الحصة اتحفظت، بس يوتيوب: ${say(e)}`, { duration: 7000 }); return onSaved(id!); }
      }
      toast.success(edit ? "التعديل اتحفظ" : "الحصة اتحددت"); onSaved(id!);
    } catch (e) { console.error(e); toast.error((e as { code?: string })?.code === "42P01" ? "شغّل ملف قاعدة البيانات الأول" : say(e)); setBusy(false); }
  };
  return (
    <Sheet wide title={edit ? "تعديل البث" : "بث مباشر جديد"} onClose={onClose} form={save} foot={<><Btn tone="pri" type="submit" disabled={!ok} className="flex-1">{busy ? "ثانية واحدة" : edit ? "احفظ التعديل" : "حدد الحصة"}</Btn><Btn I={PiEyeBold} onClick={() => onPreview(now)}>معاينة</Btn></>}>
      <div className="space-y-5">
        <div className="pointer-events-none select-none" aria-label="شكل الكارت عند الطالب"><LiveCard s={asCard(now, user?.name || "زياد ربيع")} demo top /></div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-5">
            <Field label="عنوان الحصة"><input data-first="" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="مثلًا: مراجعة الباب الأول كامل" className="ip-inp" /></Field>
            <Field label="هتشرح إيه؟" hint="بيظهر للطالب قبل الحصة"><textarea value={details} maxLength={1500} rows={4} onChange={(e) => setDetails(e.target.value)} placeholder="مش لازم" className="ip-inp" /></Field>
            <Field label="الصف"><Pick label="الصف" value={grade} onChange={(g) => { setGrade(g); setCourse(""); }} items={GRADES.map((g) => [g, shortG(g)])} className="lf-pk w-full !rounded-[17px]" /></Field>
            <Field label="الكورس" hint="اسمه بيظهر تحت الفيديو. الحصة مجانية لكل الصف"><Pick label="الكورس" value={course} onChange={setCourse} items={[["", "من غير كورس"], ...courses.map((c) => [c.id, c.title] as [string, string])]} className="lf-pk w-full !rounded-[17px]" /></Field>
          </div>
          <div className="space-y-5">
            {!live && <div className="grid grid-cols-2 gap-3"><Field label="اليوم" bad={past && (!edit || moved) ? "الميعاد ده عدّى" : undefined}><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="ip-inp" /></Field><Field label="الساعة"><input type="time" value={hour} onChange={(e) => setHour(e.target.value)} className="ip-inp" /></Field></div>}
            <div><span className="mb-1.5 block text-[15.500px] font-extrabold">المدة المتوقعة</span><Chips value={len} onChange={setLen} className="flex-wrap" items={[["60", "ساعة"], ["90", "ساعة ونص"], ["120", "ساعتين"], ["180", "3 ساعات"], ...(["60", "90", "120", "180"].includes(len) ? [] : [[len, `${len} دقيقة`] as [string, string]])]} /></div>
            <div><span className="mb-1.5 block text-[15.500px] font-extrabold">صورة الغلاف</span><Drop image accept="image/*" t="ارفع صورة" s="بالعرض، ومن غيرها هيظهر شكل المنصة" go={put} pic={pic(cover)} busy={up} clear={() => setCover("")} /></div>
          </div>
        </div>
        <div><span className="mb-1.5 block text-[15.500px] font-extrabold">البث على يوتيوب</span>
          <Chips value={how} onChange={(v) => (v === "auto" && !linked && !d.managed ? toast("اربط قناة يوتيوب الأول من «تجهيز البث»") : setHow(v))} items={[["auto", "المنصة تعمله لوحدها"], ["link", "هحط الرابط بإيدي"]]} />
          {how === "auto" ? <p className="is-m mt-2 text-[15px] font-bold leading-[1.7]">{d.managed ? "البث معمول على قناتك. أي تعديل في العنوان أو الميعاد بيتعدّل هناك كمان." : `هيتعمل على قناة «${yt?.channel?.title || ""}» غير مدرج، يعني محدش يلاقيه بالبحث.`}</p>
            : <div className="mt-2.5"><input dir="ltr" value={link} onChange={(e) => { setLink(e.target.value); setSeen(null); }} onBlur={() => check(vid)} placeholder="https://youtube.com/live/..." aria-label="رابط بث يوتيوب" className="ip-inp text-left" />
              <p className={`mt-1.5 flex items-start gap-1.5 text-[15px] font-bold leading-[1.7] ${badLink || seen?.ok === false ? "ip-hot" : seen?.ok ? "ip-good" : "is-m"}`}>{badLink ? "الرابط ده مش رابط يوتيوب" : seen?.ok === false ? <><PiWarningFill size={18} className="mt-1 shrink-0" />{seen.why === "private" ? "الفيديو خاص أو العرض برّه يوتيوب مقفول. خليه «غير مدرج» وفعّل السماح بالتضمين" : "يوتيوب مش لاقي الفيديو ده"}</> : seen?.ok ? <><PiCheckCircleFill size={18} className="mt-1 shrink-0" />{seen.title || "الرابط شغال"}</> : "تقدر تسيبه فاضي دلوقتي وتحطه قبل الحصة"}</p></div>}
        </div>
        <div className="grid gap-2.5 md:grid-cols-2"><Line t="التعليقات" s="تقدر تقفلها وتفتحها وقت الحصة" on={chat} set={setChat} /><Line t="إشعار للطلاب" s="حصة جديدة، قبلها بربع ساعة، ولما تبدأ" on={bell} set={setBell} /><Line t="إخفاء الحصة بعد ما تخلص" s="ومن غيره الملفات بتفضل عند الطالب" on={hide} set={setHide} /></div>
      </div>
      <style>{`.lf-pk.ip-pick--on { background: var(--card) !important; color: var(--t) !important; } .ip-field2 { background: var(--card); } html.dark :is(.lf-pk.ip-pick--on, .ip-field2) { background: #26262C !important; }`}</style>
    </Sheet>
  );
}
