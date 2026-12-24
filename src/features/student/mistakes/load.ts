/** أخطاء الطالب بالسؤال كامل: من آخر إجابة في الامتحانات والواجبات، من غير اللي اتصلّح بعدها */
import { supabase } from "@/lib/supabase";

export type Mistake = {
  key: string; id: string | number; type: "exam" | "homework";
  title: string; image: string | null; why: string; from: string; at: string;
  /** غلط فيها كام مرة */
  times: number;
  choices: { id: string; text: string }[];
  right: string | null; mine: string | null;
  /** للسؤال المقالي */
  answer: string;
};
export type Mistakes = { list: Mistake[]; fixed: number };

export async function loadMistakes(sid: number | string): Promise<Mistakes | undefined> {
  const [res, ex, hw] = await Promise.all([
    supabase.from("resolved_mistakes").select("question_id, question_type, resolved_at").eq("student_id", sid),
    supabase.from("exam_answers").select("question_id, is_correct, selected_choice_id, created_at").eq("student_id", sid).order("created_at", { ascending: false }),
    supabase.from("homework_submissions").select("answers, created_at").eq("student_id", sid).order("created_at", { ascending: false }),
  ]);
  if (ex.error || hw.error) return undefined;
  const fixedAt = new Map<string, string>((res.data || []).map((r: any) => [`${r.question_type}-${r.question_id}`, r.resolved_at]));
  // لو صلّحها بعد آخر غلطة تتشال، ولو غلط فيها تاني بعد كده ترجع
  const open = (key: string, at: string) => { const f = fixedAt.get(key); return !f || new Date(f) <= new Date(at); };

  type Row = { wrong: boolean; at: string; mine: string | number | null; times: number };
  const exam = new Map<string, Row>();
  (ex.data || []).forEach((r: any) => { const k = String(r.question_id), o = exam.get(k); if (!o) exam.set(k, { wrong: !r.is_correct, at: r.created_at, mine: r.selected_choice_id, times: r.is_correct ? 0 : 1 }); else if (!r.is_correct) o.times++; });
  const home = new Map<string, { at: string; mine: number; all: number[] }>();
  (hw.data || []).forEach((r: any) => Object.entries(r.answers || {}).forEach(([q, a]: [string, any]) => { const c = a?.choiceIndex; if (c === undefined || c === null) return; const o = home.get(q); if (o) o.all.push(c); else home.set(q, { at: r.created_at, mine: c, all: [c] }); }));

  const examIds = [...exam].filter(([k, v]) => v.wrong && open(`exam-${k}`, v.at)).map(([k]) => k);
  const homeIds = [...home].filter(([k, v]) => open(`homework-${k}`, v.at)).map(([k]) => k);
  const none = Promise.resolve({ data: [] as any[], error: null });
  const [eq, hq] = await Promise.all([
    examIds.length ? supabase.from("exam_questions").select("*, question_choices!question_choices_question_id_fkey (*)").in("id", examIds) : none,
    homeIds.length ? supabase.from("homework_questions").select("*, homework_question_choices (*)").in("id", homeIds) : none,
  ]);
  if (eq.error || hq.error) return undefined;
  const wrongHw = (hq.data || []).filter((q: any) => q.correct_answer !== null && home.get(String(q.id))!.mine !== q.correct_answer);
  const names = async (t: string, ids: any[]) => { const u = [...new Set(ids.filter(Boolean))]; if (!u.length) return new Map<string, string>(); const { data } = await supabase.from(t).select("id, title").in("id", u); return new Map<string, string>((data || []).map((x: any) => [String(x.id), x.title])); };
  const [en, hn] = await Promise.all([names("exams", (eq.data || []).map((q: any) => q.exam_id)), names("homeworks", wrongHw.map((q: any) => q.homework_id))]);
  const order = (a: any, b: any) => a.sort_order - b.sort_order;

  const list: Mistake[] = [
    ...(eq.data || []).map((q: any): Mistake => {
      const v = exam.get(String(q.id))!, ch = [...(q.question_choices || [])].sort(order);
      const right = ch.find((c: any) => c.is_correct)?.id ?? q.correct_choice_id ?? null;
      return { key: `exam-${q.id}`, id: q.id, type: "exam", title: q.title, image: q.image_url, why: q.explanation || "", from: en.get(String(q.exam_id)) || "امتحان", at: v.at, times: v.times, choices: ch.map((c: any) => ({ id: String(c.id), text: c.text })), right: right && String(right), mine: v.mine ? String(v.mine) : null, answer: q.correct_answer || "" };
    }),
    ...wrongHw.map((q: any): Mistake => {
      const v = home.get(String(q.id))!, ch = [...(q.homework_question_choices || [])].sort(order), by = (n: number) => { const c = ch.find((x: any) => x.sort_order - 1 === n); return c ? String(c.id) : null; };
      return { key: `homework-${q.id}`, id: q.id, type: "homework", title: q.title, image: q.image_url, why: q.explanation || "", from: hn.get(String(q.homework_id)) || "واجب", at: v.at, times: v.all.filter((c) => c !== q.correct_answer).length, choices: ch.map((c: any) => ({ id: String(c.id), text: c.text })), right: by(q.correct_answer), mine: by(v.mine), answer: q.correct_text || "" };
    }),
  ].sort((a, b) => b.times - a.times || +new Date(b.at) - +new Date(a.at));
  const still = new Set(list.map((m) => m.key));
  return { list, fixed: [...fixedAt.keys()].filter((k) => !still.has(k)).length };
}

export const markFixed = (sid: number | string, m: Mistake) =>
  supabase.from("resolved_mistakes").upsert({ student_id: sid, question_id: String(m.id), question_type: m.type, resolved_at: new Date().toISOString() }, { onConflict: "student_id,question_id,question_type" });
