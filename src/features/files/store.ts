/** فولدرات الكتب والمذكرات: القراءة والفتح والمسح. لو الجداول لسه مش متفعّلة loadBoxes بترمي خطأ */
import { supabase } from "@/lib/supabase";

export const TONES = ["purple", "yellow", "ink", "white"] as const;
export type Tone = (typeof TONES)[number];
export type Doc = { id: string; name: string; size: number; mime: string; created_at: string };
export type Box = { id: string; name: string; color: Tone; grade: string | null; only_subs: boolean; created_at: string; files: Doc[] };

export async function loadBoxes(): Promise<Box[]> {
  const { data, error } = await supabase.from("file_folders").select("id, name, color, grade, only_subs, created_at, folder_files(id, name, size, mime, created_at)").order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).map(({ folder_files, ...b }: any) => ({ ...b, files: [...(folder_files || [])].sort((x: Doc, y: Doc) => +new Date(y.created_at) - +new Date(x.created_at)) }));
}

const SAY: Record<string, string> = { login: "سجّل دخول تاني وجرّب", subs: "الفولدر ده للمشتركين في كورس شغال", forbidden: "الملف ده مش متاح لحسابك", missing: "الملف ده اتمسح" };
async function call(method: "POST" | "DELETE", body: object): Promise<{ url?: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  const r = await fetch("/api/files", { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify(body) }).catch(() => null);
  if (!r) throw new Error("النت مقطوع. جرّب تاني");
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(SAY[j?.error] || "حصلت مشكلة. جرّب تاني");
  return j;
}
/** الصفحة الجديدة بتتفتح مع الدوسة نفسها، لأن الآيفون بيمنعها لو استنينا الرابط الأول */
export async function openDoc(id: string) {
  const tab = window.open("", "_blank");
  try {
    const { url } = await call("POST", { id });
    if (tab) { tab.opener = null; tab.location.replace(url!); } else window.location.assign(url!);
  } catch (e) { tab?.close(); throw e; }
}
export async function saveDoc(id: string) { const { url } = await call("POST", { id, save: true }); window.location.assign(url!); }
export const removeDoc = (id: string) => call("DELETE", { id });
export const removeBox = (folder: string) => call("DELETE", { folder });

export const size = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(n >= 10485760 ? 0 : 1).replace(/\.0$/, "")} ميجا` : `${Math.max(1, Math.round(n / 1024))} كيلو`);
export const count = (n: number) => (n === 0 ? "فاضي" : n === 1 ? "ملف واحد" : n === 2 ? "ملفين" : n <= 10 ? `${n} ملفات` : `${n} ملف`);
export const kind = (m: string) => (m === "application/pdf" ? "PDF" : "صورة");
export const ago = (iso: string) => { const d = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), n = Math.round((d(new Date()) - d(new Date(iso))) / 864e5); return n <= 0 ? "النهارده" : n === 1 ? "إمبارح" : n === 2 ? "من يومين" : n <= 10 ? `من ${n} أيام` : new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }); };
export const isNew = (iso: string) => Date.now() - +new Date(iso) < 5 * 864e5;
