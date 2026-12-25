import { DeskHead } from "@/features/student/desk/kit";
import { DeskForum } from "@/features/student/desk/Pages";
import { Swords, Trophy, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MFeatureHero, MFeatureList, MArt } from "@/components/mobile/MFeature";
import { PiSwordFill, PiLightningDuotone, PiCrownSimpleDuotone, PiArrowsClockwiseDuotone } from "react-icons/pi";

export default function ForumPage() {
  const navigate = useNavigate();
  return (
    <>
    <DeskHead title="البطولة" />
    <DeskForum />
    <div dir="rtl" className="web:hidden md:hidden p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">

      {/* ═══ الموبايل ═══ */}
      <div className="flex flex-col gap-4 md:hidden">
        <MFeatureHero
          art={<MArt><PiSwordFill size={36} /></MArt>}
          badge="قريبًا"
          title="بطولة الأسئلة"
          text="مسابقة أسئلة مباشرة بين طلاب المنصة، كل طالب بينافس زمايله في نفس الصف، واللي يجاوب صح أكتر يبقى بطل صفه"
        >
          <button
            onClick={() => navigate("/dashboard/mistakes")}
            className="mf-btn flex h-12 w-full items-center justify-center rounded-[15px] text-[14px] font-black"
          >
            استعد لها وراجع أخطاءك
          </button>
        </MFeatureHero>

        <MFeatureList
          title="هتلاقي إيه في البطولة؟"
          items={[
            { icon: <PiLightningDuotone size={24} />, title: "منافسة مباشرة", sub: "تحدّي حي بينك وبين زمايلك", c: "#EA580C" },
            { icon: <PiCrownSimpleDuotone size={24} />, title: "بطل كل صف", sub: "لقب خاص لأقوى طالب في صفه", c: "#CA8A04" },
            { icon: <PiArrowsClockwiseDuotone size={24} />, title: "تحديث مستمر", sub: "جولات ومسابقات جديدة بانتظام", c: "#0891B2" },
          ]}
        />
      </div>

      {/* Header */}
      

      {/* Big colored card */}
      

    </div>
    </>
  );
}