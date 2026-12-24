/** الصف لسه مفيهوش كورسات (موبايل): دورق بيغلي بدل صفحة فاضية */
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiSquaresFourFill, PiWhatsappLogoFill } from "react-icons/pi";
import { LiveFlask } from "@/features/auth/components/AuthFlask";
import { AuthStyles } from "@/features/auth/components/AuthKit";
import { kashida } from "@/components/ui/KTitle";

export default function EmptyCourses({ grade }: { grade?: string }) {
  const navigate = useNavigate();
  const g = (grade || "").replace("الصف ", "").trim();
  const ask = `https://wa.me/201109414585?text=${encodeURIComponent(`السلام عليكم، كورسات ${grade || "الصف"} هتنزل إمتى؟`)}`;
  return (
    <motion.div dir="rtl" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }}
      className="flex min-h-[calc(100dvh-210px)] flex-col items-center justify-center px-3 pb-6 text-center">
      <div className="relative h-[186px] w-[173px]">
        <LiveFlask fill={0.62} corked={false} done={false} shake={0} drop={0} />
        {/* بخار */}
        {[0, 1, 2].map((i) => (
          <motion.span key={i} aria-hidden className="absolute -top-3 h-[11px] w-[11px] rounded-full bg-[#EACD2C]" style={{ left: `${40 + i * 8}%` }}
            animate={{ y: [10, -34], opacity: [0, 1, 0], scale: [0.5, 1, 0.7] }} transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity, ease: "easeOut" }} />
        ))}
      </div>
      <h2 className="rw-h mt-6 text-[25px] font-black leading-[1.55]">الكورسات بتتحضّر في {kashida("المعمل", 2)}</h2>
      <p className="rw-m mt-1.5 max-w-[290px] text-[15px] font-bold leading-[27px]">{g ? <>لسه مفيش كورسات <b className="rw-t font-black">{g.replace(/^ال/, "لل")}</b>، وأول ما تنزل هتلاقيها هنا.</> : "لسه مفيش كورسات هنا، وأول ما تنزل هتلاقيها في نفس المكان."}</p>
      <div className="mt-7 w-full max-w-[340px] space-y-2.5">
        <button type="button" onClick={() => navigate(g.includes("الإعدادي") ? "/stage/prep" : "/stage/secondary")} className="rw-cta flex h-[56px] w-full items-center justify-center gap-2 rounded-[18px] text-[16.5px] font-black active:scale-[.985]"><PiSquaresFourFill size={20} /> شوف صف {kashida("تاني", 2)}</button>
        <a href={ask} target="_blank" rel="noopener noreferrer" className="rw-prev flex h-[52px] w-full items-center justify-center gap-2 rounded-[17px] text-[15.5px] font-black active:scale-[.985]"><PiWhatsappLogoFill size={21} /> اسأل هتنزل إمتى</a>
      </div>
      <AuthStyles />
    </motion.div>
  );
}
