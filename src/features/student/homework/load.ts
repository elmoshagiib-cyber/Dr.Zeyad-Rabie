/** بيانات الواجب الواحد. بتتجاب من قبل ما الطالب يفتحه، فالصفحة بتظهر على طول. محفوظة في الذاكرة بس */
import { supabase } from "@/lib/supabase";

export interface HwQuestion { id: number; title: string; type: "multiple_choice" | "true_false" | "essay"; points: number; image_url?: string; explanation?: string; correct_answer?: number | null; choices: { id: number; text: string; sort_order: number }[] }
export type HwData = { hw: any; sub: any; questions: HwQuestion[] };

const mem = new Map<string, HwData>(), busy = new Map<string, Promise<HwData | null>>();
const key = (item: string, sid: number | string) => `${sid}:${item}`;
export const peekHw = (item?: string, sid?: number | string) => (item && sid ? mem.get(key(item, sid)) : undefined);

/** null = الواجب مش موجود. لو النت وقع بيرمي خطأ */
async function fetchHw(item: string, sid: number | string): Promise<HwData | null> {
  const { data: hw, error } = await supabase.from("homeworks").select(`*, course_sections ( id, course_id, courses ( id, title ) )`).eq("course_item_id", item).maybeSingle();
  if (error) throw error;
  if (!hw) return null;
  const [{ data: sub, error: e1 }, { data: qs, error: e2 }] = await Promise.all([
    supabase.from("homework_submissions").select("*").eq("homework_id", hw.id).eq("student_id", sid).maybeSingle(),
    supabase.from("homework_questions").select("*").eq("homework_id", hw.id).order("sort_order", { ascending: true }),
  ]);
  if (e1 || e2) throw e1 || e2;
  let questions: HwQuestion[] = [];
  if (qs?.length) {
    const { data: ch, error: e3 } = await supabase.from("homework_question_choices").select("*").in("question_id", qs.map((q: any) => q.id)).order("sort_order", { ascending: true });
    if (e3) throw e3;
    questions = qs.map((q: any) => ({ id: q.id, title: q.title, type: q.type, points: q.points || 1, image_url: q.image_url, explanation: q.explanation, correct_answer: q.correct_answer, choices: (ch || []).filter((c: any) => c.question_id === q.id) }));
  }
  return { hw, sub, questions };
}
export function loadHw(item: string, sid: number | string): Promise<HwData | null> {
  const k = key(item, sid), on = busy.get(k);
  if (on) return on;
  const p = fetchHw(item, sid).then((d) => { if (d) mem.set(k, d); return d; }).finally(() => busy.delete(k));
  busy.set(k, p); return p;
}
/** نجهّز الواجبات اللي على الطالب واحد ورا التاني في الخلفية */
export async function warmHw(items: string[], sid: number | string) {
  for (const i of items.slice(0, 10)) if (!mem.has(key(i, sid))) await loadHw(i, sid).catch(() => null);
}
