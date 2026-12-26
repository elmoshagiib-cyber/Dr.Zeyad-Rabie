/** صفحة أو قسم لسه فاضي: كاس الكيميا وتحته كلمتين من غير بوكس. نفس الشكل في الموقع والتطبيق */
import { useId, type ReactNode } from "react";

const GLASS = "M82 14V82L22 188A24 24 0 0 0 43 224H177A24 24 0 0 0 198 188L138 82V14Z";
/** الكاس: حدوده بلون الوضع (بنفسجي في الفاتح وأبيض في الغامق)، والمحلول أصفر بيتموج */
export function Cup({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden viewBox="0 0 220 240" className={`qt-c ${className}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs><clipPath id={id}><path d={GLASS} /></clipPath></defs><path d={GLASS} className="qt-g" />
      <g clipPath={`url(#${id})`}><path className="qt-w" d="M-80 158q20 -9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V240H-80Z" fill="#EACD2C" />{[[86, 0], [128, 1.1], [108, 2]].map(([x, d]) => <circle key={x} className="qt-b0" cx={x} cy="212" r="6.500" fill="#FFFFFF" style={{ animationDelay: `${d}s` }} />)}</g>
      <path d={GLASS} stroke="currentColor" strokeWidth="9" /><path d="M68 14H152" stroke="currentColor" strokeWidth="12" /><path d="M58 174L84 128" stroke="currentColor" strokeWidth="7" opacity=".35" />
    </svg>
  );
}
export const Quiet = ({ title, text, small, cup = !small, children }: { title: ReactNode; text?: ReactNode; small?: boolean; cup?: boolean; children?: ReactNode }) => (
  <div className={`qt mx-auto flex max-w-[520px] flex-col items-center px-4 text-center ${small ? "py-9" : "min-h-[max(400px,calc(100dvh-330px))] justify-center py-6"}`}>
    {cup && <Cup className={small ? "mb-4 h-[112px] md:h-[132px]" : "mb-6 h-[clamp(148px,20vh,196px)]"} />}
    <b className={`qt-t font-black leading-[1.55] ${small ? "text-[20px] md:text-[22px]" : "text-[clamp(25px,2.6vw,34px)]"}`}>{title}</b>
    {text && <p className={`qt-m mt-1 font-bold leading-[1.85] ${small ? "text-[15.5px] md:text-[16.5px]" : "text-[16.5px] md:text-[18.5px]"}`}>{text}</p>}
    {children && <div className="mt-6 flex flex-wrap justify-center gap-2.5">{children}</div>}
    <style>{`.qt-c { color: #6323E6; } html.dark .qt-c { color: #FFFFFF; } .qt-g { fill: #F4F4F5; } html.dark .qt-g { fill: #17171B; } .qt-b0 { opacity: .85; } @media (prefers-reduced-motion: no-preference) { .qt-w { animation: qt-w 3.6s linear infinite; } .qt-b0 { animation: qt-b0 3.2s ease-in infinite; } } @keyframes qt-w { to { transform: translateX(80px); } } @keyframes qt-b0 { 0% { transform: none; opacity: 0; } 15% { opacity: .9; } 60%, 100% { transform: translateY(-58px); opacity: 0; } }
      .qt-t { color: #14101F; } html.dark .qt-t { color: #F5F5F7; } .qt-m { color: #63636B; } html.dark .qt-m { color: #A0A0AA; } .qt-b { background: #6323E6; color: #FFFFFF; } html.dark .qt-b { background: #EACD2C; color: #17112B; } .qt-b2 { background: #EFEFF1; color: #14101F; } html.dark .qt-b2 { background: #1F1F24; color: #F5F5F7; }`}</style>
  </div>
);
export const QuietGo = ({ children, onClick, soft }: { children: ReactNode; onClick: () => void; soft?: boolean }) => <button type="button" onClick={onClick} className={`${soft ? "qt-b2" : "qt-b"} flex h-[54px] cursor-pointer items-center gap-2.5 rounded-full px-8 text-[17px] font-black transition-transform active:scale-[.97]`}>{children}</button>;
