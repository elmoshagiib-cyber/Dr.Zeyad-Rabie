/** الفاتورة قبل الدفع: ورقة فيها الكورس وبيانات الطالب، وجنبها لوحة الإجمالي وزرار الدفع */
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { PiArrowLeftBold } from "react-icons/pi";
import { kashida } from "@/components/ui/KTitle";
import { Chem } from "@/components/ui/Chem";
import { Flask } from "@/components/ui/ChemDoodles";
import { img } from "@/features/home/components/HomeFeed";
import { money } from "@/features/wallet/store";
import { EASE } from "./kit";
import type { Order } from "./parts";

const Pic = ({ o, className }: { o: Order; className: string }) => { const src = img(o.course.thumbnail) || img(o.course.cover_image); return <span className={`ck-img relative block aspect-[16/10] shrink-0 overflow-hidden ${className}`}><span aria-hidden className="absolute inset-0 m-auto h-10 w-10"><Flask /></span>{src && <img src={src} alt="" className="relative h-full w-full object-cover" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />}</span>; };

/** النسخة الصغيرة جنب طرق الدفع على الكمبيوتر */
export const InvoiceSide = ({ o }: { o: Order }) => (
  <motion.aside initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, delay: 0.08, ease: EASE }} className="ck-paper rounded-[40px] p-4">
    <Pic o={o} className="w-full rounded-[26px]" />
    <div className="px-2.5 pb-3 pt-5"><b className="ck-t block text-[23px] font-black leading-[1.5]">{o.course.title}</b><p className="ck-m text-[16.500px] font-bold leading-[1.7]">كل الدروس والامتحانات والواجبات، لمدة 30 يوم</p>
      <dl className="ck-hr mt-4 pt-1 text-[16px]">{([["الاسم", o.student.name], ["رقم الطلب", <bdi key="n" dir="ltr">{o.no}</bdi>]] as [string, ReactNode][]).map(([k, v]) => <div key={k} className="flex items-baseline justify-between gap-5 pt-3"><dt className="ck-m shrink-0 font-bold">{k}</dt><dd className="ck-t text-left font-black leading-[1.55]">{v}</dd></div>)}</dl></div>
  </motion.aside>
);

export function InvoiceCard({ o, wallet, onPay }: { o: Order; wallet: boolean; onPay: () => void }) {
  const { course, student, due } = o;
  const rows: [string, ReactNode][] = [["الاسم", student.name], ["الصف", student.grade.replace("الصف ", "")], ["الطالب", student.center ? "سنتر" : "أونلاين"], ["الموبايل", student.phone && <bdi dir="ltr" className="tabular-nums">{student.phone}</bdi>], ["التاريخ", new Date().toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" })], ["رقم الطلب", <bdi key="n" dir="ltr" className="tabular-nums">{o.no}</bdi>]];
  return (
    <div className="mt-5 grid gap-3 md:mt-7 md:gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <motion.article initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} className="ck-paper rounded-[34px] p-5 md:rounded-[44px] md:p-9">
        <header className="flex items-center justify-between gap-4"><h1 className="ck-h text-[clamp(32px,4.600vw,54px)] font-black leading-[1.45]">{kashida("فاتورتك", 1)}</h1><span className="shrink-0 rounded-full bg-[#EACD2C] px-4 text-[15px] font-black leading-[2.300] text-[#17112B] md:px-5 md:text-[17px]">لسه متدفعتش</span></header>
        <div className="mt-4 flex items-center gap-4 md:mt-6 md:gap-7"><Pic o={o} className="w-[37%] max-w-[250px] rounded-[18px] md:rounded-[28px]" /><div className="min-w-0"><b className="ck-t block text-[clamp(20px,2.700vw,31px)] font-black leading-[1.5]">{course.title}</b><p className="ck-m text-[15.500px] font-bold leading-[1.7] md:text-[18px]">كل الدروس والامتحانات والواجبات<span className="block">لمدة 30 يوم</span></p></div></div>
        <dl className="ck-hr mt-6 grid gap-x-12 pt-2 md:mt-8 md:grid-cols-2 md:pt-3">{rows.filter((r) => r[1]).map(([k, v]) => <div key={k} className="ck-li flex items-baseline justify-between gap-5 py-3 md:py-3.5"><dt className="ck-m shrink-0 text-[16px] font-bold">{k}</dt><dd className="ck-t text-left text-[17px] font-black leading-[1.55] md:text-[18px]">{v}</dd></div>)}</dl>
      </motion.article>
      <motion.aside initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.08, ease: EASE }} className="pd relative flex flex-col justify-between overflow-hidden rounded-[34px] p-5 text-white md:rounded-[44px] md:p-8">
        <Chem o={0.13} k={1.35} />
        <div className="relative max-lg:flex max-lg:items-end max-lg:justify-between"><span className="block text-[19px] font-extrabold leading-[1.7] md:text-[22px]">الإجمالي</span>
          {due === null ? <b className="block text-[clamp(40px,5vw,58px)] font-black leading-[1.4]">سعر {kashida("رمزي", 1)}</b> : <b className="block whitespace-nowrap text-[clamp(62px,7.800vw,104px)] font-black leading-[1.05] tabular-nums">{money(due)}<small className="mr-2.5 text-[22px] font-black">جنيه</small></b>}
        </div>
        {due === null && <p className="relative mt-2 text-[16.500px] font-bold leading-[1.75]">عشان انت طالب سنتر. التيم هيقولك المبلغ بعد ما يشوف وصل السنتر.</p>}
        <div className="relative mt-6 lg:mt-14">
          <div className="mb-4 flex items-center gap-3.5"><span aria-hidden className="relative block h-[42px] w-[66px] shrink-0">{wallet && <i className="absolute right-0 top-0 block h-[30px] w-[48px] rounded-[8px] bg-[#6323E6] shadow-[0_0_0_2.500px_#17112B]" />}<i className={`absolute block h-[30px] w-[48px] rounded-[8px] bg-[#EACD2C] shadow-[0_0_0_2.500px_#17112B] ${wallet ? "bottom-0 left-0" : "inset-0 m-auto"}`} /></span><span className="text-[16.500px] font-extrabold leading-[1.6]">{wallet ? "من محفظتك أو بكود" : "بكود الاشتراك"}</span></div>
          <button type="button" onClick={onPay} className="ck-btn flex h-[68px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#EACD2C] text-[21px] font-black text-[#17112B]">{due === null ? "كمّل الاشتراك" : `ادفع ${money(due)} جنيه`} <PiArrowLeftBold size={21} /></button>
        </div>
      </motion.aside>
    </div>
  );
}
