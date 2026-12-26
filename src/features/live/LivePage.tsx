/** «البث المباشر» للطالب: الشغالة أو القريبة فوق كبيرة، وتحتها القادمة واللي خلصت */
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { Quiet } from "@/components/ui/Quiet";
import { LiveStyle } from "./bits";
import { LiveCard, LiveRow } from "./LiveCard";
import { pickLive, useLives, type Card } from "./store";

const T = ({ children }: { children: string }) => <h2 className="lv-h mb-3.5 text-[clamp(24px,2.400vw,31px)] font-black leading-[1.5]">{kashida(children, 1)}</h2>;
const Rows = ({ list, go }: { list: Card[]; go: (id: Card["id"]) => void }) => <ul className={`grid gap-3.5 md:gap-5 ${list.length > 1 ? "md:grid-cols-2" : ""} ${list.length > 2 ? "xl:grid-cols-3" : ""}`}>{list.map((s) => <li key={s.id}><LiveRow s={s} one={list.length === 1} go={() => go(s.id)} /></li>)}</ul>;
export default function LivePage() {
  const { user } = useApp(), navigate = useNavigate(), list = useLives(user?.studentId), top = pickLive(list);
  const next = (list || []).filter((x) => x.id !== top?.id && (x.status === "scheduled" || x.status === "canceled" || x.status === "live")).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at)), old = (list || []).filter((x) => x.status === "ended").sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at));
  return (
    <StudentLayout title="البث المباشر">
      <div className="dk-in lv space-y-9 md:space-y-11">
        {!list ? <div className="lv-card h-[300px] animate-pulse rounded-[36px]" />
          : !list.length ? <Quiet title="لسه مفيش بث مباشر" text="أول ما المستر يحدد ميعاد حصة لصفّك هتلاقيها هنا، وهيوصلك إشعار" />
          : <>
            {top ? <LiveCard s={top} /> : !next.length && <p className="lv-m px-1 md:-mt-3 text-[17px] font-bold leading-[1.8] md:text-[19px]">مفيش بث قادم دلوقتي، وأول ما المستر يحدد ميعاد هيوصلك إشعار</p>}
            {next.length > 0 && <section><T>الحصص القادمة</T><Rows list={next} go={(id) => navigate(`/dashboard/live/${id}`)} /></section>}
            {old.length > 0 && <section><T>حصص خلصت</T><Rows list={old} go={(id) => navigate(`/dashboard/live/${id}`)} /></section>}
          </>}
      </div>
      <LiveStyle /><style>{`.lv-tile { transition: transform .35s cubic-bezier(.22,.8,.24,1); } @media (hover: hover) { .lv-tile:not(:disabled):hover { transform: translateY(-5px); } }`}</style>
    </StudentLayout>
  );
}
