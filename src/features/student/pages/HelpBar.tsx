/** آخر «يومي»: مشكلة في المنصة = واتساب، وسؤال في الكيميا = المستر */
import { useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiWhatsappLogoFill } from "react-icons/pi";

const Go = () => <span aria-hidden className="hb-go flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full"><PiArrowLeftBold size={21} /></span>;
export function HelpBar() {
  const navigate = useNavigate();
  return (
    <section aria-label="المساعدة" className="hb">
      <button type="button" onClick={() => navigate("/dashboard/questions")} className="hb-c hb-1">
        <img src="/images/teacher-face.webp" alt="" loading="lazy" className="hb-i object-cover" /><span className="min-w-0 flex-1"><b>سؤال في الكيميا؟</b><span>ابعته لمستر زياد وهيرد عليك هنا</span></span><Go />
      </button>
      <a href="https://wa.me/201109414585" target="_blank" rel="noopener noreferrer" className="hb-c hb-2">
        <span aria-hidden className="hb-i flex items-center justify-center bg-[#0F7A4A] text-white"><PiWhatsappLogoFill size={42} /></span><span className="min-w-0 flex-1"><b>مشكلة في المنصة؟</b><span>كلّمنا على واتساب وهنحلّها معاك</span></span><Go />
      </a>
      <style>{`.hb { display: grid; gap: 12px; } .wd .hb { margin-top: 44px; } .hb-c { display: flex; align-items: center; gap: 16px; border-radius: 32px; padding: 16px; text-align: right; cursor: pointer; transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .hb-c:active { transform: scale(.98); } .hb-c:focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; } .hb-i { width: 70px; height: 70px; border-radius: 24px; flex-shrink: 0; } .hb b { display: block; font-size: 20px; font-weight: 900; line-height: 1.55; } .hb b + span { display: block; font-size: 16px; font-weight: 700; line-height: 1.65; }
        .hb-1 { background: #6323E6; color: #FFFFFF; } html.dark .hb-1 { background: #4E18BF; } .hb-2 { background: #F4F4F5; color: #14101F; } html.dark .hb-2 { background: #17171B; color: #F5F5F7; } .hb-1 .hb-go { background: #EACD2C; color: #17112B; } .hb-2 .hb-go { background: #FFFFFF; color: #0F7A4A; } html.dark .hb-2 .hb-go { background: #2A2A30; color: #4ADE80; } .hb-go { transition: transform .3s; } @media (hover: hover) { .hb-c:hover { transform: translateY(-4px); } .hb-c:hover .hb-go { transform: translateX(-5px); } }
        @container (min-width: 580px) { .wd .hb { margin-top: 72px; } } @container (min-width: 760px) { .hb { grid-template-columns: 1fr 1fr; gap: 20px; } .hb-c { padding: 24px 26px; border-radius: 40px; gap: 20px; } } @container (min-width: 920px) { .hb-i { width: 88px; height: 88px; border-radius: 30px; } .hb b { font-size: 25px; } .hb b + span { font-size: 17.500px; } } @container (max-width: 380px) { .hb .hb-go { display: none; } }`}</style>
    </section>
  );
}
