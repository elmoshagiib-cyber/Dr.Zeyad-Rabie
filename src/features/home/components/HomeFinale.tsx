/** آخر الصفحة: المحلول البنفسجي مالي الشاشة، ودورق عايم على الموج، والدعوة والتواصل جواه */
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { PiWhatsappLogoFill } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { LiveFlask } from "@/features/auth/components/AuthFlask";

const WAVE = "M0 20Q50 0 100 20T200 20T300 20T400 20T500 20T600 20T700 20T800 20V60H0Z";
const BUBBLES = [[8, 13, 0, 7], [23, 7, 2.4, 6], [47, 10, 4.1, 8], [66, 6, 1.2, 5.5], [82, 15, 3.2, 7.5], [93, 8, 5, 6.5]];

export default function HomeFinale() {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const loop = (duration: number) => ({ duration, ease: "linear" as const, repeat: Infinity });
  return (
    <footer data-nav="ابدأ دلوقتي" className="hf-end relative mt-[150px] text-white">
      {/* الموج */}
      <div aria-hidden className="absolute inset-x-0 -top-[39px] h-[40px] overflow-hidden">
        <motion.svg viewBox="0 0 800 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[52px] w-[800px]" animate={still ? undefined : { x: [-200, 0] }} transition={loop(9)}><path d={WAVE} fill="#9A7BF0" className="hf-back" /></motion.svg>
        <motion.svg viewBox="0 0 800 60" preserveAspectRatio="none" className="absolute -bottom-[12px] left-0 h-[52px] w-[800px]" animate={still ? undefined : { x: [0, -200] }} transition={loop(6.5)}><path d={WAVE} fill="#6323E6" /></motion.svg>
      </div>
      {/* الدورق العايم */}
      <motion.div aria-hidden className="hf-flask absolute left-[9%] top-[-128px] h-[138px] w-[128px]" animate={still ? undefined : { y: [0, -7, 0], rotate: [-9, -4, -9] }} transition={{ duration: 4.6, ease: "easeInOut", repeat: Infinity }}>
        <LiveFlask fill={0.66} corked={false} done={false} shake={0} drop={0} />
      </motion.div>

      <div className="relative overflow-hidden bg-[#6323E6] px-5 pb-[max(30px,env(safe-area-inset-bottom))] pt-9">
        <span aria-hidden className="pointer-events-none absolute inset-0">
          {!still && BUBBLES.map(([x, r, d, t]) => <i key={x} className="hf-bub absolute -bottom-6 block rounded-full border-2 border-white/30" style={{ left: `${x}%`, width: r * 2, height: r * 2, animationDelay: `-${d}s`, animationDuration: `${t}s` }} />)}
        </span>
        <motion.h2 initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.6, ease: [0.22, 0.8, 0.24, 1] }} className="relative text-right text-[clamp(46px,14.6vw,62px)] font-black leading-[1.3]">
          جاهز تبدأ<br />{kashida("التفاعل؟", 3)}
        </motion.h2>
        <p className="relative mt-3 text-right text-[16px] font-bold leading-7 text-white/90">اعمل حسابك في خطوتين وابدأ على طول</p>
        <button type="button" onClick={() => navigate("/register")} className="relative mt-7 h-[62px] w-full rounded-[20px] bg-[#EACD2C] text-[19px] font-black text-[#1F1A05] active:scale-[.985]">{kashida("حساب جديد", 2)}</button>
        <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="relative mt-3 flex h-[56px] items-center justify-center gap-2.5 rounded-[20px] bg-[#4E18BF] text-[16px] font-black active:scale-[.985]"><PiWhatsappLogoFill size={22} /> عندك سؤال؟ كلّمنا</a>
        <div className="relative mt-10 text-center"><SocialLinks iconClass="hf-so" textClass="hf-copy" /></div>
      </div>
      <style>{`
        .gh .hf-so { background: #4E18BF; color: #FFFFFF; } .hf-copy { color: rgba(255,255,255,.85); }
        .hf-back { fill: #4814B0; }
        .hf-flask .fl-glass { fill: #FFFFFF; } html.dark .hf-flask .fl-glass { fill: #17171B; }
        .hf-flask .fl-line { stroke: #17112B; stroke-width: 5.5; stroke-linecap: round; stroke-linejoin: round; } html.dark .hf-flask .fl-line { stroke: #FFFFFF; }
        .hf-flask .fl-back { fill: #B89F17; } .hf-flask .fl-liquid { fill: #EACD2C; } .hf-flask .fl-bubble { fill: #FFFFFF; } .hf-flask .fl-mark { stroke: #17112B; stroke-width: 3.5; stroke-linecap: round; } html.dark .hf-flask .fl-mark { stroke: #FFFFFF; }
        .hf-bub { animation: hf-rise linear infinite; }
        @keyframes hf-rise { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: 1; } 80% { opacity: .7; } 100% { transform: translateY(-440px) translateX(14px); opacity: 0; } }
      `}</style>
    </footer>
  );
}
