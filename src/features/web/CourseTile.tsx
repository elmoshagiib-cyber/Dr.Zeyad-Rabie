/**
 * كارت الكورس: حتة واحدة، الصورة فوق كاملة والتفاصيل تحتها: الاسم، والوصف، والسعر، والاشتراك والدخول.
 * prog: كورس الطالب مشترك فيه، بيبان وصل لفين. wide: لو الكورس لوحده، الصورة بتبقى جنب التفاصيل في نفس الكارت.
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

export default function CourseTile({ c, owned = false, onSubscribe, i = 0, wide = false, prog, className = "" }: { c: C; owned?: boolean; onSubscribe?: () => void; i?: number; wide?: boolean; prog?: { pct: number; text: string }; className?: string }) {
  const navigate = useNavigate(), src = img(c.thumbnail) || img(c.cover_image), free = !!c.is_free || Number(c.price) === 0, pts = points(c);
  const go = () => navigate(`/courses/${c.id}`, coursePeek(c)), mine = owned || !!prog, buy = !mine && !free && onSubscribe;
  const price = !mine && (free ? <b className="ct-free font-black">مجاني</b> : c.price ? <b className="ct-price flex items-baseline gap-1.5 font-black tabular-nums">{Number(c.price)}<small>جنيه</small></b> : null);
  return (
    <motion.article dir="rtl" initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.55, delay: (i % 3) * 0.07, ease: EASE }} className={`ct-box ${className}`}>
      <div className={`ct group relative flex h-full flex-col overflow-hidden ${wide ? "ct-wide" : ""} ${prog ? "ct-prog" : ""}`}>
        <button type="button" onClick={go} aria-label={c.title} className="absolute inset-0 z-10 cursor-pointer rounded-[inherit]" />
        <span className="ct-img relative block aspect-[16/9] w-full shrink-0 overflow-hidden">
          <span aria-hidden className="absolute inset-0 m-auto h-20 w-20"><Flask /></span>
          {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
        </span>
        <div className="ct-body flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-4"><h3 className="ct-t line-clamp-2 min-w-0 font-black leading-[1.5]">{c.title.trim()}</h3>{!wide && price}{owned && !prog && <span className="ct-own flex shrink-0 items-center gap-1.5 font-black"><PiCheckBold size={16} /> مشترك</span>}</div>
          {prog ? <><p className="ct-m">{prog.text}</p><span className="mt-3 flex items-center gap-3.5"><span className="ct-track block h-[10px] flex-1 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${prog.pct}%` }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }} className="ct-fill block h-full rounded-full" /></span><b className="ct-t2 text-[17px] font-black tabular-nums">{prog.pct}%</b></span></>
            : wide && pts.length > 1 ? <ul className="ct-pts">{pts.map((s) => <li key={s} className="flex gap-3"><PiCheckBold size={18} className="ct-ic mt-[.42em] shrink-0" /><span className="line-clamp-2">{s}</span></li>)}</ul>
            : pts.length > 0 && <p className="ct-m line-clamp-2">{pts.slice(0, 2).join("، ")}</p>}
          {wide && price && <div className="mt-4">{price}</div>}
          <div className="ct-act mt-auto flex items-center gap-2.5">
            <button type="button" onClick={buy ? onSubscribe : go} className="ct-go relative z-20 flex h-[54px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[18px] px-3 text-[17px] font-black">{prog ? (prog.pct >= 100 ? "راجعه تاني" : prog.pct ? "كمّل" : "ابدأ") : owned ? "ادخل الكورس" : free ? "ابدأ ببلاش" : buy ? "اشترك الآن" : "الدخول للكورس"}{!buy && <PiArrowLeftBold size={17} className="shrink-0" />}</button>
            {buy && <button type="button" onClick={go} className="ct-2 relative z-20 h-[54px] min-w-0 flex-1 cursor-pointer whitespace-nowrap rounded-[18px] px-3 text-[17px] font-black">الدخول للكورس</button>}
          </div>
        </div>
      </div>
      <style>{`
        .ct-box { container-type: inline-size; } .ct { border-radius: 30px; background: #FFFFFF; box-shadow: 0 0 0 1.5px #E6E6EA; transition: box-shadow .3s, transform .4s cubic-bezier(.22,.8,.24,1); } html.dark .ct { background: #17171B; box-shadow: 0 0 0 1.5px #2A2A30; }
        .ct-img { background: #E4E4E8; color: #BDBDC6; } html.dark .ct-img { background: #232328; color: #45454E; } .ct-body { padding: 18px 18px 18px; }
        .ct-t { color: #14101F; font-size: 20.5px; } html.dark .ct-t { color: #F5F5F7; } .ct-t2 { color: #14101F; } html.dark .ct-t2 { color: #F5F5F7; } .ct-m { margin-top: 5px; color: #5F5F67; font-size: 16px; font-weight: 700; line-height: 1.75; } html.dark .ct-m { color: #A6A6B0; }
        .ct-price, .ct-free { flex-shrink: 0; color: #6323E6; font-size: 26px; line-height: 1.25; } html.dark :is(.ct-price, .ct-free) { color: #EACD2C; } .ct-free { font-size: 20.5px; line-height: 1.5; } .ct-price small { font-size: 15px; font-weight: 800; } .ct-own { color: #15803D; font-size: 15.5px; line-height: 2; } html.dark .ct-own { color: #4ADE80; }
        .ct-pts { margin-top: 12px; display: grid; gap: 6px; color: #45454D; font-size: 17px; font-weight: 700; line-height: 1.75; } html.dark .ct-pts { color: #C4C4CC; } .ct-ic { color: #6323E6; } html.dark .ct-ic { color: #EACD2C; }
        .ct-track { background: #E6E6EA; } html.dark .ct-track { background: #303037; } .ct-fill { background: #6323E6; } html.dark .ct-fill { background: #EACD2C; } .ct-act { padding-top: 18px; }
        .ct-go { background: #6323E6; color: #FFFFFF; transition: background-color .25s; } html.dark .ct-prog .ct-go { background: #EACD2C; color: #17112B; } .ct-go svg { transition: transform .3s; } .ct-2 { background: transparent; color: #6323E6; box-shadow: inset 0 0 0 2px #6323E6; transition: background-color .25s, color .25s; } html.dark .ct-2 { color: #F5F5F7; box-shadow: inset 0 0 0 2px #4A4A54; }
        @media (hover: hover) { .ct:hover { box-shadow: 0 0 0 2px #6323E6; transform: translateY(-4px); } html.dark .ct:hover { box-shadow: 0 0 0 2px #EACD2C; } .ct-go:hover { background: #4814B0; } html.dark .ct:not(.ct-prog) .ct-go:hover { background: #7337F0; } .ct:hover .ct-go svg { transform: translateX(-5px); } .ct-2:hover { background: #6323E6; color: #FFFFFF; } html.dark .ct-2:hover { background: #2A2A30; } } .ct button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
        @container (max-width: 325px) { .ct-act { flex-wrap: wrap; } .ct-act button { flex-basis: 100%; } } @container (min-width: 460px) { .ct { border-radius: 34px; } .ct-body { padding: 22px 26px 26px; } .ct-t { font-size: 25px; } .ct-m { font-size: 17px; } .ct-price { font-size: 31px; } }
        @container (min-width: 700px) { .ct-wide { flex-direction: row; align-items: stretch; padding: 14px; } .ct-wide .ct-img { width: 52%; align-self: center; border-radius: 24px; } .ct-wide .ct-body { justify-content: center; padding: 12px 34px 12px 20px; } .ct-wide .ct-act { margin-top: 0; padding-top: 24px; } .ct-wide .ct-t { font-size: clamp(25px, 2.9cqw, 34px); } }
        @media (prefers-reduced-motion: reduce) { .ct, .ct * { transition: none !important; } }
      `}</style>
    </motion.article>
  );
}
