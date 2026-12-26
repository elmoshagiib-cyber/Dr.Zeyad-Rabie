/**
 * السيدبار على الموبايل (الموقع): نفس لوح الزجاج بالعرض تحت خالص والمحتوى بيعدّي من وراه وثابت في كل صفحات اللوحة.
 * العلامة بتتزحلق للي بعدها. بيستخبى والكيبورد مفتوح.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiDownloadSimpleBold, PiSignOutBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { openNotebook } from "@/features/notebook/open";
import { unseen, useQuestions } from "@/features/notebook/askStore";
import { readCache } from "@/lib/cached";
import { installApp, offerInstall } from "@/lib/install";
import { useOnAir } from "@/features/live/LiveCard";
import { useItems } from "./SideNav";

let last: { x: number; w: number } | null = null, scrolled = 0;
export function PhoneSide() {
  const { user, logout } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fresh = unseen(useQuestions()), air = useOnAir();
  const items = useItems();
  const on = items.find((i) => pathname === i.to || pathname.startsWith(i.to + "/") || (i.to === "/dashboard/mistakes" && pathname.startsWith(i.to)))?.to;
  const box = useRef<HTMLElement>(null), refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const from = useRef(last);
  const [at, setAt] = useState<{ x: number; w: number } | null>(null);
  const stats = readCache<{ homeworks: unknown[]; exams: unknown[] }>(`stats:${user?.studentId}`);
  const count: Record<string, number> = { "/dashboard/homework": stats?.homeworks?.length || 0, "/dashboard/exams": stats?.exams?.length || 0, "/dashboard/questions": fresh };
  useLayoutEffect(() => {
    const b = box.current, el = on ? refs.current[on] : null;
    if (!b || !b.offsetWidth) return;
    b.scrollLeft = scrolled;
    if (!el) { setAt(null); return; }
    setAt((last = { x: el.offsetLeft, w: el.offsetWidth }));
    const r = el.getBoundingClientRect(), v = b.getBoundingClientRect();
    b.scrollBy({ left: r.left + r.width / 2 - (v.left + v.width / 2), behavior: from.current ? "smooth" : "auto" });
  }, [on, items.length]);
  const cell = "ps-i relative flex h-full w-[76px] shrink-0 flex-col items-center justify-center gap-[3px] text-[13px] font-black";
  return (
    <div className="ps fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(10px,env(safe-area-inset-bottom))] app:hidden md:hidden">
      <div className="ps-b relative h-[70px] overflow-hidden rounded-[26px]">
        <nav ref={box} aria-label="صفحات حسابك" onScroll={(e) => { scrolled = e.currentTarget.scrollLeft; }} className="no-scrollbar relative flex h-full overflow-x-auto overflow-y-hidden overscroll-x-contain px-[18px]">
          {at && <motion.i aria-hidden className="ps-on absolute bottom-[7px] left-0 top-[7px] block" initial={{ x: from.current?.x ?? at.x, width: from.current?.w ?? at.w }} animate={{ x: at.x, width: at.w }} transition={{ type: "spring", stiffness: 330, damping: 32 }} />}
          {items.map(({ t, s, to, I }) => { const a = to === on, n = count[to]; return (
            <button key={to} ref={(el) => { refs.current[to] = el; }} type="button" aria-label={t} aria-current={a ? "page" : undefined} onClick={() => (to === "#notes" ? openNotebook() : a || navigate(to))} className={`${cell} ${a ? "ps-a" : ""}`}>
              {air && to === "/dashboard/live" && <i aria-label="شغال دلوقتي" className="absolute right-[18px] top-[9px] h-3 w-3 rounded-full bg-[#E0312A] shadow-[0_0_0_2.5px_#FFFFFF]" />}<I size={25} /><span className="whitespace-nowrap leading-[1.45]">{s || t}</span>
              {!!n && <bdi className={`${a ? "ps-n" : ""} absolute right-[13px] top-[7px] flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#EACD2C] px-1 text-[12px] font-black tabular-nums text-[#17112B]`}>{n}</bdi>}
            </button>); })}
          {offerInstall() && <button type="button" onClick={installApp} className={cell}><PiDownloadSimpleBold size={25} /><span className="whitespace-nowrap leading-[1.45]">التطبيق</span></button>}
          <button type="button" onClick={async () => { if (!window.confirm("تسجّل خروج؟")) return; await logout(); navigate("/login", { replace: true }); }} className={cell}><PiSignOutBold size={25} /><span className="leading-[1.45]">خروج</span></button>
        </nav>
      </div>
      <style>{`
        .st-root:has(main :is(textarea, input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"])):focus) .ps { display: none; }
        .ps-b { background: rgba(255,255,255,.88); color: #17112B; box-shadow: inset 0 0 0 1px #E0E0E4, 0 8px 28px rgba(0,0,0,.1); -webkit-backdrop-filter: blur(20px) saturate(1.5); backdrop-filter: blur(20px) saturate(1.5); } html.dark .ps-b { background: rgba(20,20,23,.88); color: #F5F5F7; box-shadow: inset 0 0 0 1px #2E2E34; }
        .ps-on { background: #6323E6; border-radius: 20px; } html.dark .ps-on { background: #EACD2C; } html.dark .ps-n { background: #17112B; color: #FFFFFF; }
        .ps-a { color: #FFFFFF; } html.dark .ps-a { color: #17112B; } .ps-i { -webkit-tap-highlight-color: transparent; } .ps-i:active svg { transform: scale(.88); } .ps-i:focus-visible { outline: 3px solid #EACD2C; outline-offset: -4px; border-radius: 20px; }
        @media (prefers-reduced-motion: no-preference) { .ps-a { animation: ps-c .34s ease-in; } html.dark .ps-a { animation-name: ps-d; } } @keyframes ps-d { 0%, 45% { color: #F5F5F7; } } @keyframes ps-c { 0%, 45% { color: #17112B; } }
      `}</style>
    </div>
  );
}
