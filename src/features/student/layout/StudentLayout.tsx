import { ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { SideNav } from "@/features/student/layout/SideNav";
import { PhoneSide } from "@/features/student/layout/PhoneSide";
import { DeskHead, DeskStyle } from "@/features/student/desk/kit";

type Props = {
  children: ReactNode;
  /** على الموبايل: النافبار بلون المنصة ويتصل بهيدر الصفحة */
  brand?: boolean;
  /** عنوان الصفحة على التابلت والكمبيوتر */
  title?: string;
  /** جنب العنوان */
  side?: ReactNode;
  /** كروت هادية من غير حدود وخط أكبر على التابلت والكمبيوتر */
  soft?: boolean;
};

/** باقي صفحات اللوحة بتتحمّل في الخلفية، فالتنقل بينها يبقى فوري */
let warmed = false;
function warm() {
  if (warmed || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  warmed = true;
  [
    () => import("@/features/student/pages/TodayPage"), () => import("@/features/student/pages/DashboardHomePage"), () => import("@/features/student/pages/MyCourses"), () => import("@/features/student/pages/HomeworkPage"), () => import("@/features/student/pages/ExamsPage"),
    () => import("@/features/student/pages/MyMistakesPage"), () => import("@/features/student/pages/NotesPage"), () => import("@/features/student/pages/QuestionsPage"), () => import("@/features/student/pages/ChemistryLabPage"),
    () => import("@/features/student/pages/ForumPage"), () => import("@/features/student/pages/LeaderboardPage"), () => import("@/features/student/pages/AnnouncementsPage"), () => import("@/features/student/pages/ProfilePage"), () => import("@/features/attendance/MyAttendancePage"), () => import("@/features/files/FilesPage"), () => import("@/features/live/LivePage"), () => import("@/features/live/RoomPage"),
  ].reduce((p, l) => p.then(() => l().then(() => undefined, () => undefined)), Promise.resolve() as Promise<undefined | void>);
}

export default function StudentLayout({ children, brand = false, title, side, soft }: Props) {
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { if (window.innerWidth < 768) return; const t = setTimeout(warm, 700); return () => clearTimeout(t); }, []);

  // الموبايل: هيدر الصفحة (page-band) لازم يطلع لحد فوق خالص ورا النافبار.
  // بنحسب المسافة الحقيقية اللي فوقه (بتختلف من صفحة للتانية) ونحطها في --band-top
  useLayoutEffect(() => {
    const fit = () => {
      const main = mainRef.current;
      const el = main?.querySelector<HTMLElement>(".page-band");
      if (!main || !el || window.innerWidth >= 768) return;
      const shift = -parseFloat(getComputedStyle(el).marginTop || "0") || 0;
      const natural = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop + (shift > 0 ? shift : 0);
      el.style.setProperty("--band-top", `${Math.round(natural)}px`);
    };
    fit();
    const t1 = setTimeout(fit, 120);
    const t2 = setTimeout(fit, 600);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", fit);
    };
  });

  return (
    <div dir="rtl" className="st-root flex h-screen overflow-hidden bg-white dark:bg-black">
      <Navbar brand={brand} />
      <SideNav />
      <PhoneSide />
      <main ref={mainRef} className="page-doodles min-w-0 flex-1 overflow-y-auto pt-[70px] web:pt-[calc(82px+var(--nb-banner,0px))] web:pb-[calc(112px+env(safe-area-inset-bottom))] web:md:pb-10 app:pb-[120px] web:md:pt-[calc(112px+var(--nb-banner,0px))] app:md:pt-[calc(100px+var(--nb-banner,0px))]">
        <div className={`dk-page ${soft ? "dk-soft" : ""} p-4 md:mx-auto md:max-w-[1240px] md:px-7 md:py-0 lg:px-10`}>
          {title && <DeskHead title={title}>{side}</DeskHead>}
          {children}
        </div>
      </main>
      <DeskStyle />
      <style>{`
        /* النافبار في صفحات اللوحة زجاج زي السيدبار: المحتوى بيعدّي من وراه */
        html[data-ui="web"] .st-root .wn-w { background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(22px) saturate(1.5); backdrop-filter: blur(22px) saturate(1.5); } html.dark[data-ui="web"] .st-root .wn-w { background: rgba(11,11,13,.82); }
        /* الوضع الغامق (الموقع والتطبيق): كل البوكسات البنفسجي الكبيرة بنفس الدرجة الهادية، ومن غير رسومات */
        html.dark .st-root :is(.cb-p, .sq, .lv-panel, .ak-top, .np-w, .hb-1, .mk-hero, .pw-top) { background: #2E0F7A; } html.dark .st-root :is(.lv-cell, .sq-rate, .sq-time, .sq-o:not(.sq-me), .sq-why) { background: #15063D; }
        html .st-root :is(.cb-p, .lv-panel, .np-w) svg:has(> defs > pattern) { display: none; }
        @media (max-width: 767px) {
          html[data-ui="web"] .st-root > main.page-doodles { padding-top: calc(80px + var(--nb-banner, 0px)) !important; } html[data-ui="web"] .st-root .dk-page { padding-top: 0 !important; padding-inline: 16px !important; } html[data-ui="web"] .dk-page > main > div { padding-inline: 0 !important; }
        }
        @media (min-width: 768px) {
          .st-root .page-band { display: none !important; }
          .st-root .dk-page > :is(main, div):not(.nb-pg):not(.mk), .st-root .dk-page > main > div { padding: 0 !important; max-width: none !important; }
          .st-root .mk { max-width: none !important; padding-inline: 0 !important; }
          .dk-soft > main:first-child > div { max-width: 900px !important; margin-inline: auto; }
          .dk-soft :is(.bg-white[class*="rounded-2xl"], .pf-sec) { background: #F5F5F6; border: 0; border-radius: 32px; box-shadow: none; } html.dark .dk-soft :is(.bg-white[class*="rounded-2xl"], .pf-sec) { background: #151518; }
          .dk-soft :is(.bg-gray-50, [class*="bg-[#F3EEFF]"], [class*="bg-[#F6F6F7]"]) { background: #FFFFFF; border-color: transparent; } html.dark .dk-soft :is(.bg-gray-50, [class*="bg-[#F3EEFF]"], [class*="bg-[#F6F6F7]"]) { background: #232328; }
          .dk-soft :is(.pf-sec, .bg-white, main) :is(.text-xs, .text-sm, [class*="text-[10"], [class*="text-[11"], [class*="text-[12"]) { font-size: 16px; line-height: 1.75; } .dk-soft .text-gray-400 { color: #63636B; } html.dark .dk-soft .text-gray-400 { color: #A0A0AA; }
          .pf-sec h2 { font-size: 25px !important; color: #14101F !important; } html.dark .pf-sec h2 { color: #F5F5F7 !important; } html.dark .pf-sec svg { color: #EACD2C; }
          .pf-sec .max-md\\:hidden[style] { background: none !important; color: inherit !important; font-size: 18px; padding-bottom: 0; } .pf-sec .pf-tk-t, .pf-sec .pf-info-row p:last-child { font-size: 19px; } .pf-sec .sm\\:text-xl.text-lg:is(p) { font-size: 34px; }
          .st-root main.page-doodles > * { animation: none !important; }
        }
        @media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
          .route-enter :is(.dk-page > .dk-head, .dk-in > *, .nb-pg > *, .mk > *) { animation: dk-in .44s cubic-bezier(.22,.8,.24,1) backwards; }
          .route-enter :is(.dk-in, .nb-pg, .mk) > :nth-child(2) { animation-delay: .05s; } .route-enter .dk-in > :nth-child(3) { animation-delay: .1s; } .route-enter .dk-in > :nth-child(n+4) { animation-delay: .15s; }
        }
        @keyframes dk-in { from { opacity: 0; transform: translate3d(0, 22px, 0); } }
      `}</style>
    </div>
  );
}
