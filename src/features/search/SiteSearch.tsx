/**
 * البحث في المنصة: الكورسات والدروس والصفحات من مكان واحد.
 * بيفتح من أيقونة النافبار، أو بزرار / من الكيبورد.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowUpLeftBold, PiBookOpenTextFill, PiChatsCircleFill, PiDeviceMobileFill, PiExamFill, PiFilePdfFill, PiMagnifyingGlassBold, PiNotePencilFill, PiPlayFill, PiSignInBold, PiStudentFill, PiTrophyFill, PiUserPlusFill, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { useMyGrade } from "@/lib/myGrade";
import { useItems } from "@/features/student/layout/SideNav";
import { openNotebook } from "@/features/notebook/open";
import { img } from "@/features/home/components/HomeFeed";

type Hit = { k: string; t: string; s?: string; to: string; I: typeof PiPlayFill; pic?: string | null; w?: string };
type Data = { courses: Hit[]; lessons: Hit[] };
/** أ إ آ = ا ، ة = ه ، ى = ي ، ومن غير تشكيل */
export const plain = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
const KIND: Record<string, [typeof PiPlayFill, string]> = { video: [PiPlayFill, "فيديو"], quiz: [PiExamFill, "امتحان"], exam: [PiExamFill, "امتحان"], homework: [PiNotePencilFill, "واجب"], pdf: [PiFilePdfFill, "ملف"] };
const GUEST: Hit[] = [
  { k: "g1", t: "المراحل والصفوف", w: "كورسات اولى تانية تالتة ثانوي اعدادي", to: "/#courses", I: PiStudentFill },
  { k: "g2", t: "ليه مستر زياد", to: "/#why", I: PiTrophyFill },
  { k: "g3", t: "تطبيق المنصة", w: "تثبيت موبايل ابلكيشن", to: "/#app", I: PiDeviceMobileFill },
  { k: "g4", t: "الأسئلة المتكررة", w: "مساعدة سؤال", to: "/#faq", I: PiChatsCircleFill },
  { k: "g5", t: "حساب جديد", w: "تسجيل اشتراك", to: "/register", I: PiUserPlusFill },
  { k: "g6", t: "تسجيل الدخول", w: "login حسابي", to: "/login", I: PiSignInBold },
];
const WORDS: Record<string, string> = { "/dashboard/wallet": "فلوس شحن رصيد اشحن دفع", "/dashboard/exams": "اختبار درجات", "/dashboard/live": "لايف حصة اونلاين يوتيوب بث", "/dashboard/chemistry-lab": "معمل جدول دوري تجارب موازن معادلات وزن كتلة مولية ذوبانية راسب مختبر", "/profile": "بروفايل بياناتي فواتير باسورد", "/dashboard/forum": "مسابقة", "/dashboard/attendance": "غياب حضور سنتر" };

let kept: Data | null = null, keptAt = 0;
async function load(): Promise<Data> {
  if (kept && Date.now() - keptAt < 300000) return kept;
  const [c, s, i] = await Promise.all([
    supabase.from("courses").select("id, title, grade, thumbnail, cover_image"),
    supabase.from("course_sections").select("id, course_id, title"),
    supabase.from("course_items_public").select("id, title, type, section_id").limit(1000),
  ]);
  if (c.error) throw c.error;
  const names = new Map((c.data as { id: string; title: string }[]).map((x) => [x.id, x.title.trim()])), sec = new Map(((s.data || []) as { id: string; course_id: string }[]).map((x) => [x.id, x.course_id]));
  keptAt = Date.now();
  return (kept = {
    courses: (c.data as { id: string; title: string; grade: string; thumbnail: string; cover_image: string }[]).map((x) => ({ k: `c${x.id}`, t: x.title.trim(), s: x.grade, to: `/courses/${x.id}`, I: PiBookOpenTextFill, pic: img(x.thumbnail) || img(x.cover_image) })),
    lessons: ((i.data || []) as { id: string; title: string; type: string; section_id: string }[]).flatMap((x) => { const id = sec.get(x.section_id), k = KIND[x.type] || KIND.video; return id && names.has(id) ? [{ k: `l${x.id}`, t: x.title, s: `${k[1]} في ${names.get(id)}`, to: `/courses/${id}`, I: k[0] }] : []; }),
  });
}

/** الحروف اللي بيدور عليها بتتعلّم في النتيجة */
function Mark({ t, q }: { t: string; q: string }) {
  const at = q ? plain(t).indexOf(q) : -1;
  if (at < 0 || plain(t).length !== t.length) return <>{t}</>;
  return <>{t.slice(0, at)}<mark className="ss-mark">{t.slice(at, at + q.length)}</mark>{t.slice(at + q.length)}</>;
}

export function SiteSearch({ onClose }: { onClose: () => void }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const [text, setText] = useState(""), [all, setData] = useState<Data | null>(kept), [bad, setBad] = useState(false), [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const q = plain(text), mine = useMyGrade();
  // الطالب بيلاقي كورسات صفّه بس
  const data = useMemo(() => { if (!all || !mine) return all; const courses = all.courses.filter((c) => c.s === mine), ok = new Set(courses.map((c) => c.to)); return { courses, lessons: all.lessons.filter((l) => ok.has(l.to)) }; }, [all, mine]);
  useEffect(() => { load().then(setData, () => setBad(true)); }, []);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null, o = document.documentElement.style.overflow;
    input.current?.focus(); document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = o; back?.focus?.(); };
  }, []);

  const items = useItems(), student = user?.role === "student";
  const pages: Hit[] = useMemo(() => user ? (student ? items : []).map((i) => ({ k: i.to, t: i.t, w: WORDS[i.to], to: i.to, I: i.I })) : GUEST, [user, student, items.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(() => {
    const hit = (h: Hit) => { const t = plain(`${h.t} ${h.s || ""} ${h.w || ""}`); return q.split(/\s+/).every((w) => t.includes(w)); };
    const sort = (a: Hit, b: Hit) => Number(plain(b.t).startsWith(q)) - Number(plain(a.t).startsWith(q));
    if (!q) return [["كورسات", (data?.courses || []).slice(0, 4)], ["صفحات", pages.slice(0, 8)]] as [string, Hit[]][];
    return ([["كورسات", (data?.courses || []).filter(hit).sort(sort).slice(0, 5)], ["دروس وامتحانات", (data?.lessons || []).filter(hit).sort(sort).slice(0, 8)], ["صفحات", pages.filter(hit).sort(sort)]] as [string, Hit[]][]).filter((g) => g[1].length);
  }, [q, data, pages]);
  const flat = groups.flatMap((g) => g[1]);
  useEffect(() => setAt(0), [q]);
  useEffect(() => { list.current?.querySelector(`[data-n="${at}"]`)?.scrollIntoView({ block: "nearest" }); }, [at]);

  const open = (h?: Hit) => {
    if (!h) return;
    onClose();
    if (h.to === "#notes") return openNotebook();
    const id = h.to.split("#")[1];
    if (id && location.pathname === "/") return void setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 60);
    navigate(h.to);
  };
  let n = -1;
  return createPortal(
    <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="البحث في المنصة" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="ss fixed inset-0 z-[120] md:p-6 md:pt-[84px]"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        else if (e.key === "ArrowDown") { e.preventDefault(); setAt((x) => Math.min(flat.length - 1, x + 1)); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setAt((x) => Math.max(0, x - 1)); }
        else if (e.key === "Enter" && e.target === input.current) { e.preventDefault(); open(flat[at]); }
      }}>
      <motion.div initial={{ y: -26 }} animate={{ y: 0 }} exit={{ y: -16 }} transition={{ duration: 0.32, ease: [0.22, 0.8, 0.24, 1] }} className="ss-box mx-auto flex h-full w-full max-w-[720px] flex-col overflow-hidden md:h-auto md:max-h-full md:rounded-[36px]">
        <div className="flex items-center gap-2 p-3 md:p-4">
          <label className="ss-in flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full px-5 md:h-16"><PiMagnifyingGlassBold size={22} className="ss-c shrink-0" />
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="كورس، درس، أو صفحة" aria-label="دوّر على إيه؟" enterKeyHint="search" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-[18px] font-bold outline-none md:text-[20px]" />
          </label>
          <button type="button" onClick={onClose} aria-label="اقفل البحث" className="ss-in flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full md:h-16 md:w-16"><PiXBold size={20} /></button>
        </div>
        <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6 md:px-4 md:pb-5">
          {groups.map(([g, hits]) => hits.length > 0 && (
            <section key={g} className="mt-2"><h2 className="ss-m px-3 pb-1 pt-2 text-[15px] font-extrabold">{g}</h2>
              {hits.map((h) => { n++; const i = n; return (
                <button key={h.k} data-n={i} type="button" onClick={() => open(h)} onMouseMove={() => at !== i && setAt(i)} className={`ss-r flex w-full cursor-pointer items-center gap-3.5 rounded-[22px] p-2.5 text-right ${i === at ? "ss-on" : ""}`}>
                  {h.pic ? <img src={h.pic} alt="" className="h-[52px] w-[82px] shrink-0 rounded-[14px] object-cover" /> : <span className="ss-ic flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[17px]"><h.I size={25} /></span>}
                  <span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.65]"><Mark t={h.t} q={q} /></b>{h.s && <span className="ss-m block truncate text-[14.5px] font-bold leading-[1.6]">{h.s}</span>}</span>
                  <PiArrowUpLeftBold size={18} className="ss-go shrink-0" />
                </button>); })}
            </section>))}
          {!flat.length && (data || bad) && <p className="px-3 py-14 text-center text-[19px] font-black leading-[1.8]">مفيش حاجة باسم «{text.trim()}»<span className="ss-m block text-[16px] font-bold">جرّب كلمة أقصر</span></p>}
          {bad && <p className="ss-m px-3 pt-3 text-[15px] font-bold">الكورسات ماحمّلتش، اتأكد من النت.</p>}
        </div>
      </motion.div>
      <style>{`
        .ss { background: rgba(10,8,18,.55); } .ss-box { background: #FFFFFF; color: #14101F; } html.dark .ss-box { background: #17171B; color: #F5F5F7; }
        .ss-in { background: #F2F2F3; } html.dark .ss-in { background: #26262B; } .ss-in input::placeholder { color: #65656E; opacity: 1; } html.dark .ss-in input::placeholder { color: #A0A0AA; } .ss-in:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .ss-in:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; }
        .ss-c { color: #6323E6; } html.dark .ss-c { color: #EACD2C; } .ss-m { color: #62626B; } html.dark .ss-m { color: #A0A0AA; }
        .ss-ic { background: #F2F2F3; color: #6323E6; } html.dark .ss-ic { background: #26262B; color: #EACD2C; }
        .ss-on { background: #F2F2F3; } html.dark .ss-on { background: #232328; } .ss-on .ss-ic { background: #6323E6; color: #FFFFFF; } html.dark .ss-on .ss-ic { background: #EACD2C; color: #17112B; } .ss-go { opacity: 0; } .ss-on .ss-go { opacity: 1; }
        .ss-mark { background: #EACD2C; color: #17112B; border-radius: 5px; } .ss button:focus-visible { outline: 3px solid #EACD2C; outline-offset: -3px; }
      `}</style>
    </motion.div>, document.body);
}
