/**
 * البث المباشر على السيرفر.
 * tick   ← من ساعة قاعدة البيانات أو من طالب عليه الدور: يبعت إشعارات الموبايل المستنية، ويبص على حالة البث على يوتيوب.
 *          مفتوح من غير دخول لأنه مبياخدش أي بيانات ومبيرجعش أي بيانات، والشغل نفسه محجوز في القاعدة فمبيتكررش.
 * push   ← الطالب بيسجّل جهازه للإشعارات
 * notify ← المستر بعت إشعار: يوصل على موبايلات الطلاب
 * answer / grade ← المستر رد على سؤال أو صحح واجب: يوصل لصاحبه | test ← الطالب بيجرّب الإشعارات على أجهزته
 * file   ← رابط مؤقت لملف الحصة | unfile / remove ← المستر بيمسح ملف أو حصة كاملة بملفاتها
 */
import { DeleteObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as webpush from "web-push"; // النسخة 4 مالهاش default
import { db, isId, run, Say, teacherOnly, whoIs } from "./_lib/server.js";
import { PROVIDERS } from "./_lib/provider.js";

let s3: S3Client | null = null;
const r2 = () => (s3 ??= new S3Client({ region: "auto", endpoint: process.env.R2_ENDPOINT!, credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! } }));
const Bucket = () => process.env.R2_BUCKET_NAME!;
const drop = (keys: string[]) => Promise.all(keys.map((Key) => r2().send(new DeleteObjectCommand({ Bucket: Bucket(), Key }))));
/** سيرفرات الإشعارات الرسمية بس */
const PUSH = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];

type Msg = { title: string; body: string; url: string; tag: string };
/** بيبعت لأجهزة، ويشيل اللي مابقتش موجودة. ttl = يفضل مستني الموبايل المقفول قد إيه بالثواني */
async function blast(m: Msg, subs: any[], ttl: number) {
  const text = JSON.stringify({ ...m, at: Date.now() }), good = new Set<number>(), dead: string[] = [];
  for (let i = 0; i < subs.length; i += 100) (await Promise.allSettled(subs.slice(i, i + 100).map((s) => webpush.sendNotification(s, text, { TTL: ttl, urgency: "high", timeout: 8000 })))).forEach((r, k) => {
    if (r.status === "fulfilled") good.add(i + k); else if ([404, 410].includes((r.reason as any)?.statusCode)) dead.push(subs[i + k].endpoint);
  });
  if (dead.length) await db.from("push_subs").delete().in("endpoint", dead);
  return good;
}
function keys() {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://www.zeyadrabie.com", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY); return true;
}
async function sendPushes() {
  if (!keys()) return;
  const { data, error } = await db.rpc("live_pushes"); if (error) throw error;
  // «بدأ دلوقتي» مالهاش لازمة بعد نص ساعة، لكن الميعاد الجديد لازم يوصل حتى لو الموبايل كان مقفول
  for (const { subs, ...m } of (data || []) as (Msg & { subs: any[] })[]) await blast(m, subs, /بدأ|شوية/.test(m.title) ? 1800 : 86400);
}
/** إشعار كتبه المستر: لكل اللي وصلهم في المنصة وعندهم جهاز مسموح. بيرجّع عدد الطلاب */
async function sendNote(id: number) {
  if (!keys()) return 0;
  const { data: n, error } = await db.from("notifications").select("id, title, content, sent_at").eq("id", id).maybeSingle(); if (error) throw error;
  if (!n) throw new Say("missing", 404);
  if (!n.sent_at || Date.now() - +new Date(n.sent_at) > 10 * 60_000) throw new Say("bad");
  const list: { student_id: number; sub: any }[] = [];
  for (let from = 0; ; from += 500) {
    const { data: r, error: e } = await db.from("notification_reads").select("student_id").eq("notification_id", id).order("id").range(from, from + 499); if (e) throw e;
    if (r?.length) { const { data: s, error: x } = await db.from("push_subs").select("student_id, sub").in("student_id", r.map((y) => y.student_id)).limit(1000); if (x) throw x; list.push(...(s || [])); }
    if (!r || r.length < 500) break;
  }
  const same = !n.title || n.title === n.content, good = await blast({ title: same ? "مستر زياد ربيع" : n.title, body: String(n.content || n.title || "").slice(0, 300), url: "/dashboard/announcements", tag: `note-${id}` }, list.map((x) => x.sub), 86400);
  return new Set(list.filter((_, i) => good.has(i)).map((x) => x.student_id)).size;
}
/** إشعار لطالب واحد على كل أجهزته */
async function toStudent(student: number, m: Msg, ttl = 86400) {
  if (!keys()) return 0;
  const { data, error } = await db.from("push_subs").select("sub").eq("student_id", student).limit(20); if (error) throw error;
  return data?.length ? (await blast(m, data.map((x) => x.sub), ttl)).size : 0;
}
const recent = (s?: string | null) => !!s && Date.now() - +new Date(s) < 10 * 60_000;
const tried = new Map<string, number>();
async function lookAtVideos() {
  const { data, error } = await db.rpc("live_due"); if (error) throw error;
  const by: Record<string, any[]> = {}; (data || []).forEach((l: any) => (by[l.provider] ??= []).push(l));
  for (const [name, list] of Object.entries(by)) {
    const p = PROVIDERS[name]; if (!p) continue;
    let seen; try { seen = await p.seen(list.map((l) => l.video_ref)); } catch (e) { if (e instanceof Say) continue; throw e; }
    for (const l of list) { const s = seen[l.video_ref]; if (!s) continue; const { error: bad } = await db.rpc("live_seen", { p_id: l.id, p_start: s.start, p_end: s.end, p_views: s.viewers }); if (bad) throw bad; }
  }
  // حصص المنصة: ميعادها جه وOBS بيبعت؟ نبدأ دي بالذات. السؤال رخيص (3 نقط)، وأمر البداية (50) مرة واحدة بس
  for (const l of data || []) {
    const p = PROVIDERS[l.provider]; if (!p || !l.managed || l.status !== "scheduled" || +new Date(l.starts_at) > Date.now()) continue;
    try { if (!(await p.health(l.video_ref)).sending) continue; await p.start(l.video_ref); } catch (e) { if (e instanceof Say) continue; throw e; }
    const { error: bad } = await db.rpc("live_seen", { p_id: l.id, p_start: new Date().toISOString(), p_end: null, p_views: null }); if (bad) throw bad;
  }
  return (data || []).length;
}

export default run(async (req) => {
  if (req.method !== "POST") throw new Say("method", 405);
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (b.do === "tick") {
    // الحالة الأول، عشان إشعار «بدأ دلوقتي» يطلع في نفس المرة
    await lookAtVideos().catch((e) => console.error("LIVE LOOK:", e?.message));
    await sendPushes().catch((e) => console.error("LIVE PUSH:", e?.message));
    return { ok: true };
  }
  if (b.do === "push") {
    const me = await whoIs(req), s = b.sub, e = s?.endpoint; let host = "";
    try { const u = new URL(e); if (u.protocol === "https:") host = u.hostname; } catch { /* مرفوض تحت */ }
    if (typeof e !== "string" || e.length > 1000 || !PUSH.some((x) => x.test(host)) || typeof s?.keys?.p256dh !== "string" || typeof s?.keys?.auth !== "string" || s.keys.p256dh.length > 200 || s.keys.auth.length > 100) throw new Say("bad");
    const { data: st } = await db.from("students").select("id").eq("auth_id", me.uid).maybeSingle(); if (!st) throw new Say("forbidden", 403);
    const { error } = await db.from("push_subs").upsert({ endpoint: e, student_id: st.id, sub: { endpoint: e, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } } }); if (error) throw error;
    return { ok: true };
  }
  if (b.do === "notify") { await teacherOnly(req); if (!Number.isSafeInteger(b.id)) throw new Say("bad"); return { students: await sendNote(b.id) }; }
  if (b.do === "answer") {
    await teacherOnly(req); if (!isId(b.id)) throw new Say("bad");
    const { data: q, error } = await db.from("lesson_questions").select("student_id, answer, answer_audio_path, answered_at, lesson_id").eq("id", b.id).maybeSingle(); if (error) throw error; if (!q || !recent(q.answered_at)) throw new Say("bad");
    return { devices: await toStudent(q.student_id, { title: "المستر رد على سؤالك", body: q.answer ? String(q.answer).slice(0, 300) : q.answer_audio_path ? "رد عليك بتسجيل صوتي، ادخل اسمعه" : "رد عليك بصورة، ادخل شوفها", url: q.lesson_id ? "/dashboard/questions?from=lesson" : "/dashboard/questions", tag: `ask-${b.id}` }) };
  }
  if (b.do === "grade") {
    await teacherOnly(req); if (!isId(b.id)) throw new Say("bad");
    const { data: h, error } = await db.from("homework_submissions").select("student_id, homework_id, grade, graded_at").eq("id", b.id).maybeSingle(); if (error) throw error; if (!h || !recent(h.graded_at)) throw new Say("bad");
    const { data: w } = await db.from("homeworks").select("title").eq("id", h.homework_id).maybeSingle();
    return { devices: await toStudent(h.student_id, { title: "الواجب بتاعك اتصحح", body: `${w?.title ? `«${w.title}» ` : ""}درجتك ${h.grade}`, url: "/dashboard/homework", tag: `hw-${b.id}` }) };
  }
  if (b.do === "test") {
    const me = await whoIs(req); if (Date.now() - (tried.get(me.uid) || 0) < 20_000) throw new Say("slow", 429); tried.set(me.uid, Date.now());
    const { data: st } = await db.from("students").select("id").eq("auth_id", me.uid).maybeSingle(); if (!st) throw new Say("forbidden", 403);
    // وقت كفاية عشان يقفل المنصة والشاشة
    await new Promise((r) => setTimeout(r, 12_000));
    return { devices: await toStudent(st.id, { title: "الإشعارات شغالة", body: "كده أي رسالة من المستر هتوصلك والمنصة مقفولة", url: "/dashboard/announcements", tag: "test" }, 3600) };
  }
  if (b.do === "file") {
    if (!isId(b.id)) throw new Say("bad");
    const me = await whoIs(req), { data: f } = await db.from("live_files").select("name, path, mime, session_id").eq("id", b.id).maybeSingle(); if (!f) throw new Say("missing", 404);
    if (!me.teacher) {
      const [{ data: s }, { data: l }] = await Promise.all([db.from("students").select("*").eq("auth_id", me.uid).maybeSingle(), db.from("live_sessions").select("*").eq("id", f.session_id).maybeSingle()]);
      if (!s || !l || !["live", "ended"].includes(l.status)) throw new Say("forbidden", 403);
      const { data: ok } = await db.rpc("live_can", { s, l }); if (!ok) throw new Say("forbidden", 403);
    }
    const ext = f.path.includes(".") ? f.path.slice(f.path.lastIndexOf(".")).toLowerCase() : "", name = f.name.toLowerCase().endsWith(ext) ? f.name : f.name + ext;
    const safe = encodeURIComponent(name).replace(/['()*]/g, (c: string) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    return { url: await getSignedUrl(r2(), new GetObjectCommand({ Bucket: Bucket(), Key: f.path, ResponseContentType: f.mime, ResponseContentDisposition: `${b.save ? "attachment" : "inline"}; filename="file${ext}"; filename*=UTF-8''${safe}` }), { expiresIn: 600 }) };
  }
  if (b.do === "unfile" || b.do === "remove") {
    await teacherOnly(req); if (!isId(b.id)) throw new Say("bad");
    const one = b.do === "unfile", { data: files, error } = await db.from("live_files").select("path").eq(one ? "id" : "session_id", b.id); if (error) throw error;
    if (!one) { const { data: l } = await db.from("live_sessions").select("status").eq("id", b.id).maybeSingle(); if (l?.status === "live") throw new Say("live_now", 409); }
    // لو ملف ماتمسحش من التخزين بنقف، فميفضلش ملف من غير صاحب
    if (files?.length) await drop(files.map((f) => f.path));
    const { error: gone } = await db.from(one ? "live_files" : "live_sessions").delete().eq("id", b.id); if (gone) throw gone;
    return { ok: true };
  }
  throw new Say("bad");
});
