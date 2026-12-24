/** كارت الكورس في الموقع: الصورة كاملة، وتحتها الاسم والسعر، والسهم بيتملي لما الماوس ييجي عليه */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold, PiCheckBold } from "react-icons/pi";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { Flask } from "@/components/ui/ChemDoodles";
import { img, shortGrade } from "@/features/home/components/HomeFeed";

type C = { id: string; title: string; description?: string | null; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
export const EASE = [0.22, 0.8, 0.24, 1] as const;

export default function CourseTile({ c, owned = false, onSubscribe, i = 0, big = false }: { c: C; owned?: boolean; onSubscribe?: () => void; i?: number; big?: boolean }) {
  const navigate = useNavigate();
  const src = img(c.thumbnail) || img(c.cover_image);
  const go = () => navigate(`/courses/${c.id}`, coursePeek(c));
  return (
    <motion.article initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }} className="wt group relative flex flex-col rounded-[30px] p-2.5">
      <button type="button" onClick={go} aria-label={c.title} className="absolute inset-0 z-10 cursor-pointer rounded-[30px]" />
      <span className="wt-img relative block aspect-[16/9] overflow-hidden rounded-[22px]">
        <span aria-hidden className="absolute inset-0 m-auto h-20 w-20"><Flask /></span>
        {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
      </span>
      <span className="flex flex-1 flex-col px-3.5 pb-3 pt-4">
        <h3 className={`wb-t line-clamp-2 font-black leading-[1.5] ${big ? "text-[25px]" : "text-[21px]"}`}>{c.title}</h3>
        {c.grade && <span className="wb-m mt-0.5 text-[15px] font-bold">{shortGrade(c.grade)}</span>}
        <span className="mt-auto flex items-center justify-between gap-3 pt-5">
          {owned ? (
            <b className="flex items-center gap-1.5 text-[17px] font-black text-[#15803D] dark:text-[#4ADE80]"><PiCheckBold size={18} /> مشترك</b>
          ) : (
            <b className="wb-t text-[20px] font-black tabular-nums">{c.is_free ? "مجاني" : c.price ? <>{Number(c.price)} <small className="wb-m text-[15px] font-bold">جنيه</small></> : ""}</b>
          )}
          <span className="flex items-center gap-2">
            {onSubscribe && !owned && !c.is_free && <button type="button" onClick={onSubscribe} className="wt-sub relative z-20 h-12 cursor-pointer rounded-full px-6 text-[15.5px] font-black transition-transform hover:scale-[1.05] active:scale-95">اشترك</button>}
            <span aria-hidden className="wt-go relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full"><PiArrowLeftBold size={20} className="relative transition-transform duration-300 group-hover:-translate-x-0.5" /></span>
          </span>
        </span>
      </span>
    </motion.article>
  );
}
