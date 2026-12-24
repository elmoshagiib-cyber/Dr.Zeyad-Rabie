/** صفحة الصفوف على الموبايل: تبديل بين ثانوي وإعدادي من فوق، وتحتها كارت لكل صف */
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { PiCaretLeftBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";

export type Grade = { id: string; title: string; image: string };
const EASE = [0.22, 0.8, 0.24, 1] as const;
const NAMES = ["الأول", "الثاني", "الثالث"];
/** نفس الصورة بنسخة خفيفة، ولو مش موجودة بترجع للأصلية */
const light = (src: string) => src.replace("/images/", "/images/m/").replace(/\.jpg$/, ".webp");

export default function PhoneGrades({ stage, grades }: { stage: "secondary" | "prep"; grades: Grade[] }) {
  const navigate = useNavigate();
  const mark = stage === "secondary" ? "ث" : "ع";
  return (
    <MotionConfig reducedMotion="user">
      <main dir="rtl" className="pg page-doodles min-h-[100dvh] px-4 pb-10 pt-[calc(88px+var(--nb-banner,0px))]">
        <h1 className="pg-h text-[27px] font-black leading-[1.5]">{kashida("انت في سنة كام؟", 2)}</h1>
        <p className="pg-m text-[14.5px] font-bold leading-6">اختار صفّك وادخل على كورساته</p>

        <nav aria-label="المرحلة" className="pg-seg mt-5 flex rounded-[18px] p-1">
          {([["secondary", "ثانوي"], ["prep", "إعدادي"]] as const).map(([k, t]) => (
            <button key={k} type="button" aria-current={stage === k ? "page" : undefined} onClick={() => stage !== k && navigate(`/stage/${k}`, { replace: true })} className={`relative h-[46px] flex-1 text-[16px] font-black ${stage === k ? "pg-on" : "pg-m"}`}>
              {stage === k && <motion.span layoutId="pg-pill" className="pg-pill absolute inset-0 rounded-[14px]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className="relative">{kashida(t, 2)}</span>
            </button>
          ))}
        </nav>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={stage} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.24, ease: EASE }} className="mt-4 space-y-3.5">
            {grades.map((g, i) => (
              <button key={g.id} type="button" onClick={() => navigate(`/grade/${encodeURIComponent(g.title)}`)} className="pg-card block w-full overflow-hidden rounded-[26px] text-right active:scale-[.985]">
                <span className="pg-img block aspect-[16/8.4] overflow-hidden">
                  <img src={light(g.image)} alt="" loading={i ? "lazy" : "eager"} className="h-full w-full object-cover" onError={(e) => { const t = e.currentTarget; if (!t.dataset.full) { t.dataset.full = "1"; t.src = g.image; } }} />
                </span>
                <span className="flex items-center gap-3.5 px-3.5 py-3">
                  <span aria-hidden className="pg-no flex h-[50px] w-[54px] shrink-0 items-baseline justify-center gap-[2px] rounded-[16px] pt-[9px] leading-none"><b className="text-[27px] font-black tabular-nums">{i + 1}</b><b className="text-[14px] font-black">{mark}</b></span>
                  <span className="flex-1">
                    <span className="pg-t block text-[17px] font-black leading-7">الصف {NAMES[i]}</span>
                    <span className="pg-m block text-[13px] font-bold leading-5">{stage === "secondary" ? "الثانوي" : "الإعدادي"}</span>
                  </span>
                  <span className="pg-go flex h-10 w-10 items-center justify-center rounded-full"><PiCaretLeftBold size={17} /></span>
                </span>
              </button>
            ))}
          </motion.section>
        </AnimatePresence>
        <style>{`
          .pg { background-color: #FFFFFF; } html.dark .pg { background-color: #000000; }
          .pg button { -webkit-tap-highlight-color: transparent; transition: transform .15s; } .pg button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; }
          .pg-h { color: #6323e6; } html.dark .pg-h { color: #FFFFFF; }
          .pg-t { color: #14101F; } html.dark .pg-t { color: #F5F5F7; } .pg-m { color: #6B6B73; } html.dark .pg-m { color: #9A9AA4; }
          .pg-seg { background: #F2F2F3; } html.dark .pg-seg { background: #17171B; }
          .pg-pill { background: #6323e6; } html.dark .pg-pill { background: #EACD2C; } .pg-on { color: #FFFFFF; } html.dark .pg-on { color: #1F1A05; }
          .pg-card { background: #FFFFFF; box-shadow: inset 0 0 0 1px #EAEAEC; } html.dark .pg-card { background: #141417; box-shadow: inset 0 0 0 1px #26262B; }
          .pg-img { background: #F2F2F3; } html.dark .pg-img { background: #1D1D21; }
          .pg-no { background: #EACD2C; color: #1F1A05; }
          .pg-go { background: #F2F2F3; color: #6323e6; } html.dark .pg-go { background: #1F1F24; color: #EACD2C; }
        `}</style>
      </main>
    </MotionConfig>
  );
}
