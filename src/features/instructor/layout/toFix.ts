/** عدد الواجبات المستنية تصحيح: رقم واحد بيتجاب كل دقيقتين بالكتير */
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

let n = 0, at = 0;
const subs = new Set<() => void>();
export async function refreshToFix() {
  at = Date.now();
  const { count, error } = await supabase.from("homework_submissions").select("id", { count: "exact", head: true }).is("grade", null);
  if (!error) { n = count || 0; subs.forEach((f) => f()); }
}
export function useToFix() {
  useEffect(() => { if (Date.now() - at > 120000) refreshToFix().catch(() => {}); }, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => n);
}
