/** الموقع على الموبايل: أقسام حساب الطالب في سطر فوق الصفحة (مكان السيدبار) */
import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { openNotebook } from "@/features/notebook/open";
import { ITEMS } from "./SideNav";

let left = 0;
export function TopTabs() {
  const { user } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const box = useRef<HTMLElement>(null), now = useRef<HTMLButtonElement>(null);
  const items = ITEMS.filter((i) => !i.center || user?.studyType === "center");
  useLayoutEffect(() => {
    const b = box.current, n = now.current;
    if (!b) return;
    b.scrollLeft = left;
    if (!n) return;
    const r = n.getBoundingClientRect(), w = b.getBoundingClientRect();
    b.scrollBy({ left: r.left + r.width / 2 - (w.left + w.width / 2), behavior: "smooth" });
  }, [pathname, items.length]);
  return (
    <nav ref={box} aria-label="أقسام حسابك" onScroll={(e) => { left = e.currentTarget.scrollLeft; }} className="tt no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pt-3 app:hidden md:hidden">
      {items.map(({ t, s, to, I }) => {
        const on = pathname === to || pathname.startsWith(to + "/") || (to === "/dashboard/mistakes" && pathname.startsWith(to));
        return <button key={to} ref={on ? now : undefined} type="button" aria-current={on ? "page" : undefined} onClick={() => (to === "#notes" ? openNotebook() : navigate(to))} className={`flex h-[46px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[15.5px] font-black ${on ? "tt-on" : "dk-chip"}`}><I size={20} className={on ? "" : "dk-p"} />{s || t}</button>;
      })}
      <style>{`.tt-on { background: #6323E6; color: #FFFFFF; } html.dark .tt-on { background: #EACD2C; color: #17112B; }`}</style>
    </nav>
  );
}
