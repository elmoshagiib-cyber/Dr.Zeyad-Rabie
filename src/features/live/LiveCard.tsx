/** كارت الحصة المباشرة زي يوتيوب: الغلاف لوحده من غير أي كلام فوقه، والعنوان والميعاد والزرار تحته. نفس الكارت في الرئيسية وصفحة البث ومعاينة المستر */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiBellRingingFill, PiBellSimpleBold, PiCalendarCheckFill, PiCheckBold, PiFileTextFill } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { Countdown, Cover, EASE, Face, LiveStyle, OnAir } from "./bits";
import { askPush, clock, dayOf, mins, patchLive, pickLive, rpc, useLives, useNow, type Card } from "./store";

export function Remind({ s, demo }: { s: Card; demo?: boolean }) {
  const [busy, setBusy] = useState(false), on = !!s.remind;
  const flip = async () => {
    if (demo || busy) return; setBusy(true);
    try {
      // إذن الإشعارات لازم يتطلب مع الدوسة نفسها
      const push = on ? null : askPush();
      const v = await rpc<boolean>("live_remind", { p_id: s.id, p_on: !on }); patchLive(s.id, { remind: v });
      if (v) { const p = await push; toast.success(p === "on" ? "هنبعتلك إشعار على جهازك قبلها بربع ساعة" : p === "off" ? "هنفكّرك جوه المنصة. فعّل إشعارات المتصفح عشان توصلك برّه كمان" : "هنفكّرك في إشعارات المنصة قبلها بربع ساعة"); }
    } catch { toast.error("مانفعش، جرّب تاني"); } finally { setBusy(false); }
  };
  return <button type="button" onClick={flip} aria-pressed={on} disabled={busy} className={`lv-press inline-flex h-[54px] min-w-0 flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-5 text-[17px] font-black @min-[640px]:flex-none @min-[640px]:px-7 ${on ? "lv-card" : "bg-[#EACD2C] text-[#17112B]"}`}>{on ? <><PiBellRingingFill size={21} className="lv-p" /> هنفكّرك</> : <><PiBellSimpleBold size={21} /> <span>ذكرني<span className="@max-[639px]:hidden"> بالموعد</span></span></>}</button>;
}

export function LiveCard({ s, demo }: { s: Card; demo?: boolean }) {
  const navigate = useNavigate(), t = useNow(), live = s.status === "live", late = !live && +new Date(s.starts_at) <= t, go = () => !demo && navigate(`/dashboard/live/${s.id}`);
  return (
    <motion.section layout="position" initial={demo ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} aria-label={live ? "بث مباشر شغال دلوقتي" : "بث مباشر قريب"} className="lv-hero @container">
      <button type="button" onClick={go} tabIndex={-1} aria-hidden className="lv-open block w-full"><Cover src={s.cover} className="lv-big w-full rounded-[24px] @min-[640px]:rounded-[34px]" /></button>
      <div className="flex flex-col gap-3.5 px-1 pt-3.5 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:gap-6 @min-[640px]:px-2 @min-[640px]:pt-5">
        <div className="flex min-w-0 flex-1 items-start gap-3 @min-[640px]:gap-4"><span className="mt-1 @min-[640px]:hidden"><Face n={s.teacher?.name || "ز"} p={s.teacher?.pic} size={42} boss /></span><span className="@max-[639px]:hidden"><Face n={s.teacher?.name || "ز"} p={s.teacher?.pic} size={58} boss /></span>
          <div className="min-w-0 flex-1"><h2 className="line-clamp-2 text-[20px] font-black leading-[1.5] [overflow-wrap:anywhere] @min-[640px]:text-[28px]">{s.title}</h2><p className="lv-m text-[15.500px] font-bold leading-[1.65] @min-[640px]:text-[17px]">{live ? `مستر ${(s.teacher?.name || "زياد ربيع").replace(/^مستر\s+/, "")}، شغال دلوقتي` : <>{dayOf(s.starts_at)} الساعة {clock(s.starts_at)}<span className="@max-[639px]:hidden">، {mins(s.minutes)}</span></>}</p></div></div>
        <div className="flex shrink-0 items-center gap-2.5 @min-[640px]:gap-3">
          {live ? <><OnAir big /><button type="button" onClick={go} className="lv-press flex h-[54px] flex-1 items-center justify-center gap-3 rounded-full bg-[#EACD2C] px-7 text-[18px] font-black text-[#17112B] @min-[640px]:h-[58px] @min-[640px]:flex-none @min-[640px]:px-8">انضم الآن <PiArrowLeftBold size={20} /></button></>
            : late ? <span className="lv-card flex h-[54px] flex-1 items-center justify-center rounded-full px-6 text-[16.500px] font-black">المستر بيجهّز، هتبدأ لوحدها</span>
            : <><Countdown to={s.starts_at} slim /><Remind s={s} demo={demo} /></>}
        </div>
      </div>
      <LiveStyle /><style>{`.lv-open .lv-cover img { transition: transform .6s cubic-bezier(.22,.8,.24,1); } @media (hover: hover) and (prefers-reduced-motion: no-preference) { .lv-open:hover .lv-cover img { transform: scale(1.02); } }`}</style>
    </motion.section>
  );
}

/** في الرئيسية: بيظهر بس لو فيه حصة شغالة أو قريبة لصفّ الطالب. now = الشغالة أو اللي فاضل عليها أقل من ساعة */
export function HomeLive({ when, className = "" }: { when: "now" | "later"; className?: string }) {
  const { user } = useApp(), t = useNow(15000), s = pickLive(useLives(user?.role === "student" ? user.studentId : null));
  if (!s) return null;
  const hot = s.status === "live" || +new Date(s.starts_at) - t < 36e5;
  return hot === (when === "now") ? <div className={`lv ${className}`}><LiveCard s={s} /></div> : null;
}
/** فيه بث شغال دلوقتي لصفّه؟ للنقطة الحمرا في السيدبار */
export const useOnAir = () => { const { user } = useApp(); return !!useLives(user?.role === "student" ? user.studentId : null)?.some((x) => x.status === "live"); };

/** باقي الحصص: كارت فيه الغلاف بمقاس واحد للكل، وتحته الاسم والميعاد والحالة. one: حصة لوحدها، فالتفاصيل جنب الغلاف */
export function LiveRow({ s, go, one }: { s: Card; go: () => void; one?: boolean }) {
  const off = s.status === "canceled", over = s.status === "ended", live = s.status === "live", files = s.files ? (s.files === 1 ? "ملف واحد" : s.files === 2 ? "ملفين" : `${s.files} ملفات`) : "";
  return <button type="button" onClick={go} disabled={off} className={`lv-tile lv-card flex h-full w-full flex-col rounded-[30px] p-2.5 text-right md:rounded-[34px] md:p-3 ${one ? "md:flex-row md:items-center md:gap-4" : ""} ${off ? "opacity-60" : ""}`}>
    <Cover src={s.cover} className={`lv-169 w-full shrink-0 rounded-[22px] md:rounded-[25px] ${one ? "md:w-[46%]" : ""}`} />
    <span className={`flex w-full min-w-0 flex-1 flex-col px-2.5 pb-1.5 pt-3.5 md:px-3 md:pb-2.5 ${one ? "md:justify-center md:gap-1 md:px-6" : ""}`}>
      <b className={`line-clamp-2 font-black leading-[1.5] ${one ? "text-[20px] md:text-[clamp(26px,2.6vw,36px)]" : "text-[19px] md:text-[22px]"}`}>{s.title}</b>
      <span className={`lv-m block font-bold leading-[1.7] ${one ? "text-[16px] md:text-[19px]" : "text-[15.5px] md:text-[16.5px]"}`}>{off ? "اتلغت، والميعاد الجديد هيوصلك" : <>{dayOf(s.starts_at)}{over ? "" : <> الساعة {clock(s.starts_at)}</>}</>}</span>
      <span className={`flex items-center justify-between gap-3 pt-3.5 text-[16px] font-black ${one ? "" : "mt-auto"}`}>
        {live ? <OnAir /> : over ? <span className={`flex items-center gap-1.5 ${s.came ? "text-[#157A4C] dark:text-[#4ADE80]" : "lv-m"}`}>{s.came ? <><PiCheckBold size={17} /> حضرت</> : "فاتتك"}</span> : <span className="lv-p flex items-center gap-1.5">{!off && s.remind && <><PiCalendarCheckFill size={22} /> هنفكّرك</>}</span>}
        {files && <span className="lv-in flex h-[42px] items-center gap-2 rounded-full px-4"><PiFileTextFill size={20} className="lv-p" /> {files}</span>}
      </span>
    </span></button>;
}
