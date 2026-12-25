/**
 * إذن الإشعارات (لكل الطلاب) والكاميرا (لطلاب السنتر عشان كود الحضور) في رسالة واحدة ودوسة واحدة.
 * بتظهر في الصفحات الهادية بس، ولو قال بعدين بترجع بعد يومين. واللي سمح خلاص مابتظهرلوش.
 */
import { useCallback, useEffect, useId, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiBellRingingFill, PiCheckBold, PiExportBold, PiPlusSquareBold, PiQrCodeBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { BarPattern } from "@/components/layout/BarArt";
import { askCam, askPush, camState, isIos, pushLate, pushState, syncPush, testPush, type PushState } from "@/lib/push";

const SNOOZE = "allow_snooze", CALM = ["/", "/dashboard/today", "/dashboard/home", "/dashboard/courses", "/dashboard/live", "/dashboard/announcements"], EV = "allow-changed";
const snoozed = () => { try { return Number(localStorage.getItem(SNOOZE) || 0) > Date.now(); } catch { return false; } };
const EASE = [0.22, 0.8, 0.24, 1] as const;
const Key = ({ I, children }: { I: typeof PiExportBold; children: string }) => <span className="al-key mx-1 inline-flex items-center gap-1.5 rounded-[10px] px-2 font-black"><I size={17} />{children}</span>;
const Ios = () => <ol className="space-y-2 text-[16px] font-bold leading-[1.8]"><li>1. افتح المنصة من Safari ودوس <Key I={PiExportBold}>مشاركة</Key></li><li>2. اختار <Key I={PiPlusSquareBold}>إضافة إلى الشاشة الرئيسية</Key></li><li>3. افتحها من الأيقونة الجديدة، وهنسألك تاني</li></ol>;

export default function AllowPrompt() {
  const { user } = useApp(), { pathname } = useLocation(), art = useId(), [push, setPush] = useState<PushState>("none"), [cam, setCam] = useState("none"), [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const uid = user?.role === "student" ? user.id : "", center = user?.studyType === "center", calm = CALM.includes(pathname);
  const read = useCallback(async () => { const p = pushState(), c = center ? await camState() : "none"; setPush(p); setCam(c); return p === "ask" || p === "ios" || c === "ask"; }, [center]);
  useEffect(() => { if (!uid) return; const f = () => { if (!document.hidden) syncPush(uid); }; f(); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [uid]);
  useEffect(() => {
    if (!uid || !calm || snoozed()) return setShow(false);
    let on = true; const look = async () => { if (!on) return; if (document.hidden || document.querySelector(".cp-card, [role=dialog], [aria-modal=true]")) { t = window.setTimeout(look, 4000); return; } if ((await read()) && on) setShow(true); };
    let t = window.setTimeout(look, 2600); return () => { on = false; clearTimeout(t); };
  }, [uid, calm, read]);
  const later = () => { setShow(false); try { localStorage.setItem(SNOOZE, String(Date.now() + 2 * 864e5)); } catch { /* مش مهم */ } };
  const go = async () => {
    if (busy) return; setBusy(true);
    // إذن الإشعارات الأول ومع الدوسة على طول، لأن المتصفح بيرفضه لو اتأخر
    let p: string = push, c = cam;
    if (push === "ask") { p = await askPush(); if (p === "on") setPush("on"); }
    if (cam === "ask") { c = (await askCam()) ? "on" : "blocked"; setCam(c); }
    setBusy(false); window.dispatchEvent(new Event(EV));
    if (push === "ios") return later();
    if (push === "ask" && p !== "on") toast(p === "off" ? "الإشعارات اتقفلت. تقدر تفتحها من إعدادات الموقع في المتصفح" : "سمحت بالإشعارات، بس تسجيل الجهاز ماكملش. هيكمل لوحده أول ما تفتح المنصة تاني", { duration: 6000 });
    else toast.success(p === "on" ? "تمام، الإشعارات هتوصلك على الشاشة" : "تمام، الكاميرا جاهزة");
    if (p !== "on" && push === "ask") later(); else setShow(false);
  };
  const rows = [push === "ask" || push === "on" ? { k: "push", I: PiBellRingingFill, t: "الإشعارات", s: "توصلك والمنصة مقفولة", on: push === "on" } : null, center && (cam === "ask" || cam === "on") ? { k: "cam", I: PiQrCodeBold, t: "الكاميرا", s: "تصوّر كود الحضور في السنتر", on: cam === "on" } : null].filter((x) => !!x);
  return <AnimatePresence>{show && uid && (
    <motion.div key="al" dir="rtl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="al fixed inset-0 z-[95] flex items-end justify-center md:items-center md:p-6" onClick={(e) => e.target === e.currentTarget && later()}>
      <motion.section role="dialog" aria-modal="true" aria-label="السماح بالإشعارات" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ duration: 0.42, ease: EASE }} className="al-box w-full overflow-hidden rounded-t-[34px] md:max-w-[440px] md:rounded-[36px]">
        <div className="al-top relative flex h-[148px] items-center justify-center overflow-hidden px-6"><svg aria-hidden className="absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".5" /></svg>
          <div aria-hidden className="al-note relative flex w-full max-w-[330px] items-center gap-3 rounded-[22px] bg-[#FFFFFF] p-3 text-[#17112B]"><img src="/favicon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-[14px]" /><span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><b className="truncate text-[15.500px] font-black leading-[1.6]">البث المباشر بدأ دلوقتي</b><span className="shrink-0 text-[13px] font-bold text-[#5F5F67]">الآن</span></span><span className="block truncate text-[14.500px] font-bold leading-[1.6] text-[#5F5F67]">الحصة شغالة، ادخل على طول</span></span></div></div>
        <div className="px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 md:px-7 md:pb-7">
          <h2 className="text-[24px] font-black leading-[1.5]">{push === "on" ? "فاضل إذن الكاميرا" : push === "blocked" || push === "none" ? "إذن الكاميرا" : "خلّي المستر يوصلك"}</h2>
          <p className="al-m text-[16.500px] font-bold leading-[1.75]">{push === "ask" || push === "ios" ? "ميعاد الحصة ورسايل المستر على شاشة موبايلك، حتى وهو مقفول." : "عشان تسجّل حضورك من كود السنتر."}</p>
          {push === "ios" && <div className="al-in mt-4 rounded-[22px] p-4"><Ios /></div>}
          {rows.length > 0 && <ul className="mt-4 space-y-2">{rows.map((r) => <li key={r.k} className="al-in flex items-center gap-3.5 rounded-[22px] p-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#EACD2C] text-[#17112B]"><r.I size={25} /></span><span className="min-w-0 flex-1"><b className="block text-[17px] font-black leading-[1.5]">{r.t}</b><span className="al-m block text-[15px] font-bold leading-[1.6]">{r.s}</span></span>{r.on && <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E9A64] text-white"><PiCheckBold size={17} /></span>}</li>)}</ul>}
          <div className="mt-5 flex gap-2.5"><button type="button" onClick={push === "ios" && cam !== "ask" ? later : go} disabled={busy} className="al-go h-[56px] flex-1 rounded-full text-[18px] font-black">{push === "ios" && cam !== "ask" ? "فهمت" : busy ? "دوس سماح فوق" : "اسمح"}</button>{!(push === "ios" && cam !== "ask") && <button type="button" onClick={later} className="al-in h-[56px] rounded-full px-7 text-[17px] font-black">بعدين</button>}</div>
        </div>
      </motion.section>
      <AlStyle />
    </motion.div>)}</AnimatePresence>;
}

/** في صفحة الإشعارات: لو مش شغالة على الجهاز ده */
export function PushRow({ className = "" }: { className?: string }) {
  const [st, set] = useState<PushState>(pushState), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { const f = () => set(pushState()); window.addEventListener(EV, f); document.addEventListener("visibilitychange", f); return () => { window.removeEventListener(EV, f); document.removeEventListener("visibilitychange", f); }; }, []);
  if (st === "on") return <PushOn className={className} />;
  if (st === "none") return null;
  const go = async () => { if (st !== "ask") return setOpen(!open); setBusy(true); const r = await askPush(); setBusy(false); set(pushState()); if (r === "on") toast.success("تمام، الإشعارات هتوصلك على الشاشة"); else if (r === "none") toast.error("ماشتغلتش، جرّب تاني"); };
  return <section dir="rtl" className={`al-row rounded-[26px] p-3.5 ${className}`}><div className="flex items-center gap-3.5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#17112B] text-[#EACD2C]"><PiBellRingingFill size={24} /></span><span className="min-w-0 flex-1"><b className="block text-[16.500px] font-black leading-[1.5]">{st === "blocked" ? "الإشعارات مقفولة على جهازك" : "الإشعارات مش شغالة على جهازك"}</b><span className="block text-[14.500px] font-bold leading-[1.6]">شغّلها عشان توصلك والمنصة مقفولة</span></span><button type="button" onClick={go} disabled={busy} aria-expanded={st === "ask" ? undefined : open} className="h-11 shrink-0 rounded-full bg-[#17112B] px-5 text-[15.500px] font-black text-white">{st === "ask" ? "شغّلها" : "إزاي؟"}</button></div>
    {open && <div className="mt-3 rounded-[20px] bg-[#FFFFFF] p-4 text-[#17112B]">{st === "ios" ? <Ios /> : <p className="text-[16px] font-bold leading-[1.85]">إنت رفضتها قبل كده، فالمتصفح مش هيسأل تاني. دوس على القفل اللي جنب عنوان الموقع، وبعدها الأذونات، واسمح بالإشعارات. ولو المنصة متثبّتة: إعدادات الموبايل، التطبيقات، زياد ربيع، الإشعارات.</p>}</div>}<AlStyle /></section>;
}
/** شغالة: يجرّبها والمنصة مقفولة، ولو ماوصلتش نقوله يفتح إيه في الموبايل */
function PushOn({ className }: { className: string }) {
  const [help, setHelp] = useState(false), [late, setLate] = useState(false), [left, setLeft] = useState(0), ios = isIos();
  useEffect(() => { const f = () => { if (!document.hidden) pushLate().then(setLate); }; f(); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => { if (!left) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  const go = async () => { if (left) return; setLeft(20); if (!(await testPush())) { setLeft(0); toast.error("الجهاز ماتسجّلش، اتأكد من النت وجرّب تاني"); } };
  return <section dir="rtl" className={`${late ? "al-row" : "al-on"} rounded-[26px] p-3.5 ${className}`}>
    <div className="flex items-center gap-3.5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#17112B] text-[#EACD2C]"><PiBellRingingFill size={24} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[16.500px] font-black leading-[1.5]">{left > 8 ? "اقفل المنصة دلوقتي" : late ? "موبايلك بيأخّر الإشعارات" : "الإشعارات شغالة"}</b><button type="button" aria-expanded={help} onClick={() => setHelp(!help)} className="al-l text-right text-[14.500px] font-bold leading-[1.6] underline underline-offset-4">{left > 8 ? "الإشعار هيوصل بعد ثواني" : late ? "صلّحها في دقيقة" : "بتتأخر أو مابتوصلش؟"}</button></span>
      <button type="button" onClick={go} disabled={left > 0} className="h-11 shrink-0 rounded-full bg-[#6323E6] px-5 text-[15.500px] font-black tabular-nums text-white disabled:opacity-60">{left ? left : "جرّبها"}</button></div>
    {help && <div className="al-in mt-3 rounded-[20px] p-4 text-[16px] font-bold leading-[1.85]">{ios ? <p>من إعدادات الآيفون افتح الإشعارات، واختار المنصة، وشغّل «السماح بالإشعارات» و«شاشة القفل». واتأكد إن وضع التركيز مقفول.</p> : <><p className="font-black">توفير البطارية بيقفل المتصفح، فالإشعار بيستنى لحد ما تفتحه. مرة واحدة بس:</p><ol className="mt-2 space-y-1.5"><li>1. الإعدادات، التطبيقات، Chrome، البطارية</li><li>2. اختار «غير مقيّد» أو «السماح بالنشاط في الخلفية»</li><li>3. لو موبايلك أوبو أو ريلمي أو شاومي أو فيفو، شغّل كمان «التشغيل التلقائي» لـ Chrome</li><li>4. اعمل نفس الخطوات للمنصة لو متثبّتة، وبعدها دوس جرّبها</li></ol></>}</div>}<AlStyle /></section>;
}
const AlStyle = () => <style>{`
  .al { background: rgba(10,8,18,.6); } .al-box { background: #FFFFFF; color: #17112B; } html.dark .al-box { background: #17171B; color: #F5F5F7; } .al-top { background: #6323E6; } html.dark .al-top { background: #4E18BF; } .al-in { background: #F4F4F5; } html.dark .al-in { background: #232328; } .al-m { color: #5F5F67; } html.dark .al-m { color: #A0A0AA; }
  .al-go { background: #6323E6; color: #FFFFFF; } html.dark .al-go { background: #EACD2C; color: #17112B; } .al-key { background: #EACD2C; color: #17112B; } .al-row { background: #EACD2C; color: #17112B; } .al-row .al-in { background: #FFFFFF; color: #17112B; } .al-on { background: #FFFFFF; color: #17112B; box-shadow: inset 0 0 0 1px #EAEAEC; } .al-on .al-l { color: #5F5F67; } html.dark .al-on { background: #141417; color: #F5F5F7; box-shadow: inset 0 0 0 1px #232327; } html.dark .al-on span.bg-\\[\\#17112B\\] { background: #232328; } html.dark .al-on .al-l { color: #A0A0AA; } .al button, .al-row button, .al-on button { cursor: pointer; } .al :is(button):focus-visible, .al-row button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
  @media (prefers-reduced-motion: no-preference) { .al-note { animation: al-drop .6s .35s cubic-bezier(.22,.8,.24,1) backwards; } } @keyframes al-drop { from { transform: translateY(-90px); opacity: 0; } }
`}</style>;
