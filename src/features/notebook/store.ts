/**
 * نوتة الطالب: صفحات (كتابة ورسم) ونوت الحصص بالدقيقة.
 * كلها ملف واحد في عمود content بتاع student_notes، ونسخة على الجهاز عشان تفتح فورًا وتشتغل من غير نت.
 */
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

export type Tool = "pen" | "mark" | "stamp";
/** p: نقط ورا بعض (x,y) على ورقة عرضها 1000 */
export type Stroke = { k: Tool; c: string; w: number; p: number[]; s?: string };
export type Paper = "lines" | "grid" | "plain";
export type NotePage = { id: string; at: number; text: string; ink: Stroke[]; paper: Paper };
export type Tag = "again" | "exam" | "ask";
export type LessonNote = { id: string; at: number; courseId: string; course: string; lessonId: string; lesson: string; t: number; dur: number; text: string; tag: Tag | null };
export type Book = { v: 2; cover: number; coverAt: number; pages: NotePage[]; notes: LessonNote[]; dead: Record<string, number> };
export type SaveState = "saved" | "saving" | "offline";

export const TAGS: Record<Tag, { t: string; bg: string; fg: string }> = {
  again: { t: "أرجعلها", bg: "#17112B", fg: "#FFFFFF" },
  exam: { t: "مهم للامتحان", bg: "#EACD2C", fg: "#17112B" },
  ask: { t: "مش فاهم", bg: "#6323E6", fg: "#FFFFFF" },
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newPage = (text = ""): NotePage => ({ id: uid(), at: Date.now(), text, ink: [], paper: "lines" });
const blank = (): Book => ({ v: 2, cover: 0, coverAt: 0, pages: [newPage()], notes: [], dead: {} });

/** النوتة القديمة كانت كلام عادي: بتبقى أول صفحة */
export function parse(s: string | null | undefined): Book {
  if (!s) return blank();
  try { const b = JSON.parse(s); if (b?.v === 2) return { ...blank(), ...b, pages: b.pages?.length ? b.pages : [newPage()] }; } catch { /* نص قديم */ }
  return { ...blank(), pages: [{ ...newPage(s), at: 1 }] };
}
/** الأحدث من كل صفحة أو نوتة بيكسب، واللي اتمسح بيفضل ممسوح */
export function merge(a: Book, b: Book): Book {
  const dead = { ...a.dead, ...b.dead };
  const join = <T extends { id: string; at: number }>(x: T[], y: T[]) => {
    const m = new Map<string, T>();
    [...x, ...y].forEach((i) => { const o = m.get(i.id); if (!o || i.at > o.at) m.set(i.id, i); });
    return [...m.values()].filter((i) => !(dead[i.id] >= i.at));
  };
  const empty = (p: NotePage) => !p.text.trim() && !p.ink.length;
  let pages = join(a.pages, b.pages);
  if (pages.length > 1 && pages.some((p) => !empty(p))) { const keep = a.pages.map((p) => p.id); pages = pages.filter((p) => !empty(p) || keep.includes(p.id)); }
  const order = [...a.pages, ...b.pages].map((p) => p.id);
  pages.sort((p, q) => order.indexOf(p.id) - order.indexOf(q.id));
  const c = b.coverAt > a.coverAt ? b : a;
  return { v: 2, cover: c.cover, coverAt: c.coverAt, pages: pages.length ? pages : [newPage()], notes: join(a.notes, b.notes), dead };
}

let sid: string | null = null, book: Book = blank(), state: SaveState = "saved", ready = false, timer = 0, dirty = false;
const subs = new Set<() => void>();
let snap: { book: Book; state: SaveState; ready: boolean } = { book, state, ready };
const emit = () => { snap = { book, state, ready }; subs.forEach((f) => f()); };
const local = () => { try { localStorage.setItem(`nb:${sid}`, JSON.stringify(book)); localStorage.setItem(`nb-dirty:${sid}`, dirty ? "1" : ""); } catch { /* المساحة خلصت */ } };

export async function openBook(student: number | string) {
  const id = String(student);
  if (sid === id) return;
  sid = id; ready = false; let had = false;
  try { const s = localStorage.getItem(`nb:${id}`); book = s ? parse(s) : blank(); had = ready = !!s; dirty = !!localStorage.getItem(`nb-dirty:${id}`); } catch { book = blank(); }
  emit();
  const { data, error } = await supabase.from("student_notes").select("content").eq("student_id", student).maybeSingle();
  if (sid !== id) return;
  if (!error) book = had || dirty ? merge(book, parse(data?.content)) : parse(data?.content);
  ready = true; local(); emit();
  if (dirty) push();
}
async function push() {
  if (!sid) return;
  const id = sid; state = "saving"; emit();
  try {
    // ممكن يكون كتب من جهاز تاني: ندمج قبل ما نحفظ
    const { data, error: e1 } = await supabase.from("student_notes").select("content").eq("student_id", Number(id)).maybeSingle();
    if (e1) throw e1;
    if (id !== sid) return;
    const sent = merge(book, parse(data?.content));
    const { error } = await supabase.from("student_notes").upsert({ student_id: Number(id), content: JSON.stringify(sent) }, { onConflict: "student_id" });
    if (error) throw error;
    if (id !== sid) return;
    if (!timer) { dirty = false; state = "saved"; }
    book = merge(book, sent); local();
  } catch { state = "offline"; }
  emit();
}
export function edit(f: (b: Book) => Book) {
  book = f(book); dirty = true; local(); state = "saving"; emit();
  clearTimeout(timer);
  timer = window.setTimeout(() => { timer = 0; push(); }, 1200);
}
if (typeof window !== "undefined") {
  window.addEventListener("online", () => dirty && push());
  document.addEventListener("visibilitychange", () => { if (document.hidden && timer) { clearTimeout(timer); timer = 0; push(); } });
}

export const editPage = (id: string, f: (p: NotePage) => NotePage) => edit((b) => ({ ...b, pages: b.pages.map((p) => (p.id === id ? { ...f(p), at: Date.now() } : p)) }));
export const addNote = (n: Omit<LessonNote, "id" | "at">) => { const x = { ...n, id: uid(), at: Date.now() }; edit((b) => ({ ...b, notes: [...b.notes, x] })); return x; };
export const editNote = (id: string, f: Partial<LessonNote>) => edit((b) => ({ ...b, notes: b.notes.map((n) => (n.id === id ? { ...n, ...f, at: Date.now() } : n)) }));
export const removeNote = (id: string) => edit((b) => ({ ...b, notes: b.notes.filter((n) => n.id !== id), dead: { ...b.dead, [id]: Date.now() } }));
export const removePage = (id: string) => edit((b) => { const pages = b.pages.filter((p) => p.id !== id); return { ...b, pages: pages.length ? pages : [newPage()], dead: { ...b.dead, [id]: Date.now() } }; });

export const useBook = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap);
export const clock = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
export const askLink = (n: Pick<LessonNote, "course" | "lesson" | "t" | "text">) => `https://wa.me/201109414585?text=${encodeURIComponent(`السلام عليكم، عندي سؤال في ${n.course}\nالدرس: ${n.lesson}\nعند الدقيقة: ${clock(n.t)}\n\n${n.text}`)}`;
