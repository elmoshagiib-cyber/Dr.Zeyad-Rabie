/**
 * نافبار الموقع (كل المقاسات، والتطبيق المثبّت ليه نافبار لوحده): بعرض الشاشة، واللوجو في نص الشاشة بالظبط.
 * الزائر: المود والبحث يمين، والقايمة شمال. الطالب: المحفظة والإشعارات وصورته يمين، والبحث والمود شمال.
 */
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { PiBellBold, PiMagnifyingGlassBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { ModeSwitch } from "@/components/ui/ModeSwitch";
import { ProfileButton } from "@/components/layout/navbar/ProfileButton";
import { GuestPanel } from "@/components/layout/navbar/GuestPanel";
import { WalletButton } from "@/features/wallet/WalletButton";
import { SiteSearch } from "@/features/search/SiteSearch";

export function WebNav({ unread, onParent }: { unread: number; onParent: () => void }) {
  const { user, loading } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [small, setSmall] = useState(false);
  const [find, setFind] = useState(false);
  const student = user?.role === "student";

  useEffect(() => {
    const on = () => setSmall(window.scrollY > 60);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [pathname]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault(); setFind(true);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const start = student ? "/dashboard/today" : "/";
  const home = () => (pathname === start ? (document.querySelector(".st-root > main") || window).scrollTo({ top: 0, behavior: "smooth" }) : navigate(start));

  const search = <button type="button" onClick={() => setFind(true)} aria-label="دوّر في المنصة" title="بحث" className="wn-b wn-r flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-[1.06] active:scale-95"><PiMagnifyingGlassBold size={20} /></button>;
  const mode = <><ModeSwitch size="l" className="cursor-pointer max-md:hidden" /><ModeSwitch className="cursor-pointer md:hidden" /></>;
  return (
    <div dir="rtl" className="wn-w app:hidden">
      <nav aria-label="القايمة الرئيسية" className={`wn relative mx-auto grid items-center gap-2 px-3 md:px-6 ${small ? "wn--s" : ""}`}>
        <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
          {user ? (
            <>
              {student && <WalletButton />}
              <button type="button" onClick={() => navigate(student ? "/dashboard/announcements" : "/instructor/notifications")} aria-label={unread ? `الإشعارات، ${unread} جديد` : "الإشعارات"} className="wn-b wn-r relative flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:-rotate-12">
                <PiBellBold size={20} />
                {unread > 0 && <span className="absolute right-[7px] top-[6px] h-2.5 w-2.5 rounded-full bg-[#EF4444]" />}
              </button>
              <ProfileButton />
            </>
          ) : <>{mode}{search}</>}
        </div>
        <button type="button" onClick={home} aria-label="منصة الكيميائي، الرئيسية" className="wn-logo min-w-0 cursor-pointer transition-transform duration-300 hover:scale-[1.04]">
          {/* الموبايل: «الكيميائي» لوحدها، لأن الاسم الطويل بيصغر وسط المحتوى */}
          {([["alkemiaei-brand.svg?v=3", "max-md:hidden dark:hidden"], ["alkemiaei-white.svg?v=2", "hidden md:dark:block"], ["alkemiaei-solo-brand.svg", "md:hidden dark:hidden"], ["alkemiaei-solo-white.svg", "hidden max-md:dark:block"]] as const).map(([f, c]) => <img key={f} src={`/images/brand/${f}`} alt="" className={`h-full w-full object-contain ${c}`} draggable={false} />)}
        </button>
        <div className="flex min-w-0 items-center justify-end gap-1.5 md:gap-2">
          {user ? <>{search}{mode}</> : !loading && <GuestPanel onParent={onParent} />}
        </div>
      </nav>
      <AnimatePresence>{find && <SiteSearch key="s" onClose={() => setFind(false)} />}</AnimatePresence>
      <style>{`
        .wn-w { background: rgba(255,255,255,.94); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 1px 0 #E6E6E9; transition: background-color .3s; } html.dark .wn-w { background: rgba(10,10,12,.92); box-shadow: 0 1px 0 #26262B; }
        .wn { grid-template-columns: 1fr auto 1fr; height: 64px; max-width: 1280px; transition: height .4s cubic-bezier(.45,0,.15,1); } @media (min-width: 768px) { .wn { height: 76px; } .wn--s { height: 64px; } }
        .wn-b { background: #F2F2F3; color: #6323E6; } html.dark .wn-b { background: #26262B; color: #EACD2C; }
        .wn-r { height: 40px; width: 40px; } .wn-logo { height: 44px; width: 113px; } @media (min-width: 768px) { .wn-r { height: 44px; width: 44px; } .wn-logo { height: 48px; width: 173px; } }
        /* الموبايل: مقاسات محسوبة عشان اللوجو يفضل في نص الشاشة ومايلزقش في اللي حواليه */
        @media (max-width: 767px) { .wn { padding-inline: 9px; } .wn > div { gap: 6px; } .wn .wn-r, .wn .pb-me { height: 36px; width: 36px; } .wn-logo { height: 40px; width: 103px; } }
        @media (max-width: 374px) { .wn > div { gap: 4px; } .wn .wn-r, .wn .pb-me { height: 34px; width: 34px; } .wn-logo { width: 90px; } }
        .wn :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
