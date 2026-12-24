import { useEffect, useState, type MouseEvent } from "react";
import { BellRing, Check, Loader2 } from "lucide-react";
import { ChemBackground } from "@/components/ui/ChemDoodles";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { syncSystemBars } from "@/lib/systemBars";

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
  purple: "#6323e6",
  violet: "#6323E6",
  yellow: "#EACD2C",
  yellowDark: "#D9BC1E",
  fb: "#0866FF",
};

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
    <div role="timer" aria-live="off" dir="ltr" className="flex justify-center gap-2.5 sm:gap-4 lg:gap-5">
      {units.map((u) => (
        <div key={u.l} className="flex flex-col items-center">
          <FlipCard value={String(u.v).padStart(2, "0")} accent={u.accent} />
          <div className="mt-2 text-[12px] font-bold sm:text-[13px] lg:mt-3 lg:text-[15px]" style={{ color: C.muted }}>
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

function NotifyButton() {
  const [state, setState] = useState<NotifyState>("idle");
  // gone = الزرار اختفى خلاص (اشترك قبل كده، أو لسه مشترك وخلصت أنيميشن الخروج)
  const [gone, setGone] = useState<boolean>(() => {
    try {
      return localStorage.getItem("launch_notify") === "1";
    } catch {
      return false;
    }
  });
  const [leaving, setLeaving] = useState(false);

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
      // يفضل ظاهر ثانية ونص بعلامة الصح، وبعدين يختفي بهدوء
      setTimeout(() => setLeaving(true), 1500);
      setTimeout(() => setGone(true), 2100);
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
  const note = hint[state] ?? (done ? "تمام، هنبعتلك أول ما المنصة تفتح" : "إشعار واحد بس يوم الافتتاح، من غير أي رسايل تانية");

  if (gone) return null;

  return (
    <div
      className={`mm-up mt-[4.4vh] flex flex-col items-center gap-3 ${leaving ? "mm-notify-leave" : ""}`}
      style={{ animationDelay: "380ms" }}
    >
      <button
        onClick={handleClick}
        disabled={state === "loading"}
        aria-label={label}
        className={`mm-notify relative flex h-[52px] items-center gap-3 overflow-hidden rounded-full pl-6 pr-1.5 text-[15.5px] font-black lg:h-[58px] lg:pl-7 lg:text-[17px] ${
          done ? "mm-notify--done" : ""
        } ${popping ? "mm-notify--pop" : ""}`}
      >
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
                  ["--by" as string]: `${-24 - (i % 3) * 10}px`,
                  width: 5 + (i % 3) * 2,
                  height: 5 + (i % 3) * 2,
                  animationDelay: `${i * 30}ms`,
                }}
              />
            ))}
          </span>
        ))}

        <span className="mm-notify-icon relative flex h-10 w-10 shrink-0 lg:h-[46px] lg:w-[46px] items-center justify-center rounded-full">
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

      <p
        role={hint[state] ? "alert" : undefined}
        className="max-w-[300px] text-center text-[12.5px] font-bold leading-relaxed sm:max-w-sm lg:text-[13.5px]"
        style={{ color: hint[state] ? "#FCA5A5" : C.dim }}
      >
        {note}
      </p>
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

export function MaintenanceMode() {
  useEffect(() => {
    const prev = document.title;
    document.title = "مستر زياد ربيع : Zeyad Rabie";
    document.documentElement.dataset.bars = C.ink;
    syncSystemBars(true);
    return () => {
      delete document.documentElement.dataset.bars;
      document.title = prev;
    };
  }, []);

  return (
    <div
      dir="rtl"
      className="mm-root fixed inset-0 z-[99999] overflow-y-auto overflow-x-hidden"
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
        .mm-notify { background: #F5F3F7; color: #09090B; transition: transform .25s cubic-bezier(.2,.8,.2,1), background .25s ease, box-shadow .25s ease; }
        .mm-notify-icon { background: ${C.purple}; color: #fff; transition: transform .25s ease; }
        .mm-notify:hover:not(:disabled) { background: #FFFFFF; transform: translateY(-2px); box-shadow: 0 10px 30px -12px rgba(123,75,242,.55); }
        .mm-notify:hover:not(:disabled) .mm-notify-icon { transform: rotate(-8deg); }
        .mm-notify:active:not(:disabled) { transform: scale(.97); }
        .mm-notify:focus-visible { outline: 2px solid ${C.violet}; outline-offset: 3px; }
        .mm-notify:hover .mm-bell { animation: mm-ring .9s ease; }
        .mm-notify--done { background: ${C.card2}; color: ${C.text}; box-shadow: inset 0 0 0 1px ${C.line}; }
        .mm-notify--done:hover:not(:disabled) { background: ${C.card2}; transform: none; box-shadow: inset 0 0 0 1px ${C.line}; }
        .mm-notify--done .mm-notify-icon { background: #16A34A; transform: none !important; }
        .mm-notify-leave { animation: mm-leave .6s cubic-bezier(.4,0,.2,1) forwards !important; }
        @keyframes mm-leave { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(8px) scale(.96); } }
        .mm-notify--pop { animation: mm-pop .45s cubic-bezier(.2,.8,.2,1); }
        @keyframes mm-ripple { from { transform: translate(-50%,-50%) scale(0); opacity: .45; } to { transform: translate(-50%,-50%) scale(1); opacity: 0; } }
        .mm-ripple { width: 360px; height: 360px; background: rgba(99,35,230,.35); animation: mm-ripple .7s ease-out forwards; }
        @keyframes mm-bubble { 0% { transform: translate(-50%,-50%) scale(.4); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--bx)), calc(-50% + var(--by))) scale(1); opacity: 0; } }
        .mm-bubble { border: 1.5px solid #6F3FE0; animation: mm-bubble .75s ease-out forwards; opacity: 0; }
        .mm-social:hover { border-color: #3F3F46 !important; background: ${C.card2} !important; }

        /* الموبايل: شاشة ثابتة من غير اسكرول (إلا لو الشاشة قصيرة جدًا زي الفون بالعرض) */
        @media (max-width: 767px) and (min-height: 540px) { .mm-root { overflow: hidden !important; overscroll-behavior: none; touch-action: none; } html:has(.mm-root), html:has(.mm-root) body { overflow: hidden !important; } }
        @media (max-width: 767px) { .mm-root { scrollbar-width: none; } .mm-root::-webkit-scrollbar { display: none; } }
        @media (max-width: 767px) and (max-height: 660px) {
          .mm-wordmark img { max-height: 15vh !important; } .mm-flip { --fs: 34px !important; }
          .mm-foot { padding-top: 10px; padding-bottom: 14px; } .mm-foot .mm-so { width: 40px; height: 40px; } .mm-foot .mm-copy { margin-top: 10px; }
        }
        .mm-so { background: ${C.card2}; color: ${C.text}; transition: transform .15s; -webkit-tap-highlight-color: transparent; }
        .mm-so:active { transform: scale(.94); } .mm-so:focus-visible { outline: 2px solid ${C.violet}; outline-offset: 3px; }
        .mm-copy { color: #8E8E98; }

        /* الشريط */
        .mm-marquee { width: max-content; animation: mm-marquee 40s linear infinite; }
        .mm-marquee--rev { animation-direction: reverse; animation-duration: 48s; }
        .mm-marquee--rev { animation-direction: reverse; animation-duration: 46s; }

        /* Flip clock */
        .mm-flip {
          --fs: clamp(32px, min(10vw, 9vh), 100px);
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
        .mm-flip--accent .mm-top { background: #6E30EA; }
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
        @media (max-height: 740px) { .mm-wordmark img { max-height: 26vh !important; } }
        @media (max-height: 760px) and (min-width: 640px) { .mm-tape { font-size: 17px !important; padding-block: 9px !important; } }
        @media (prefers-reduced-motion: reduce) {
          .mm-up, .mm-anim, .mm-marquee, .mm-wordmark img, .mm-flap-top, .mm-flap-bottom { animation: none !important; opacity: 1 !important; }
          .mm-flap-top, .mm-flap-bottom { display: none; }
        }
      `}</style>

      <ChemBackground />

      <div className="relative flex min-h-[100dvh] flex-col overflow-hidden max-md:min-h-full max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[1fr_auto_1fr]">
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-[2vh] text-center max-md:row-start-2">
          {/* الوردمارك */}
          <h1 className="mm-up mm-wordmark" style={{ animationDelay: "140ms" }}>
            <img
              src="/images/stronger-version.svg"
              alt="نسخة أقوى — Stronger version"
              draggable={false}
              className="mx-auto block h-auto w-[min(92vw,1150px)] select-none"
              style={{ maxHeight: "35vh", objectFit: "contain" }}
            />
          </h1>

          <p
            className="mm-up mt-[2.2vh] whitespace-nowrap text-[clamp(11.5px,3.8vw,23px)] font-bold"
            style={{ color: C.muted, animationDelay: "220ms" }}
          >
            راجعين مع بداية <span style={{ color: C.text }}>2027</span> بمحتوى جديد وشكل جديد بالكامل
          </p>

          {/* العداد */}
          <div className="mm-up mt-[3.6vh]" style={{ animationDelay: "300ms" }}>
            <Countdown />
          </div>

          {/* زرار الإشعار — بيختفي بعد ما الطالب يشترك */}
          <NotifyButton />
        </main>

        {/* الموبايل: أيقونات التواصل تحت خالص */}
        <footer className="mm-up mm-foot row-start-3 self-end px-5 pb-[max(26px,env(safe-area-inset-bottom))] pt-6 text-center md:hidden" style={{ animationDelay: "480ms" }}>
          <SocialLinks iconClass="mm-so" textClass="mm-copy" />
        </footer>

        {/* شرايط قريبًا — على الشاشات الكبيرة بس */}
        <div className="mm-up max-md:hidden" style={{ animationDelay: "480ms" }}>
          <Tapes />
        </div>
      </div>
    </div>
  );
}
