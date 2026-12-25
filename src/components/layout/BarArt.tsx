/** رسومات الكيميا الشفافة اللي جوه شريط التنقل اللي تحت (موبايل) */
export const BarPattern = ({ id, color = "#FFFFFF", o = 0.2, k = 1 }: { id: string; color?: string; o?: number; k?: number }) => (
  <pattern id={id} width="236" height="76" patternUnits="userSpaceOnUse" patternTransform={k === 1 ? undefined : `scale(${k})`}>
    <g fill="none" stroke={color} strokeOpacity={o} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(8 6) rotate(10 18 20)"><path d="M18 2L34 11V29L18 38L2 29V11Z" /><circle cx="18" cy="20" r="8.500" /></g>
      <g transform="translate(56 30) rotate(-14 20 20)"><circle cx="20" cy="20" r="2.600" fill={color} fillOpacity={o} /><ellipse cx="20" cy="20" rx="20" ry="7" /><ellipse cx="20" cy="20" rx="20" ry="7" transform="rotate(60 20 20)" /><ellipse cx="20" cy="20" rx="20" ry="7" transform="rotate(120 20 20)" /></g>
      <g transform="translate(108 3) rotate(12 16 20)"><path d="M11 2H21M13 2V13L3 33A3 3 0 0 0 5.700 37H26.300A3 3 0 0 0 29 33L19 13V2M7.500 25H24.500" /><circle cx="14" cy="31" r="1.500" /><circle cx="19" cy="29" r="1.200" /></g>
      <g transform="translate(144 36)"><path d="M9 25L25 15L41 24M25 15V3" /><circle cx="25" cy="15" r="5" /><circle cx="7" cy="27" r="3.600" /><circle cx="43" cy="26" r="3.600" /></g>
      <g transform="translate(200 6) rotate(18 8 18)"><path d="M3 2H15M4.500 2V29A4.500 4.500 0 0 0 13.500 29V2M4.500 18H13.500" /></g>
    </g>
  </pattern>
);
