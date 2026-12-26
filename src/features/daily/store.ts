/** سؤال في دقيقة: سؤال المستر لو حط واحد النهارده، ولو مفيش يبقى من الأسئلة الجاهزة */
import { supabase } from "@/lib/supabase";
import { QUESTIONS } from "./questions";

export type Daily = { key: string; id?: string; title: string; choices: string[]; correct?: number; note?: string | null };
/** الإجابة: رقم الاختيار من 1، وصفر يعني الوقت خلص */
export type Mine = { pick: number; correct: number; note?: string | null };
const cairo = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
export const today = cairo;
const dayNo = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 864e5);
const get = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T; } catch { return null; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* مش مهم */ } };

const ready = (d: string): Daily => { const [title, choices, right, note] = QUESTIONS[dayNo(d) % QUESTIONS.length]; return { key: `${d}:b`, title, choices, correct: right + 1, note }; };
const say = (e: unknown) => String((e as { message?: string })?.message || e);
/** القاعدة لسه ماتفعّلتش؟ الجاهز يفضل شغال */
export const missing = (e: { code?: string; message?: string } | null) => !!e && (e.code === "PGRST202" || e.code === "PGRST205" || e.code === "42P01" || /does not exist|could not find/i.test(e.message || ""));

export async function loadDaily(): Promise<{ q: Daily; mine: Mine | null }> {
  const d = cairo(), b = ready(d);
  const local = (q: Daily) => { const m = get<{ k: string } & Mine>("daily-a"); return m?.k === q.key ? { pick: m.pick, correct: m.correct, note: m.note } : null; };
  try {
    const { data, error } = await supabase.rpc("daily_question"); if (error) throw error;
    const x = data as { id: string; title: string; choices: string[]; pick?: number; correct?: number; note?: string } | null;
    if (x?.id) { const q: Daily = { key: `${d}:${x.id}`, id: x.id, title: x.title, choices: x.choices }; return { q, mine: x.pick != null ? { pick: x.pick, correct: x.correct!, note: x.note } : local(q) }; }
  } catch { /* مفيش نت أو لسه ماتفعّلتش: السؤال الجاهز */ }
  // جاوب الجاهز قبل ما المستر يحط سؤاله؟ سؤال المستر هو اللي بيظهر
  return { q: b, mine: local(b) };
}
export async function answerDaily(q: Daily, pick: number): Promise<Mine> {
  let m: Mine;
  if (q.id) { const { data, error } = await supabase.rpc("daily_answer", { p_id: q.id, p_pick: pick }); if (error) throw new Error(say(error)); m = data as Mine; }
  else m = { pick, correct: q.correct!, note: q.note };
  put("daily-a", { k: q.key, ...m }); put("daily-t", null);
  const h = get<{ n: number; ok: number; last: string }>("daily-h") || { n: 0, ok: 0, last: "" }; if (h.last !== q.key.slice(0, 10)) put("daily-h", { n: h.n + 1, ok: h.ok + (m.pick === m.correct ? 1 : 0), last: q.key.slice(0, 10) });
  const s = get<{ d: number; n: number }>("daily-s"), n = dayNo(cairo()); if (s?.d !== n) put("daily-s", { d: n, n: s?.d === n - 1 ? s.n + 1 : 1 });
  window.dispatchEvent(new Event("daily-done")); return m;
}
/** جاوب سؤال النهارده؟ */
export const doneToday = () => !!get<{ k: string }>("daily-a")?.k?.startsWith(cairo());
/** معدله في كل الأسئلة اللي جاوبها */
export const rate = () => { const h = get<{ n: number; ok: number }>("daily-h"); return h?.n ? { n: h.n, ok: h.ok, p: Math.round((h.ok / h.n) * 100) } : null; };
/** كام يوم ورا بعض جاوب */
export const run = () => { const s = get<{ d: number; n: number }>("daily-s"), n = dayNo(cairo()); return s && s.d >= n - 1 ? s.n : 0; };
/** الدقيقة بتكمّل حتى لو قفل الصفحة ورجع */
export const started = (key: string) => { const x = get<{ k: string; at: number }>("daily-t"); return x?.k === key ? x.at : null; };
export const start = (key: string) => { const at = Date.now(); put("daily-t", { k: key, at }); return at; };
