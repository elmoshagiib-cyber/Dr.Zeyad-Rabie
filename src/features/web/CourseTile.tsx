/**
 * كارت الكورس: الصورة على عرض الكارت كله، والسعر راكب على حرفها، وتحتها الاسم والزرار.
 * wide: لو الكورس لوحده، الصورة بتاخد نص والتفاصيل النص التاني. المقاسات على عرض الكارت نفسه.
 */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiArrowLeftBold, PiCheckBold } from "react-icons/pi";
import { coursePeek } from "@/features/home/components/CourseSkeleton";
import { Flask } from "@/components/ui/ChemDoodles";
import { img } from "@/features/home/components/HomeFeed";

type C = { id: string; title: string; description?: string | null; thumbnail?: string | null; cover_image?: string | null; grade?: string | null; price?: number | null; is_free?: boolean | null };
export const EASE = [0.22, 0.8, 0.24, 1] as const;
/** سطور الوصف من غير السطر اللي بيكرر اسم الكورس */
const points = (c: C) => (c.description || "").split(/\n|(?<=\S)\. /).map((s) => s.trim().replace(/\.$/, "")).filter((s) => s.length > 3 && !s.includes("|") && !s.startsWith(c.title.trim())).slice(0, 4);

export default function CourseTile({ c, owned = false, onSubscribe, i = 0, wide = false, className = "" }: { c: C; owned?: boolean; onSubscribe?: () => void; i?: number; wide?: boolean; className?: string }) {
  const navigate = useNavigate(), src = img(c.thumbnail) || img(c.cover_image), free = !!c.is_free || Number(c.price) === 0, pts = wide ? points(c) : [];
  const go = () => navigate(`/courses/${c.id}`, coursePeek(c)), buy = !owned && !free && onSubscribe;
  return (
    <motion.article dir="rtl" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }} className={`ct-box ${className}`}>
      <div className={`ct group relative flex h-full flex-col overflow-hidden rounded-[32px] ${wide ? "ct-wide" : ""}`}>
        <button type="button" onClick={go} aria-label={c.title} className="absolute inset-0 z-10 cursor-pointer rounded-[32px]" />
        <div className="ct-pic relative shrink-0">
          <span className="ct-img relative block aspect-[16/9] h-full w-full overflow-hidden">
            <span aria-hidden className="absolute inset-0 m-auto h-20 w-20"><Flask /></span>
            {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
          </span>
          <b className={`ct-tag absolute flex items-center gap-2 rounded-full font-black tabular-nums ${owned ? "ct-own" : ""}`}>{owned ? <><PiCheckBold size={18} /> مشترك</> : free ? "مجاني" : c.price ? <>{Number(c.price)} <small className="text-[.72em] font-extrabold">جنيه</small></> : "قريب"}</b>
        </div>
        <div className="ct-body flex min-w-0 flex-1 flex-col">
          <h3 className="ct-t line-clamp-2 font-black leading-[1.5]">{c.title.trim()}</h3>
          {pts.length > 0 && <ul className="ct-pts">{pts.map((s) => <li key={s} className="flex gap-3"><PiCheckBold size={19} className="ct-ic mt-[.42em] shrink-0" /><span className="line-clamp-2">{s}</span></li>)}</ul>}
          <div className="ct-act mt-auto flex items-center gap-2.5">
            <button type="button" onClick={buy ? onSubscribe : go} className="ct-go relative z-20 flex h-[54px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-full px-6 text-[17.500px] font-black">{owned ? "ادخل الكورس" : free ? "ابدأ ببلاش" : buy ? "اشترك" : "شوف الكورس"} <PiArrowLeftBold size={18} /></button>
            {buy && <button type="button" onClick={go} className="ct-2 relative z-20 h-[54px] cursor-pointer rounded-full px-6 text-[17px] font-black">التفاصيل</button>}
          </div>
        </div>
      </div>
      <style>{`
        .ct-box { container-type: inline-size; } .ct { background: #F4F4F5; } html.dark .ct { background: #17171B; } .ct-img { background: #E4E4E8; color: #BDBDC6; } html.dark .ct-img { background: #232328; color: #45454E; }
        .ct-t { color: #14101F; font-size: 21px; } html.dark .ct-t { color: #F5F5F7; } .ct-body { padding: 30px 18px 18px; } .ct-act { padding-top: 16px; } .ct-pts { margin-top: 12px; display: grid; gap: 7px; color: #45454D; font-size: 17px; font-weight: 700; line-height: 1.75; } html.dark .ct-pts { color: #C4C4CC; } .ct-ic { color: #6323E6; } html.dark .ct-ic { color: #EACD2C; }
        .ct-tag { right: 18px; bottom: -20px; height: 42px; padding-inline: 18px; font-size: 19px; background: #EACD2C; color: #17112B; box-shadow: 0 0 0 5px #F4F4F5; } html.dark .ct-tag { box-shadow: 0 0 0 5px #17171B; } .ct-tag.ct-own { background: #17112B; color: #FFFFFF; } html.dark .ct-tag.ct-own { background: #FFFFFF; color: #17112B; }
        .ct-go { background: #6323E6; color: #FFFFFF; transition: background-color .25s; } .ct-go svg { transition: transform .3s; } html.dark .ct-go { background: #4E18BF; } .ct-2 { background: #E4E4E8; color: #17112B; } html.dark .ct-2 { background: #2A2A30; color: #F5F5F7; }
        @media (hover: hover) { .ct:hover .ct-go { background: #4814B0; } html.dark .ct:hover .ct-go { background: #6323E6; } .ct:hover .ct-go svg { transform: translateX(-5px); } } .ct button:focus-visible { outline: 3px solid #EACD2C; outline-offset: -3px; }
        @container (min-width: 440px) { .ct-body { padding: 36px 26px 24px; } .ct-t { font-size: 25px; } .ct-tag { right: 24px; height: 48px; bottom: -24px; font-size: 22px; padding-inline: 22px; } }
        @container (min-width: 760px) { .ct-wide { flex-direction: row; align-items: stretch; } .ct-wide .ct-pic { width: 58%; } .ct-wide .ct-img { position: relative; } .ct-wide .ct-body { padding: 34px 38px 32px; justify-content: center; } .ct-wide .ct-t { font-size: clamp(28px, 3.4cqw, 42px); } .ct-wide .ct-act { margin-top: 0; padding-top: 24px; } .ct-wide .ct-tag { right: auto; left: 22px; bottom: 22px; box-shadow: none; } }
        @media (prefers-reduced-motion: reduce) { .ct * { transition: none !important; } }
      `}</style>
    </motion.article>
  );
}
