/**
 * زرار الوضع (فاتح / غامق) — سويتش بشمس وقمر وأنيميشن (نفس فكرة موقع الصيدلية بألوان المنصة).
 * الستايل في index.css تحت ".zr-tgl". الدايرة بتفتح من مكان الزرار (toggleTheme(origin)).
 */
type Props = {
  isDark: boolean;
  toggleTheme: (origin?: Element | null) => void;
  /** lg: مقاس الكمبيوتر */
  size?: "md" | "lg";
  className?: string;
};

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

export function ThemeSwitch({ isDark, toggleTheme, size = "md", className = "" }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "الوضع الغامق" : "الوضع الفاتح"}
      title={isDark ? "التبديل للوضع الفاتح" : "التبديل للوضع الغامق"}
      onClick={(e) => toggleTheme(e.currentTarget)}
      className={`zr-tgl ${size === "lg" ? "zr-tgl--lg" : ""} ${className}`}
    >
      <span className="zr-tgl-st" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      <span className="zr-tgl-k" aria-hidden />
      <svg className="zr-tgl-s" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="4.6" />
        {RAYS.map((a) => (
          <rect key={a} x="10.7" y="1.3" width="2.6" height="4.3" rx="1.3" transform={`rotate(${a} 12 12)`} />
        ))}
      </svg>
      <svg className="zr-tgl-m" viewBox="0 0 24 24" aria-hidden>
        <path d="M10.3 4.3a1 1 0 0 1 1.1 1.45 6.3 6.3 0 0 0 7.5 9.1 1 1 0 0 1 1.2 1.4A8.9 8.9 0 1 1 10.3 4.3z" />
        <path className="zr-tgl-x" d="M17.6 2.6c.35 2.3 1.5 3.45 3.8 3.8-2.3.35-3.45 1.5-3.8 3.8-.35-2.3-1.5-3.45-3.8-3.8 2.3-.35 3.45-1.5 3.8-3.8z" />
      </svg>
    </button>
  );
}

export default ThemeSwitch;
