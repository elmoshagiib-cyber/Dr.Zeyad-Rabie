/** معاينة: الحصة عند الطالب قبلها ووقتها وبعدها. نفس مكونات الطالب، والكلام اللي جواها مثال */
import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { PiXBold } from "react-icons/pi";
import { useApp } from "@/context/AppContext";
import { Chips } from "@/features/instructor/ui/kit";
import { LiveStyle } from "@/features/live/bits";
import { LiveCard } from "@/features/live/LiveCard";
import { After } from "@/features/live/RoomPage";
import { RoomView } from "@/features/live/RoomView";
import type { Room } from "@/features/live/store";
import { asCard } from "./LiveForm";
import type { Row } from "./data";

const at = new Date().toISOString();
const ROOM: Room = { over: false, lost: false, nums: { on: 128, reacts: {} }, state: { status: "live", comments_on: true, slow: 3, video: null, title: "", poll: { id: "x", q: "مثال: أعلى حالة تأكسد للمنجنيز؟", choices: ["+4", "+7", "+2"], open: true, shown: false }, pin: null, files: [{ id: "f", name: "مثال: مذكرة الحصة", size: 1800000, mime: "application/pdf", created_at: at }] }, notes: [{ id: 1, s: 1, n: "طالب", b: "السلام عليكم يا مستر", at }, { id: 2, s: 2, n: "طالبة", b: "الصوت واضح", at }, { id: 3, n: "المستر", b: "وعليكم السلام، هنبدأ حالًا", at }] };
export function Preview({ r, course, onClose }: { r: Partial<Row>; course: string | null; onClose: () => void }) {
  const { user } = useApp(), [t, setT] = useState<"a" | "b" | "c">("a"), [w, setW] = useState<"pc" | "ph">(window.innerWidth < 900 ? "ph" : "pc"), c = { ...asCard({ ...r, status: "scheduled" }, user?.name || "زياد ربيع", course) }, none = async () => null;
  return createPortal(
    <motion.div dir="rtl" role="dialog" aria-modal="true" aria-label="معاينة الحصة عند الطالب" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="is ip-dim-bg fixed inset-0 z-[110] flex flex-col p-0 md:p-6">
      <div className="ip-sheet mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 flex-col overflow-hidden md:rounded-[34px]">
        <div className="flex shrink-0 flex-wrap items-center gap-3 p-4 md:px-6"><Chips value={t} onChange={setT} items={[["a", "قبل الحصة"], ["b", "وقت الحصة"], ["c", "بعد الحصة"]]} /><span className="mr-auto flex items-center gap-2"><span className="max-md:hidden"><Chips value={w} onChange={setW} items={[["pc", "كمبيوتر"], ["ph", "موبايل"]]} /></span><button type="button" onClick={onClose} aria-label="اقفل" className="ip-x flex h-11 w-11 items-center justify-center rounded-full"><PiXBold size={18} /></button></span></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 md:px-6"><div className={`lv mx-auto ${w === "ph" ? "pv-ph max-w-[390px]" : ""} ${t === "b" ? "h-full min-h-[640px] overflow-hidden rounded-[30px]" : ""}`}>
          {t === "a" ? <LiveCard key={w} s={c} demo /> : t === "b" ? <RoomView demo s={c} room={{ ...ROOM, state: { ...ROOM.state!, title: c.title, comments_on: r.comments_on ?? true } }} me={{ id: 0, muted: false, hand: false }} votes={{}} act={{ back: onClose, comment: none, react: () => {}, hand: () => {}, vote: async () => {} }} />
            : <After demo d={{ title: c.title, minutes: c.minutes, started_at: null, ended_at: null, files: [], me: { id: 0, came: true, muted: false, hand: false, stars: null, watch: 4980 } }} onRate={async () => false} home={() => {}} />}
        </div></div>
      </div>
      <LiveStyle />
      <style>{`.pv-ph .lv-room { display: flex !important; padding: 0 !important; } .pv-ph .lv-chat { border-radius: 26px 26px 0 0 !important; margin: 10px 0 0 !important; } .pv-ph .lv-video { width: 100% !important; border-radius: 0 !important; } .pv-ph :is(.lv-info, .lv-det) { display: none !important; } .pv-ph .lv-top { padding: 8px 12px !important; }`}</style>
    </motion.div>, document.body);
}
