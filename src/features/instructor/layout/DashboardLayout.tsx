/**
 * هيكل لوحة المدرس: عمود كحلي فيه خمس أقسام، وصفحات القسم المفتوح تابات فوق، وبحث سريع عن أي طالب.
 * على الموبايل الأقسام بتنزل تحت، والتابات بتتسحب بالعرض.
 */
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiArrowSquareOutBold, PiMagnifyingGlassBold, PiMoonFill, PiSignOutBold, PiSunFill, PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { useApplyInstructorTheme, useInstructorTheme } from "@/features/instructor/layout/instructorTheme";
import { useOpenQuestions } from "@/features/instructor/layout/openQuestions";
import { SECTIONS, where } from "@/features/instructor/layout/nav";
import { match, short, useStudents } from "@/features/instructor/layout/students";
import { InsStyle } from "@/features/instructor/layout/InsStyle";

type Props = { children: ReactNode; type: "student" | "instructor" | "admin"; sidebarOpen: boolean; setSidebarOpen: (v: boolean) => void };
const spring = { type: "spring", stiffness: 380, damping: 36 } as const;
// كل صفحة بتركّب الهيكل من جديد، فبنفتكر كنا فين عشان العلامة تتحرك من مكانها
let last = -1;

function Finder({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate(), all = useStudents();
  const [q, setQ] = useState(""), [at, setAt] = useState(0), box = useRef<HTMLInputElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  const hits = q.trim() ? (all || []).filter((s) => match(s, q)).slice(0, 7) : [];
  const go = (id?: number) => { if (!id) return; onClose(); navigate(`/instructor/students/${id}`); };
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="بحث عن طالب" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="fixed inset-0 z-[90] bg-[#0A0812]/60 md:p-6 md:pt-[80px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowDown") { e.preventDefault(); setAt((x) => Math.min(hits.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setAt((x) => Math.max(0, x - 1)); } }}>
      <motion.div initial={{ y: -22 }} animate={{ y: 0 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }} className="is-pop mx-auto flex h-full max-w-[620px] flex-col p-3 md:h-auto md:rounded-[30px] md:p-4">
        <form onSubmit={(e) => { e.preventDefault(); go(hits[at]?.id); }} className="flex gap-2">
          <label className="is-soft flex h-14 min-w-0 flex-1 items-center gap-3 rounded-[18px] px-4"><PiMagnifyingGlassBold size={21} className="shrink-0" /><input ref={box} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="اسم الطالب أو رقمه" aria-label="اسم الطالب أو رقمه" className="h-full min-w-0 flex-1 bg-transparent text-[18px] font-bold outline-none" /></label>
          <button type="button" onClick={onClose} aria-label="اقفل" className="is-soft flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px]"><PiXBold size={19} /></button>
        </form>
        <div className="mt-2 min-h-0 overflow-y-auto">
          {hits.map((s, i) => <button key={s.id} type="button" onMouseMove={() => at !== i && setAt(i)} onClick={() => go(s.id)} className={`flex w-full items-center gap-3 rounded-[18px] p-3 text-right ${i === at ? "is-soft" : ""}`}><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#EACD2C] text-[18px] font-black text-[#17112B]">{s.full_name.trim()[0]}</span><span className="min-w-0 flex-1"><b className="block truncate text-[17px] font-black leading-[1.6]">{s.full_name}</b><span className="is-m block text-[14.5px] font-bold">{short(s.grade)}، {s.type === "center" ? "سنتر" : "أونلاين"}</span></span><bdi dir="ltr" className="is-m text-[15px] font-bold tabular-nums">{s.phone}</bdi></button>)}
          {q.trim() && all && !hits.length && <p className="py-10 text-center text-[17px] font-black">مفيش طالب بالاسم أو الرقم ده</p>}
          {q.trim() && !all && <p className="is-m py-10 text-center text-[16px] font-bold">بنجيب الطلاب</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function DashboardLayout({ children, type }: Props) {
  useApplyInstructorTheme(type !== "student");
  const { logout } = useApp(), { isDark, toggle } = useInstructorTheme(), waiting = useOpenQuestions();
  const navigate = useNavigate(), { pathname } = useLocation(), now = where(pathname), sec = SECTIONS[now.s];
  const [find, setFind] = useState(false), tabs = useRef<HTMLElement>(null), from = useRef(last);
  useLayoutEffect(() => { last = now.s; }, [now.s]);
  useLayoutEffect(() => { const el = tabs.current?.querySelector<HTMLElement>("[aria-current=page]"); if (el && tabs.current) tabs.current.scrollLeft = el.offsetLeft - tabs.current.clientWidth / 2 + el.offsetWidth / 2; }, [pathname]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "/" && !(e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable=true]")) { e.preventDefault(); setFind(true); } };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, []);
  const out = async () => { if (!window.confirm("تسجّل خروج من لوحة المدرس؟")) return; await logout(); navigate("/staff-login", { replace: true }); };
  const badge = (i: number) => (SECTIONS[i].t === "الطلاب" ? waiting : 0);
  const Dot = ({ n }: { n: number }) => (n > 0 ? <bdi className="absolute left-[14%] top-1 flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-[#E5484D] px-1 text-[12.5px] font-black tabular-nums text-white">{n > 99 ? "99+" : n}</bdi> : null);
  const cell = (i: number, id: string) => { const s = SECTIONS[i], on = i === now.s; return (
    <button key={s.t} type="button" onClick={() => navigate(s.pages[0].to)} aria-current={on ? "true" : undefined} className={`is-cell relative flex flex-col items-center justify-center gap-1 ${id === "r" ? "h-[82px] w-full" : "h-full flex-1"} ${on ? "text-[#17112B]" : "text-white"}`}>
      {on && <motion.i layoutId={`is-${id}`} aria-hidden className={`absolute block bg-[#EACD2C] ${id === "r" ? "inset-x-3 inset-y-1 rounded-[22px]" : "inset-x-1 inset-y-1.5 rounded-[20px]"}`} initial={from.current >= 0 && from.current !== i ? (id === "r" ? { y: (from.current - i) * 82 } : { x: (i - from.current) * 60 }) : false} animate={{ x: 0, y: 0 }} transition={spring} />}
      <s.I size={id === "r" ? 27 : 24} className="relative" /><span className={`relative font-extrabold leading-[1.4] ${id === "r" ? "text-[14.5px]" : "text-[12.5px]"}`}>{s.t}</span><Dot n={badge(i)} />
    </button>); };

  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="is theme-instructor flex h-[100dvh] overflow-hidden">
        <aside aria-label="أقسام اللوحة" className="is-rail hidden w-[104px] shrink-0 flex-col items-stretch text-white md:flex">
          <button type="button" onClick={() => navigate("/instructor")} aria-label="نظرة عامة" className="mx-auto my-4 flex h-[60px] w-[60px] items-center justify-center rounded-[20px] bg-[#FFFFFF]"><img src="/images/logo.png" alt="" className="h-[44px] w-[44px] object-contain" /></button>
          <nav className="no-scrollbar min-h-0 flex-1 overflow-y-auto">{SECTIONS.map((_, i) => cell(i, "r"))}</nav>
          <div className="flex flex-col items-center gap-1 py-4">
            <button type="button" onClick={() => window.open("/", "_blank")} aria-label="افتح الموقع" title="افتح الموقع" className="is-rb"><PiArrowSquareOutBold size={23} /></button>
            <button type="button" onClick={out} aria-label="تسجيل الخروج" title="تسجيل الخروج" className="is-rb"><PiSignOutBold size={23} /></button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="is-top flex shrink-0 items-center gap-2 px-3 py-2.5 max-md:flex-wrap md:h-[84px] md:gap-3 md:px-7 xl:px-9">
            <nav ref={tabs} aria-label={`صفحات ${sec.t}`} className="no-scrollbar relative flex min-w-0 gap-1 overflow-x-auto max-md:order-2 max-md:w-full md:flex-1">
              {sec.pages.map((p, j) => { const on = j === now.p && now.n >= 0; return <button key={p.to} type="button" onClick={() => navigate(p.to)} aria-current={on ? "page" : undefined} className={`is-tab relative h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[16px] font-extrabold md:h-12 md:px-5 md:text-[17px] ${on ? "is-tab--on" : ""}`}>{p.t}{p.to.endsWith("/questions") && waiting > 0 && <bdi className="mr-2 rounded-full bg-[#E5484D] px-2 text-[13px] font-black tabular-nums text-white">{waiting}</bdi>}</button>; })}
            </nav>
            <button type="button" onClick={() => setFind(true)} className="is-soft flex h-11 items-center gap-2.5 rounded-full px-4 text-[15.5px] font-bold max-md:flex-1 md:h-12 lg:w-[230px]"><PiMagnifyingGlassBold size={19} /><span className="md:max-lg:hidden">دوّر على طالب</span></button>
            <button type="button" onClick={toggle} aria-label={isDark ? "الوضع الفاتح" : "الوضع الداكن"} title={isDark ? "الوضع الفاتح" : "الوضع الداكن"} className="is-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full md:h-12 md:w-12">{isDark ? <PiSunFill size={21} /> : <PiMoonFill size={21} />}</button>
            <button type="button" onClick={out} aria-label="تسجيل الخروج" className="is-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full md:hidden"><PiSignOutBold size={20} /></button>
          </header>
          <main className="is-main min-w-0 flex-1 overflow-y-auto px-3 pb-[112px] pt-2 md:px-7 md:pb-10 xl:px-9"><div className="mx-auto w-full max-w-[1500px]">{children}</div></main>
        </div>
        <nav aria-label="أقسام اللوحة" className="is-dock fixed inset-x-2.5 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 flex h-[72px] rounded-[26px] px-1 text-white md:hidden">{SECTIONS.map((_, i) => cell(i, "d"))}</nav>
        <AnimatePresence>{find && <Finder onClose={() => setFind(false)} />}</AnimatePresence>
        <InsStyle />
      </div>
    </MotionConfig>
  );
}
