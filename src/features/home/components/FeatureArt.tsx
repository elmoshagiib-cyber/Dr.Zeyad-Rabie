/**
 * رسومات مميزات المنصة (موبايل): مرسومة بألوان الهوية بس، بنفسجي وأصفر وأبيض وحبر.
 * الحركة هادية وبتشتغل للكارت الظاهر، وبتقف مع "تقليل الحركة".
 */
import type { ReactNode } from "react";

const P = "#6323E6", D = "#4814B0", Y = "#EACD2C", K = "#17112B", W = "#FFFFFF";
const HEX = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
/** من غير خلفية: الرسمة بتاخد لون الكارت اللي هي فيه */
const Box = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 160 128" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 block h-full w-full overflow-visible" style={{ direction: "ltr" }} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

/* 1: فيديو الشرح، والمركّب بيترسم على السبورة */
const Video = () => (
  <Box>
    <circle cx="146" cy="10" r="40" fill={D} />
    <rect x="20" y="22" width="120" height="82" rx="13" fill={K} />
    <g stroke={W} strokeWidth="3.4">
      <polygon points={HEX(62, 54, 19)} className="fa-draw" pathLength={1} />
      <path d="M78.5 44.5L95 35M95 35L111 44.500M111 44.5V62" className="fa-draw fa-d2" pathLength={1} />
    </g>
    <circle cx="62" cy="54" r="9.500" stroke={Y} strokeWidth="3.4" />
    <circle cx="111" cy="66" r="5" fill={Y} />
    <path d="M34 91H126" stroke={W} strokeOpacity=".22" strokeWidth="5" />
    <path d="M34 91H126" stroke={Y} strokeWidth="5" className="fa-play" pathLength={1} />
    <circle cx="124" cy="100" r="20" fill={Y} stroke={P} strokeWidth="5" />
    <path d="M119 91.500L132 100L119 108.500Z" fill={K} stroke={K} strokeWidth="3" />
  </Box>
);

/* 2: المعمل: دورق بيتفاعل وأنبوبة بتنقّط فيه */
const Lab = () => (
  <Box>
    <path d="M-90 108H400V130H-90Z" fill={P} /><path d="M-90 108H400" stroke={K} strokeWidth="4.500" />
    <path d="M70 34V62L42 98A7 7 0 0 0 48 108H112A7 7 0 0 0 118 98L90 62V34Z" fill={W} />
    <path d="M58.500 77Q69 72 80 77T101.500 77L118 98A7 7 0 0 1 112 108H48A7 7 0 0 1 42 98Z" fill={P} />
    {[[66, 0], [80, 1], [93, 2]].map(([x, i]) => <circle key={x} cx={x} cy="100" r={i === 1 ? 4.5 : 3.2} fill={W} className="fa-bub" style={{ animationDelay: `${i * 0.7}s` }} />)}
    <path d="M70 34V62L42 98A7 7 0 0 0 48 108H112A7 7 0 0 0 118 98L90 62V34" stroke={K} strokeWidth="4.500" />
    <path d="M64 34H96" stroke={K} strokeWidth="6" />
    <g className="fa-tube">
      <path d="M92 14L124 2L130 16L98 28A7.500 7.500 0 0 1 92 14Z" fill={W} stroke={K} strokeWidth="4" />
      <path d="M96 17L112 11L116 18.500L99 24.500A4 4 0 0 1 96 17Z" fill={P} />
    </g>
    <circle cx="82" cy="30" r="3.600" fill={P} className="fa-drop" />
    <rect x="10" y="62" width="30" height="46" rx="6" fill={P} />
    <text x="25" y="92" textAnchor="middle" fontSize="19" fontWeight="800" fill={W} fontFamily="Geist Variable, Arial">Na</text>
    <text x="15" y="74.500" fontSize="8" fontWeight="800" fill={Y} fontFamily="Geist Variable, Arial">11</text>
    <path d="M128 72V100A8 8 0 0 0 144 100V72" fill={W} stroke={K} strokeWidth="4" /><path d="M130 88H142V100A6 6 0 0 1 130 100Z" fill={P} /><path d="M124 72H148" stroke={K} strokeWidth="5" />
  </Box>
);

/* 3: ورقة الإجابة والنتيجة */
const Result = () => (
  <Box>
    <circle cx="4" cy="112" r="48" fill={D} />
    <g transform="rotate(-5 66 70)">
      <rect x="24" y="16" width="84" height="124" rx="11" fill={W} />
      {[38, 62, 86, 110].map((y, r) => (
        <g key={y}>
          <path d={`M88 ${y}H97`} stroke={K} strokeWidth="4.500" />
          {[36, 53, 70].map((x, c) => {
            const on = c === [1, 0, 2, 1][r];
            return <circle key={x} cx={x} cy={y} r="6.200" fill={on ? P : W} stroke={on ? P : "#CFCFD6"} strokeWidth="2.600" className={on ? "fa-pop" : undefined} style={on ? { animationDelay: `${r * 0.25}s` } : undefined} />;
          })}
        </g>
      ))}
    </g>
    <circle cx="117" cy="68" r="31" fill={K} />
    <circle cx="117" cy="68" r="23" stroke={W} strokeOpacity=".2" strokeWidth="5.500" />
    <circle cx="117" cy="68" r="23" stroke={Y} strokeWidth="5.500" className="fa-ring" pathLength={1} transform="rotate(-90 117 68)" />
    <path d="M107.500 68.500L114.500 75.500L127.500 61.500" stroke={W} strokeWidth="5.500" />
  </Box>
);

/* 4: الغلط بيتقلب صح */
const Mistakes = () => (
  <Box>
    <circle cx="156" cy="108" r="46" fill="#D9BC1E" />
    <g transform="rotate(-13 60 70)"><rect x="22" y="30" width="66" height="80" rx="11" fill={P} /><path d="M34 58L50 74M50 58L34 74" stroke={W} strokeWidth="6" /></g>
    <g transform="rotate(7 100 68)">
      <rect x="62" y="20" width="74" height="90" rx="12" fill={W} />
      <path d="M100 37H122M88 49H122" stroke="#CFCFD6" strokeWidth="5" />
      <circle cx="99" cy="80" r="18.500" fill={Y} className="fa-pop" />
      <path d="M90.500 80.500L96.500 86.500L108 74.500" stroke={K} strokeWidth="5.500" className="fa-draw fa-slow" pathLength={1} />
    </g>
    <path d="M22 104A26 26 0 0 0 58 117" stroke={K} strokeWidth="5" /><path d="M50 122L59.500 117L55 107.500" stroke={K} strokeWidth="5" />
  </Box>
);

/* 5: منصة التتويج */
const Champs = () => (
  <Box>
    <path d="M80 44L-190 -178H-70ZM80 44L350 -178H230ZM80 44L26 -178H134Z" fill={D} />
    <rect x="14" y="88" width="46" height="50" rx="7" fill={W} /><rect x="100" y="98" width="46" height="40" rx="7" fill={W} /><rect x="55" y="72" width="50" height="66" rx="7" fill={Y} />
    <g fontWeight="900" textAnchor="middle" fontFamily="Geist Variable, Arial"><text x="80" y="105" fontSize="27" fill={K}>1</text><text x="37" y="114" fontSize="20" fill={P}>2</text><text x="123" y="121" fontSize="17" fill={P}>3</text></g>
    <g className="fa-float">
      <path d="M62 24H54A9 9 0 0 0 65 38M98 24H106A9 9 0 0 1 95 38" stroke={W} strokeWidth="4.500" />
      <path d="M61 15H99V30A19 19 0 0 1 61 30Z" fill={W} /><path d="M80 48V60M68 63H92" stroke={W} strokeWidth="7" />
      <polygon points={HEX(80, 29, 10)} fill={P} /><circle cx="80" cy="29" r="3.800" fill={Y} />
    </g>
    <g fill={Y} className="fa-twk"><path d="M30 58l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3Z" /><path d="M128 66l2.500 6 6 2.500-6 2.500-2.500 6-2.500-6-6-2.500 6-2.500Z" /></g>
  </Box>
);

/* 6: الدعم: سؤال والرد عليه */
const Support = () => (
  <Box>
    <circle cx="150" cy="122" r="42" fill="#D9BC1E" />
    <path d="M62 16H134A13 13 0 0 1 147 29V55A13 13 0 0 1 134 68H132V81L117 68H62A13 13 0 0 1 49 55V29A13 13 0 0 1 62 16Z" fill={W} />
    <path d="M102 34H131M84 49H131" stroke="#CFCFD6" strokeWidth="6" />
    <circle cx="66" cy="42" r="8" fill={P} /><path d="M66 39V42.500" stroke={W} strokeWidth="3" />
    <path d="M25 58H88A13 13 0 0 1 101 71V94A13 13 0 0 1 88 107H45L29 120V107H25A13 13 0 0 1 12 94V71A13 13 0 0 1 25 58Z" fill={P} stroke={Y} strokeWidth="5" />
    {[38, 56.5, 75].map((x, i) => <circle key={x} cx={x} cy="82.500" r="5.600" fill={W} className="fa-dot" style={{ animationDelay: `${i * 0.18}s` }} />)}
  </Box>
);

export const FEATURE_ART = [Video, Lab, Result, Mistakes, Champs, Support];

export const FeatureArtStyles = () => (
  <style>{`
    @media (prefers-reduced-motion: no-preference) {
      .fa-live :is(.fa-draw, .fa-play, .fa-ring) { stroke-dasharray: 1; }
      .fa-live .fa-draw { animation: fa-draw 1.3s cubic-bezier(.45,0,.2,1) both; } .fa-live .fa-d2 { animation-delay: .7s; } .fa-live .fa-slow { animation-delay: .5s; animation-duration: .6s; }
      .fa-live .fa-ring { animation: fa-draw 1.4s cubic-bezier(.45,0,.2,1) .4s both; }
      .fa-live .fa-play { animation: fa-draw 5s linear both; }
      .fa-live .fa-pop { transform-box: fill-box; transform-origin: center; animation: fa-pop .5s cubic-bezier(.2,.8,.2,1) both; }
      .fa-live .fa-bub { animation: fa-bub 2.4s ease-out infinite; }
      .fa-live .fa-drop { animation: fa-drop 1.9s ease-in infinite; }
      .fa-live .fa-tube { transform-box: fill-box; transform-origin: 80% 40%; animation: fa-tilt 3.8s ease-in-out infinite; }
      .fa-live .fa-float { animation: fa-float 3.6s ease-in-out infinite; }
      .fa-live .fa-twk path { transform-box: fill-box; transform-origin: center; animation: fa-twk 2.6s ease-in-out infinite; } .fa-live .fa-twk path + path { animation-delay: 1.1s; }
      .fa-live .fa-dot { animation: fa-dot 1.5s ease-in-out infinite; }
    }
    @keyframes fa-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes fa-pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    @keyframes fa-bub { 0% { transform: translateY(4px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-20px); opacity: 0; } }
    @keyframes fa-drop { 0% { transform: none; opacity: 0; } 15% { opacity: 1; } 85% { transform: translateY(40px); opacity: 1; } 100% { transform: translateY(46px); opacity: 0; } }
    @keyframes fa-tilt { 50% { transform: rotate(-5deg); } }
    @keyframes fa-float { 50% { transform: translateY(-3.5px); } }
    @keyframes fa-twk { 50% { transform: scale(.55); opacity: .5; } }
    @keyframes fa-dot { 0%, 60%, 100% { transform: none; } 30% { transform: translateY(-5px); } }
  `}</style>
);
