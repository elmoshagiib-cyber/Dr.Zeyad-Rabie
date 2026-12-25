/** «الملفات» للطالب: فولدرات المستر، وجوه كل فولدر الكتب والمذكرات اللي فيه */
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowLeftBold, PiArrowRightBold, PiLockSimpleFill } from "react-icons/pi";
import StudentLayout from "@/features/student/layout/StudentLayout";
import { useApp } from "@/context/AppContext";
import { kashida } from "@/components/ui/KTitle";
import { readCache, useCached } from "@/lib/cached";
import { activeCourseIds } from "@/lib/studentWork";
import { Folder, FolderStyle } from "./Folder";
import { DocLine, DocStyle } from "./DocLine";
import { count, isNew, loadBoxes, type Box } from "./store";

export default function FilesPage() {
  const { user } = useApp(), navigate = useNavigate(), [q, setQ] = useSearchParams(), sid = user?.studentId;
  // لو حصل خطأ بنسيب آخر نسخة، ولو مفيش نسخة بنقول إن مفيش ملفات
  const boxes = useCached<Box[]>(sid ? `files:${sid}` : null, () => loadBoxes().catch(() => readCache<Box[]>(`files:${sid}`) ?? []));
  const subs = useCached<boolean>(sid ? `is-sub:${sid}` : null, async () => (await activeCourseIds(sid!)).length > 0);
  const box = boxes?.find((b) => b.id === q.get("folder")), shut = (b: Box) => b.only_subs && subs === false;
  const grade = user?.grade ? `/grade/${encodeURIComponent(user.grade)}` : "/";
  const all = (boxes || []).filter((b) => !shut(b)).flatMap((b) => b.files.map((d) => ({ d, b }))).sort((x, y) => +new Date(y.d.created_at) - +new Date(x.d.created_at)).slice(0, 5);
  const few = (boxes?.length || 0) < 3;

  return (
    <StudentLayout title={box ? undefined : "الملفات"}>
      <div className="dk-in fl">
        {!boxes ? <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-8">{[0, 1].map((i) => <i key={i} className="fl-box block aspect-[320/262] animate-pulse rounded-[30px]" />)}</div>
          : box ? (
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:pt-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-10">
              <div className="flex items-center gap-4 lg:block">
                <button type="button" onClick={() => setQ({})} className="fl-soft flex h-[50px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-5 text-[17px] font-black lg:mb-7"><PiArrowRightBold size={19} /> كل الملفات</button>
                <motion.div key={box.id} initial={{ y: 26 }} animate={{ y: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }} className="max-lg:mr-auto max-lg:w-[150px]"><Folder name="" tone={box.color} files={box.files.length} open /></motion.div>
              </div>
              <section className="min-w-0">
                <h1 className="fl-h text-[clamp(29px,3.300vw,46px)] font-black leading-[1.5]">{box.name}</h1><p className="fl-m mb-4 text-[17px] font-bold leading-[1.7] md:text-[18.500px]">{count(box.files.length)}</p>
                {shut(box) && <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[30px] bg-[#EACD2C] p-5 text-[#17112B] md:px-7"><PiLockSimpleFill size={36} className="shrink-0" /><p className="min-w-[180px] flex-1 text-[19px] font-black leading-[1.6]">الفولدر ده للمشتركين<span className="block text-[16.500px] font-bold">اشترك في أي كورس وهيفتح معاك</span></p><button type="button" onClick={() => navigate(grade)} className="flex h-[54px] cursor-pointer items-center gap-2.5 rounded-full bg-[#17112B] px-7 text-[18px] font-black text-white">شوف الكورسات <PiArrowLeftBold size={17} /></button></div>}
                {box.files.length ? <ul className="fl-box rounded-[32px] px-4 py-1.5 md:px-6">{box.files.map((d) => <DocLine key={d.id} d={d} lock={shut(box)} onLock={() => toast("اشترك في كورس الأول وهيفتح معاك")} />)}</ul>
                  : <p className="fl-box rounded-[32px] px-6 py-14 text-center text-[19px] font-black leading-[1.8]">الفولدر لسه فاضي<span className="fl-m block text-[16.500px] font-bold">أول ما المستر يرفع حاجة هتلاقيها هنا</span></p>}
              </section>
            </div>
          ) : !boxes.length ? (
            <div className="fl-box flex flex-col items-center rounded-[40px] px-6 pb-12 pt-9 text-center"><span className="block w-[230px] max-w-[70vw]"><Folder name="" tone="purple" files={3} open /></span><p className="mt-6 text-[22px] font-black leading-[1.7]">لسه مفيش ملفات</p><p className="fl-m text-[17px] font-bold leading-[1.75]">الكتب والمذكرات اللي المستر يرفعها هتلاقيها هنا</p></div>
          ) : (
            <div className={few ? "grid grid-cols-[minmax(0,1fr)] items-start gap-9 lg:grid-cols-[minmax(0,1.250fr)_minmax(0,1fr)] lg:gap-10" : "grid grid-cols-[minmax(0,1fr)] gap-11"}>
              <ul className={`grid grid-cols-2 gap-x-3.5 gap-y-7 md:gap-x-7 md:gap-y-9 ${few ? "" : "md:grid-cols-3 xl:grid-cols-4"}`}>{boxes.map((b, i) => (
                <motion.li key={b.id} initial={{ y: 24 }} animate={{ y: 0 }} transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.05, ease: [0.22, 0.8, 0.24, 1] }}><button type="button" onClick={() => setQ({ folder: b.id })} aria-label={`${b.name}، ${count(b.files.length)}`} className="block w-full cursor-pointer rounded-[28px]"><Folder name={b.name} tone={b.color} files={b.files.length} fresh={b.files.some((d) => isNew(d.created_at))} lock={shut(b)} /></button></motion.li>))}</ul>
              {all.length > 0 && <section className="min-w-0"><h2 className="fl-h mb-3 text-[clamp(25px,2.500vw,32px)] font-black leading-[1.5]">آخر اللي {kashida("نزل", 1)}</h2><ul className="fl-box rounded-[32px] px-4 py-1.5 md:px-6">{all.map(({ d, b }) => <DocLine key={d.id} d={d} from={b.name} />)}</ul></section>}
            </div>)}
      </div>
      <FolderStyle /><DocStyle />
      <style>{`.fl { color: #14101F; } html.dark .fl { color: #F5F5F7; } .fl-box, .fl-soft { background: #F4F4F5; } html.dark :is(.fl-box, .fl-soft) { background: #17171B; } .fl-m { color: #5F5F67; } html.dark .fl-m { color: #A0A0AA; } .fl-h { color: #6323E6; } html.dark .fl-h { color: #FFFFFF; } .fl button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 4px; }`}</style>
    </StudentLayout>
  );
}
