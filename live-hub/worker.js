/**
 * موزّع البث المباشر (اختياري، مجاني على Cloudflare).
 * غرفة واحدة بتسأل قاعدة البيانات كل ثانية ونص، وبتوزّع الرد على كل الطلاب المفتوح عندهم الحصة في نفس اللحظة.
 * كده ألف طالب بيبقوا سؤال واحد على القاعدة بدل ألف. مفيش هنا أي مفاتيح سرية، ومفيش فيديو بيعدّي من هنا.
 */
import { DurableObject } from "cloudflare:workers";
const EVERY = 1500, MAX = 3000, KEEP = 60;
const allowed = (o) => { try { const h = new URL(o).hostname; return h === "localhost" || h === "zeyadrabie.com" || h.endsWith(".zeyadrabie.com"); } catch { return false; } };

export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/room\/([0-9a-f]{8}-[0-9a-f-]{27})$/i);
    if (!m) return new Response("live hub ok");
    if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    if (!allowed(req.headers.get("Origin") || "")) return new Response("forbidden", { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(m[1].toLowerCase())).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.key = null; this.rev = 0; this.last = 0; this.at = 0; this.busy = null; this.snap = { state: null, nums: null, comments: [] };
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(".", "."));
  }
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX) return new Response("full", { status: 503 });
    const key = new URL(req.url).pathname.split("/").pop().toLowerCase(), [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [key]);
    this.key = key;
    if (!this.snap.state) await this.ask();
    if (this.dead) server.close(4000, "ended"); else if (this.snap.state) server.send(JSON.stringify({ status: "live", rev: this.rev, ...this.snap }));
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + EVERY);
    return new Response(null, { status: 101, webSocket: client });
  }
  ask() { return (this.busy ??= this.read().finally(() => { this.busy = null; })); }
  async read() {
    if (!this.key) { const w = this.ctx.getWebSockets()[0]; this.key = w ? this.ctx.getTags(w)[0] : null; if (!this.key) return; }
    this.at = Date.now();
    let j;
    try {
      const r = await fetch(`${this.env.SUPABASE_URL}/rest/v1/rpc/live_feed`, { method: "POST", headers: { apikey: this.env.SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: this.key, p_rev: this.rev, p_after: this.last }), signal: AbortSignal.timeout(8000) });
      if (!r.ok) return; j = await r.json();
    } catch { return; }
    if (j.status !== "live") {
      this.dead = true; const t = JSON.stringify({ status: j.status });
      for (const w of this.ctx.getWebSockets()) { try { w.send(t); w.close(4000, "ended"); } catch { /* اتقفل */ } }
      return;
    }
    const news = !!j.state || !!j.comments || !!j.gone?.some((id) => this.snap.comments.some((c) => c.id === id)) || JSON.stringify(j.nums) !== JSON.stringify(this.snap.nums);
    this.rev = j.rev; if (j.state) this.snap.state = j.state; this.snap.nums = j.nums;
    if (j.gone) { const g = new Set(j.gone); this.snap.comments = this.snap.comments.filter((c) => !g.has(c.id)); }
    if (j.comments) { this.snap.comments = [...this.snap.comments, ...j.comments].slice(-KEEP); this.last = j.comments.at(-1).id; }
    if (!news) return;
    delete j.next; const t = JSON.stringify(j);
    for (const w of this.ctx.getWebSockets()) { try { w.send(t); } catch { /* اتقفل */ } }
  }
  async alarm() {
    if (this.dead || !this.ctx.getWebSockets().length) return;
    await this.ask();
    if (!this.dead) await this.ctx.storage.setAlarm(Date.now() + EVERY);
  }
  /** «p»: طالب لسه كاتب تعليق، نجيبه على طول */
  async webSocketMessage(_w, m) { if (m === "p" && Date.now() - this.at > 400) await this.ask(); }
  webSocketClose(w, code) { try { w.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* اتقفل */ } }
}
