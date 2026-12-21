import { useEffect, useState, type ReactNode, type MouseEvent } from "react";
import { BellRing, Check, Loader2 } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";

/**
 * صفحة الصيانة — "بنحضّر لحاجة كبيرة"
 * - عداد Flip clock مقصوص من النص لحد 1 يناير 2027
 * - كلمة "أحسن" بتأثير مقصوص (Sliced) بنفس روح العداد
 * - شريط "قريبًا" متحرك تحت
 * - زرار "فكّرني" بيشترك في إشعارات المنصة (Web Push) — شوف api/launch-subscribe.ts و public/push-sw.js
 * ألوان المنصة مسطحة؛ الاستثناء الوحيد لوجو إنستجرام الرسمي
 */

/** ميعاد الافتتاح — 1 يناير 2027 الساعة 12 بالليل بتوقيت القاهرة */
const OPEN_AT = new Date("2027-01-01T00:00:00+02:00").getTime();

/** مفتاح VAPID العام — بيتحط في Vercel باسم VITE_VAPID_PUBLIC_KEY */
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

const C = {
  ink: "#09090B",
  card: "#111113",
  card2: "#18181B",
  line: "#232326",
  text: "#F5F3F7",
  muted: "#A1A1AA",
  dim: "#5B5B63",
  purple: "#5800a9",
  violet: "#B348FE",
  yellow: "#EACD2C",
  yellowDark: "#D9BC1E",
  fb: "#0866FF",
};

const IG_GRADIENT =
  "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)";

/* ============ العداد (Flip clock) ============ */

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target - now);
  return {
    done: diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
}

function FlipCard({ value, accent }: { value: string; accent?: boolean }) {
  const [cur, setCur] = useState(value);
  const [prev, setPrev] = useState(value);
  useEffect(() => {
    if (value !== cur) {
      setPrev(cur);
      setCur(value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const flipping = prev !== cur;
  const cls = accent ? "mm-flip mm-flip--accent" : "mm-flip";

  return (
    <div className={cls} dir="ltr">
      <div className="mm-half mm-top"><span>{cur}</span></div>
      <div className="mm-half mm-bottom"><span>{prev}</span></div>
      {flipping && (
        <>
          <div key={`t${cur}`} className="mm-half mm-top mm-flap-top"><span>{prev}</span></div>
          <div key={`b${cur}`} className="mm-half mm-bottom mm-flap-bottom" onAnimationEnd={() => setPrev(cur)}>
            <span>{cur}</span>
          </div>
        </>
      )}
    </div>
  );
}

function Countdown() {
  const t = useCountdown(OPEN_AT);

  if (t.done) {
    return (
      <button
        onClick={() => window.location.reload()}
        className="mm-btn rounded-full px-6 py-3.5 text-[15px] font-black"
        style={{ background: C.yellow, color: C.ink }}
      >
        المنصة فتحت — حدّث الصفحة
      </button>
    );
  }

  const units = [
    { v: t.days, l: "يوم" },
    { v: t.hours, l: "ساعة" },
    { v: t.minutes, l: "دقيقة" },
    { v: t.seconds, l: "ثانية", accent: true },
  ];

  return (
    <div role="timer" aria-live="off" dir="ltr" className="flex justify-center gap-2.5 sm:gap-4">
      {units.map((u) => (
        <div key={u.l} className="flex flex-col items-center">
          <FlipCard value={String(u.v).padStart(2, "0")} accent={u.accent} />
          <div className="mt-2 text-[12px] font-bold sm:text-[13px]" style={{ color: C.muted }}>
            {u.l}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============ زرار الإشعار ============ */

type NotifyState = "idle" | "loading" | "done" | "denied" | "ios" | "unsupported" | "error";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone === true;

function NotifyButton({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<NotifyState>(() => {
    try {
      return localStorage.getItem("launch_notify") === "1" ? "done" : "idle";
    } catch {
      return "idle";
    }
  });

  async function subscribe() {
    if (state === "loading" || state === "done") return;

    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (!supported) {
      setState(isIOS() && !isStandalone() ? "ios" : "unsupported");
      return;
    }
    if (!VAPID_PUBLIC_KEY) {
      setState("error");
      return;
    }

    setState("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        }));

      const res = await fetch("/api/launch-subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });
      if (!res.ok) throw new Error("subscribe failed");

      try {
        localStorage.setItem("launch_notify", "1");
      } catch {
        /* ignore */
      }
      setState("done");
    } catch {
      setState("error");
    }
  }

  const done = state === "done";
  const hint: Partial<Record<NotifyState, string>> = {
    denied: "الإشعارات مقفولة من المتصفح — افتحها من إعدادات الموقع وجرّب تاني.",
    ios: "على الآيفون: ضيف المنصة للشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية) وافتحها من هناك.",
    unsupported: "المتصفح ده مش بيدعم الإشعارات — جرّب من Chrome.",
    error: "حصلت مشكلة، جرّب تاني بعد شوية.",
  };

  // أنيميشن الضغطة: موجة + فقاعات طالعة زي التفاعل الكيميائي
  const [fx, setFx] = useState<{ id: number; x: number; y: number }[]>([]);
  const [popping, setPopping] = useState(false);

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setFx((f) => [...f, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setPopping(true);
    setTimeout(() => setFx((f) => f.filter((p) => p.id !== id)), 900);
    setTimeout(() => setPopping(false), 450);
    subscribe();
  }

  const label = done ? "هيوصلك إشعار يوم الافتتاح" : "فكّرني يوم الافتتاح";

  return (
    <div className={`relative flex flex-col gap-2 ${compact ? "items-end" : "items-center"}`}>
      <button
        onClick={handleClick}
        disabled={state === "loading"}
        aria-label={label}
        className={`mm-notify group relative flex items-center overflow-hidden font-black ${popping ? "mm-notify--pop" : ""} ${
          compact
            ? "mm-notify--compact h-11 gap-2.5 rounded-full p-1 pl-4 text-[13.5px]"
            : "h-14 gap-3 rounded-[16px] pl-7 pr-2 text-[16px]"
        }`}
        style={
          compact
            ? { background: C.card, color: C.text, border: `1px solid ${C.line}` }
            : { background: done ? C.card2 : C.purple, color: "#fff", border: `1px solid ${done ? C.line : "#7A2BD6"}` }
        }
      >
        {/* رسومات كيميا شفافة جوه الزرار */}
        {!compact && (
        <span aria-hidden className="pointer-events-none absolute inset-0" style={{ color: "rgba(255,255,255,0.17)" }}>
          <span className="mm-nd mm-nd1 absolute" style={{ width: compact ? 30 : 40, top: compact ? -9 : -12, left: compact ? 6 : 10 }}>
            <Benzene />
          </span>
          <span className="mm-nd mm-nd2 absolute" style={{ width: compact ? 28 : 38, bottom: compact ? -12 : -14, left: "40%" }}>
            <Atom />
          </span>
          <span className="mm-nd mm-nd3 absolute" style={{ width: compact ? 18 : 24, top: compact ? 5 : 8, left: "68%" }}>
            <Flask />
          </span>
        </span>
        )}

        {/* الموجة والفقاعات */}
        {fx.map((p) => (
          <span key={p.id} aria-hidden className="pointer-events-none absolute" style={{ left: p.x, top: p.y }}>
            <span className="mm-ripple absolute block rounded-full" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span
                key={i}
                className="mm-bubble absolute block rounded-full"
                style={{
                  ["--bx" as string]: `${(i - 3) * 9 + (i % 2 ? 4 : -4)}px`,
                  ["--by" as string]: `${-26 - (i % 3) * 12}px`,
                  width: 5 + (i % 3) * 2,
                  height: 5 + (i % 3) * 2,
                  animationDelay: `${i * 30}ms`,
                }}
              />
            ))}
          </span>
        ))}

        <span
          className={`relative flex shrink-0 items-center justify-center ${compact ? "h-9 w-9 rounded-full" : "h-10 w-10 rounded-[11px]"}`}
          style={
            compact
              ? { background: done ? "#16A34A" : C.purple, color: "#fff" }
              : { background: done ? "#16A34A" : "#fff", color: done ? "#fff" : C.purple }
          }
        >
          {state === "loading" ? (
            <Loader2 className="h-[18px] w-[18px] animate-spin" />
          ) : done ? (
            <Check className="h-[18px] w-[18px]" strokeWidth={3} />
          ) : (
            <BellRing className="mm-bell h-[18px] w-[18px]" strokeWidth={2.3} />
          )}
        </span>
        <span className="relative whitespace-nowrap">{label}</span>
      </button>

      {hint[state] && (
        <div
          className={
            compact
              ? "absolute left-0 top-full z-30 mt-2 w-64 rounded-xl p-3 text-right text-[12px] leading-relaxed"
              : "max-w-xs text-[12px] leading-relaxed sm:max-w-sm"
          }
          style={compact ? { background: C.card, border: `1px solid ${C.line}`, color: C.muted } : { color: C.muted }}
        >
          {hint[state]}
        </div>
      )}
    </div>
  );
}

/* ============ شرايط "قريبًا" المتقاطعة ============ */

const TAPE = ["قريبًا", "COMING SOON", "نسخة أقوى", "محتوى جديد", "COMING SOON", "شكل جديد", "2027"];

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="h-[0.8em] w-[0.8em] shrink-0" fill="currentColor" aria-hidden>
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
    </svg>
  );
}

function Tape({ tone, reverse }: { tone: "yellow" | "purple"; reverse?: boolean }) {
  const yellow = tone === "yellow";
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {[...TAPE, ...TAPE].map((t, i) => {
        const en = /[A-Z0-9]/.test(t) && !/[\u0600-\u06FF]/.test(t);
        return (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span
              dir={en ? "ltr" : "rtl"}
              className="px-5 sm:px-7"
              style={{
                fontFamily: en ? "'Geist Variable', sans-serif" : undefined,
                fontWeight: en ? 800 : 900,
                letterSpacing: en ? "0.06em" : undefined,
              }}
            >
              {t}
            </span>
            <span style={{ color: yellow ? C.purple : C.yellow }}>
              <Star />
            </span>
          </span>
        );
      })}
    </div>
  );
  return (
    <div
      dir="ltr"
      className={`mm-tape mm-tape--${tone} absolute left-1/2 flex overflow-hidden py-2.5 text-[17px] sm:py-3.5 sm:text-[22px]`}
      style={{
        width: "130vw",
        background: yellow ? C.yellow : C.purple,
        color: yellow ? C.ink : "#fff",
        transform: "translate(-50%, -50%) rotate(var(--rot))",
        borderTop: `2px solid ${yellow ? "#00000022" : "#ffffff18"}`,
        borderBottom: `2px solid ${yellow ? "#00000022" : "#ffffff18"}`,
      }}
    >
      <div dir="ltr" className={`mm-marquee flex ${reverse ? "mm-marquee--rev" : ""}`}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function Tapes() {
  return (
    <div className="mm-tapes relative h-[clamp(118px,19vh,180px)] overflow-x-clip" aria-label="قريبًا">
      <Tape tone="purple" reverse />
      <Tape tone="yellow" />
    </div>
  );
}

/* ============ رسومات الكيميا في الخلفية ============ */

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const Benzene = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <polygon points="50,8 86,29 86,71 50,92 14,71 14,29" />
    <circle cx="50" cy="50" r="22" />
    <line x1="50" y1="8" x2="50" y2="-6" />
    <line x1="86" y1="71" x2="98" y2="78" />
  </svg>
);
const Flask = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <path d="M38 8h24M42 8v28L16 84a6 6 0 0 0 5 9h58a6 6 0 0 0 5-9L58 36V8" />
    <path d="M27 66h46" />
    <circle cx="44" cy="78" r="3" />
    <circle cx="58" cy="74" r="2" />
    <circle cx="52" cy="84" r="2.5" />
  </svg>
);
const Atom = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <circle cx="50" cy="50" r="5" fill="currentColor" />
    <ellipse cx="50" cy="50" rx="44" ry="16" />
    <ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(60 50 50)" />
    <ellipse cx="50" cy="50" rx="44" ry="16" transform="rotate(120 50 50)" />
  </svg>
);
const Molecule = () => (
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
const TestTube = () => (
  <svg viewBox="0 0 60 120" {...S}>
    <path d="M18 6h24M22 6v88a8 8 0 0 0 16 0V6" />
    <path d="M22 60h16" />
    <circle cx="30" cy="80" r="2.5" />
    <circle cx="28" cy="70" r="1.6" />
  </svg>
);
const Beaker = () => (
  <svg viewBox="0 0 100 100" {...S}>
    <path d="M18 12h64M24 12v70a8 8 0 0 0 8 8h36a8 8 0 0 0 8-8V12" />
    <path d="M24 52h52" />
    <path d="M60 28h12M60 40h12M64 64h8" />
  </svg>
);
const Tile = ({ n, s, name }: { n: string; s: string; name: string }) => (
  <svg viewBox="0 0 90 100" {...S}>
    <rect x="4" y="4" width="82" height="92" rx="10" />
    <text x="14" y="24" fontSize="13" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{n}</text>
    <text x="45" y="64" fontSize="34" fontWeight="700" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{s}</text>
    <text x="45" y="84" fontSize="10" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Geist Variable, sans-serif">{name}</text>
  </svg>
);
const Formula = ({ children }: { children: ReactNode }) => (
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

function ChemBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ color: "rgba(245,243,247,0.07)" }}>
      {DOODLES.map((d, i) => (
        <div
          key={i}
          className={`absolute ${d.mobile ? "" : "hidden lg:block"}`}
          style={{ top: d.top, left: d.left, width: d.size, fontSize: d.size, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}
        >
          <div className="mm-anim" style={{ animation: `mm-drift 9s ease-in-out ${d.delay}s infinite` }}>
            {d.el}
          </div>
        </div>
      ))}
    </div>
  );
}


/* ============ زراير السوشيال ============ */

function SocialButton({
  href,
  label,
  icon,
  iconBg,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  iconBg: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`مستر زياد ربيع على ${label}`}
      className="mm-btn mm-social flex h-10 items-center gap-2.5 rounded-full p-1 text-[13.5px] font-bold sm:h-11 sm:pl-4"
      style={{ background: C.card, border: `1px solid ${C.line}`, color: C.text }}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full text-white sm:h-9 sm:w-9" style={{ background: iconBg }}>
        {icon}
      </span>
      <span className="hidden sm:inline">{label}</span>
    </a>
  );
}

function TopBar() {
  return (
    <header
      className="mm-up flex items-center justify-between gap-3 rounded-[20px] py-2 pl-2 pr-2.5 sm:rounded-[22px] sm:pr-3"
      style={{
        background: "rgba(17,17,19,0.78)",
        border: `1px solid ${C.line}`,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <img src="/images/logo.png" alt="Zeyad Rabie" className="h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12" />
        <span
          className="whitespace-nowrap py-1"
          aria-label="مستر زياد ربيع"
          style={{ fontSize: "clamp(17px, 4.6vw, 22px)", fontWeight: 900, lineHeight: 1.5, wordSpacing: "0.1em" }}
        >
          مستر زيـــاد ربيـــع
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden lg:block lg:ml-1">
          <NotifyButton compact />
        </div>
        <SocialButton
          href="https://www.facebook.com/mr.zeyadrabie?locale=ar_AR"
          label="فيسبوك"
          iconBg={C.fb}
          icon={<FaFacebookF className="text-[15px]" />}
        />
        <SocialButton
          href="https://www.instagram.com/mr.zeyadrabie/"
          label="إنستجرام"
          iconBg={IG_GRADIENT}
          icon={<FaInstagram className="text-[17px]" />}
        />
      </div>
    </header>
  );
}

/* ============ الصفحة ============ */

export function MaintenanceMode() {
  useEffect(() => {
    const prev = document.title;
    document.title = "مستر زياد ربيع : Zeyad Rabie";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[99999] overflow-y-auto overflow-x-hidden"
      style={{ background: C.ink, color: C.text, fontFamily: "'Thmanyah Sans', sans-serif" }}
    >
      <style>{`
        @keyframes mm-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes mm-dot { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes mm-drift { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
        @keyframes mm-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes mm-ring { 0%,60%,100% { transform: rotate(0); } 10%,30% { transform: rotate(14deg); } 20%,40% { transform: rotate(-14deg); } }
        @keyframes mm-flip-top { from { transform: rotateX(0); } to { transform: rotateX(-90deg); } }
        @keyframes mm-flip-bottom { from { transform: rotateX(90deg); } to { transform: rotateX(0); } }

        .mm-up { opacity: 0; animation: mm-up .8s cubic-bezier(.2,.7,.2,1) forwards; }
        @keyframes mm-stamp { 0% { transform: scale(1.12); opacity: 0; } 60% { transform: scale(.98); opacity: 1; } 100% { transform: scale(1); } }
        .mm-wordmark img { animation: mm-stamp .9s cubic-bezier(.2,.8,.2,1) .2s both; }
        .mm-btn { transition: transform .2s ease, background .2s ease, border-color .2s ease; }
        .mm-btn:hover { transform: translateY(-2px); }
                /* زرار الإشعار */
        .mm-notify { transition: transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease, background .25s ease; }
        .mm-notify:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 0 0 4px rgba(179,72,254,.22); background: #6612C2 !important; }
        .mm-notify--compact:hover:not(:disabled) { box-shadow: none; background: ${C.card2} !important; border-color: #3F3F46 !important; }
        .mm-notify--compact .mm-bubble { border-color: ${C.violet}; }
        .mm-notify--compact .mm-ripple { background: ${C.violet}; }
        .mm-notify:active:not(:disabled) { transform: scale(.96); }
        .mm-notify:hover .mm-bell { animation: mm-ring .9s ease; }
        .mm-nd { transition: transform .7s cubic-bezier(.2,.8,.2,1), color .3s ease; }
        .mm-nd svg { stroke-width: 5; }
        .mm-notify:hover .mm-nd { color: rgba(255,255,255,.3); }
        .mm-notify:hover .mm-nd1 { transform: rotate(60deg) scale(1.1); }
        .mm-notify:hover .mm-nd2 { transform: rotate(180deg) scale(1.2); }
        .mm-notify:hover .mm-nd3 { transform: translateY(-3px) rotate(-14deg); }
        @keyframes mm-pop { 0% { transform: scale(1); } 35% { transform: scale(.93); } 70% { transform: scale(1.04); } 100% { transform: scale(1); } }
        .mm-notify--pop { animation: mm-pop .45s cubic-bezier(.2,.8,.2,1); }
        @keyframes mm-ripple { from { transform: translate(-50%,-50%) scale(0); opacity: .45; } to { transform: translate(-50%,-50%) scale(1); opacity: 0; } }
        .mm-ripple { width: 360px; height: 360px; background: #fff; animation: mm-ripple .7s ease-out forwards; }
        @keyframes mm-bubble { 0% { transform: translate(-50%,-50%) scale(.4); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--bx)), calc(-50% + var(--by))) scale(1); opacity: 0; } }
        .mm-bubble { border: 1.5px solid #fff; animation: mm-bubble .75s ease-out forwards; opacity: 0; }
        .mm-social:hover { border-color: #3F3F46 !important; background: ${C.card2} !important; }

        /* الشريط */
        .mm-marquee { width: max-content; animation: mm-marquee 40s linear infinite; }
        .mm-marquee--rev { animation-direction: reverse; animation-duration: 48s; }
        .mm-marquee--rev { animation-direction: reverse; animation-duration: 46s; }

        /* Flip clock */
        .mm-flip {
          --fs: clamp(32px, min(10vw, 7.2vh), 80px);
          position: relative; width: calc(var(--fs) * 1.62); height: calc(var(--fs) * 1.32);
          font-size: var(--fs); font-weight: 900; line-height: 1; perspective: 400px;
          font-variant-numeric: tabular-nums;
        }
        .mm-half { position: absolute; left: 0; right: 0; overflow: hidden; color: ${C.text}; backface-visibility: hidden; }
        .mm-top { top: 0; height: calc(50% - 1px); background: #1C1C20; border-radius: 0.2em 0.2em 0 0; transform-origin: 50% 100%; }
        .mm-bottom { bottom: 0; height: calc(50% - 1px); background: #151518; border-radius: 0 0 0.2em 0.2em; transform-origin: 50% 0%; }
        .mm-half span { position: absolute; left: 0; right: 0; height: calc(var(--fs) * 1.32); display: flex; align-items: center; justify-content: center; }
        .mm-top span { top: 0; }
        .mm-bottom span { bottom: 0; }
        .mm-flip::before, .mm-flip::after {
          content: ""; position: absolute; top: 50%; width: 0.1em; height: 0.2em; transform: translateY(-50%);
          background: ${C.ink}; z-index: 3; border-radius: 0.05em;
        }
        .mm-flip::before { left: -0.03em; } .mm-flip::after { right: -0.03em; }
        .mm-flap-top { z-index: 2; animation: mm-flip-top .28s ease-in forwards; }
        .mm-flap-bottom { z-index: 2; transform: rotateX(90deg); animation: mm-flip-bottom .28s ease-out .28s forwards; }
        .mm-flip--accent .mm-half { color: #fff; }
        .mm-flip--accent .mm-top { background: #6410C0; }
        .mm-flip--accent .mm-bottom { background: ${C.purple}; }

        @media (max-height: 700px) { .mm-flip { --fs: 38px; } }
        /* الشرايط: على الموبايل متوازيين تقريبًا، على الديسكتوب X */
        .mm-tape--purple { top: 36%; --rot: 2.2deg; }
        .mm-tape--yellow { top: 64%; --rot: -2deg; }
        @media (min-width: 1024px) {
          .mm-tapes { height: clamp(150px, 22vh, 210px) !important; }
          .mm-tape--purple { top: 50%; --rot: 4.2deg; }
          .mm-tape--yellow { top: 50%; --rot: -3.2deg; }
        }
        @media (max-height: 740px) { .mm-wordmark img { max-height: 24vh !important; } }
        @media (max-height: 760px) and (min-width: 640px) { .mm-tape { font-size: 17px !important; padding-block: 9px !important; } }
        @media (prefers-reduced-motion: reduce) {
          .mm-up, .mm-anim, .mm-marquee, .mm-wordmark img, .mm-flap-top, .mm-flap-bottom { animation: none !important; opacity: 1 !important; }
          .mm-flap-top, .mm-flap-bottom { display: none; }
        }
      `}</style>

      <ChemBackground />

      <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-8 sm:pt-5">
          <TopBar />
        </div>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-[2vh] text-center">
          {/* الوردمارك */}
          <h1 className="mm-up mm-wordmark" style={{ animationDelay: "140ms" }}>
            <img
              src="/images/maintenance-wordmark.webp"
              alt="نسخة أقوى — Stronger version"
              draggable={false}
              className="mx-auto block h-auto w-[min(92vw,900px)] select-none"
              style={{ maxHeight: "30vh", objectFit: "contain" }}
            />
          </h1>

          <p
            className="mm-up mt-[2vh] whitespace-nowrap text-[clamp(12.5px,3.7vw,18px)] font-bold"
            style={{ color: C.muted, animationDelay: "220ms" }}
          >
            راجعين مع بداية <span style={{ color: C.text }}>2027</span> بمحتوى جديد وشكل جديد بالكامل
          </p>

          {/* العداد */}
          <div className="mm-up mt-[3.6vh]" style={{ animationDelay: "300ms" }}>
            <Countdown />
          </div>

          {/* الإشعار — على الموبايل بس (على الديسكتوب في النافبار) */}
          <div className="mm-up mt-[3.6vh] lg:hidden" style={{ animationDelay: "380ms" }}>
            <NotifyButton />
          </div>
        </main>

        {/* شرايط قريبًا */}
        <div className="mm-up" style={{ animationDelay: "480ms" }}>
          <Tapes />
        </div>
      </div>
    </div>
  );
}
