/** شرح الفكرة: النوتة ليك والسؤال للمستر، كل واحدة بمشهد صغير من المشغّل نفسه */
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiCheckBold, PiMicrophoneFill, PiPaperPlaneTiltFill, PiPencilSimpleFill } from "react-icons/pi";
import { TeacherFace } from "@/components/ui/TeacherFace";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { readCache } from "@/lib/cached";
import { MAX_SEC, PER_DAY } from "./askStore";

export const NoteScene = () => (
  <div aria-hidden className="gd-v relative h-[112px] overflow-hidden rounded-[20px]">
    <span className="gd-pen absolute bottom-[34px] right-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiPencilSimpleFill size={21} /></span>
    <span className="gd-cap absolute right-[72px] top-[22px] flex h-[46px] items-center gap-2 rounded-full bg-[#332B4D] pl-1.5 pr-3 text-[13.5px] font-black text-white"><bdi className="tabular-nums text-[#EACD2C]">12:04</bdi> أرجعلها <i className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#EACD2C] text-[#17112B]"><PiCheckBold size={16} /></i></span>
    <span dir="ltr" className="absolute inset-x-4 bottom-4 block h-[5px] rounded-full bg-[#4A4167]"><i className="absolute inset-y-0 left-0 block w-[46%] rounded-full bg-[#6323E6]" /><i className="absolute -top-[4px] left-[22%] block h-[13px] w-[13px] rounded-full bg-[#EACD2C]" /><i className="gd-dot absolute -top-[4px] left-[45%] block h-[13px] w-[13px] rounded-full bg-[#EACD2C]" /></span>
  </div>
);
export const AskScene = () => (
  <div aria-hidden className="gd-v relative h-[112px] overflow-hidden rounded-[20px] p-3.5">
    <span className="flex h-[40px] w-fit items-center gap-2 rounded-[15px] rounded-br-[5px] bg-[#6323E6] pl-2 pr-3 text-[13px] font-black text-white"><PiMicrophoneFill size={16} />{[9, 16, 22, 12, 19, 8, 15, 21, 11].map((h, i) => <i key={i} className="gd-b block w-[3px] rounded-full bg-white" style={{ height: h, animationDelay: `${i * 0.09}s` }} />)}<bdi className="tabular-nums">0:07</bdi></span>
    <span className="gd-re absolute bottom-3.5 left-3.5 flex h-[40px] items-center gap-2 rounded-[15px] rounded-bl-[5px] bg-[#EACD2C] pl-3 pr-1.5 text-[13.5px] font-black text-[#17112B]"><TeacherFace size={29} /> رد المستر وصل</span>
  </div>
);
export const SceneStyle = () => <style>{`.gd-v { background: #17112B; } html.dark .gd-v { background: #000000; }
        @media (prefers-reduced-motion: no-preference) { .gd-pen { animation: gd-pen 4.5s ease-in-out infinite; } .gd-cap { animation: gd-cap 4.5s ease-in-out infinite; } .gd-dot { animation: gd-dot 4.5s ease-in-out infinite; } .gd-b { animation: gd-b .9s ease-in-out infinite alternate; } .gd-re { animation: gd-re 4.5s ease-in-out infinite; } }
        @keyframes gd-pen { 8%, 16% { transform: scale(.86); } 24% { transform: none; } } @keyframes gd-cap { 0%, 14% { opacity: 0; transform: translateX(16px); } 24%, 88% { opacity: 1; transform: none; } 96%, 100% { opacity: 0; } } @keyframes gd-dot { 0%, 58% { transform: scale(0); } 66%, 94% { transform: none; } 100% { transform: scale(0); } } @keyframes gd-b { to { transform: scaleY(.45); } } @keyframes gd-re { 0%, 38% { opacity: 0; transform: translateY(12px); } 48%, 92% { opacity: 1; transform: none; } 100% { opacity: 0; } }`}</style>;
export function Guide({ first, onGo, only }: { first: boolean; onGo: () => void; only?: "ask" }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const open = () => { const l = readCache<{ lessonId: string; courseId: string }[] | null>(`last:${user?.studentId}`)?.[0]; onGo(); navigate(l ? `/courses/${l.courseId}?lesson=${l.lessonId}` : "/dashboard/courses"); };
  return (
    <section className={first || only ? "" : "nb-sep mt-9 pt-7"}>
      <h3 className={`nb-h font-black leading-[1.5] ${first ? "text-[clamp(25px,6.6vw,34px)]" : "text-[21px]"}`}>{only ? <>اسأل {kashida("المستر", 1)} من جوه الدرس</> : first ? <>كل دقيقة {kashida("مهمة", 1)} هتلاقيها هنا</> : "بتشتغل إزاي؟"}</h3>
      <div className={`mt-4 grid gap-3.5 ${only ? "max-w-[520px]" : "md:grid-cols-2"}`}>
        {!only && <div className="nb-card rounded-[26px] p-4 sm:p-5"><NoteScene /><b className="mt-4 block text-[18.5px] font-black leading-[1.6]">النوتة ليك إنت</b><p className="nb-m mt-0.5 text-[15.5px] font-bold leading-[1.85]">القلم الأصفر بيوقف الفيديو. اكتب كلمة أو علّم على الدقيقة، ومن هنا ترجعلها بدوسة. محدش بيشوفها غيرك.</p></div>}
        <div className="nb-card rounded-[26px] p-4 sm:p-5"><AskScene /><b className="mt-4 block text-[18.5px] font-black leading-[1.6]">السؤال بيوصل للمستر</b><p className="nb-m mt-0.5 text-[15.5px] font-bold leading-[1.85]">من نفس القلم اختار «سؤال»، واكتبه أو سجّله لحد {MAX_SEC} ثانية. الرد هيجيلك في «أسئلتي». ليك {PER_DAY} أسئلة كل يوم.</p></div>
      </div>
      {first && <button type="button" onClick={open} className="mt-5 flex h-[56px] items-center gap-3 rounded-full bg-[#EACD2C] px-8 text-[17px] font-black text-[#17112B] active:scale-[.98]">{only ? <PiPaperPlaneTiltFill size={20} /> : <PiPencilSimpleFill size={20} />} افتح آخر درس <PiArrowLeftBold size={17} /></button>}
      <SceneStyle />
    </section>
  );
}
