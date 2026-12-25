/** أدوات السيرفر المشتركة: قاعدة البيانات بصلاحية السيرفر، والتأكد من صاحب الطلب، وتشفير المفاتيح */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isId = (x: unknown): x is string => typeof x === "string" && UUID.test(x);

/** خطأ معروف: الواجهة بتترجم الكود لكلام */
export class Say extends Error { constructor(public code: string, public status = 400) { super(code); } }

export async function whoIs(req: any): Promise<{ uid: string; teacher: string | null }> {
  const h = req.headers.authorization, token = typeof h === "string" && h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token) throw new Say("login", 401);
  const { data: { user }, error } = await db.auth.getUser(token);
  if (error || !user) throw new Say("login", 401);
  const { data } = await db.from("instructors").select("id").eq("auth_id", user.id).maybeSingle();
  return { uid: user.id, teacher: data?.id ?? null };
}
export async function teacherOnly(req: any) { const w = await whoIs(req); if (!w.teacher) throw new Say("forbidden", 403); return w as { uid: string; teacher: string }; }

/** المفتاح مشتق من مفتاح السيرفر الموجود، فمش محتاجين متغير جديد. لو قاعدة البيانات اتسربت لوحدها المفاتيح مالهاش لازمة */
const key = () => createHash("sha256").update(`live-secrets:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest();
export function seal(s: string) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv), x = Buffer.concat([c.update(s, "utf8"), c.final()]); return [iv, c.getAuthTag(), x].map((b) => b.toString("base64url")).join("."); }
export function open(s: string) { const [iv, tag, x] = s.split(".").map((b) => Buffer.from(b, "base64url")), d = createDecipheriv("aes-256-gcm", key(), iv); d.setAuthTag(tag); return Buffer.concat([d.update(x), d.final()]).toString("utf8"); }

export async function secret(name: string): Promise<string | null> {
  const { data, error } = await db.from("live_secrets").select("val, until").eq("key", name).maybeSingle();
  if (error) throw error;
  if (!data || (data.until && new Date(data.until) < new Date())) return null;
  try { return open(data.val); } catch { return null; }
}
export async function keep(name: string, val: string | null, until: Date | null = null) {
  const { error } = val === null ? await db.from("live_secrets").delete().eq("key", name) : await db.from("live_secrets").upsert({ key: name, val: seal(val), until: until?.toISOString() ?? null, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/** غلاف واحد لكل الطلبات: من غير تخزين مؤقت، والأخطاء كود بس */
export const run = (fn: (req: any, res: any) => Promise<unknown>) => async (req: any, res: any) => {
  res.setHeader("Cache-Control", "no-store");
  try { const out = await fn(req, res); if (out !== undefined && !res.headersSent) res.status(200).json(out); }
  catch (e) {
    if (res.headersSent) return;
    if (e instanceof Say) return res.status(e.status).json({ error: e.code });
    console.error("LIVE API ERROR:", (e as Error)?.message || e);
    res.status(500).json({ error: "server" });
  }
};
