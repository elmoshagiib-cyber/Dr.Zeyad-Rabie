/** سطر ملف: دوسة بتفتحه، والزرار اللي جنبه بينزّله */
import { useState } from "react";
import toast from "react-hot-toast";
import { PiCircleNotchBold, PiDownloadSimpleBold } from "react-icons/pi";
import { ago, isNew, kind, openDoc, saveDoc, size, type Doc } from "./store";

export const Sheet = ({ mime }: { mime: string }) => <svg aria-hidden viewBox="0 0 46 56" className="h-[56px] w-[46px] shrink-0"><path d="M8 1H30L45 16V48A7 7 0 0 1 38 55H8A7 7 0 0 1 1 48V8A7 7 0 0 1 8 1Z" className="dl-pg" /><path d="M30 1V10A6 6 0 0 0 36 16H45Z" className="dl-ear" /><rect x="1" y="29" width="33" height="17" rx="5" fill={mime === "application/pdf" ? "#6323E6" : "#EACD2C"} /><text x="17.500" y="41.800" textAnchor="middle" fontSize="11.500" fontWeight="900" fill={mime === "application/pdf" ? "#FFFFFF" : "#17112B"} fontFamily="Geist Variable, Arial" style={{ direction: "ltr" }}>{mime === "application/pdf" ? "PDF" : "IMG"}</text></svg>;

export function DocLine({ d, from, lock, onLock }: { d: Doc; from?: string; lock?: boolean; onLock?: () => void }) {
  const [busy, setBusy] = useState<"" | "open" | "save">("");
  const run = async (k: "open" | "save") => { if (lock) return onLock?.(); if (busy) return; setBusy(k); try { await (k === "open" ? openDoc(d.id) : saveDoc(d.id)); } catch (e) { toast.error((e as Error).message); } finally { setBusy(""); } };
  return (
    <li className="dl flex items-center gap-1 md:gap-2">
      <button type="button" onClick={() => run("open")} className="dl-m flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-[22px] py-3.5 text-right">
        {busy === "open" ? <span className="flex h-[56px] w-[46px] shrink-0 items-center justify-center"><PiCircleNotchBold size={26} className="animate-spin" /></span> : <Sheet mime={d.mime} />}
        <span className="min-w-0"><b className="line-clamp-2 text-[17.500px] font-black leading-[1.55] md:text-[19px]">{d.name}</b><span className="dl-s block text-[15.500px] font-bold leading-[1.65]">{isNew(d.created_at) && <span className="dl-n font-black">جديد، </span>}{from ? `${from}، ` : ""}{kind(d.mime)} {size(d.size)}، {ago(d.created_at)}</span></span>
      </button>
      <button type="button" onClick={() => run("save")} aria-label={`نزّل ${d.name}`} title="نزّله" className="dl-b flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full">{busy === "save" ? <PiCircleNotchBold size={21} className="animate-spin" /> : <PiDownloadSimpleBold size={22} />}</button>
    </li>
  );
}
export const DocStyle = () => <style>{`
  .dl + .dl { border-top: 1.5px solid #E2E2E6; } html.dark .dl + .dl { border-color: #2B2B31; } .dl-s { color: #5F5F67; } html.dark .dl-s { color: #A0A0AA; } .dl-n { color: #6323E6; } html.dark .dl-n { color: #EACD2C; }
  .dl-pg { fill: #FFFFFF; stroke: #D3D3DA; stroke-width: 1.500; } .dl-ear { fill: #E4E4E9; } .dl-b { background: #FFFFFF; color: #17112B; transition: background-color .2s, color .2s; } html.dark .dl-b { background: #26262B; color: #F5F5F7; } @media (hover: hover) { .dl-b:hover { background: #EACD2C; color: #17112B; } .dl-m b { transition: color .2s; } .dl-m:hover b { color: #6323E6; } html.dark .dl-m:hover b { color: #EACD2C; } } .dl button:focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }
`}</style>;
