/** فاتورة قديمة من حساب الطالب: نفس الورقة اللي اتطبعت وقت الدفع، وبتتحفظ صورة */
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { PiCheckBold, PiDownloadSimpleBold, PiXBold } from "react-icons/pi";
import type { Receipt } from "./draw";
import { readOut, useReceipt } from "./useReceipt";

export function ReceiptSheet({ r, onClose }: { r: Receipt; onClose: () => void }) {
  const { d, bad, saved, save } = useReceipt(r);
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);
  return createPortal(
    <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label={`فاتورة ${r.no}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} onClick={onClose} className="fixed inset-0 z-[130] flex flex-col bg-[#0E0A1C]/85 px-4">
      <div className="min-h-0 flex-1 overflow-y-auto py-6">
        {bad ? <p className="pt-24 text-center text-[19px] font-black text-white">الفاتورة ماحمّلتش، جرّب تاني</p> : d && <motion.img initial={{ y: -50, rotate: 1.5 }} animate={{ y: 0, rotate: -1 }} transition={{ type: "spring", stiffness: 200, damping: 18 }} src={d.url} alt={readOut(r)} width={d.w} height={d.h} draggable={false} onClick={(e) => e.stopPropagation()} className="mx-auto block h-auto w-full max-w-[370px]" />}
      </div>
      <div onClick={(e) => e.stopPropagation()} className="mx-auto flex w-full max-w-[370px] shrink-0 gap-2.5 pb-[max(18px,env(safe-area-inset-bottom))] pt-1">
        <button type="button" disabled={!d} onClick={save} className="flex h-[58px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#EACD2C] text-[18px] font-black text-[#17112B] transition-transform active:scale-[.97]">{saved ? <><PiCheckBold size={20} /> تمام</> : <><PiDownloadSimpleBold size={22} /> احفظها صورة</>}</button>
        <button type="button" autoFocus onClick={onClose} aria-label="اقفل" className="flex h-[58px] w-[58px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#34303F] text-white"><PiXBold size={20} /></button>
      </div>
    </motion.div>, document.body);
}
