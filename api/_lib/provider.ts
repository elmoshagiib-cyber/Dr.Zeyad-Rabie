/**
 * مزوّد البث. كل اللي المنصة محتاجاه من أي مزوّد مكتوب هنا، ويوتيوب واحد منهم (youtube.ts).
 * عايز مزوّد تاني؟ اعمل ملف بنفس الشكل وضيفه في PROVIDERS، وضيف مشغله في src/features/live/player.
 */
import { youtube } from "./youtube.js";

export type Seen = { start: string | null; end: string | null; viewers: number | null };
export type Plan = { title: string; details: string | null; starts_at: string; minutes: number };
export type Health = { sending: boolean; life: string; quality: string | null; viewers: number | null };
export interface Provider {
  /** حالة كذا فيديو في طلب واحد. اللي مش موجود مبيرجعش */
  seen(ids: string[]): Promise<Record<string, Seen>>;
  create(p: Plan): Promise<{ video: string }>;
  update(video: string, p: Plan): Promise<void>;
  start(video: string): Promise<void>;
  end(video: string): Promise<void>;
  /** إلغاء حصة لسه ماجتش */
  cancel(video: string): Promise<void>;
  /** مسح التسجيل نهائي */
  erase(video: string): Promise<void>;
  health(video: string): Promise<Health>;
}
export const PROVIDERS: Record<string, Provider> = { youtube };
