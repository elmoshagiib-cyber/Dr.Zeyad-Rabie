/**
 * السيدبار: لوح بنفسجي، والصفحة المفتوحة طالعة منه وواصلة بالمحتوى.
 * كل صفحة بتركّب السيدبار من أول وجديد، فبنفتكر مكان العلامة وتتحرك منه للمكان الجديد كأنه ثابت.
 */
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PiAtomFill, PiBellFill, PiBookOpenTextFill, PiBroadcastFill, PiCalendarCheckFill, PiCaretDoubleLeftBold, PiCaretDoubleRightBold, PiChalkboardTeacherFill, PiDownloadSimpleBold, PiExamFill, PiFilmSlateFill, PiFlaskFill, PiFolderOpenFill, PiNotebookFill, PiNotePencilFill, PiSignOutBold, PiSunFill, PiSwordFill, PiTrophyFill, PiUserFill, PiGaugeFill, PiWalletFill } from "react-icons/pi";
import { BarPattern } from "@/components/layout/BarArt";
import { useApp } from "@/context/AppContext";
import { getUi } from "@/lib/ui";
import { useWallet } from "@/features/wallet/store";
import { installApp, offerInstall } from "@/lib/install";
import { readCache } from "@/lib/cached";
import { openNotebook } from "@/features/notebook/open";
import { unseen, useQuestions } from "@/features/notebook/askStore";
import { useOnAir } from "@/features/live/LiveCard";

type Item = { t: string; s?: string; to: string; I: typeof PiAtomFill; center?: boolean };
/** المحفظة بتظهر لما تبقى متفعّلة بس */
export const useItems = () => { const { user } = useApp(), w = useWallet(); return ITEMS.filter((i) => (!i.center || user?.studyType === "center") && (i.to !== "/dashboard/wallet" || !!w) && (i.to !== "/dashboard/today" || getUi() === "web")); };
export const ITEMS: Item[] = [
  { t: "يومي", to: "/dashboard/today", I: PiSunFill },
  { t: "لوحتي", to: "/dashboard/home", I: PiGaugeFill },
  { t: "كورساتي", to: "/dashboard/courses", I: PiBookOpenTextFill },
  { t: "البث المباشر", s: "مباشر", to: "/dashboard/live", I: PiBroadcastFill },
  { t: "محفظتي", to: "/dashboard/wallet", I: PiWalletFill },
  { t: "الواجبات", to: "/dashboard/homework", I: PiNotePencilFill },
  { t: "الامتحانات", to: "/dashboard/exams", I: PiExamFill },
  { t: "حضوري", to: "/dashboard/attendance", I: PiCalendarCheckFill, center: true },
  { t: "أخطائي", to: "/dashboard/mistakes", I: PiFlaskFill },
  { t: "نوتتي", to: "#notes", I: PiNotebookFill },
  { t: "نوت الحصص", s: "الحصص", to: "/dashboard/notes", I: PiFilmSlateFill },
  { t: "أسئلتي للمستر", s: "أسئلتي", to: "/dashboard/questions", I: PiChalkboardTeacherFill },
  { t: "الملفات", to: "/dashboard/files", I: PiFolderOpenFill },
  { t: "المعمل", to: "/dashboard/chemistry-lab", I: PiAtomFill },
  { t: "البطولة", to: "/dashboard/forum", I: PiSwordFill },
  { t: "الأبطال", to: "/dashboard/leaderboard", I: PiTrophyFill },
  { t: "الإشعارات", to: "/dashboard/announcements", I: PiBellFill },
  { t: "حسابي", to: "/profile", I: PiUserFill },
];
const KEY = "dash-side";
let last: { y: number; h: number; mini: boolean } | null = null, scrolled = 0;

export function SideNav() {
  const { user, logout } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const art = useId();
  const fresh = unseen(useQuestions()), air = useOnAir();
  const [small, setSmall] = useState(() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [xl, setXl] = useState(() => window.matchMedia("(min-width: 1280px)").matches);
  const mini = small || !xl;
  const items = useItems();
  const on = items.filter((i) => pathname === i.to || pathname.startsWith(i.to + "/") || (i.to === "/dashboard/mistakes" && pathname.startsWith("/dashboard/mistakes"))).sort((a, b) => b.to.length - a.to.length)[0]?.to;
  const list = useRef<HTMLElement>(null), refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [at, setAt] = useState<{ y: number; h: number } | null>(null);
  const from = useRef(last && last.mini === mini ? last : null);
  const stats = readCache<{ homeworks: unknown[]; exams: unknown[] }>(`stats:${user?.studentId}`);
  const count: Record<string, number> = { "/dashboard/homework": stats?.homeworks?.length || 0, "/dashboard/exams": stats?.exams?.length || 0, "/dashboard/questions": fresh };

  useLayoutEffect(() => { const m = window.matchMedia("(min-width: 1280px)"), f = () => setXl(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useLayoutEffect(() => { if (list.current) list.current.scrollTop = scrolled; }, []);
  useLayoutEffect(() => {
    const el = on ? refs.current[on] : null, box = list.current;
    if (!el || !box) { setAt(null); return; }
    const p = { y: el.offsetTop, h: el.offsetHeight }; setAt(p); last = { ...p, mini };
    if (p.y < box.scrollTop + 8) box.scrollTop = p.y - 40; else if (p.y + p.h > box.scrollTop + box.clientHeight - 48) box.scrollTop = p.y + p.h - box.clientHeight + 64;
  }, [on, mini, items.length]);

  const first = (user?.name || "").trim().split(/\s+/).slice(0, 2).join(" ");
  const flip = () => { setSmall(!small); from.current = null; try { localStorage.setItem(KEY, small ? "" : "1"); } catch { /* مش مهم */ } };
  return (
    <aside aria-label="لوحة الطالب" className={`dk-side relative z-30 hidden h-full shrink-0 pb-4 pr-4 pt-[calc(100px+var(--nb-banner,0px))] md:block app:!hidden ${mini ? "w-[108px]" : "w-[272px]"}`}>
      <div className="sn relative flex h-full flex-col overflow-hidden rounded-[32px] text-white">
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><defs><BarPattern id={art} /></defs><rect width="100%" height="100%" fill={`url(#${art})`} opacity=".45" /></svg>
        <button type="button" onClick={() => navigate("/profile")} className={`relative flex shrink-0 items-center gap-3 text-right ${mini ? "justify-center py-4" : "px-5 pb-3 pt-5"}`}>
          <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EACD2C] text-[21px] font-black text-[#17112B]">{user?.avatar_url ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" /> : first[0] || "ط"}</span>
          {!mini && <span className="min-w-0"><b className="block truncate text-[17px] font-black leading-[1.6]">{first}</b><span className="block truncate text-[14px] font-bold leading-[1.6]">{String(user?.gradeLabel || user?.grade || "").replace("الصف ", "")}</span></span>}
        </button>
        <nav ref={list} onScroll={(e) => { scrolled = e.currentTarget.scrollTop; }} className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-[52px] pt-[26px]">
          {at && <motion.i aria-hidden className="sn-on absolute left-0 right-3 top-0 block" initial={{ y: from.current?.y ?? at.y, height: from.current?.h ?? at.h }} animate={{ y: at.y, height: at.h }} transition={{ type: "spring", stiffness: 330, damping: 32 }} />}
          {items.map(({ t, s, to, I }) => {
            const a = to === on, n = count[to];
            return (
              <button key={to} ref={(el) => { refs.current[to] = el; }} type="button" aria-current={a ? "page" : undefined} onClick={() => (to === "#notes" ? openNotebook() : a || navigate(to))}
                className={`sn-i relative flex w-full items-center font-black ${a ? "sn-a" : ""} ${mini ? "h-[66px] flex-col justify-center gap-[3px] pl-0 pr-3 text-[12.5px]" : "h-[48px] gap-3.5 pl-4 pr-8 text-[17px]"}`}>
                {air && to === "/dashboard/live" && <i aria-label="شغال دلوقتي" className={`sn-air absolute h-3 w-3 rounded-full bg-[#E0312A] ${mini ? "right-[28px] top-2" : "left-6"}`} />}<I size={mini ? 26 : 24} className="sn-ic shrink-0" /><span className="whitespace-nowrap leading-[1.5]">{mini ? s || t : t}</span>
                {!!n && <bdi className={`flex items-center justify-center rounded-full bg-[#EACD2C] font-black tabular-nums text-[#17112B] ${mini ? "absolute right-[26px] top-1.5 h-[21px] min-w-[21px] px-1 text-[12px]" : "mr-auto h-[26px] min-w-[26px] px-2 text-[14px]"}`}>{n}</bdi>}
              </button>
            );
          })}
        </nav>
        <div className={`relative flex shrink-0 items-center ${mini ? "flex-col gap-1 py-3" : "justify-between px-4 py-3"}`}>
          <button type="button" onClick={async () => { if (!window.confirm("تسجّل خروج؟")) return; await logout(); navigate("/login", { replace: true }); }} aria-label="تسجيل الخروج" title="تسجيل الخروج" className={`sn-b flex items-center justify-center gap-2.5 rounded-full text-[15.5px] font-black ${mini ? "h-12 w-12" : "h-12 px-4"}`}><PiSignOutBold size={22} />{!mini && "خروج"}</button>
          {offerInstall() && <button type="button" onClick={installApp} aria-label="نزّل التطبيق" title="نزّل التطبيق" className="sn-b flex h-12 w-12 items-center justify-center rounded-full"><PiDownloadSimpleBold size={22} /></button>}
          {xl && <button type="button" onClick={flip} aria-label={mini ? "وسّع القايمة" : "صغّر القايمة"} title={mini ? "وسّع القايمة" : "صغّر القايمة"} className="sn-b flex h-12 w-12 items-center justify-center rounded-full">{mini ? <PiCaretDoubleLeftBold size={20} /> : <PiCaretDoubleRightBold size={20} />}</button>}
        </div>
      </div>
      <style>{`
        .sn { background: #6323E6; --pg: #FFFFFF; } html.dark .sn { background: #17171B; --pg: #000000; }
        .sn-on { background: var(--pg); border-radius: 0 26px 26px 0; } .sn-on::before, .sn-on::after { content: ""; position: absolute; left: 0; width: 24px; height: 24px; }
        .sn-on::before { bottom: calc(100% - 1px); border-bottom-left-radius: 24px; box-shadow: -12px 12px 0 9px var(--pg); clip-path: inset(0); } .sn-on::after { top: calc(100% - 1px); border-top-left-radius: 24px; box-shadow: -12px -12px 0 9px var(--pg); clip-path: inset(0); }
        .sn nav { mask-image: linear-gradient(transparent, #000 20px calc(100% - 40px), transparent); -webkit-mask-image: linear-gradient(transparent, #000 20px calc(100% - 40px), transparent); }
        .sn-i { transition: color .25s; } .sn-a { color: #6323E6; } html.dark .sn-a { color: #EACD2C; } .sn-ic { transition: transform .4s cubic-bezier(.34,1.56,.64,1); } .sn-a .sn-ic { transform: scale(1.1); }
        @media (prefers-reduced-motion: no-preference) { .sn-a { animation: sn-c .34s ease-in; } } @keyframes sn-c { 0%, 45% { color: #FFFFFF; } }
        @media (hover: hover) { .sn-i:not(.sn-a):hover { color: #EACD2C; } .sn-i:not(.sn-a):hover .sn-ic { transform: translateY(-3px) rotate(-8deg); } .sn-b:hover { color: #EACD2C; } }
        .sn-air { box-shadow: 0 0 0 3px #FFFFFF; } @media (prefers-reduced-motion: no-preference) { .sn-air { animation: sn-air 1.5s ease-in-out infinite; } } @keyframes sn-air { 50% { opacity: .45; } }
        .sn button { cursor: pointer; -webkit-tap-highlight-color: transparent; } .sn button:focus-visible { outline: 3px solid #EACD2C; outline-offset: -4px; border-radius: 22px; }
      `}</style>
    </aside>
  );
}
