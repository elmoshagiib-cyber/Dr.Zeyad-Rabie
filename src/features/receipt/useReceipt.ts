import { useEffect, useState } from "react";
import { drawReceipt, saveReceipt, type Drawn, type Receipt } from "./draw";

export function useReceipt(r: Receipt | null) {
  const [d, setD] = useState<Drawn | null>(null), [bad, setBad] = useState(false), [saved, setSaved] = useState(false);
  const key = r ? JSON.stringify(r) : "";
  useEffect(() => {
    if (!r) return;
    let on = true, url = "";
    setBad(false);
    drawReceipt(r).then((x) => { url = x.url; if (on) setD(x); else URL.revokeObjectURL(url); }, () => on && setBad(true));
    return () => { on = false; setD(null); if (url) URL.revokeObjectURL(url); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => { if (!d || !r) return; if ((await saveReceipt(d, r.no)) !== "closed") { setSaved(true); setTimeout(() => setSaved(false), 2400); } };
  return { d, bad, saved, save };
}
/** للي بيستخدم قارئ شاشة، عشان الفاتورة صورة */
export const readOut = (r: Receipt) => `فاتورة رقم ${r.no}، باسم ${r.name}، ${r.course}، ${r.amount} جنيه، الدفع ${r.method}`;
