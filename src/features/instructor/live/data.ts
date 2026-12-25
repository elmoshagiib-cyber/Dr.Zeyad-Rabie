/** بيانات البث المباشر عند المستر */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { api, rpc, sync, tick, type Status } from "@/features/live/store";

export type Row = { id: string; teacher_id: string | null; title: string; details: string | null; grade: string; course_id: string | null; cover: string | null; starts_at: string; minutes: number; provider: string; video_ref: string | null; auto_status: boolean; managed: boolean; comments_on: boolean; slow_secs: number; notify: boolean; hide_after: boolean; status: Status; started_at: string | null; ended_at: string | null; pinned: number | null; peak: number; views: number; video_gone: boolean; stats: Stat | null; came: number; online: number | null; watch: number | null; stars: number | null; raters: number; reminders: number; files: number };
export type Stat = { attended: number; comments: number; reacts: number; polls: { q: string; choices: string[]; correct: number | null; counts: number[] }[] };
export type Channel = { id: string; title: string; pic: string | null };
export type Yt = { configured: boolean; channel: Channel | null; redirect: string };
export type Settings = { hub_url: string | null };

export async function loadAll(): Promise<Row[]> { const r = await rpc<{ now: string; items: Row[] }>("live_admin"); sync(r.now); return r.items; }
export function useRows(ms = 20000) {
  const [rows, set] = useState<Row[] | null>(null), [bad, setBad] = useState(false);
  const load = useCallback(async () => { try { set(await loadAll()); setBad(false); } catch { setBad(true); } }, []);
  useEffect(() => { load(); const i = setInterval(() => { if (!document.hidden) load(); }, ms); return () => clearInterval(i); }, [load, ms]);
  return { rows, bad: bad && !rows, load };
}
let yt: Yt | null = null;
export function useYt() {
  const [v, set] = useState<Yt | null>(yt), [bad, setBad] = useState(false);
  const load = useCallback(async () => { try { yt = await api<Yt>("youtube", { do: "status" }); set(yt); setBad(false); } catch { setBad(true); } }, []);
  useEffect(() => { load(); }, [load]);
  return { yt: v, bad: bad && !v, load, set: (x: Yt) => { yt = x; set(x); } };
}
/** تعديل سطر الحصة. لو قاعدة البيانات ماغيّرتش حاجة بنعتبرها فشلت */
export async function patchRow(id: string, v: Partial<Row>) { const { data, error } = await supabase.from("live_sessions").update(v).eq("id", id).select("id"); if (error) throw error; if (!data?.length) throw new Error("none"); }
/** إلغاء الحصة: من المنصة الأول (والإشعار بيتبعت)، وبعدها من يوتيوب لو كنا إحنا اللي عملناها */
export async function cancelRow(r: Row) { await rpc("live_set", { p_id: r.id, p_do: "cancel" }); tick(); if (r.managed) await api("youtube", { do: "cancel", id: r.id }).catch(() => {}); }
export async function removeRow(r: Row) { if (r.managed && r.status !== "ended") await api("youtube", { do: "cancel", id: r.id }).catch(() => {}); await api("live", { do: "remove", id: r.id }); }

/** مقاس الصورة (العرض على الطول)، عشان مكانها يتحجز مظبوط عند الطالب قبل ما تحمّل */
export async function shape(f: File) { try { const b = await createImageBitmap(f), r = b.width / b.height; b.close(); return `#${r.toFixed(2)}`; } catch { return ""; } }
/** الصور الكبيرة بتتصغّر قبل الرفع: أخف على باقة الطالب وعلى التخزين */
export async function shrink(f: File, w = 1280): Promise<File> {
  try {
    const b = await createImageBitmap(f), k = Math.min(1, w / b.width), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
    const o = await new Promise<Blob | null>((z) => c.toBlob(z, "image/webp", 0.86));
    return o && o.size < f.size ? new File([o], f.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" }) : f;
  } catch { return f; }
}
