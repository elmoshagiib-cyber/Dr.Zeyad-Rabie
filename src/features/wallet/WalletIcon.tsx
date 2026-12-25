/** أيقونة المحفظة: نفس المحفظة الكبيرة مصغّرة، بطاقة طالعة وجيب نازل من النص. لما تفتح البطاقة بتطلع أكتر */
export const WalletIcon = ({ open = false, size = 24 }: { open?: boolean; size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 28 28" fill="none">
    <path d="M2.500 12.200A3.700 3.700 0 0 1 6.200 8.500H21.800A3.700 3.700 0 0 1 25.500 12.200V18H2.500Z" fill="currentColor" fillOpacity=".5" />
    <rect x="5.200" y="4" width="17.600" height="14" rx="3" className="wi-2" style={{ transform: `translateY(${open ? -2.2 : 0}px)` }} />
    <path d="M2.500 12.400Q14 16.400 25.500 12.400V20.300A4.700 4.700 0 0 1 20.800 25H7.200A4.700 4.700 0 0 1 2.500 20.300Z" fill="currentColor" />
    <path d="M6.500 21.200H21.500" className="wi-3" strokeWidth="1.500" strokeLinecap="round" strokeDasharray="2.200 2.080" />
    <style>{`.wi-2 { fill: #EACD2C; transition: transform .4s cubic-bezier(.34,1.56,.64,1); } html.dark .wi-2 { fill: #FFFFFF; } .wi-3 { stroke: var(--wi, #F2F2F3); } html.dark .wi-3 { stroke: var(--wi, #26262B); }`}</style>
  </svg>
);
