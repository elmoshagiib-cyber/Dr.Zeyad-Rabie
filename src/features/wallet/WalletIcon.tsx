/** أيقونة المحفظة: محفظة طالعة منها بطاقة. لما تفتح البطاقة بتطلع أكتر */
export const WalletIcon = ({ open = false, size = 24 }: { open?: boolean; size?: number }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 28 28" fill="none" className="wi">
    <rect x="6" y="4" width="16" height="13" rx="3.2" className="wi-2" style={{ transform: `translateY(${open ? -2.5 : 0}px) rotate(${open ? -5 : 0}deg)`, transformOrigin: "14px 14px" }} />
    <rect x="3" y="9" width="22" height="15.5" rx="5" fill="currentColor" />
    <path d="M25 14H19.600A2.900 2.900 0 0 0 19.600 19.800H25Z" className="wi-3" /><circle cx="19.900" cy="16.900" r="1.250" fill="currentColor" />
    <style>{`.wi-2 { fill: #EACD2C; transition: transform .4s cubic-bezier(.34,1.56,.64,1); } html.dark .wi-2 { fill: #FFFFFF; } .wi-3 { fill: var(--wi, #F2F2F3); } html.dark .wi-3 { fill: var(--wi, #26262B); }`}</style>
  </svg>
);
