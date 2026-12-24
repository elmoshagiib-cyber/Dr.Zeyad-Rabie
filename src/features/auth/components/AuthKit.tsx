/** القطع المشتركة بين إنشاء الحساب وتسجيل الدخول على الموبايل */
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Atom, Benzene, Flask, Formula, Molecule, Tile } from "@/components/ui/ChemDoodles";
import { PiCaretRightBold } from "react-icons/pi";
import { ModeSwitch } from "@/components/ui/ModeSwitch";

export const useIsPhone = () => {
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
};

/** بيقبل ٠١٠ و +20 والمسافات، ويطلع رقم مصري نضيف */
export const cleanPhone = (v: string) => {
  let d = v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(3);
  else if (d.startsWith("20") && d.length > 11) d = d.slice(1);
  return d.slice(0, 11);
};

/* ───────── خانة ─────────
   العنوان جوه الخانة وبيطلع فوق لما يقف عليها، والأيقونة بتصغر وتقف جنبه */
/** لون خفيف بيعدّي على الخانة بهدوء من عند الأيقونة ويختفي */
export const Sweep = () => <span aria-hidden className="af-r"><b /></span>;

export function Field({ icon, label, value, error, ok, note, tour, action, children }: {
  icon: ReactNode; label: string; value: string; error?: string; ok?: boolean; note?: string; tour?: string; action?: ReactNode; children: ReactNode;
}) {
  return (
    <div data-tour={tour}>
      <label className="af" data-full={value ? "" : undefined} data-bad={error ? "" : undefined}>
        <Sweep />
        <span aria-hidden className="af-i">{icon}</span>
        <span className="af-m">
          <span className="af-l">{label}</span>
          {children}
        </span>
        <AnimatePresence>
          {ok && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 460, damping: 20 }} className="af-ok">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <motion.path d="M2.6 7.6L5.7 10.6L11.4 3.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.12, duration: 0.26 }} />
              </svg>
            </motion.span>
          )}
        </AnimatePresence>
        {action}
      </label>
      {error ? <span role="alert" className="rw-err mt-1.5 block pr-1 text-[12.5px] font-bold">{error}</span> : note ? <span className="rw-m mt-1.5 block pr-1 text-[12.5px] font-bold leading-5">{note}</span> : null}
    </div>
  );
}

/* ───────── العين: الرمش بيقفل ويفتح ───────── */
export function EyeButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const t = { duration: 0.24, ease: [0.4, 0, 0.2, 1] as const };
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); onToggle(); }} aria-label={open ? "اخفي كلمة السر" : "اظهر كلمة السر"} aria-pressed={open} className="af-eye">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M2.5 12C6 17.2 9 18.5 12 18.5S18 17.2 21.5 12" />
        <motion.path initial={false} animate={{ d: open ? "M2.5 12C6 6.8 9 5.5 12 5.5S18 6.8 21.5 12" : "M2.5 12C6 17.2 9 18.5 12 18.5S18 17.2 21.5 12" }} transition={t} />
        <motion.circle cx="12" cy="12" r="2.9" fill="currentColor" stroke="none" initial={false} animate={{ scale: open ? 1 : 0, opacity: open ? 1 : 0 }} transition={t} />
        <motion.path d="M12 18.7V21.4M6.6 17.2L5.2 19.5M17.4 17.2L18.8 19.5" initial={false} animate={{ opacity: open ? 0 : 1, y: open ? -3 : 0 }} transition={t} />
      </svg>
    </button>
  );
}

/* ───────── الشريط اللي فوق ─────────
   يمين: رجوع (لو موجود) وزرار الشرح · في النص: اللوجو · شمال: المود */
export function AuthTop({ onBack, extra }: { onBack?: () => void; extra?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="relative flex h-14 items-center">
      <AnimatePresence initial={false}>
        {onBack && (
          <motion.span key="back" initial={{ width: 0, opacity: 0 }} animate={{ width: 50, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }} className="block shrink-0 overflow-hidden">
            <button type="button" onClick={onBack} aria-label="رجوع للرئيسية" className="rw-ic"><PiCaretRightBold size={19} /></button>
          </motion.span>
        )}
      </AnimatePresence>
      {extra}
      <button type="button" onClick={() => navigate("/")} aria-label="منصة الكيميائي، الرئيسية" className="absolute left-1/2 top-1/2 flex h-11 -translate-x-1/2 -translate-y-1/2 items-center">
        <img src="/images/brand/alkemiaei-brand.svg?v=3" alt="" className="h-[32px] w-auto max-w-none dark:hidden" draggable={false} />
        <img src="/images/brand/alkemiaei-white.svg?v=2" alt="" className="hidden h-[32px] w-auto max-w-none dark:block" draggable={false} />
      </button>
      <ModeSwitch className="mr-auto" />
    </div>
  );
}

/* ───────── رسومات الكيميا ورا الصفحة ───────── */
const CHEM: { el: ReactNode; top: string; left: string; size: number; rot: number; delay: number }[] = [
  { el: <Atom />, top: "4%", left: "10%", size: 92, rot: -14, delay: 0 },
  { el: <Benzene />, top: "31%", left: "97%", size: 84, rot: 12, delay: 1.4 },
  { el: <Tile n="6" s="C" name="Carbon" />, top: "49%", left: "3%", size: 62, rot: -10, delay: 0.7 },
  { el: <Molecule />, top: "68%", left: "94%", size: 98, rot: 10, delay: 2 },
  { el: <Formula>H₂O</Formula>, top: "27%", left: "13%", size: 25, rot: -7, delay: 1.1 },
  { el: <Flask />, top: "91%", left: "10%", size: 88, rot: -9, delay: 0.4 },
  { el: <Formula>NaCl</Formula>, top: "88%", left: "91%", size: 23, rot: 6, delay: 1.8 },
];
export const ChemLayer = () => (
  <div aria-hidden className="rw-chem pointer-events-none absolute inset-0 overflow-hidden">
    {CHEM.map((d, i) => (
      <span key={i} className="absolute block" style={{ top: d.top, left: d.left, width: d.size, fontSize: d.size, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}>
        <span className="rw-drift block" style={{ animationDelay: `-${d.delay * 3}s` }}>{d.el}</span>
      </span>
    ))}
  </div>
);

export const AuthStyles = () => (
  <style>{`
    .rw button { -webkit-tap-highlight-color: transparent; touch-action: manipulation; transition: transform .15s, background-color .15s, box-shadow .15s; }
    .rw-body, .rw-foot, .rw-top { background: #FFFFFF; } html.dark .rw-body, html.dark .rw-foot, html.dark .rw-top { background: #0C0C0E; }
    html.dark form.rw { background: #0C0C0E; }
    /* الغلاف بتاع الصفحات بيوقف الـ sticky، وده بيخلي الزرار ثابت تحت */
    .overflow-x-hidden:has(.rw) { overflow-x: clip; }
    .rw-t { color: #14101F; } html.dark .rw-t { color: #F5F5F7; }
    .rw-lbl { color: #2C2836; } html.dark .rw-lbl { color: #D4D4DA; }
    .rw-m { color: #6B6B73; } html.dark .rw-m { color: #9A9AA4; }
    .rw-ph { color: #8E8E96; }
    .rw-ac { color: #6323e6; } html.dark .rw-ac { color: #EACD2C; }
    .rw-err { color: #DC2626; } html.dark .rw-err { color: #F87171; }
    .rw-in { width: 100%; height: 54px; border-radius: 16px; padding: 0 16px; font-size: 16px; font-weight: 700; outline: none; background: #F4F4F5; color: #14101F; box-shadow: inset 0 0 0 1.5px transparent; transition: box-shadow .15s, background-color .15s; }
    .rw-in:focus { background: #FFFFFF; box-shadow: inset 0 0 0 2px #6323e6; }
    .rw-in[aria-invalid="true"] { box-shadow: inset 0 0 0 1.5px #DC2626; }
    .rw-in::placeholder { color: #A1A1AA; font-weight: 600; }
    html.dark .rw-in { background: #1A1A1E; color: #F5F5F7; } html.dark .rw-in:focus { background: #141417; box-shadow: inset 0 0 0 2px #EACD2C; }
    html.dark .rw-in[aria-invalid="true"] { box-shadow: inset 0 0 0 1.5px #F87171; }
    .rw-in:-webkit-autofill { -webkit-text-fill-color: #14101F; box-shadow: inset 0 0 0 60px #F4F4F5; } html.dark .rw-in:-webkit-autofill { -webkit-text-fill-color: #F5F5F7; box-shadow: inset 0 0 0 60px #1A1A1E; }
    .rw-num { text-align: left; font-variant-numeric: tabular-nums; letter-spacing: .04em; }
    .rw-tile { background: #EACD2C; color: #1F1A05; }
    .rw-help, .rw-soft { background: #F4F4F5; } html.dark .rw-help, html.dark .rw-soft { background: #1A1A1E; }
    .rw-soft { color: #6323e6; } html.dark .rw-soft { color: #EACD2C; }
    .gp { background: #F5F5F6; } html.dark .gp { background: #151518; }
    .gp-cell { color: #2C2836; transition: color .2s; } html.dark .gp-cell { color: #D4D4DA; } .gp-cell--on { color: #FFFFFF; } html.dark .gp-cell--on { color: #1F1A05; }
    .gp-cell:not(.gp-cell--on) .gp-sub { color: #6B6B73; } html.dark .gp-cell:not(.gp-cell--on) .gp-sub { color: #9A9AA4; }
    .gp-face { background: #FFFFFF; } html.dark .gp-face { background: #1F1F24; }
    .gp-pill { background: #6323e6; } html.dark .gp-pill { background: #EACD2C; }
    .gp-ok { background: #EACD2C; color: #1F1A05; } html.dark .gp-ok { background: #1F1A05; color: #EACD2C; }
    .rw-seg { background: #F0F0F2; } html.dark .rw-seg { background: #1A1A1E; }
    .rw-seg-pill { background: #FFFFFF; box-shadow: 0 1px 2px rgba(0,0,0,.1); } html.dark .rw-seg-pill { background: #2C2C32; box-shadow: none; }
    .rw-seg-on { color: #6323e6; } html.dark .rw-seg-on { color: #EACD2C; }
    .rw-pick { background: #F4F4F5; color: #2C2836; } html.dark .rw-pick { background: #1A1A1E; color: #D4D4DA; }
    .rw-pick:active { transform: scale(.97); }
    .rw-pick--on { background: #6323e6; color: #FFFFFF; } html.dark .rw-pick--on { background: #EACD2C; color: #1F1A05; }
    .rw-off { background: #E4E4E7; } html.dark .rw-off { background: #2A2A30; }
    .rw-sum { background: #FFFFFF; box-shadow: inset 0 0 0 1px #E8E8EB; } html.dark .rw-sum { background: #121215; box-shadow: inset 0 0 0 1px #26262B; }
    .rw-sum-r + .rw-sum-r, .rw-gov + .rw-gov { border-top: 1px solid #EDEDF0; } html.dark .rw-sum-r + .rw-sum-r, html.dark .rw-gov + .rw-gov { border-top-color: #222227; }
    .rw-ic { display: flex; height: 44px; width: 44px; align-items: center; justify-content: center; border-radius: 15px; background: #F4F4F5; color: #14101F; } html.dark .rw-ic { background: #1A1A1E; color: #F5F5F7; }
    .rw-ic:active { transform: scale(.94); }
    .af { position: relative; isolation: isolate; display: flex; align-items: center; height: 62px; border-radius: 19px; background: #F5F5F6; cursor: text; transition: background-color .2s; }
    .af::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 0 0 1.5px transparent, 0 0 0 0 transparent; transition: box-shadow .26s; }
    .af:focus-within { background: #FFFFFF; } .af:focus-within::after { box-shadow: inset 0 0 0 2px #6323e6, 0 0 0 4px rgba(99,35,230,.13); }
    .af[data-bad]::after { box-shadow: inset 0 0 0 1.5px #DC2626; } .af[data-bad]:focus-within::after { box-shadow: inset 0 0 0 2px #DC2626, 0 0 0 4px rgba(220,38,38,.13); }
    html.dark .af { background: #1A1A1E; } html.dark .af:focus-within { background: #141417; } html.dark .af:focus-within::after { box-shadow: inset 0 0 0 2px #EACD2C, 0 0 0 4px rgba(234,205,44,.17); }
    html.dark .af[data-bad]::after { box-shadow: inset 0 0 0 1.5px #F87171; }
    .af-i { position: absolute; right: 16px; top: 50%; font-size: 22px; line-height: 0; color: #8A8A93; transform: translateY(-50%); transform-origin: right center; transition: transform .32s cubic-bezier(.22,.8,.24,1), color .2s; pointer-events: none; }
    .af:focus-within .af-i, .af[data-full] .af-i { color: #6323e6; transform: translateY(calc(-50% - 13px)) scale(.66); } .af:has(input:-webkit-autofill) .af-i { transform: translateY(calc(-50% - 13px)) scale(.66); }
    html.dark .af:focus-within .af-i, html.dark .af[data-full] .af-i { color: #EACD2C; }
    .af[data-bad] .af-i { color: #DC2626 !important; } html.dark .af[data-bad] .af-i { color: #F87171 !important; }
    .af-m { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; }
    .af-l { position: absolute; right: 48px; top: 50%; transform: translateY(-50%); transform-origin: right center; white-space: nowrap; pointer-events: none; font-size: 15.5px; font-weight: 700; color: #6B6B73; transition: transform .32s cubic-bezier(.22,.8,.24,1), color .2s; }
    html.dark .af-l { color: #9A9AA4; }
    .af:focus-within .af-l, .af[data-full] .af-l { transform: translate(12px, calc(-50% - 13px)) scale(.8); } .af:has(input:-webkit-autofill) .af-l { transform: translate(12px, calc(-50% - 13px)) scale(.8); }
    .af:focus-within .af-l { color: #6323e6; } html.dark .af:focus-within .af-l { color: #EACD2C; }
    .af input { width: 100%; height: 100%; padding: 23px 17px 3px 8px; background: transparent; border: 0; outline: none; text-align: right; font-size: 16.5px; font-weight: 800; color: #14101F; }
    html.dark .af input { color: #F5F5F7; }
    .af input.af-num { font-variant-numeric: tabular-nums; letter-spacing: .05em; }
    .af input::placeholder { color: #B4B4BB; font-weight: 700; opacity: 0; transition: opacity .2s .12s; } .af:focus-within input::placeholder { opacity: 1; } html.dark .af input::placeholder { color: #5C5C66; }
    .af input:-webkit-autofill { -webkit-text-fill-color: #14101F; transition: background-color 99999s; } html.dark .af input:-webkit-autofill { -webkit-text-fill-color: #F5F5F7; }
    .af-r { position: absolute; inset: 0; z-index: -1; overflow: hidden; border-radius: inherit; pointer-events: none; }
    .af-r b { position: absolute; inset: 0; background: #6323e6; opacity: 0; transform: scaleX(0); transform-origin: right; } html.dark .af-r b { background: #EACD2C; }
    .af:focus-within .af-r b { animation: af-tint .75s cubic-bezier(.33,.6,.3,1); }
    @keyframes af-tint { 0% { opacity: .2; transform: scaleX(0); } 60% { opacity: .13; transform: scaleX(1); } 100% { opacity: 0; transform: scaleX(1); } }
    .af-ok { position: relative; margin-left: 15px; display: flex; flex-shrink: 0; height: 25px; width: 25px; align-items: center; justify-content: center; border-radius: 50%; background: #6323e6; color: #FFFFFF; } html.dark .af-ok { background: #EACD2C; color: #1F1A05; }
    .rw-chem { color: rgba(99,35,230,.13); } html.dark .rw-chem { color: rgba(255,255,255,.1); }
    .rw-drift { animation: rw-drift 9s ease-in-out infinite; } @keyframes rw-drift { 50% { transform: translateY(-9px) rotate(5deg); } }
    .af-eye { flex-shrink: 0; margin-left: 9px; display: flex; height: 44px; width: 44px; align-items: center; justify-content: center; border-radius: 14px; color: #6B6B73; } .af-eye[aria-pressed="true"] { color: #6323e6; } html.dark .af-eye { color: #9A9AA4; } html.dark .af-eye[aria-pressed="true"] { color: #EACD2C; }
    .fl-glass { fill: #F7F7F8; } html.dark .fl-glass { fill: #151518; }
    .fl-line { stroke: #6323e6; stroke-width: 4.5; stroke-linejoin: round; stroke-linecap: round; } html.dark .fl-line { stroke: #F5F5F7; }
    .fl-mark { stroke: #FFFFFF; stroke-width: 3; stroke-linecap: round; opacity: .55; }
    .fl-liquid { fill: #6323e6; } .fl-back { fill: #A68FDB; } .fl-done { fill: #EACD2C; } .fl-bubble { fill: #EACD2C; } .fl-drop { fill: #6323e6; }
    html.dark .fl-liquid { fill: #EACD2C; } html.dark .fl-back { fill: #8C7B1E; } html.dark .fl-done { fill: #6323E6; } html.dark .fl-bubble { fill: #FFFFFF; } html.dark .fl-drop { fill: #EACD2C; }
    .fl-cork { fill: #EACD2C; stroke: #6323e6; stroke-width: 4; } html.dark .fl-cork { fill: #6323e6; stroke: #F5F5F7; }
    .rw-card { position: relative; background: #FFFFFF; color: #2C2836; box-shadow: inset 0 0 0 1.5px #E4E4E8; } html.dark .rw-card { background: #141417; color: #D4D4DA; box-shadow: inset 0 0 0 1.5px #2A2A30; }
    .rw-card:active { transform: scale(.975); }
    .rw-card--on { background: #6323e6; color: #FFFFFF; box-shadow: none; } html.dark .rw-card--on { background: #EACD2C; color: #1F1A05; box-shadow: none; }
    .mf-liquid { fill: #D9D9DE; } html.dark .mf-liquid { fill: #3A3A42; } .rw-card--on .mf-liquid { fill: #EACD2C; } html.dark .rw-card--on .mf-liquid { fill: #6323e6; }
    .rw-radio { box-shadow: inset 0 0 0 2px #CFCFD5; } html.dark .rw-radio { box-shadow: inset 0 0 0 2px #45454E; } .rw-card--on .rw-radio { background: #EACD2C; color: #1F1A05; box-shadow: none; } html.dark .rw-card--on .rw-radio { background: #1F1A05; color: #EACD2C; }
    .rw-tileic { background: #F4F4F5; color: #6323e6; } html.dark .rw-tileic { background: #1F1F24; color: #EACD2C; } .rw-card--on .rw-tileic { background: #7B45EE; color: #FFFFFF; } html.dark .rw-card--on .rw-tileic { background: #D8BB1F; color: #1F1A05; }
    @media (prefers-reduced-motion: reduce) { .af, .af-r *, .rw-drift { animation: none !important; } }
    .rw-h { color: #6323e6; } html.dark .rw-h { color: #F5F5F7; }
    .rw-bar { background: #6323e6; } html.dark .rw-bar { background: #EACD2C; }
    .rw-prev { background: #F0F0F2; color: #2C2836; } html.dark .rw-prev { background: #1F1F24; color: #F5F5F7; }
    .rw-cta { background: #6323e6; color: #FFFFFF; } html.dark .rw-cta { background: #EACD2C; color: #1F1A05; }
    .rw :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
  `}</style>
);