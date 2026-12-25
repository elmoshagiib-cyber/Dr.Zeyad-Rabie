/** ترابيزة المعمل: دورق أصفر بيتموّج، وحامل أنابيب، وجزيء طاير فوقهم */
const WV = "M-40 6Q-28 -3 -16 6T8 6T32 6T56 6T80 6T104 6T128 6T152 6T176 6T200 6V120H-40Z";
const FL = "M96 66V126L46 232A20 20 0 0 0 64 260H166A20 20 0 0 0 184 232L134 126V66Z";
export const LabArt = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="22 8 436 258" className={`la ${className}`} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ direction: "ltr" }}>
    <defs><clipPath id="la-f"><path d={FL} /></clipPath></defs>
    <path d={FL} fill="#FFFFFF" fillOpacity=".12" />
    <g clipPath="url(#la-f)"><g transform="translate(0 178)"><path d={WV} fill="#CFB114" className="la-w la-w2" /><path d={WV} transform="translate(0 8)" fill="#EACD2C" className="la-w" /></g>
      {[[82, 0, 5], [112, 1, 7], [146, 0.5, 5.5]].map(([x, d, r]) => <circle key={x} cx={x} cy="246" r={r} fill="#FFFFFF" className="la-b" style={{ animationDelay: `${d}s` }} />)}</g>
    <path d={FL} stroke="#FFFFFF" strokeWidth="7" /><path d="M84 64H146" stroke="#FFFFFF" strokeWidth="9" />
    {/* حامل الأنابيب */}
    {([[236, "#FFFFFF", 150], [288, "#EACD2C", 122], [340, "#B99CFF", 176]] as const).map(([x, c, y]) => <g key={x}>
      <path d={`M${x - 15} 84V218A15 15 0 0 0 ${x + 15} 218V84Z`} fill="#FFFFFF" fillOpacity=".12" /><path d={`M${x - 15} ${y}V218A15 15 0 0 0 ${x + 15} 218V${y}Z`} fill={c} />
      <path d={`M${x - 15} 84V218A15 15 0 0 0 ${x + 15} 218V84`} stroke="#FFFFFF" strokeWidth="6" /><path d={`M${x - 21} 83H${x + 21}`} stroke="#FFFFFF" strokeWidth="7" /></g>)}
    <path d="M206 134H370M206 254H370M210 134V254M366 134V254" stroke="#17112B" strokeWidth="12" />
    {/* الجزيء */}
    <g className="la-m"><path d="M412 92L384 58M412 92L442 62M412 92L416 132" stroke="#FFFFFF" strokeWidth="7" /><circle cx="412" cy="92" r="20" fill="#EACD2C" /><circle cx="382" cy="56" r="12" fill="#FFFFFF" /><circle cx="443" cy="61" r="12" fill="#FFFFFF" /><circle cx="417" cy="134" r="12" fill="#FFFFFF" /></g>
    <style>{`.la { will-change: transform; } @media (prefers-reduced-motion: no-preference) { .la-w { animation: la-w 3.6s linear infinite; } .la-w2 { animation-duration: 5.4s; animation-direction: reverse; } .la-b { animation: la-b 2.8s ease-in infinite; } .la-m { animation: la-m 5s ease-in-out infinite; transform-origin: 412px 92px; } } @keyframes la-w { from { translate: 0 0; } to { translate: 48px 0; } } @keyframes la-b { 0% { transform: none; opacity: 0; } 20%, 85% { opacity: 1; } 100% { transform: translateY(-58px); opacity: 0; } } @keyframes la-m { 50% { transform: translateY(-9px) rotate(10deg); } }`}</style>
  </svg>
);
