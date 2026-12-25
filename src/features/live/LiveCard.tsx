/** كارت الحصة المباشرة: قبلها عد تنازلي وتذكير، ووقتها LIVE و«انضم الآن». نفس الكارت في الرئيسية وصفحة البث ومعاينة المستر */
import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiBellRingingFill, PiBellSimpleBold, PiCalendarCheckFill, PiCheckBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { BarPattern } from "@/components/layout/BarArt";
import { kashida } from "@/components/ui/KTitle";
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
  return <button type="button" onClick={flip} aria-pressed={on} disabled={busy} className={`lv-press inline-flex h-[54px] items-center justify-center gap-2.5 rounded-full px-6 text-[17px] font-black ${on ? "bg-white/20 text-white" : "bg-[#EACD2C] text-[#17112B]"}`}>{on ? <><PiBellRingingFill size={21} /> هنفكّرك</> : <><PiBellSimpleBold size={21} /> ذكرني بالموعد</>}</button>;
}

export function LiveCard({ s, demo, top }: { s: Card; demo?: boolean; top?: boolean }) {
  const navigate = useNavigate(), art = useId(), t = useNow(), live = s.status === "live", late = !live && +new Date(s.starts_at) <= t, go = () => !demo && navigate(`/dashboard/live/${s.id}`);
  return (
    <motion.section layout="position" initial={demo ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} aria-label={live ? "بث مباشر شغال دلوقتي" : "بث مباشر قريب"} className="lv-hero lv-panel relative overflow-hidden rounded-[32px] text-white @container md:rounded-[36px]">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".5" /></svg>
      <div className="relative flex flex-col gap-1 p-3 @min-[640px]:flex-row-reverse @min-[640px]:items-stretch @min-[640px]:gap-4">
        <button type="button" onClick={go} tabIndex={-1} aria-hidden className={`relative block w-full shrink-0 @min-[640px]:w-[42%] ${top && !live ? "@max-[639px]:hidden" : ""}`}><Cover src={s.cover} className="aspect-video w-full rounded-[24px] @min-[640px]:h-full @min-[640px]:rounded-[27px]">{live && <span className="absolute right-3 top-3"><OnAir big /></span>}</Cover></button>
        <div className="flex min-w-0 flex-1 flex-col justify-center px-3 pb-3 pt-3 @min-[640px]:px-5 @min-[640px]:py-5">
          <span className="text-[16px] font-extrabold leading-[1.6]">{live ? "البث المباشر شغال دلوقتي" : <>{dayOf(s.starts_at)} الساعة {clock(s.starts_at)}</>}</span>
          <h2 className="text-[clamp(23px,5.4cqw,38px)] font-black leading-[1.45] [overflow-wrap:anywhere]">{kashida(s.title, 1)}</h2>
          <span className="mt-1 flex items-center gap-2.5 text-[16px] font-bold"><Face n={s.teacher?.name || "ز"} p={s.teacher?.pic} size={32} boss /><span>مستر {(s.teacher?.name || "زياد ربيع").replace(/^مستر\s+/, "")}، {mins(s.minutes)}</span></span>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {live ? <button type="button" onClick={go} className="lv-press flex h-[58px] items-center gap-3 rounded-full bg-[#EACD2C] px-8 text-[19px] font-black text-[#17112B]">انضم الآن <PiArrowLeftBold size={20} /></button>
              : late ? <span className="flex h-[54px] items-center rounded-full bg-white/20 px-6 text-[17px] font-black">المستر بيجهّز، هتبدأ لوحدها</span>
              : <><Countdown to={s.starts_at} small={top} /><Remind s={s} demo={demo} /></>}
          </div>
        </div>
      </div>
      <LiveStyle />
    </motion.section>
  );
}

/** في الرئيسية: بيظهر بس لو فيه حصة شغالة أو قريبة لصفّ الطالب. now = الشغالة أو اللي فاضل عليها أقل من ساعة */
export function HomeLive({ when, className = "" }: { when: "now" | "later"; className?: string }) {
  const { user } = useApp(), t = useNow(15000), s = pickLive(useLives(user?.role === "student" ? user.studentId : null));
  if (!s) return null;
  const hot = s.status === "live" || +new Date(s.starts_at) - t < 36e5;
  return hot === (when === "now") ? <div className={`lv ${className}`}><LiveCard s={s} top /></div> : null;
}
/** فيه بث شغال دلوقتي لصفّه؟ للنقطة الحمرا في السيدبار */
export const useOnAir = () => { const { user } = useApp(); return !!useLives(user?.role === "student" ? user.studentId : null)?.some((x) => x.status === "live"); };

/** سطر حصة: القادمة والملغية واللي خلصت */
export function LiveRow({ s, go }: { s: Card; go: () => void }) {
  const d = new Date(s.starts_at), off = s.status === "canceled", over = s.status === "ended";
  return <button type="button" onClick={go} disabled={off} className={`lv-row lv-card flex w-full items-center gap-4 rounded-[28px] p-3 pl-5 text-right ${off ? "opacity-70" : ""}`}><span className={`flex h-[70px] w-[70px] shrink-0 flex-col items-center justify-center rounded-[21px] ${over ? "lv-in" : "bg-[#EACD2C] text-[#17112B]"}`}><b className="text-[26px] font-black leading-none tabular-nums">{d.getDate()}</b><span className="mt-1.5 text-[13.500px] font-extrabold leading-none">{d.toLocaleDateString("ar-EG-u-nu-latn", { month: "short" })}</span></span><span className="min-w-0 flex-1"><b className="line-clamp-2 text-[18.500px] font-black leading-[1.5]">{s.title}</b><span className="lv-m block text-[15.500px] font-bold leading-[1.6]">{off ? "اتلغت، والميعاد الجديد هيوصلك" : over ? <>{mins(Math.max(1, Math.round((+new Date(s.ended_at!) - +new Date(s.started_at || s.starts_at)) / 60000)))}{s.files ? `، ${s.files === 1 ? "ملف واحد" : s.files === 2 ? "ملفين" : `${s.files} ملفات`}` : ""}</> : <>{dayOf(s.starts_at)} الساعة {clock(s.starts_at)}</>}</span></span>{over ? (s.came ? <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-black text-[#157A4C] dark:text-[#4ADE80]"><PiCheckBold size={17} /> حضرت</span> : <span className="lv-m shrink-0 text-[15px] font-black">فاتتك</span>) : !off && s.remind ? <PiCalendarCheckFill size={26} className="lv-p shrink-0" /> : null}</button>;
}
