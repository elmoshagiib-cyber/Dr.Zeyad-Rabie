/**
 * تحميل صفحة الكورس على الموبايل: نفس أماكن الصفحة الحقيقية بالظبط، فالمحتوى بيحل محل الشكل من غير نطّة.
 * لو الطالب جاي من كارت، صورة الكورس واسمه بيظهروا على طول.
 */
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { kashida } from "@/components/ui/KTitle";
import { LiquidEdge } from "@/components/ui/Liquid";
import { Atom } from "@/components/ui/ChemDoodles";

const R2 = import.meta.env.VITE_R2_PUBLIC_URL;
type Peek = { title?: string | null; thumbnail?: string | null; cover_image?: string | null };
/** بتتبعت مع navigate عشان الصورة والاسم يظهروا فورًا */
export const coursePeek = (c: Peek) => ({ state: { peek: { title: c.title, thumbnail: c.thumbnail, cover_image: c.cover_image } } });

export const Bone = ({ className = "" }: { className?: string }) => <span aria-hidden className={`cs-b block ${className}`} />;
export const UnitBones = () => (
  <div className="space-y-2">
    {[52, 40, 60, 46].map((w) => (
      <div key={w} className="cs-row flex h-16 items-center gap-3 rounded-[16px] px-3">
        <Bone className="h-9 w-9 rounded-[12px]" />
        <span className="flex-1 space-y-2"><span className="block" style={{ width: `${w}%` }}><Bone className="h-3 rounded-full" /></span><Bone className="h-2.5 w-14 rounded-full" /></span>
      </div>
    ))}
  </div>
);
export const BoneStyle = () => (
  <style>{`
    .cs-b { background: #E9E9EB; animation: cs-b 1.5s ease-in-out infinite alternate; } html.dark .cs-b { background: #26262B; }
    .cs-row { background: #F6F6F7; } html.dark .cs-row { background: #121215; }
    .cs-hero { background: #F2F2F3; color: #6323E6; } html.dark .cs-hero { background: #121215; color: #EACD2C; }
    .cs-t { color: #6323E6; } html.dark .cs-t { color: #F5F5F7; }
    .cs-fade { background: linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,.85) 28%, rgba(255,255,255,0) 100%); } html.dark .cs-fade { background: linear-gradient(to top, #000000 0%, rgba(0,0,0,.85) 28%, rgba(0,0,0,0) 100%); }
    .cs-atom { animation: cs-spin 9s linear infinite; }
    @keyframes cs-b { to { opacity: .45; } } @keyframes cs-spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .cs-b, .cs-atom { animation: none; } }
  `}</style>
);

/** لو شكل التحميل ظهر قبل ما ملف الصفحة ينزل، الصفحة تكمّل عليه من غير ما تتزحلق تاني */
let barSeen = 0;
/** bar: شكل النافبار، لما الصفحة نفسها لسه بتنزل والنافبار الحقيقي لسه مجاش */
export default function CourseSkeleton({ bar = false }: { bar?: boolean }) {
  const [slide] = useState(() => !bar && Date.now() - barSeen > 1500);
  useEffect(() => () => { if (bar) barSeen = Date.now(); }, [bar]);
  const peek = (useLocation().state as { peek?: Peek } | null)?.peek;
  const src = peek?.thumbnail ? (/^https?:\/\//i.test(peek.thumbnail) ? peek.thumbnail : `${R2}/${peek.thumbnail}`) : peek?.cover_image || "";
  return (
    <div dir="rtl" role="status" aria-label="الكورس بيتحمّل" className={`min-h-screen overflow-hidden bg-white pt-[70px] dark:bg-black md:hidden ${slide ? "rt-in" : ""}`}>
      {bar && (
        <div className="fixed inset-x-0 top-0 z-50 px-3 pt-2">
          <div className="nb-cap relative flex items-center justify-center"><span className="nb-ptitle relative py-1 text-[19px] font-black leading-[1.6]">{kashida("تفاصيل الكورس", 2)}</span><LiquidEdge /></div>
        </div>
      )}
      <div className="cs-hero relative flex aspect-[16/10.5] w-full items-center justify-center overflow-hidden">
        <span aria-hidden className="cs-atom block w-[92px] opacity-60"><Atom /></span>
        {src && <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}
        <span className="cs-fade absolute inset-x-0 bottom-0 h-[46%]" />
      </div>
      <div className="relative -mt-14 px-5">
        <div className="flex h-9 items-start">{peek?.title ? <p className="cs-t line-clamp-1 text-[20px] font-extrabold leading-snug">{peek.title}</p> : <Bone className="h-7 w-[58%] rounded-full" />}</div>
        <div className="mt-2 flex h-5 items-center gap-2.5"><Bone className="h-4 w-12 rounded-full" /><Bone className="h-4 w-20 rounded-full" /><Bone className="h-4 w-24 rounded-full" /></div>
        <Bone className="mt-5 h-[54px] rounded-[18px]" />
        <div className="mt-5 h-[101px] space-y-3.5 pt-2"><Bone className="h-3 rounded-full" /><Bone className="h-3 w-[92%] rounded-full" /><Bone className="h-3 w-[64%] rounded-full" /></div>
        <div className="mt-5 grid grid-cols-4 gap-2">{[0, 1, 2, 3].map((i) => <Bone key={i} className="h-[86px] rounded-[16px]" />)}</div>
        <div className="mb-3 mt-6 flex h-[29px] items-center"><Bone className="h-5 w-32 rounded-full" /></div>
        <UnitBones />
      </div>
      <BoneStyle />
    </div>
  );
}
