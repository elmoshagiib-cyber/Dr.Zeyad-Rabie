/**
 * كارت الكورس بالشكل اللي طلبة الثانوي متعودين عليه في منصات المدرسين: الصورة فوق، ولوح التفاصيل راكب على آخرها،
 * وفيه الاسم وتحته خط، والوصف، والسعر، وزرار الاشتراك. prog: كورس الطالب مشترك فيه، بيبان وصل لفين.
 * wide: لو الكورس لوحده، اللوح بيركب على جنب الصورة. المقاسات على عرض الكارت نفسه.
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
  return (
    <motion.article dir="rtl" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: EASE }} className={`ct-box ${className}`}>
      <div className={`ct group relative flex h-full flex-col ${wide ? "ct-wide" : ""} ${prog ? "ct-prog" : ""}`}>
        <button type="button" onClick={go} aria-label={c.title} className="absolute inset-0 z-10 cursor-pointer rounded-[30px]" />
        <span className="ct-img relative block aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[26px]">
          <span aria-hidden className="absolute inset-0 m-auto h-20 w-20"><Flask /></span>
          {src && <img src={src} alt="" loading="lazy" className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
        </span>
        <div className="ct-body relative flex min-w-0 flex-1 flex-col">
          <h3 className="ct-t line-clamp-2 font-black leading-[1.5]">{c.title.trim()}</h3><i aria-hidden className="ct-line block" />
          {prog ? <><p className="ct-m">{prog.text}</p><span className="mt-3 flex items-center gap-3.5"><span className="ct-track block h-[11px] flex-1 overflow-hidden rounded-full"><motion.i initial={{ width: 0 }} animate={{ width: `${prog.pct}%` }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }} className="ct-fill block h-full rounded-full" /></span><b className="ct-t2 text-[17px] font-black tabular-nums">{prog.pct}%</b></span></>
            : wide && pts.length > 1 ? <ul className="ct-pts">{pts.map((s) => <li key={s} className="flex gap-3"><PiCheckBold size={18} className="ct-ic mt-[.42em] shrink-0" /><span className="line-clamp-2">{s}</span></li>)}</ul>
            : pts.length > 0 && <p className="ct-m line-clamp-2">{pts.slice(0, 2).join("، ")}</p>}
          <div className="ct-act mt-auto flex items-center gap-2.5">
            {!prog && <b className={`ct-tag flex shrink-0 items-center font-black tabular-nums ${mine ? "ct-own" : ""}`}>{mine ? <><PiCheckBold size={17} /> مشترك</> : free ? "مجاني" : c.price ? <><span className="ct-num">{Number(c.price)}</span>جنيه</> : "قريب"}</b>}
            <button type="button" onClick={buy ? onSubscribe : go} className="ct-go relative z-20 flex h-[52px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-5 text-[17px] font-black">{prog ? (prog.pct >= 100 ? "راجعه تاني" : prog.pct ? "كمّل" : "ابدأ") : owned ? "ادخل الكورس" : free ? "ابدأ ببلاش" : buy ? "اشترك الآن" : "شوف الكورس"} <PiArrowLeftBold size={17} className="shrink-0" /></button>
            {buy && <button type="button" onClick={go} className="ct-2 relative z-20 h-[52px] shrink-0 cursor-pointer rounded-full px-5 text-[16.5px] font-black">التفاصيل</button>}
          </div>
        </div>
      </div>
      <style>{`
        .ct-box { container-type: inline-size; } .ct-img { background: #E4E4E8; color: #BDBDC6; } html.dark .ct-img { background: #232328; color: #45454E; }
        .ct-body { margin: -30px 12px 0; padding: 18px 18px 16px; border-radius: 24px; background: #FFFFFF; box-shadow: 0 0 0 1px #E9E9EC, 0 14px 34px rgba(0,0,0,.08); transition: transform .4s cubic-bezier(.22,.8,.24,1); } html.dark .ct-body { background: #1A1A1E; box-shadow: 0 0 0 1px #2B2B31; }
        .ct-t { color: #14101F; font-size: 20px; } html.dark .ct-t { color: #F5F5F7; } .ct-t2 { color: #14101F; } html.dark .ct-t2 { color: #F5F5F7; } .ct-m { margin-top: 10px; color: #5F5F67; font-size: 16px; font-weight: 700; line-height: 1.75; } html.dark .ct-m { color: #A6A6B0; }
        .ct-line { width: 46px; height: 4px; margin-top: 9px; border-radius: 4px; background: #EACD2C; transition: width .5s cubic-bezier(.22,.8,.24,1); }
        .ct-pts { margin-top: 14px; display: grid; gap: 7px; color: #45454D; font-size: 17px; font-weight: 700; line-height: 1.75; } html.dark .ct-pts { color: #C4C4CC; } .ct-ic { color: #6323E6; } html.dark .ct-ic { color: #EACD2C; }
        .ct-track { background: #E6E6EA; } html.dark .ct-track { background: #303037; } .ct-fill { background: #6323E6; } html.dark .ct-fill { background: #EACD2C; } .ct-act { padding-top: 16px; }
        .ct-tag { height: 52px; gap: 8px; padding-inline: 16px; border-radius: 999px; font-size: 16.5px; background: #EACD2C; color: #17112B; } .ct-tag:has(.ct-num) { padding-right: 6px; } .ct-num { display: flex; align-items: center; height: 40px; padding-inline: 14px; border-radius: 999px; background: #17112B; color: #FFFFFF; font-size: 19px; }
        .ct-tag.ct-own { background: #F0F0F2; color: #14101F; } html.dark .ct-tag.ct-own { background: #2A2A30; color: #F5F5F7; }
        .ct-go { background: #6323E6; color: #FFFFFF; transition: background-color .25s; } html.dark .ct-prog .ct-go { background: #EACD2C !important; color: #17112B; } .ct-go svg { transition: transform .3s; } .ct-2 { display: none; background: #F0F0F2; color: #17112B; } html.dark .ct-2 { background: #2A2A30; color: #F5F5F7; }
        @media (hover: hover) { .ct:hover .ct-line { width: 100%; } .ct:not(.ct-wide):hover .ct-body { transform: translateY(-6px); } .ct:hover .ct-go { background: #4814B0; } html.dark .ct:not(.ct-prog):hover .ct-go { background: #7337F0; } .ct:hover .ct-go svg { transform: translateX(-5px); } } .ct button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
        @container (min-width: 460px) { .ct-img { border-radius: 32px; } .ct-body { margin: -40px 20px 0; padding: 24px 26px 22px; border-radius: 28px; } .ct-t { font-size: 25px; } .ct-m { font-size: 17px; } .ct-2 { display: block; } }
        @container (min-width: 760px) { .ct-wide { flex-direction: row; align-items: center; } .ct-wide .ct-img { width: 60%; border-radius: 38px; } .ct-wide .ct-body { margin: 0 -46px 0 0; padding: 34px 36px 32px; border-radius: 34px; } .ct-wide .ct-t { font-size: clamp(27px, 3.2cqw, 40px); } }
        @media (prefers-reduced-motion: reduce) { .ct * { transition: none !important; } }
      `}</style>
    </motion.article>
  );
}
