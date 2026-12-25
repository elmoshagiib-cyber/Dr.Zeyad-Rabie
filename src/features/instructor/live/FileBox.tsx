/** ملفات الحصة: رفع أثناء الشرح، وبتظهر عند الطلاب في ثواني */
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { PiArrowSquareOutBold, PiFilePdfFill, PiImageFill, PiTrashBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/lib/r2";
import { Drop } from "@/features/instructor/ui/Drop";
import { size } from "@/features/files/store";
import { ask, Btn } from "@/features/instructor/ui/kit";
import { api, openFile, say, type LiveFile } from "@/features/live/store";

export function FileBox({ sid, onN }: { sid: string; onN?: (n: number) => void }) {
  const [list, set] = useState<LiveFile[] | null>(null), [busy, setBusy] = useState<number>();
  const load = useCallback(async () => { const { data } = await supabase.from("live_files").select("id, name, size, mime, created_at").eq("session_id", sid).order("created_at"); if (data) { set(data as LiveFile[]); onN?.(data.length); } }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  const put = async (f: File) => {
    if (f.type !== "application/pdf" && !/^image\/(jpeg|png|webp)$/.test(f.type)) return void toast.error("PDF أو صورة بس"); if (f.size > 60 * 1048576) return void toast.error("الملف أكبر من 60 ميجا"); setBusy(0);
    try { const up = await uploadToR2(f, `live/${sid}`, (a, b) => setBusy(Math.round((a / b) * 100))), { error } = await supabase.from("live_files").insert({ session_id: sid, name: f.name.replace(/\.(pdf|jpe?g|png|webp)$/i, "").slice(0, 190) || "ملف", path: up.key, size: f.size, mime: f.type }); if (error) throw error; toast.success("الملف ظهر عند الطلاب"); load(); }
    catch (e) { toast.error((e as Error).message?.match(/[\u0600-\u06FF]/) ? (e as Error).message : "الملف ماترفعش، جرّب تاني"); } finally { setBusy(undefined); }
  };
  const del = async (f: LiveFile) => { if (!(await ask({ t: `تمسح «${f.name}»؟`, s: "هيختفي من عند الطلاب.", yes: "امسحه", bad: true }))) return; try { await api("live", { do: "unfile", id: f.id }); load(); } catch (e) { toast.error(say(e)); } };
  return <div className="space-y-2"><Drop accept="application/pdf,image/jpeg,image/png,image/webp" t="ارفع مذكرة أو صورة" s="PDF أو صورة لحد 60 ميجا" go={put} busy={busy} />{(list || []).map((f) => <div key={f.id} className="ip-in flex items-center gap-3 rounded-[20px] p-2.5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#EACD2C] text-[#17112B]">{f.mime === "application/pdf" ? <PiFilePdfFill size={23} /> : <PiImageFill size={23} />}</span><span className="min-w-0 flex-1"><b className="block truncate text-[16px] font-black">{f.name}</b><span className="is-m block text-[14px] font-bold">{size(f.size)}</span></span><Btn small I={PiArrowSquareOutBold} label="افتحه" onClick={() => openFile(f.id).catch((e) => toast.error(say(e)))} /><Btn small I={PiTrashBold} label="امسحه" onClick={() => del(f)} /></div>)}</div>;
}
