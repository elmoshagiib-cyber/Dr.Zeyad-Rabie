/** للزائر: كورس مجاني يجرّبه، والأسئلة اللي بتتكرر */
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { PiPlayFill, PiPlusBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { kashida } from "@/components/ui/KTitle";

export type FreeCourse = { id: string; title: string; thumbnail?: string | null; grade?: string | null };
const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
const EASE = [0.22, 0.8, 0.24, 1] as const;

export function useFreeCourse() {
  const [free, setFree] = useState<FreeCourse | null>(null);
  useEffect(() => {
    let on = true;
    supabase.from("courses").select("id,title,thumbnail,grade").eq("is_published", true).eq("is_hidden", false).eq("is_free", true).order("created_at", { ascending: false }).limit(1)
      .then(({ data }: { data: FreeCourse[] | null }) => { if (on) setFree(data?.[0] ?? null); });
    return () => { on = false; };
  }, []);
  return free;
}

export function FreeTry({ course }: { course: FreeCourse }) {
  const navigate = useNavigate();
  const src = course.thumbnail ? (/^https?:\/\//i.test(course.thumbnail) ? course.thumbnail : `${R2}/${course.thumbnail}`) : "";
  return (
    <motion.section data-nav="جرّب ببلاش" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.55, ease: EASE }} className="px-5 pt-14">
      <button type="button" onClick={() => navigate(`/courses/${course.id}`, coursePeek(course))} className="block w-full overflow-hidden rounded-[32px] bg-[#EACD2C] p-2.5 text-right text-[#17112B] active:scale-[.985]">
        {src && <img src={src} alt="" loading="lazy" className="block h-auto w-full rounded-[24px]" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
        <span className="flex items-end justify-between gap-3 px-3 pb-3 pt-4">
          <span className="min-w-0">
            <b className="block text-[clamp(29px,8.8vw,36px)] font-black leading-[1.35]">جرّب {kashida("ببلاش", 2)}</b>
            <span className="mt-0.5 block text-[14.5px] font-bold leading-6">{course.title}{course.grade ? ` · ${course.grade.replace("الصف ", "")}` : ""}</span>
          </span>
          <span aria-hidden className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-white"><PiPlayFill size={24} /></span>
        </span>
      </button>
    </motion.section>
  );
}

export function GuestFaq({ free, bare = false }: { free: boolean; /** من غير عنوان (الموقع ليه عنوانه) */ bare?: boolean }) {
  const [at, setAt] = useState<number | null>(0);
  const list = [
    { q: "أشترك في كورس إزاي؟", a: "اعمل حسابك، وافتح الكورس ودوس «اشترك». تطلب الكود على واتساب، وتكتبه في المنصة، والكورس يفتح على طول." },
    ...(free ? [{ q: "ينفع أجرّب قبل ما أدفع؟", a: "أيوه، فيه كورس مجاني. اعمل حساب وادخله من غير كود." }] : []),
    { q: "أنا طالب سنتر، أعمل حساب برضه؟", a: "أيوه. وانت بتسجّل اختار «سنتر»، وهتلاقي حضورك وغيابك في حسابك." },
    { q: "ولي أمري يتابعني إزاي؟", a: "من زرار «ولي الأمر» برقمه ورقمك اللي سجّلت بيهم، من غير حساب ولا كلمة سر." },
    { q: "نسيت كلمة السر، أعمل إيه؟", a: "كلّم الدعم على واتساب من الرقم المسجّل عندنا، وهيساعدك ترجع لحسابك." },
  ];
  return (
    <section id={bare ? undefined : "faq"} data-nav="أسئلة بتتكرر" className={bare ? "gf-bare" : "scroll-mt-20 px-5 pt-16"}>
      {!bare && <h2 className="gh-h text-[26px] font-black leading-[1.5]">أسئلة {kashida("بتتكرر", 2)}</h2>}
      <ul className="mt-3">
        {list.map((f, i) => {
          const on = at === i;
          return (
            <li key={f.q} className="gf-row">
              <button type="button" aria-expanded={on} onClick={() => setAt(on ? null : i)} className="flex min-h-[64px] w-full items-center justify-between gap-4 py-4 text-right">
                <b className="gh-t text-[16.5px] font-black leading-7">{f.q}</b>
                <motion.span aria-hidden animate={{ rotate: on ? 45 : 0 }} transition={{ duration: 0.3 }} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? "bg-[#6323E6] text-white" : "gf-ic"}`}><PiPlusBold size={16} /></motion.span>
              </button>
              <AnimatePresence initial={false}>
                {on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.34, ease: EASE }} className="overflow-hidden"><p className="gh-m pb-5 pl-12 text-[15px] font-bold leading-[27px]">{f.a}</p></motion.div>}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      <style>{`
        .gf-row + .gf-row { border-top: 1px solid #EAEAEC; } html.dark .gf-row + .gf-row { border-top-color: #26262B; }
        .gf-bare button { cursor: pointer; } .gf-bare .gh-t { font-size: 20px; line-height: 1.7; } .gf-bare .gh-m { font-size: 17px; line-height: 1.95; max-width: 640px; }
        .gf-ic { background: #F2F2F3; color: #6323E6; } html.dark .gf-ic { background: #1D1D21; color: #EACD2C; }
      `}</style>
    </section>
  );
}
