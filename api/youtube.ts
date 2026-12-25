/**
 * ربط يوتيوب والتحكم فيه. كل حاجة هنا للمستر بس.
 * GET  ?code&state  ← جوجل بترجّع المستر هنا بعد الموافقة
 * POST { do, ... }  ← أوامر لوحة المستر
 */
import { createHash, randomBytes } from "node:crypto";
import { db, isId, keep, run, Say, secret, teacherOnly } from "./_lib/server.js";
import { PROVIDERS, type Plan } from "./_lib/provider.js";
import { checkLink, configured, connectUrl, disconnect, finishConnect, obsKey } from "./_lib/youtube.js";

/** الرابط ده لازم يبقى مكتوب بالحرف في Google Cloud، فبنسمح بدومينات المنصة بس */
const home = (req: any) => { const h = String(req.headers["x-forwarded-host"] || req.headers.host || ""); return /^(www\.|admin\.)?zeyadrabie\.com$/.test(h) ? `https://${h}` : /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h) ? `http://${h}` : "https://admin.zeyadrabie.com"; };
const back = (req: any) => `${home(req)}/api/youtube`;
const box = (s: string) => `state:${createHash("sha256").update(s).digest("hex")}`;

async function row(id: unknown) {
  if (!isId(id)) throw new Say("bad");
  const { data, error } = await db.from("live_sessions").select("id, title, details, starts_at, minutes, status, provider, video_ref, managed").eq("id", id).maybeSingle();
  if (error) throw error; if (!data) throw new Say("missing", 404);
  const p = PROVIDERS[data.provider]; if (!p) throw new Say("bad");
  return { l: data as Plan & { id: string; status: string; provider: string; video_ref: string | null; managed: boolean }, p };
}
const patch = async (id: string, v: object) => { const { error } = await db.from("live_sessions").update(v).eq("id", id); if (error) throw error; };

export default run(async (req, res) => {
  if (req.method === "GET") {
    const to = (q: string) => { res.writeHead(302, { Location: `${home(req)}/instructor/live?tab=setup&${q}` }); res.end(); }, { code, state, error } = req.query || {};
    if (error || typeof code !== "string" || typeof state !== "string") return to(`yt=${error === "access_denied" ? "denied" : "failed"}`);
    // الطلب لازم يكون بدأ من لوحة المستر من أقل من 10 دقايق، وبيتستعمل مرة واحدة
    if (!(await secret(box(state)))) return to("yt=expired");
    await keep(box(state), null);
    try { await finishConnect(code, back(req)); } catch (e) { return to(`yt=${e instanceof Say ? e.code : "failed"}`); }
    return to("yt=ok");
  }
  if (req.method !== "POST") throw new Say("method", 405);
  const me = await teacherOnly(req), b = req.body || {};
  switch (b.do) {
    case "status": { const { data } = await db.from("live_settings").select("channel").eq("one", true).maybeSingle(); return { configured: configured(), channel: configured() ? data?.channel ?? null : null, redirect: back(req) }; }
    case "connect": { if (!configured()) throw new Say("not_configured", 409); const s = randomBytes(32).toString("base64url"); await keep(box(s), me.uid, new Date(Date.now() + 10 * 60_000)); return { url: connectUrl(back(req), s) }; }
    case "disconnect": await disconnect(); return { ok: true };
    case "key": return await obsKey();
    case "check": if (typeof b.video !== "string" || !/^[\w-]{11}$/.test(b.video)) throw new Say("bad"); return await checkLink(b.video);
    case "create": { const { l, p } = await row(b.id); if (l.video_ref) return { video: l.video_ref }; const { video } = await p.create(l); try { await patch(l.id, { video_ref: video, managed: true, auto_status: true }); } catch (e) { await p.cancel(video).catch(() => {}); throw e; } return { video }; }
    case "update": { const { l, p } = await row(b.id); if (l.managed && l.video_ref) await p.update(l.video_ref, l); return { ok: true }; }
    case "start": { const { l, p } = await row(b.id); if (l.managed && l.video_ref) await p.start(l.video_ref); return { ok: true }; }
    case "end": { const { l, p } = await row(b.id); if (l.managed && l.video_ref) await p.end(l.video_ref); return { ok: true }; }
    case "cancel": { const { l, p } = await row(b.id); if (l.managed && l.video_ref && l.status !== "live") { await p.cancel(l.video_ref); await patch(l.id, { video_ref: null, managed: false, auto_status: false }); } return { ok: true }; }
    case "health": { const { l, p } = await row(b.id); if (!l.managed || !l.video_ref) return { managed: false }; return { managed: true, ...(await p.health(l.video_ref)) }; }
    case "erase": { const { l, p } = await row(b.id); if (l.status !== "ended" || !l.video_ref) throw new Say("bad"); await p.erase(l.video_ref); await patch(l.id, { video_gone: true, video_ref: null }); return { ok: true }; }
    default: throw new Say("bad");
  }
});
