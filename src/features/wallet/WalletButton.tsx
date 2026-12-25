/** المحفظة في النافبار: أيقونة بس، والرصيد والرقم بيبانوا في بطاقة لما الطالب يدوس عليها */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { PiCheckBold, PiCopyBold, PiPlusBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { WalletCard } from "./WalletCard";
import { WalletIcon } from "./WalletIcon";
import { refreshWallet, useWallet } from "./store";

export function WalletButton() {
  const w = useWallet(), { user } = useApp(), navigate = useNavigate(), { pathname } = useLocation();
  const [open, setOpen] = useState(false), [ok, setOk] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    refreshWallet();
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false), esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!w) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(w.number); setOk(true); setTimeout(() => setOk(false), 1800); } catch { window.prompt("انسخ رقم المحفظة", w.number); } };
  return (
    <div ref={box} className="flex md:relative">
      <button type="button" onClick={() => setOpen(!open)} aria-label="محفظتك" aria-expanded={open} title="محفظتك" className={`wn-r flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-300 hover:scale-[1.06] active:scale-95 ${open ? "wb-on" : "wn-b"}`}><WalletIcon open={open} size={25} /></button>
      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-label="بطاقة المحفظة" initial={{ opacity: 0, y: -18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.98 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }}
            className="w-pop absolute inset-x-2.5 top-[calc(100%+8px)] origin-top overflow-hidden rounded-[34px] p-2.5 md:inset-x-auto md:right-0 md:top-[calc(100%+16px)] md:w-[380px] md:origin-top-right">
            <motion.div initial={{ y: 46, rotate: 2.5 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 20, delay: 0.04 }}><WalletCard w={w} name={user?.name || ""} /></motion.div>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => navigate("/dashboard/wallet")} className="wb-1 flex h-[54px] cursor-pointer items-center justify-center gap-2 rounded-full text-[17px] font-black transition-transform active:scale-[.97]"><PiPlusBold size={18} /> اشحن</button>
              <button type="button" onClick={copy} className="wb-2 flex h-[54px] cursor-pointer items-center justify-center gap-2 rounded-full text-[17px] font-black transition-transform active:scale-[.97]">{ok ? <><PiCheckBold size={18} /> اتنسخ</> : <><PiCopyBold size={18} /> انسخ الرقم</>}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <style>{`.w-pop { background: #FFFFFF; box-shadow: 0 0 0 1px #E6E6E9, 0 26px 60px -22px rgba(20,16,31,.5); } html.dark .w-pop { background: #17171B; box-shadow: inset 0 0 0 1.5px #2B2B31, 0 26px 60px -20px #000; } .wb-on { background: #6323E6; color: #FFFFFF; --wi: #6323E6; } html.dark .wb-on { background: #EACD2C; color: #17112B; --wi: #EACD2C; } .wb-1 { background: #6323E6; color: #FFFFFF; } html.dark .wb-1 { background: #EACD2C; color: #17112B; } .wb-2 { background: #F2F2F3; color: #14101F; } html.dark .wb-2 { background: #26262B; color: #F5F5F7; }`}</style>
    </div>
  );
}
