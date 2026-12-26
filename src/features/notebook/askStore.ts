/** أسئلة الطالب للمستر والرد عليها: من جوه الدرس (ليها lesson_id) أو عامة من صفحة أسئلتي. الاتنين بيتحسبوا من نفس تذاكر اليوم */
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { once, readCache, writeCache } from "@/lib/cached";
import { uploadMedia, type Clip } from "@/features/asks/media";

export type Question = {
  id: string; student_id: number; course_id: string | null; course_title: string; lesson_id: string | null; lesson_title: string; at_second: number;
  body: string; audio_path: string | null; audio_seconds: number | null;
  answer: string | null; answer_audio_path: string | null; answer_audio_seconds: number | null; answered_at: string | null; seen_at: string | null; created_at: string;
  photos?: string[] | null; video_path?: string | null; video_seconds?: number | null; answer_photos?: string[] | null;
};
export type Voice = { blob: Blob; sec: number };
export const VOICE = "question-voice", PER_DAY = 5, MAX_SEC = 60;

let sid: number | string | null = null, list: Question[] | null = null;
const subs = new Set<() => void>();
const set = (l: Question[] | null) => { list = l; if (sid && l) writeCache(`asks:${sid}`, l); subs.forEach((f) => f()); };
export const useQuestions = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => list);
let at = 0;
export async function loadQuestions(student: number | string, fresh = false) {
  if (sid !== student) { sid = student; at = 0; set(readCache<Question[]>(`asks:${student}`) ?? null); }
  // لو لسه جايين من دقيقة، القايمة اللي معانا أحدث (ممكن يكون بعت سؤال بعدها)
  if (!fresh && Date.now() - at < 60000) return;
  at = Date.now();
  try {
    const l = await once(`asks:${student}`, async () => {
      const { data, error } = await supabase.from("lesson_questions").select("*").eq("student_id", student).order("created_at", { ascending: false }).limit(60);
      if (error) throw error;
      return (data || []) as Question[];
    }, 1500);
    if (sid === student) set(l);
  } catch { at = 0; /* النسخة المحفوظة تكفي */ }
}
export type Kind = "lesson" | "general";
export const isKind = (q: Question, k?: Kind) => !k || (k === "lesson") === !!q.lesson_id;
export const unseen = (l: Question[] | null, k?: Kind) => (l || []).filter((q) => q.answered_at && !q.seen_at && isKind(q, k)).length;
export const leftToday = (l: Question[] | null) => Math.max(0, PER_DAY - (l || []).filter((q) => Date.now() - +new Date(q.created_at) < 864e5).length);
export async function markSeen(k?: Kind) {
  const ids = (list || []).filter((q) => q.answered_at && !q.seen_at && isKind(q, k)).map((q) => q.id);
  if (!ids.length) return;
  const now = new Date().toISOString();
  const { error } = await supabase.from("lesson_questions").update({ seen_at: now }).in("id", ids);
  if (!error && list) set(list.map((q) => (ids.includes(q.id) ? { ...q, seen_at: now } : q)));
}

const cleanType = (t: string) => (t || "audio/webm").split(";")[0].replace("video/", "audio/");
export async function uploadVoice(v: Voice, owner: string, prefix = "q") {
  const type = cleanType(v.blob.type), ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
  const path = `${owner}/${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const { error } = await supabase.storage.from(VOICE).upload(path, v.blob.slice(0, v.blob.size, type), { contentType: type, cacheControl: "31536000" });
  if (error) throw new Error("voice");
  return path;
}
/** بترجع السؤال، أو رسالة للطالب لو ماتبعتش */
export async function ask(p: { studentId: number | string; authId: string; courseId: string | null; course: string; lessonId: string | null; lesson: string; t: number; text: string; voice: Voice | null; photos?: Blob[]; clip?: Clip | null }): Promise<{ q?: Question; error?: string }> {
  try {
    const [audio_path, photos, video_path] = await Promise.all([p.voice ? uploadVoice(p.voice, p.authId) : null, Promise.all((p.photos || []).map((b) => uploadMedia(b, p.authId))), p.clip ? uploadMedia(p.clip.blob, p.authId, "v") : null]);
    const { data, error } = await supabase.from("lesson_questions").insert({
      student_id: p.studentId, course_id: p.courseId, course_title: p.course.slice(0, 200), lesson_id: p.lessonId, lesson_title: p.lesson.slice(0, 300), at_second: Math.floor(p.t),
      body: p.text.trim().slice(0, 1000), audio_path, audio_seconds: p.voice ? Math.min(60, Math.max(1, Math.round(p.voice.sec))) : null,
      ...(photos.length ? { photos } : {}), ...(video_path ? { video_path, video_seconds: Math.min(30, Math.max(1, Math.round(p.clip!.sec))) } : {}),
    }).select().single();
    if (error) return { error: error.message.includes("question_limit") ? `وصلت لـ ${PER_DAY} أسئلة النهارده، ابعته بكرة` : "السؤال ماتبعتش، جرّب تاني" };
    if (sid === p.studentId) set([data as Question, ...(list || [])]);
    return { q: data as Question };
  } catch (e) {
    if ((e as Error).message === "media") return { error: "الصورة أو الفيديو ماترفعش، جرّب تاني" };
    return { error: (e as Error).message === "voice" ? "التسجيل ماترفعش، اكتب سؤالك بدل الصوت" : "مفيش نت، السؤال ماتبعتش" };
  }
}
