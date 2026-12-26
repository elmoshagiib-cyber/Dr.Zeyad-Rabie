/** قطع مشتركة: التذكرة، وصور اللي لسه بيتبعت، ومواعيد الأسئلة */
import { useEffect, useState } from "react";
import { PiPencilSimpleFill, PiXBold } from "react-icons/pi";

export const hour = (d: number) => new Date(d).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });
export const when = (s: string) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(s).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? `النهارده ${hour(+new Date(s))}` : d === 1 ? "امبارح" : new Date(s).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }); };
export const backAt = (first: number) => `${new Date(first + 864e5).getDate() === new Date().getDate() ? "النهارده" : "بكرة"} ${hour(first + 864e5)}`;

/** تذكرة سؤال: صفرا لو لسه، وفاضية لو اتصرفت */
export const Ticket = ({ on, n }: { on: boolean; n: number }) => (
  <svg aria-hidden viewBox="0 0 64 44" className="h-auto w-full"><path d="M10 2H54A8 8 0 0 1 62 10V15A7 7 0 0 0 62 29V34A8 8 0 0 1 54 42H10A8 8 0 0 1 2 34V29A7 7 0 0 0 2 15V10A8 8 0 0 1 10 2Z" fill={on ? "#EACD2C" : "none"} stroke={on ? "#EACD2C" : "#9B78F2"} strokeWidth="2.5" strokeDasharray={on ? undefined : "5 4"} strokeLinejoin="round" />{on && <path d="M44 9V35" stroke="#17112B" strokeWidth="2.5" strokeDasharray="4 4.500" />}{on && <text x="25" y="30" textAnchor="middle" fontSize="21" fontWeight="900" fill="#17112B">{n}</text>}</svg>
);
export function useBlobUrl(b: Blob | null | undefined) { const [u, set] = useState(""); useEffect(() => { if (!b) return set(""); const x = URL.createObjectURL(b); set(x); return () => URL.revokeObjectURL(x); }, [b]); return u; }
/** صورة لسه ماتبعتتش: دوسة بتعلّم عليها، والعلامة بتشيلها */
export function Draft({ blob, onMark, onDrop }: { blob: Blob; onMark: () => void; onDrop: () => void }) {
  const u = useBlobUrl(blob);
  return <span className="relative block h-[104px] w-[104px] shrink-0 md:h-[124px] md:w-[124px]"><button type="button" onClick={onMark} aria-label="علّم على الصورة" className="block h-full w-full cursor-pointer overflow-hidden rounded-[20px] bg-[#17112B]">{u && <img src={u} alt="" className="h-full w-full object-cover" />}<span className="absolute inset-x-1.5 bottom-1.5 flex h-8 items-center justify-center gap-1.5 rounded-full bg-[#EACD2C] text-[13.5px] font-black text-[#17112B]"><PiPencilSimpleFill size={15} /> علّم عليها</span></button><button type="button" onClick={onDrop} aria-label="شيل الصورة" className="absolute -right-2 -top-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#17112B] text-white shadow-[0_0_0_3px_#FFFFFF] dark:bg-white dark:text-[#17112B] dark:shadow-[0_0_0_3px_#1C1C20]"><PiXBold size={15} /></button></span>;
}
