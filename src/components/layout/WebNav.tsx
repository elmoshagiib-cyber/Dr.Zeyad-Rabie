/**
 * نافبار الموقع (كل المقاسات، والتطبيق المثبّت ليه نافبار لوحده): كبسولة عايمة بتلم نفسها وانت نازل، واللوجو في النص.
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
import { WalletPill } from "@/features/wallet/WalletPill";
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
  const home = () => (pathname === "/" ? window.scrollTo({ top: 0, behavior: "smooth" }) : navigate("/"));

  const search = <button type="button" onClick={() => setFind(true)} aria-label="دوّر في المنصة" title="بحث" className="wn-b wn-r flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-[1.06] active:scale-95"><PiMagnifyingGlassBold size={20} /></button>;
  const mode = <><ModeSwitch size="l" className="cursor-pointer max-md:hidden" /><ModeSwitch className="cursor-pointer md:hidden" /></>;
  return (
    <div dir="rtl" className="pointer-events-none px-2.5 pt-2.5 app:hidden md:px-5 md:pt-3.5">
      <nav aria-label="القايمة الرئيسية" className={`wn pointer-events-auto relative mx-auto grid items-center gap-1.5 rounded-full px-2 md:px-3 ${user ? "wn-u" : ""} ${small ? "wn--s" : ""}`}>
        <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
          {user ? (
            <>
              {student && <WalletPill />}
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
        .wn { grid-template-columns: 1fr auto 1fr; height: 56px; max-width: 1240px; background: rgba(255,255,255,.9); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); box-shadow: inset 0 0 0 1px #E6E6E9, 0 14px 34px -22px rgba(0,0,0,.35); transition: max-width .6s cubic-bezier(.45,0,.15,1), height .5s cubic-bezier(.45,0,.15,1), background-color .3s; }
        html.dark .wn { background: rgba(20,20,23,.88); box-shadow: inset 0 0 0 1px #2B2B31, 0 14px 34px -18px rgba(0,0,0,.9); }
        @media (min-width: 768px) { .wn { height: 64px; } .wn--s { max-width: 1060px; height: 58px; } }
        .wn-b { background: #F2F2F3; color: #6323E6; } html.dark .wn-b { background: #26262B; color: #EACD2C; }
        .wn-r { height: 40px; width: 40px; } .wn-logo { height: 42px; width: 108px; } @media (min-width: 768px) { .wn-logo { height: 44px; width: 160px; } }
        /* الموبايل: ناحية المحفظة أعرض، فاللوجو بياخد المكان اللي بينهم */
        @media (max-width: 767px) { .wn-u { grid-template-columns: auto minmax(0, 1fr) auto; } .wn-u .wn-logo { width: 100%; max-width: 108px; justify-self: center; } .wn-u { column-gap: 5px; padding-inline: 7px; } .wn-u > div { gap: 5px; } .wn-u .wn-r, .wn-u .pb-me { height: 34px; width: 34px; } .wn-u .mode-sw { zoom: .86; } }
        .wn :is(button, a):focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
      `}</style>
    </div>
  );
}
