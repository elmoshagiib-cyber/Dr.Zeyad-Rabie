/** كل الطلاب (الاسم والرقم والصف بس) للبحث السريع. بتتجاب مرة كل 5 دقايق */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

export type Stu = { id: number; full_name: string; phone: string; grade: string; type: string; avatar_url: string | null };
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
  try { all = await pages<Stu>((a, b) => supabase.from("students").select("id, full_name, phone, grade, type, avatar_url").order("id").range(a, b)); at = Date.now(); tell(); } catch { /* هيتجرب تاني */ } finally { busy = false; }
}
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
