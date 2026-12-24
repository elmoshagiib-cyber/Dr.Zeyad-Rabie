/**
 * رسومات الكيميا الشفافة اللي في الخلفية — مشتركة بين صفحة "قريبًا" وصفحة تسجيل دخول لوحة التحكم.
 */
import type { ReactNode } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const Benzene = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <polygon points="50,8 86,29 86,71 50,92 14,71 14,29" />
    <circle cx="50" cy="50" r="22" />
    <line x1="50" y1="8" x2="50" y2="-6" />
    <line x1="86" y1="71" x2="98" y2="78" />
  </svg>
);
export const Flask = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <path d="M38 8h24M42 8v28L16 84a6 6 0 0 0 5 9h58a6 6 0 0 0 5-9L58 36V8" />
    <path d="M27 66h46" />
    <circle cx="44" cy="78" r="3" />
    <circle cx="58" cy="74" r="2" />
    <circle cx="52" cy="84" r="2.5" />
  </svg>
);
export const Atom = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <circle cx="50" cy="50" r="5" fill="currentColor" />
    <ellipse cx="50" cy="50" rx="44" ry="16" />
    <ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(60 50 50)" />
    <ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(120 50 50)" />
  </svg>
);
export const Molecule = () => (
  <svg viewBox="0 0 120 100" {...S}>
    <line x1="30" y1="60" x2="60" y2="40" />
    <line x1="60" y1="40" x2="92" y2="58" />
    <line x1="60" y1="40" x2="60" y2="12" />
    <circle cx="60" cy="40" r="11" />
    <circle cx="26" cy="63" r="8" />
    <circle cx="96" cy="61" r="8" />
    <circle cx="60" cy="9" r="6" />
  </svg>
);
export const TestTube = () => (
  <svg viewBox="0 0 60 120" {...S}>
    <path d="M18 6h24M22 6v88a8 8 0 0 0 16 0V6" />
    <path d="M22 60h16" />
    <circle cx="30" cy="80" r="2.5" />
    <circle cx="28" cy="70" r="1.6" />
  </svg>
);
export const Beaker = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <path d="M18 12h64M24 12v70a8 8 0 0 0 8 8h36a8 8 0 0 0 8-8V12" />
    <path d="M24 52h52" />
    <path d="M60 28h12M60 40h12M64 64h8" />
  </svg>
);
export const Tile = ({ n, s, name }: { n: string; s: string; name: string }) => (
  <svg viewBox="0 0 90 100" {...S}>
    <rect x="4" y="4" width="82" height="92" rx="10" />
    <text x="14" y="24" fontSize="13" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{n}</text>
    <text x="45" y="64" fontSize="34" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{s}</text>
    <text x="45" y="84" fontSize="10" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{name}</text>
  </svg>
);
export const Formula = ({ children }: { children: ReactNode }) => (
  <span dir="ltr" className="font-semibold" style={{ fontFamily: "'Geist Variable', sans-serif", fontSize: "inherit" }}>
    {children}
  </span>
);

/** كل عنصر: مكانه + حجمه + دوران + تأخير الحركة. اللي عليه mobile:false بيختفي على الموبايل */
const DOODLES: { el: ReactNode; top: string; left: string; size: number; rot: number; delay: number; mobile?: boolean }[] = [
  { el: <Benzene />, top: "30%", left: "8%", size: 96, rot: 10, delay: 0 },
  { el: <Atom />, top: "34%", left: "91%", size: 110, rot: -15, delay: 1.2 },
  { el: <Flask />, top: "74%", left: "90%", size: 84, rot: -10, delay: 0.6, mobile: true },
  { el: <Molecule />, top: "68%", left: "11%", size: 112, rot: 8, delay: 2 },
  { el: <TestTube />, top: "56%", left: "97%", size: 60, rot: 18, delay: 1.6 },
  { el: <Beaker />, top: "76%", left: "6%", size: 78, rot: 6, delay: 0.3, mobile: true },
  { el: <Tile n="6" s="C" name="Carbon" />, top: "16%", left: "20%", size: 62, rot: -8, delay: 2.4 },
  { el: <Tile n="8" s="O" name="Oxygen" />, top: "52%", left: "4%", size: 56, rot: 10, delay: 1 },
  { el: <Formula>H₂O</Formula>, top: "18%", left: "80%", size: 28, rot: -6, delay: 0.9 },
  { el: <Formula>CO₂</Formula>, top: "48%", left: "17%", size: 24, rot: 4, delay: 2.2 },
  { el: <Formula>NaCl</Formula>, top: "60%", left: "84%", size: 24, rot: 6, delay: 1.4 },
  { el: <Formula>H₂SO₄</Formula>, top: "84%", left: "22%", size: 22, rot: -4, delay: 0.4 },
];

export function ChemBackground({ opacity = 0.07 }: { opacity?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ color: `rgba(245,243,247,${opacity})` }}>
      {DOODLES.map((d, i) => (
        <div
          key={i}
          className={`absolute ${d.mobile ? "" : "hidden lg:block"}`}
          style={{ top: d.top, left: d.left, width: d.size, fontSize: d.size, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}
        >
          <div className="chem-drift" style={{ animation: `chem-drift 9s ease-in-out ${d.delay}s infinite` }}>
            {d.el}
          </div>
        </div>
      ))}
      <style>{`
        @keyframes chem-drift { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
        @media (prefers-reduced-motion: reduce) { .chem-drift { animation: none !important; } }
      `}</style>
    </div>
  );
}

/* ───────── نسخة صغيرة لهيدر صفحات لوحة التحكم ─────────
   بتتحط جوه الهيدر الأزرق (اللي فيه relative overflow-hidden)،
   الرسومات بتبقى في الناحية الشمال عشان العنوان على اليمين. */
const HEADER_DOODLES: { el: ReactNode; left: string; top: string; size: number; rot: number; delay: number; mobile?: boolean }[] = [
  { el: <Benzene />, left: "4%", top: "58%", size: 74, rot: 12, delay: 0, mobile: true },
  { el: <Formula>H₂O</Formula>, left: "15%", top: "26%", size: 22, rot: -8, delay: 1.1, mobile: true },
  { el: <Atom />, left: "24%", top: "62%", size: 66, rot: -14, delay: 0.5 },
  { el: <Tile n="6" s="C" name="Carbon" />, left: "35%", top: "34%", size: 44, rot: 8, delay: 1.6 },
  { el: <Flask />, left: "45%", top: "66%", size: 54, rot: -6, delay: 0.9 },
  { el: <Formula>NaCl</Formula>, left: "53%", top: "28%", size: 18, rot: 6, delay: 2.1 },
];

export function HeaderDoodles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden" style={{ color: "rgba(255,255,255,0.16)" }}>
      {HEADER_DOODLES.map((d, i) => (
        <div
          key={i}
          className={`absolute ${d.mobile ? "" : "hidden md:block"}`}
          style={{ left: d.left, top: d.top, width: d.size, fontSize: d.size, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}
        >
          <div className="chem-drift" style={{ animation: `chem-drift 9s ease-in-out ${d.delay}s infinite` }}>
            {d.el}
          </div>
        </div>
      ))}
      <style>{`
        @keyframes chem-drift { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-6px) rotate(4deg); } }
        @media (prefers-reduced-motion: reduce) { .chem-drift { animation: none !important; } }
      `}</style>
    </div>
  );
}

/* ───────── نسخة للسايد بار بتاع لوحة التحكم ─────────
   بتتحط جوه السايد بار (relative overflow-hidden) ورا القائمة.
   اللون بيتغير مع الوضع: بنفسجي خفيف في الفاتح، أبيض خفيف في الداكن. */
const SIDEBAR_DOODLES: { el: ReactNode; left: string; top: string; size: number; rot: number; delay: number }[] = [
  { el: <Atom />, left: "18%", top: "17%", size: 62, rot: -14, delay: 0 },
  { el: <Formula>H₂O</Formula>, left: "14%", top: "30%", size: 17, rot: 8, delay: 1.3 },
  { el: <Benzene />, left: "20%", top: "41%", size: 54, rot: 12, delay: 0.7 },
  { el: <Tile n="6" s="C" name="Carbon" />, left: "13%", top: "55%", size: 38, rot: -8, delay: 2 },
  { el: <Flask />, left: "21%", top: "66%", size: 46, rot: -6, delay: 1 },
  { el: <Formula>NaCl</Formula>, left: "14%", top: "77%", size: 15, rot: -5, delay: 1.7 },
];

export function SidebarDoodles() {
  return (
    <div aria-hidden className="ins-sb-doodles pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {SIDEBAR_DOODLES.map((d, i) => (
        <div
          key={i}
          className="absolute"
          style={{ left: d.left, top: d.top, width: d.size, fontSize: d.size, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}
        >
          <div className="chem-drift" style={{ animation: `chem-drift 10s ease-in-out ${d.delay}s infinite` }}>
            {d.el}
          </div>
        </div>
      ))}
      <style>{`
        .ins-sb-doodles { color: rgba(99, 35, 230, 0.09); }
        html.dark .ins-sb-doodles { color: rgba(255, 255, 255, 0.055); }
        @keyframes chem-drift { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-6px) rotate(4deg); } }
        @media (prefers-reduced-motion: reduce) { .chem-drift { animation: none !important; } }
      `}</style>
    </div>
  );
}
