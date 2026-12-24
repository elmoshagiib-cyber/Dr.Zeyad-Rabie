/**
 * ماسح الحضور (لطلاب السنتر بس): الكاميرا بتقرا الـ QR اللي على شاشة السنتر وتسجّل الحضور.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import QrScanner from "qr-scanner";
import { X, Zap, ZapOff, CheckCircle2, Clock3, AlertTriangle, CameraOff, QrCode, RotateCcw, CalendarCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { supabase } from "@/lib/supabase";

type Result = {
  result: string;
  title?: string;
  at?: string;
  opens_at?: string;
  status?: string;
};

const fmtTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" }) : "";
const fmtDateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("ar-EG-u-nu-latn", { weekday: "long", hour: "numeric", minute: "2-digit" }) : "";

function describe(r: Result) {
  switch (r.result) {
    case "present":
      return { tone: "ok", title: "حضورك اتسجّل", sub: `${r.title || ""} · الساعة ${fmtTime(r.at)}` };
    case "late":
      return { tone: "warn", title: "اتسجّلت متأخر", sub: `${r.title || ""} · الساعة ${fmtTime(r.at)}` };
    case "already":
      return {
        tone: "ok",
        title: "حضورك متسجّل من قبل كده",
        sub: `${r.title || ""} · ${r.status === "late" ? "متأخر" : "حاضر"} الساعة ${fmtTime(r.at)}`,
      };
    case "expired":
      return { tone: "retry", title: "الكود اتغيّر", sub: "صوّر الكود الجديد اللي على الشاشة دلوقتي" };
    case "not_open":
      return { tone: "warn", title: "الحضور لسه مفتحش", sub: `هيفتح ${fmtDateTime(r.opens_at)}` };
    case "closed":
      return { tone: "err", title: "الحضور اتقفل", sub: `وقت تسجيل حضور ${r.title || "الحصة"} خلص` };
    case "wrong_grade":
      return { tone: "err", title: "الحصة دي مش لصفّك", sub: "اتأكد إنك بتصوّر كود حصتك" };
    case "not_center":
      return { tone: "err", title: "تسجيل الحضور لطلاب السنتر بس", sub: "حسابك أونلاين، ومتابعتك بتبقى من مشاهدة الدروس" };
    case "blocked":
      return { tone: "err", title: "حسابك موقوف", sub: "كلّم الدعم عشان نحل المشكلة" };
    case "not_student":
      return { tone: "err", title: "سجّل دخولك الأول", sub: "لازم تكون داخل بحساب الطالب" };
    case "network":
      return { tone: "retry", title: "النت فصل", sub: "اتأكد من النت وجرّب تاني" };
    default:
      return { tone: "retry", title: "ده مش كود حضور", sub: "صوّر الـ QR اللي على شاشة السنتر" };
  }
}

export default function AttendanceScanPage() {
  const navigate = useNavigate();
  const { user } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
  const busyRef = useRef(false);
  const [camState, setCamState] = useState<"loading" | "on" | "denied" | "none">("loading");
  const [hasFlash, setHasFlash] = useState(false);
  const [flash, setFlash] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const isCenter = user?.studyType === "center";

  const submit = useCallback(async (data: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setChecking(true);
    scannerRef.current?.pause();
    try {
      const { data: res, error } = await supabase.rpc("attendance_check_in", {
        p_token: data.trim(),
        p_device: navigator.userAgent.slice(0, 180),
      });
      if (error) throw error;
      const r = (res || { result: "invalid" }) as Result;
      if (r.result === "present" || r.result === "late") navigator.vibrate?.([40, 40, 80]);
      setResult(r);
    } catch {
      setResult({ result: "network" });
    } finally {
      setChecking(false);
    }
  }, []);

  const start = useCallback(async () => {
    if (!videoRef.current) return;
    setCamState("loading");
    try {
      if (!(await QrScanner.hasCamera())) {
        setCamState("none");
        return;
      }
      if (!scannerRef.current) {
        scannerRef.current = new QrScanner(videoRef.current, (r) => submit(r.data), {
          preferredCamera: "environment",
          maxScansPerSecond: 8,
          highlightScanRegion: false,
          highlightCodeOutline: false,
          returnDetailedScanResult: true,
        });
      }
      await scannerRef.current.start();
      setCamState("on");
      setHasFlash(await scannerRef.current.hasFlash().catch(() => false));
    } catch {
      setCamState("denied");
    }
  }, [submit]);

  useEffect(() => {
    if (!isCenter) return;
    start();
    return () => {
      scannerRef.current?.destroy();
      scannerRef.current = null;
    };
  }, [isCenter, start]);

  const retry = async () => {
    setResult(null);
    busyRef.current = false;
    try {
      await scannerRef.current?.start();
    } catch {
      setCamState("denied");
    }
  };

  const toggleFlash = async () => {
    try {
      await scannerRef.current?.toggleFlash();
      setFlash(!!scannerRef.current?.isFlashOn());
    } catch {
      /* الفلاش مش مدعوم */
    }
  };

  const close = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));
  const d = result ? describe(result) : null;
  const toneColor = d?.tone === "ok" ? "#16A34A" : d?.tone === "warn" ? "#D97706" : d?.tone === "err" ? "#DC2626" : "#6323e6";
  const ToneIcon = d?.tone === "ok" ? CheckCircle2 : d?.tone === "warn" ? Clock3 : d?.tone === "err" ? AlertTriangle : RotateCcw;

  return (
    <div dir="rtl" className="fixed inset-0 z-[60] overflow-hidden bg-black text-white">
      {/* الكاميرا */}
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" playsInline muted />

      {/* تعتيم حوالين إطار المسح */}
      <div className="qs-shade pointer-events-none absolute inset-0" />

      {/* الشريط اللي فوق */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4" style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}>
        <button onClick={close} aria-label="قفل" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 backdrop-blur-md active:scale-95">
          <X size={22} />
        </button>
        <div className="text-center">
          <p className="text-[16px] font-black">سجّل حضورك</p>
          <p className="text-[11.5px] font-bold text-white/60">امسح كود الحصة</p>
        </div>
        <button
          onClick={toggleFlash}
          disabled={!hasFlash}
          aria-label="الفلاش"
          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md active:scale-95 disabled:opacity-0 ${flash ? "bg-[#EACD2C] text-black" : "bg-white/12"}`}
        >
          {flash ? <Zap size={20} /> : <ZapOff size={20} />}
        </button>
      </div>

      {/* إطار المسح */}
      {isCenter && camState === "on" && (
        <div className="absolute left-1/2 top-[44%] z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="qs-frame relative h-[min(68vw,280px)] w-[min(68vw,280px)]">
            <span className="qs-c qs-tr" /><span className="qs-c qs-tl" /><span className="qs-c qs-br" /><span className="qs-c qs-bl" />
            {!checking && !result && <span className="qs-line" />}
            {checking && (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-[#EACD2C]" />
              </span>
            )}
          </div>
          <p className="mt-6 text-center text-[13.5px] font-bold text-white/80">وجّه الكاميرا على الـ QR اللي على شاشة السنتر</p>
        </div>
      )}

      {/* حالات من غير كاميرا */}
      {(!isCenter || camState === "denied" || camState === "none" || camState === "loading") && (
        <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
          {camState === "loading" && isCenter ? (
            <span className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />
          ) : (
            <div className="w-full max-w-sm rounded-[28px] bg-[#141417] p-6 text-center ring-1 ring-white/10">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/8">
                {!isCenter ? <QrCode size={26} /> : <CameraOff size={26} />}
              </span>
              <p className="mt-4 text-[17px] font-black">
                {!isCenter ? "تسجيل الحضور لطلاب السنتر بس" : camState === "none" ? "مفيش كاميرا على الجهاز ده" : "محتاجين إذن الكاميرا"}
              </p>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-white/60">
                {!isCenter
                  ? "حسابك أونلاين، ومتابعتك بتتحسب من مشاهدتك للدروس."
                  : camState === "none"
                  ? "افتح الصفحة دي من موبايلك عشان تمسح كود الحصة."
                  : "اسمح للمتصفح يستخدم الكاميرا من إعدادات الموقع، وبعدين دوس جرّب تاني."}
              </p>
              <div className="mt-5 flex gap-2">
                {isCenter && camState === "denied" && (
                  <button onClick={start} className="h-12 flex-1 rounded-full bg-[#EACD2C] text-[14px] font-black text-black active:scale-[.98]">
                    جرّب تاني
                  </button>
                )}
                <button onClick={close} className="h-12 flex-1 rounded-full bg-white/10 text-[14px] font-black active:scale-[.98]">
                  رجوع
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* النتيجة */}
      <AnimatePresence>
        {d && (
          <motion.div
            key="res"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="absolute inset-x-0 bottom-0 z-20 rounded-t-[30px] bg-white px-6 pt-3 text-center text-[#1A1033] dark:bg-[#141417] dark:text-white"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom))" }}
          >
            <span className="mx-auto mb-5 block h-1.5 w-10 rounded-full bg-black/10 dark:bg-white/15" />
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.08 }}
              className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full"
              style={{ background: `color-mix(in srgb, ${toneColor} 13%, transparent)`, color: toneColor }}
            >
              <ToneIcon size={36} strokeWidth={2.4} />
            </motion.span>
            <p className="mt-4 text-[20px] font-black">{d.title}</p>
            <p className="mt-1 text-[13.5px] font-bold text-[#8A8A99]">{d.sub}</p>
            <div className="mt-6 flex gap-2">
              {["present", "late", "already"].includes(result?.result || "") ? (
                <button
                  onClick={() => navigate("/dashboard/attendance", { replace: true })}
                  className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[#6323e6] text-[15px] font-black text-white active:scale-[.98]"
                >
                  <CalendarCheck size={18} /> شوف حضوري
                </button>
              ) : !["not_center", "blocked", "not_student"].includes(result?.result || "") ? (
                <button onClick={retry} className="h-[52px] flex-1 rounded-full bg-[#6323e6] text-[15px] font-black text-white active:scale-[.98]">
                  امسح تاني
                </button>
              ) : null}
              <button onClick={close} className="h-[52px] flex-1 rounded-full bg-[#F2EEFB] text-[15px] font-black text-[#6323e6] active:scale-[.98] dark:bg-white/8 dark:text-white">
                تمام
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .qs-shade { background: radial-gradient(circle at 50% 44%, transparent min(36vw, 150px), rgba(0,0,0,.62) min(36vw, 150px)); }
        .qs-c { position: absolute; width: 42px; height: 42px; border: 0 solid #EACD2C; }
        .qs-tr { top: 0; right: 0; border-top-width: 5px; border-right-width: 5px; border-top-right-radius: 22px; }
        .qs-tl { top: 0; left: 0; border-top-width: 5px; border-left-width: 5px; border-top-left-radius: 22px; }
        .qs-br { bottom: 0; right: 0; border-bottom-width: 5px; border-right-width: 5px; border-bottom-right-radius: 22px; }
        .qs-bl { bottom: 0; left: 0; border-bottom-width: 5px; border-left-width: 5px; border-bottom-left-radius: 22px; }
        .qs-line { position: absolute; left: 12px; right: 12px; height: 3px; border-radius: 3px; background: #EACD2C; box-shadow: 0 0 14px 2px rgba(234,205,44,.55); animation: qs-scan 2.2s ease-in-out infinite; }
        @keyframes qs-scan { 0%,100% { top: 14px; } 50% { top: calc(100% - 17px); } }
      `}</style>
    </div>
  );
}
