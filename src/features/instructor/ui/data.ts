/** بيانات بتستعملها أكتر من صفحة في لوحة المستر: الكورسات والاشتراكات والمشاهدة */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { pages } from "@/features/instructor/layout/students";

export type Course = { id: string; title: string; grade: string; price: number; is_free: boolean; is_published: boolean; is_hidden: boolean };
export type Sub = { id: number; student_id: number; course_id: string; active: boolean; subscription_type: string | null; expires_at: string | null; created_at: string; notes?: string | null; needs_followup?: boolean | null; followup_note?: string | null };
export type Prog = { student_id: number; course_id: string; lesson_id: string; progress_percent: number; is_completed: boolean; watched_seconds: number; at: string | null };
export type Core = { courses: Course[]; subs: Sub[]; prog: Prog[] };
let core: Core | null = null, at = 0, busy: Promise<void> | null = null, bad = false;
const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
export function reloadCore() {
  return (busy ||= (async () => {
    try {
      const [c, s, p] = await Promise.all([
        supabase.from("courses").select("id, title, grade, price, is_free, is_published, is_hidden").order("created_at"),
        pages<Sub>((a, b) => supabase.from("student_courses").select("id, student_id, course_id, active, subscription_type, expires_at, created_at, notes, needs_followup, followup_note").order("id").range(a, b)),
        pages<Record<string, unknown>>((a, b) => supabase.from("lesson_progress").select("id, student_id, course_id, lesson_id, progress_percent, is_completed, watched_seconds, last_watched_at, updated_at").order("id").range(a, b)),
      ]);
      if (c.error) throw c.error;
      core = { courses: ((c.data || []) as Course[]).map((x) => ({ ...x, title: (x.title || "").trim() })), subs: s, prog: p.map((x) => ({ student_id: Number(x.student_id), course_id: String(x.course_id), lesson_id: String(x.lesson_id), progress_percent: Number(x.progress_percent || 0), is_completed: !!x.is_completed, watched_seconds: Number(x.watched_seconds || 0), at: (x.last_watched_at || x.updated_at || null) as string | null })) };
      at = Date.now(); bad = false;
    } catch { bad = true; } finally { busy = null; tell(); }
  })());
}
export function useCore() {
  useEffect(() => { if (!core || Date.now() - at > 120000) reloadCore(); }, []);
  const d = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => core), fail = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => bad);
  return { d, bad: fail && !d };
}
export const DAY = 864e5;
export const live = (s: Sub) => s.active && (!s.expires_at || +new Date(s.expires_at) > Date.now());
/** اشتراك بفلوس (كود أو محفظة)، مش المجاني */
export const paid = (s: Sub, c?: Course) => !(c?.is_free) && !["مجاني", "free"].includes(s.subscription_type || "");
export const daysLeft = (s: Sub) => (s.expires_at ? Math.ceil((+new Date(s.expires_at) - Date.now()) / DAY) : Infinity);
export const leftText = (n: number) => (n === Infinity ? "مفتوح" : n < 0 ? "خلص" : n === 0 ? "النهارده" : n === 1 ? "بكرة" : n === 2 ? "بعد يومين" : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوم`);
