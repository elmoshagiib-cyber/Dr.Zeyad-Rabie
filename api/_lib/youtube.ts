/**
 * يوتيوب: ربط القناة مرة واحدة (OAuth)، وبعدها إنشاء البث وجدولته وإنهاؤه ومسح تسجيله.
 * الفيديو بيروح من OBS ليوتيوب على طول، مفيش أي حاجة بتعدّي على سيرفر المنصة.
 */
import { db, keep, Say, secret } from "./server.js";
import type { Provider, Plan, Seen } from "./provider.js";

const ID = () => process.env.GOOGLE_CLIENT_ID || "", SECRET = () => process.env.GOOGLE_CLIENT_SECRET || "";
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth", TOKEN = "https://oauth2.googleapis.com/token", API = "https://www.googleapis.com/youtube/v3";
const SCOPE = "https://www.googleapis.com/auth/youtube", STREAM = "منصة الكيميائي";
export const configured = () => !!ID() && !!SECRET();
export const connectUrl = (redirect: string, state: string) => `${AUTH}?${new URLSearchParams({ client_id: ID(), redirect_uri: redirect, response_type: "code", scope: SCOPE, access_type: "offline", prompt: "consent", state })}`;

let hot: { t: string; until: number; of: string } | null = null;
async function form(body: Record<string, string>) {
  const r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: ID(), client_secret: SECRET(), ...body }) });
  return { ok: r.ok, j: (await r.json().catch(() => ({}))) as any };
}
async function token() {
  if (!configured()) throw new Say("not_configured", 409);
  const refresh = await secret("yt_refresh");
  if (!refresh) throw new Say("not_connected", 409);
  if (hot && hot.of === refresh && hot.until > Date.now()) return hot.t;
  const { ok, j } = await form({ grant_type: "refresh_token", refresh_token: refresh });
  if (!ok) {
    // المستر شال الصلاحية من جوجل، أو التوكن انتهى: نفصل بهدوء ونطلب ربط من جديد
    if (j.error === "invalid_grant") { await keep("yt_refresh", null); await db.from("live_settings").update({ channel: null }).eq("one", true); throw new Say("reconnect", 409); }
    throw new Say("youtube", 502);
  }
  hot = { t: j.access_token, until: Date.now() + (Number(j.expires_in || 3600) - 120) * 1000, of: refresh };
  return hot.t;
}
/** أسباب يوتيوب اللي المستر يقدر يحلها بنفسه */
const WHY: Record<string, string> = { liveStreamingNotEnabled: "live_off", livePermissionBlocked: "live_off", quotaExceeded: "quota", rateLimitExceeded: "quota", userRequestsExceedRateLimit: "quota", invalidScheduledStartTime: "bad_time", scheduledStartTimeRequired: "bad_time", invalidTransition: "transition", redundantTransition: "same", errorStreamInactive: "no_signal", videoNotFound: "gone", liveBroadcastNotFound: "gone", insufficientPermissions: "scope", forbidden: "scope", invalidEmbedSetting: "no_embed" };
async function call(method: string, path: string, q: Record<string, string>, body?: unknown): Promise<any> {
  const r = await fetch(`${API}/${path}?${new URLSearchParams(q)}`, { method, headers: { Authorization: `Bearer ${await token()}`, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return null;
  const j: any = await r.json().catch(() => ({}));
  if (r.ok) return j;
  if (r.status === 401) hot = null;
  const why = j?.error?.errors?.[0]?.reason || "";
  console.error("YOUTUBE:", r.status, why, j?.error?.message);
  throw new Say(WHY[why] || "youtube", 502);
}

/** بعد موافقة المستر على صفحة جوجل */
export async function finishConnect(code: string, redirect: string) {
  const { ok, j } = await form({ grant_type: "authorization_code", code, redirect_uri: redirect });
  if (!ok || !j.refresh_token) throw new Say("youtube", 502);
  if (!String(j.scope || "").split(" ").includes(SCOPE)) throw new Say("scope", 400);
  await keep("yt_refresh", j.refresh_token); hot = null;
  const me = (await call("GET", "channels", { part: "snippet", mine: "true" }))?.items?.[0];
  if (!me) { await keep("yt_refresh", null); throw new Say("no_channel", 400); }
  const channel = { id: me.id, title: me.snippet.title, pic: me.snippet.thumbnails?.default?.url || null };
  const { error } = await db.from("live_settings").update({ channel }).eq("one", true); if (error) throw error;
  return channel;
}
export async function disconnect() {
  const t = await secret("yt_refresh");
  if (t) await fetch(`https://oauth2.googleapis.com/revoke?${new URLSearchParams({ token: t })}`, { method: "POST" }).catch(() => {});
  await keep("yt_refresh", null); await keep("yt_stream", null); hot = null;
  await db.from("live_settings").update({ channel: null }).eq("one", true);
}

/** قناة بث واحدة ثابتة: OBS بيتظبط عليها مرة واحدة، وكل حصة جديدة بتتوصل بيها */
async function stream(): Promise<{ id: string; server: string; key: string }> {
  const read = (s: any) => ({ id: s.id, server: s.cdn.ingestionInfo.rtmpsIngestionAddress || s.cdn.ingestionInfo.ingestionAddress, key: s.cdn.ingestionInfo.streamName });
  const id = await secret("yt_stream");
  if (id) { const s = (await call("GET", "liveStreams", { part: "id,cdn", id }))?.items?.[0]; if (s) return read(s); }
  const s = await call("POST", "liveStreams", { part: "id,snippet,cdn,contentDetails" }, { snippet: { title: STREAM }, cdn: { frameRate: "variable", ingestionType: "rtmp", resolution: "variable" }, contentDetails: { isReusable: true } });
  await keep("yt_stream", s.id);
  return read(s);
}
export const obsKey = async () => { const { server, key } = await stream(); return { server, key }; };

const snippet = (p: Plan) => ({ title: p.title.replace(/[<>]/g, "").slice(0, 100), description: (p.details || "").replace(/[<>]/g, "").slice(0, 4500), scheduledStartTime: new Date(Math.max(+new Date(p.starts_at), Date.now() + 60_000)).toISOString() });
// البداية من المنصة مش من يوتيوب (live.ts وغرفة التحكم): كل الحصص على نفس مفتاح OBS، فلو سبناها ليوتيوب فتح OBS كان هيبدأ كل الحصص الجاية مرة واحدة.
// ومبنقفلش لوحدنا: النت لو قطع دقيقة الحصة تكمّل. القفل بزرار «إنهاء الحصة»
const details = (embed: boolean) => ({ enableAutoStart: false, enableAutoStop: false, enableDvr: true, recordFromStart: true, ...(embed ? { enableEmbed: true } : {}), latencyPreference: "low", monitorStream: { enableMonitorStream: false, broadcastStreamDelayMs: 0 } });
const life = async (id: string) => (await call("GET", "liveBroadcasts", { part: "status,contentDetails", id }))?.items?.[0];

export const youtube: Provider = {
  async seen(ids) {
    const out: Record<string, Seen> = {};
    for (let i = 0; i < ids.length; i += 50) for (const v of (await call("GET", "videos", { part: "liveStreamingDetails", id: ids.slice(i, i + 50).join(",") }))?.items || []) {
      const d = v.liveStreamingDetails || {}; out[v.id] = { start: d.actualStartTime || null, end: d.actualEndTime || null, viewers: d.concurrentViewers ? Number(d.concurrentViewers) : null };
    }
    return out;
  },
  async create(p) {
    const s = await stream(), body = (embed: boolean) => ({ snippet: snippet(p), status: { privacyStatus: "unlisted", selfDeclaredMadeForKids: false }, contentDetails: details(embed) });
    let b: any;
    try { b = await call("POST", "liveBroadcasts", { part: "id,snippet,contentDetails,status" }, body(true)); }
    catch (e) { if (!(e instanceof Say) || e.code !== "no_embed") throw e; b = await call("POST", "liveBroadcasts", { part: "id,snippet,contentDetails,status" }, body(false)); }
    try { await call("POST", "liveBroadcasts/bind", { part: "id,contentDetails", id: b.id, streamId: s.id }); }
    catch (e) { await call("DELETE", "liveBroadcasts", { id: b.id }).catch(() => {}); throw e; }
    return { video: b.id };
  },
  async update(video, p) { await call("PUT", "liveBroadcasts", { part: "id,snippet" }, { id: video, snippet: snippet(p) }); },
  async start(video) {
    const s = (await life(video))?.status?.lifeCycleStatus;
    if (!s) throw new Say("gone", 404);
    if (s === "live" || s === "liveStarting") return;
    try { await call("POST", "liveBroadcasts/transition", { part: "id,status", id: video, broadcastStatus: "live" }); } catch (e) { if (!(e instanceof Say) || e.code !== "same") throw e; }
  },
  async end(video) {
    const s = (await life(video))?.status?.lifeCycleStatus;
    if (!s || s === "complete" || s === "revoked") return;
    // حصة اتقفلت من غير ما OBS يبعت: مفيش حاجة تتنهي على يوتيوب، فبنشيل الموعد الفاضي
    if (s !== "live" && s !== "liveStarting" && s !== "testing") { await call("DELETE", "liveBroadcasts", { id: video }).catch(() => {}); return; }
    try { await call("POST", "liveBroadcasts/transition", { part: "id,status", id: video, broadcastStatus: "complete" }); } catch (e) { if (!(e instanceof Say) || e.code !== "same") throw e; }
  },
  async cancel(video) { try { await call("DELETE", "liveBroadcasts", { id: video }); } catch (e) { if (!(e instanceof Say) || e.code !== "gone") throw e; } },
  async erase(video) { try { await call("DELETE", "videos", { id: video }); } catch (e) { if (!(e instanceof Say) || e.code !== "gone") throw e; } },
  async health(video) {
    const b = await life(video), sid = b?.contentDetails?.boundStreamId;
    if (!b) throw new Say("gone", 404);
    const [s, v] = await Promise.all([sid ? call("GET", "liveStreams", { part: "status", id: sid }) : null, call("GET", "videos", { part: "liveStreamingDetails", id: video })]);
    const st = s?.items?.[0]?.status, n = v?.items?.[0]?.liveStreamingDetails?.concurrentViewers;
    return { sending: st?.streamStatus === "active", life: b.status.lifeCycleStatus, quality: st?.healthStatus?.status || null, viewers: n ? Number(n) : null };
  },
};

/** رابط اتحط بالإيد: موجود؟ وينفع يتعرض جوه المنصة؟ من غير أي مفتاح */
export async function checkLink(video: string) {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`).catch(() => null);
  if (!r) return { ok: null };
  const j: any = r.ok ? await r.json().catch(() => ({})) : null;
  return r.ok ? { ok: true, title: j?.title, by: j?.author_name } : { ok: false, why: r.status === 401 || r.status === 403 ? "private" : "missing" };
}
