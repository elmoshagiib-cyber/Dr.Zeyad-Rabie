/** الصف لسه مفيهوش كورسات (موبايل) */
import { useNavigate } from "react-router-dom";
import { PiWhatsappLogoFill } from "react-icons/pi";
import { Quiet, QuietGo } from "@/components/ui/Quiet";

export default function EmptyCourses({ grade }: { grade?: string }) {
  const navigate = useNavigate(), g = (grade || "").replace("الصف ", "").trim();
  const ask = `https://wa.me/201109414585?text=${encodeURIComponent(`السلام عليكم، كورسات ${grade || "الصف"} هتنزل إمتى؟`)}`;
  return (
    <Quiet title="لسه مفيش كورسات" text={g ? `كورسات ${g} هتلاقيها هنا أول ما تنزل` : "أول ما تنزل هتلاقيها هنا"}>
      <QuietGo onClick={() => navigate(g.includes("الإعدادي") ? "/stage/prep" : "/stage/secondary")}>شوف صف تاني</QuietGo>
      <a href={ask} target="_blank" rel="noopener noreferrer" className="qt-b2 flex h-[54px] items-center gap-2.5 rounded-full px-7 text-[17px] font-black"><PiWhatsappLogoFill size={21} /> اسأل هتنزل إمتى</a>
    </Quiet>
  );
}
