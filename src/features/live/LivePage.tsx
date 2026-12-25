/** «البث المباشر» للطالب: الشغالة أو القريبة فوق كبيرة، وتحتها القادمة واللي خلصت */
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { LiveStyle, Tower } from "./bits";
import { LiveCard, LiveRow } from "./LiveCard";
import { pickLive, useLives } from "./store";

const T = ({ children }: { children: string }) => <h2 className="lv-h mb-3.5 text-[clamp(24px,2.400vw,31px)] font-black leading-[1.5]">{kashida(children, 1)}</h2>;
export default function LivePage() {
  const { user } = useApp(), navigate = useNavigate(), list = useLives(user?.studentId), top = pickLive(list);
  const next = (list || []).filter((x) => x.id !== top?.id && (x.status === "scheduled" || x.status === "canceled" || x.status === "live")).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at)), old = (list || []).filter((x) => x.status === "ended").sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at));
  return (
    <StudentLayout title="البث المباشر">
      <div className="dk-in lv space-y-9 md:space-y-11">
        {!list ? <div className="lv-card h-[300px] animate-pulse rounded-[36px]" />
          : !list.length ? <section className="lv-panel flex flex-col items-center rounded-[36px] px-6 pb-11 pt-10 text-center text-white"><Tower className="h-[150px] w-[190px]" /><b className="mt-5 text-[25px] font-black leading-[1.6] md:text-[30px]">لسه مفيش بث مباشر</b><p className="max-w-[430px] text-[17px] font-bold leading-[1.8]">أول ما المستر يحدد ميعاد حصة لصفّك هتلاقيها هنا، وهيوصلك إشعار.</p></section>
          : <>
            {top && <LiveCard s={top} />}
            {next.length > 0 && <section><T>الحصص القادمة</T><ul className="grid gap-x-5 gap-y-4 md:grid-cols-2 md:gap-y-8 xl:grid-cols-3">{next.map((s) => <li key={s.id}><LiveRow s={s} go={() => navigate(`/dashboard/live/${s.id}`)} /></li>)}</ul></section>}
            {old.length > 0 && <section><T>حصص خلصت</T><ul className="grid gap-x-5 gap-y-4 md:grid-cols-2 md:gap-y-8 xl:grid-cols-3">{old.map((s) => <li key={s.id}><LiveRow s={s} go={() => navigate(`/dashboard/live/${s.id}`)} /></li>)}</ul></section>}
          </>}
      </div>
      <LiveStyle /><style>{`.lv-tile .lv-cover { transition: transform .35s cubic-bezier(.22,.8,.24,1); } @media (hover: hover) { .lv-tile:not(:disabled):hover .lv-cover { transform: translateY(-4px); } }`}</style>
    </StudentLayout>
  );
}
