/** عدد الأسئلة المستنية رد: رقم واحد بيتجاب كل دقيقتين بالكتير */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

let n = 0, at = 0;
const subs = new Set<() => void>();
export async function refreshOpenQuestions() {
  at = Date.now();
  const { count, error } = await supabase.from("lesson_questions").select("id", { count: "exact", head: true }).is("answered_at", null);
  if (!error) { n = count || 0; subs.forEach((f) => f()); }
  return n;
}
export function useOpenQuestions(on = true) {
  useEffect(() => { if (on && Date.now() - at > 120000) refreshOpenQuestions().catch(() => {}); }, [on]);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => n);
}
