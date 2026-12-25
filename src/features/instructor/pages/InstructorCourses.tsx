/** الكورسات: كل كورس بغلافه وأرقامه، والنشر والتعديل من نفس الكارت */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowSquareOutBold, PiCopySimpleBold, PiFlaskFill, PiGearSixBold, PiLinkBold, PiPencilSimpleBold, PiPlusBold, PiStarBold, PiStarFill, PiTrashBold, PiUsersThreeFill, PiWarningFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { live, reloadCore, useCore } from "@/features/instructor/ui/data";
import { ask, Bar, Btn, Card, Chips, Empty, EASE, Fail, few, GRADES, Menu, num, Page, pc, Pick, Search, shortG, students as stu, Switch } from "@/features/instructor/ui/kit";

type Item = { id: string; type: string; title: string; is_visible: boolean | null };
type C = { id: string; slug: string | null; title: string; description: string | null; thumbnail: string | null; grade: string; price: number; is_free: boolean; is_published: boolean; is_hidden: boolean; is_featured: boolean; created_at: string; course_sections: { id: string; course_items: Item[] }[] } & Record<string, unknown>;

export function InstructorCourses() {
  const go = useNavigate(), { d } = useCore();
  const [rows, setRows] = useState<C[] | null>(null), [bad, setBad] = useState(false), [q, setQ] = useState(""), [tab, setTab] = useState<"all" | "on" | "off">("all"), [grade, setGrade] = useState("");
  const load = useCallback(async () => { const { data, error } = await supabase.from("courses").select("*, course_sections(id, course_items(id, type, title, is_visible))").order("created_at", { ascending: false }); if (error) return setBad(true); setRows((data || []) as C[]); setBad(false); }, []);
  useEffect(() => { load(); }, [load]);
  const info = useMemo(() => { const m = new Map<string, { n: number; see: number }>(); (rows || []).forEach((c) => { const on = new Set((d?.subs || []).filter((s) => s.course_id === c.id && live(s)).map((s) => s.student_id)), vids = c.course_sections?.flatMap((s) => s.course_items || []).filter((i) => i.type === "video").length || 0, sum = (d?.prog || []).filter((p) => p.course_id === c.id && on.has(p.student_id)).reduce((a, p) => a + Math.min(100, p.progress_percent), 0); m.set(c.id, { n: on.size, see: on.size && vids ? Math.round(sum / (on.size * vids)) : 0 }); }); return m; }, [rows, d]);
  const upd = async (c: C, v: Partial<C>, say: string) => { const { data, error } = await supabase.from("courses").update(v).eq("id", c.id).select("id"); if (error || !data?.length) return void toast.error("ماتحفظش، جرّب تاني"); setRows((r) => (r || []).map((x) => (x.id === c.id ? { ...x, ...v } : x))); toast.success(say); reloadCore(); };
  const link = (c: C) => `${location.origin.replace("//admin.", "//www.")}/courses/${c.id}`;
  const copy = async (c: C) => {
    if (!(await ask({ t: "تعمل نسخة منه؟", s: "هتتنسخ الأقسام والفيديوهات والملفات. الامتحانات والواجبات مش بتتنسخ، والنسخة هتبقى مخفية لحد ما تنشرها.", yes: "انسخه" }))) return;
    const t = toast.loading("بننسخ الكورس");
    try {
      const { id: _i, created_at: _c, updated_at: _u, course_sections: _s, students_count: _n, rating: _r, ...rest } = c as C & Record<string, unknown>;
      const { data: n, error } = await supabase.from("courses").insert({ ...rest, slug: `c-${Date.now()}`, title: `${c.title.trim()} (نسخة)`, is_published: false, is_featured: false }).select("id").single(); if (error || !n) throw error;
      const { data: secs } = await supabase.from("course_sections").select("*, course_items(*)").eq("course_id", c.id).order("sort_order");
      for (const s of (secs || []) as Record<string, any>[]) { // eslint-disable-line @typescript-eslint/no-explicit-any
        const { id: _a, created_at: _b, updated_at: _d, course_items: items, ...sec } = s, { data: x, error: e } = await supabase.from("course_sections").insert({ ...sec, course_id: n.id }).select("id").single(); if (e || !x) throw e;
        const list = (items || []).filter((i: Item) => i.type !== "quiz" && i.type !== "homework").map(({ id: _x, created_at: _y, updated_at: _z, ...i }: Record<string, unknown>) => ({ ...i, section_id: x.id })); if (list.length) { const { error: e2 } = await supabase.from("course_items").insert(list); if (e2) throw e2; }
      }
      toast.success("النسخة جاهزة", { id: t }); load(); reloadCore();
    } catch (e) { console.error(e); toast.error("النسخ ماكملش", { id: t }); load(); }
  };
  const del = async (c: C) => { const n = info.get(c.id)?.n || 0; if (!(await ask({ t: `تمسح «${c.title.trim()}»؟`, s: n ? `فيه ${stu(n)} مشتركين فيه، وهيختفي من عندهم بفيديوهاته وامتحاناته وفواتيره. لو عايز توقفه بس، اقفل النشر.` : "هيتمسح بكل اللي فيه ومش هيرجع.", yes: "امسحه", bad: true }))) return; const { data, error } = await supabase.from("courses").delete().eq("id", c.id).select("id"); if (error || !data?.length) return void toast.error("المسح مانفعش"); setRows((r) => (r || []).filter((x) => x.id !== c.id)); toast.success("الكورس اتمسح"); reloadCore(); };
  const base = (rows || []).filter((c) => (!grade || c.grade === grade) && (!q.trim() || c.title.includes(q.trim()))), show = base.filter((c) => tab === "all" || c.is_published === (tab === "on"));
  if (bad) return <Page title="الكورسات"><Card><Fail again={load} /></Card></Page>;
  return (
    <Page title="الكورسات" side={<Btn tone="pri" I={PiPlusBold} onClick={() => go("/instructor/courses/create")}>كورس جديد</Btn>}>
      {(rows?.length || 0) > 0 && <div className="flex flex-wrap items-center gap-2.5"><Chips value={tab} onChange={setTab} items={[["all", "الكل", base.length], ["on", "منشورة", base.filter((c) => c.is_published).length], ["off", "مخفية", base.filter((c) => !c.is_published).length]]} />{rows!.length > 4 && <Search value={q} onChange={setQ} ph="اسم الكورس" className="min-w-[200px] flex-1" />}{new Set(rows!.map((c) => c.grade)).size > 1 && <Pick label="الصف" value={grade} onChange={setGrade} items={[["", "كل الصفوف"], ...GRADES.map((g) => [g, shortG(g)] as [string, string])]} />}</div>}
      {!rows ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="ip-card h-[380px] animate-pulse rounded-[28px]" />)}</div>
        : !show.length ? <Card><Empty t={rows.length ? "مفيش كورس هنا" : "لسه معملتش كورسات"} s={rows.length ? undefined : "اعمل أول كورس، وبعدها ضيف فيه الفيديوهات والامتحانات"}>{!rows.length && <Btn tone="pri" I={PiPlusBold} onClick={() => go("/instructor/courses/create")}>اعمل أول كورس</Btn>}</Empty></Card>
          : <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">{show.map((c, i) => {
            const items = c.course_sections?.flatMap((s) => s.course_items || []) || [], n = (t: string) => items.filter((x) => x.type === t).length, x = info.get(c.id), warn = !items.length ? "لسه مفيش محتوى" : !c.thumbnail ? "من غير صورة" : !c.description?.trim() ? "من غير وصف" : "";
            return (
              <motion.li key={c.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.05, ease: EASE }} className="ip-card flex flex-col rounded-[28px] p-3">
                <button type="button" onClick={() => go(`/instructor/courses/edit/${c.id}`)} aria-label={`افتح ${c.title}`} className="cv relative block aspect-video w-full overflow-hidden rounded-[20px]"><Cover c={c} />{!c.is_published && <span className="absolute inset-0 flex items-center justify-center bg-[#17112B]/90 text-[18px] font-black text-white">مخفي عن الطلاب</span>}<span className="absolute right-3 top-3 rounded-full bg-[#FFFFFF] px-3 py-1 text-[15px] font-black text-[#17112B]">{c.is_free ? "مجاني" : `${num(Number(c.price || 0))} جنيه`}</span>{c.is_featured && <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]" title="مميز"><PiStarFill size={19} /></span>}</button>
                <div className="flex flex-1 flex-col px-2 pb-1.5 pt-3.5">
                  <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><h2 className="line-clamp-2 text-[19px] font-black leading-[1.55]">{c.title}</h2><p className="is-m text-[15px] font-bold leading-[1.6]">{shortG(c.grade)}</p></div>
                    <Menu items={[{ t: "شوفه زي الطالب", I: PiArrowSquareOutBold, go: () => window.open(link(c), "_blank") }, { t: "انسخ الرابط", I: PiLinkBold, go: () => navigator.clipboard.writeText(link(c)).then(() => toast.success("الرابط اتنسخ")) }, { t: "الإعدادات", I: PiGearSixBold, go: () => go(`/instructor/courses/edit/${c.id}?settings=1`) }, { t: c.is_featured ? "شيله من المميز" : "خلّيه مميز", I: PiStarBold, go: () => upd(c, { is_featured: !c.is_featured }, c.is_featured ? "اتشال من المميز" : "بقى مميز") }, { t: "اعمل نسخة", I: PiCopySimpleBold, go: () => copy(c) }, { t: "امسحه", I: PiTrashBold, bad: true, go: () => del(c) }]} /></div>
                  <p className="mt-2 text-[15.500px] font-bold leading-[1.7]">{items.length ? [n("video") && few(n("video"), "فيديو", "فيديوهين", "فيديوهات", "فيديو"), n("quiz") && few(n("quiz"), "امتحان", "امتحانين", "امتحانات", "امتحان"), n("homework") && few(n("homework"), "واجب", "واجبين", "واجبات", "واجب"), n("pdf") && few(n("pdf"), "ملف", "ملفين", "ملفات", "ملف")].filter(Boolean).join("، ") : "فاضي"}</p>
                  {warn && <p className="mt-1.5 flex items-center gap-1.5 text-[15px] font-extrabold"><PiWarningFill size={18} className="text-[#C9A400]" /> {warn}</p>}
                  <div className="mt-auto pt-3.5"><div className="mb-3 flex items-center gap-3"><PiUsersThreeFill size={23} className="ip-pri shrink-0" /><b className="shrink-0 text-[16px] font-black">{x?.n ? stu(x.n) : "محدش لسه"}</b>{!!x?.n && <><span className="min-w-0 flex-1"><Bar v={x.see} /></span><span className="is-m shrink-0 text-[14.500px] font-bold">شافوا {pc(x.see)}</span></>}</div>
                    <div className="flex items-center gap-2.5"><Btn tone="pri" I={PiPencilSimpleBold} onClick={() => go(`/instructor/courses/edit/${c.id}`)} className="flex-1">المحتوى</Btn><span className="ip-in flex h-12 items-center gap-2.5 rounded-full pl-2 pr-4 text-[15px] font-black">منشور <Switch label={`نشر ${c.title}`} on={c.is_published} set={async (v) => { if (v || !x?.n || (await ask({ t: "تخفي الكورس؟", s: `فيه ${stu(x.n)} مشتركين. مش هيقدروا يفتحوه لحد ما تنشره تاني.`, yes: "اخفيه", bad: true }))) upd(c, { is_published: v }, v ? "الكورس بقى ظاهر للطلاب" : "الكورس اتخفى"); }} /></span></div></div>
                </div>
              </motion.li>); })}</ul>}
      <style>{`.cv img { transition: transform .5s cubic-bezier(.22,.8,.24,1); } @media (hover: hover) { .cv:hover img { transform: scale(1.04); } }`}</style>
    </Page>
  );
}
function Cover({ c }: { c: C }) {
  const [bad, setBad] = useState(false), src = c.thumbnail && (/^https?:/.test(c.thumbnail) ? c.thumbnail : `${import.meta.env.VITE_R2_PUBLIC_URL}/${c.thumbnail}`);
  return src && !bad ? <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" /> : <span className="ip-pur absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-white"><PiFlaskFill size={46} className="text-[#EACD2C]" /><b className="line-clamp-2 text-[17px] font-black leading-[1.5]">{c.title}</b></span>;
}
