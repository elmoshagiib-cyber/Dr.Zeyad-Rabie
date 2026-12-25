/** رسمة المختبر المتحركة: كاس فيه سائل بيتموّج، ومربع الصوديوم نازل فيه */
const WAVE = "M0 8Q20 -4 40 8T80 8T120 8T160 8T200 8T240 8T280 8V170H0Z";
export const LabBeaker = () => (
  <svg viewBox="0 0 300 260" className="lb h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round" preserveAspectRatio="xMidYMax meet" style={{ direction: "ltr" }}>
    <defs><clipPath id="lb-c"><path d="M72 62V214A20 20 0 0 0 92 234H208A20 20 0 0 0 228 214V62Z" /></clipPath></defs>
    <path d="M-600 234H900V400H-600Z" fill="#4814B0" />
    <path d="M72 62V214A20 20 0 0 0 92 234H208A20 20 0 0 0 228 214V62Z" fill="#FFFFFF" fillOpacity=".12" />
    <g clipPath="url(#lb-c)">
      <g transform="translate(0 128)"><path d={WAVE} fill="#CFB114" className="lb-w lb-w2" /><path d={WAVE} transform="translate(0 7)" fill="#EACD2C" className="lb-w" /></g>
      {[[98, 0, 5], [132, 0.9, 7], [168, 0.4, 5.5], [199, 1.5, 6.5], [150, 1.9, 4]].map(([x, d, r]) => <circle key={x} cx={x} cy="232" r={r} fill="#FFFFFF" className="lb-b" style={{ animationDelay: `${d}s` }} />)}
    </g>
    <g className="lb-na">
      <rect x="117" y="6" width="66" height="70" rx="17" fill="#FFFFFF" />
      <text x="150" y="54" textAnchor="middle" fontSize="33" fontWeight="800" fill="#17112B" fontFamily="Geist Variable, Arial">Na</text>
      <text x="126" y="24" fontSize="12" fontWeight="800" fill="#6323E6" fontFamily="Geist Variable, Arial">11</text>
    </g>
    <path d="M62 52Q72 53 72 66V214A20 20 0 0 0 92 234H208A20 20 0 0 0 228 214V66Q228 53 238 52" stroke="#FFFFFF" strokeWidth="7" />
    <path d="M212 118H200M212 142H192M212 166H200M212 190H192" stroke="#FFFFFF" strokeWidth="4" />
    <style>{`
      .lb { will-change: transform; }
      @media (prefers-reduced-motion: no-preference) {
        .lb-w { animation: lb-w 3.4s linear infinite; } .lb-w2 { animation-duration: 5s; animation-direction: reverse; } .lb-b { animation: lb-b 2.6s ease-in infinite; } .lb-na { animation: lb-na 3.6s cubic-bezier(.45,0,.55,1) infinite; transform-origin: 150px 40px; }
      }
      @keyframes lb-w { from { translate: 0 0; } to { translate: -80px 0; } } @keyframes lb-b { 0% { transform: translateY(8px); opacity: 0; } 20% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-88px); opacity: 0; } } @keyframes lb-na { 50% { transform: translateY(26px) rotate(7deg); } }
    `}</style>
  </svg>
);
