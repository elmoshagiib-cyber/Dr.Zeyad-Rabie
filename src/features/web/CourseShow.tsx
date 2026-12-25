/** «كورسات متاحة دلوقتي»: كارت كبير بالصورة والتفاصيل. جنب بعض على التابلت والكمبيوتر، وفوق بعض على الموبايل */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold } from "react-icons/pi";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { Flask } from "@/components/ui/ChemDoodles";
import { img, shortGrade } from "@/features/home/components/HomeFeed";

type C = { id: string; title: string; description?: string | null; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };

export function CourseShow({ c, wide = false, className = "" }: { c: C; /** صورة وتفاصيل جنب بعض من أول التابلت */ wide?: boolean; className?: string }) {
  const navigate = useNavigate();
  const src = img(c.thumbnail) || img(c.cover_image), about = (c.description || "").trim();
  return (
    <motion.button type="button" onClick={() => navigate(`/courses/${c.id}`, coursePeek(c))} initial={{ y: 30, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.6, ease: [0.22, 0.8, 0.24, 1] }}
      className={`cs group rounded-[32px] p-2.5 text-right md:rounded-[40px] md:p-3.5 ${wide ? "grid w-full md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-stretch" : "flex w-full flex-col"} ${className}`}>
      <span className="cs-img relative block aspect-[16/9] overflow-hidden rounded-[24px] md:rounded-[28px]">
        <span aria-hidden className="absolute inset-0 m-auto h-20 w-20"><Flask /></span>
        {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
      </span>
      <span className={`flex min-w-0 flex-1 flex-col px-3 pb-2.5 pt-4 ${wide ? "md:justify-center md:px-5 md:py-5 lg:px-10" : "md:px-5 md:pb-4 md:pt-5"}`}>
        {c.grade && <span className="cs-p text-[16px] font-black leading-[1.6] md:text-[18px]">{shortGrade(c.grade)}</span>}
        <b className={`cs-t line-clamp-2 block font-black leading-[1.45] ${wide ? "text-[26px] md:text-[clamp(28px,3.3vw,46px)]" : "text-[23px] md:text-[28px]"}`}>{c.title}</b>
        {wide && about && <span className="cs-m mt-2 line-clamp-2 !hidden text-[17px] font-bold leading-[1.85] lg:![display:-webkit-box]">{about}</span>}
        <span className={`flex items-center justify-between gap-3 pt-4 ${wide ? "md:mt-3 lg:mt-5" : "mt-auto"}`}>
          <b className={`cs-t whitespace-nowrap font-black tabular-nums leading-[1.3] ${wide ? "text-[28px] md:text-[clamp(26px,3vw,42px)]" : "text-[26px]"}`}>{c.is_free ? "مجاني" : c.price ? <>{Number(c.price)} <small className="cs-m text-[16px] font-extrabold">جنيه</small></> : ""}</b>
          <span className="cs-go flex h-[54px] shrink-0 items-center gap-2.5 rounded-full px-6 text-[17px] font-black md:h-[56px] md:px-5 lg:px-7">شوف الكورس <PiArrowLeftBold size={18} className="transition-transform duration-300 group-hover:-translate-x-1.5" /></span>
        </span>
      </span>
      <style>{`.cs { background: #F5F5F6; cursor: pointer; transition: transform .35s cubic-bezier(.22,.8,.24,1); } .cs:active { transform: scale(.985); } .cs:focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; } .cs-img { background: #E6E6E9; color: #BDBDC6; } .cs-t { color: #14101F; } .cs-m { color: #63636B; } .cs-p { color: #6323E6; } .cs-go { background: #6323E6; color: #FFFFFF; }
        html.dark .cs { background: #151518; } html.dark .cs-img { background: #232328; color: #45454E; } html.dark .cs-t { color: #F5F5F7; } html.dark .cs-m { color: #A0A0AA; } html.dark .cs-p { color: #EACD2C; } html.dark .cs-go { background: #EACD2C; color: #17112B; }`}</style>
    </motion.button>
  );
}
