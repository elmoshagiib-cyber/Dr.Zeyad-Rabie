/** كل الطلاب، مشتركة بين البحث وكل الصفحات. بتتجاب مرة كل 5 دقايق أو بعد أي تعديل */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

export type Stu = { id: number; full_name: string; phone: string; grade: string; type: string; avatar_url: string | null; parent_phone?: string | null; email?: string | null; status?: string | null; is_blocked?: boolean | null; governorate?: string | null; city?: string | null; created_at?: string; last_login?: string | null; last_activity?: string | null };
/** آخر مرة دخل. ساعة جهاز الطالب ممكن تكون متقدمة، فأي وقت في المستقبل بيتساوى بدلوقتي */
export const seen = (s: Stu) => Math.min(Date.now(), Math.max(s.last_login ? +new Date(s.last_login) : 0, s.last_activity ? +new Date(s.last_activity) : 0));
let all: Stu[] | null = null, at = 0, busy = false;
const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
/** قاعدة البيانات بترجع 1000 صف بالكتير في المرة */
export async function pages<T>(get: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < 20; i++) {
    const { data, error } = await get(i * 1000, i * 1000 + 999);
    if (error) throw error;
    out.push(...((data || []) as T[]));
    if (((data as unknown[]) || []).length < 1000) break;
  }
  return out;
}
async function load() {
  if (busy) return;
  busy = true;
  try { all = await pages<Stu>((a, b) => supabase.from("students").select("id, full_name, phone, grade, type, avatar_url, parent_phone, email, status, is_blocked, governorate, city, created_at, last_login, last_activity").order("id").range(a, b)); at = Date.now(); tell(); } catch { /* هيتجرب تاني */ } finally { busy = false; }
}
/** بعد تعديل أو حذف */
export const reloadStudents = () => load();
export function patchStudents(ids: number[], v: Partial<Stu> | null) { if (!all) return; const k = new Set(ids); all = v ? all.map((s) => (k.has(s.id) ? { ...s, ...v } : s)) : all.filter((s) => !k.has(s.id)); tell(); }
export function useStudents(on = true) {
  useEffect(() => { if (on && (!all || Date.now() - at > 300000)) load(); }, [on]);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => all);
}
const ar = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).trim();
/** بالاسم (أي كلمات وبأي ترتيب) أو بالموبايل أو برقم المحفظة */
export function match(s: { full_name: string; phone: string }, term: string, number = "") {
  const q = ar(term), d = q.replace(/\s/g, "");
  if (!q) return true;
  if (/^\d+$/.test(d)) return s.phone.includes(d) || number.includes(d);
  const n = ar(s.full_name);
  return q.split(/\s+/).every((w) => n.includes(w));
}
export const short = (g: string) => (g || "").replace("الصف ", "");
