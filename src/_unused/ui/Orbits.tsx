/** نقشة المدارات: مسارات إلكترونات رفيعة متداخلة، زي نقشة الأمان اللي على البطاقات والورق المهم */
export const Orbits = ({ className = "", color = "#FFFFFF", o = 0.28, n = 12, flat = 0.4 }: { className?: string; color?: string; o?: number; n?: number; flat?: number }) => (
  <svg aria-hidden viewBox="-100 -100 200 200" className={`pointer-events-none absolute ${className}`} fill="none" stroke={color} strokeOpacity={o}>
    {Array.from({ length: n }, (_, i) => <ellipse key={i} rx="98" ry={98 * flat} transform={`rotate(${(i * 180) / n})`} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
  </svg>
);
