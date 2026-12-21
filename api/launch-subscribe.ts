import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/launch-subscribe
 * بيحفظ اشتراك الإشعارات (PushSubscription) بتاع الطالب في جدول launch_subscribers
 */
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

// سيرفرات الإشعارات الرسمية بس (Chrome / Firefox / Edge / Safari)
// عشان محدش يملا الجدول بلينكات عشوائية
const PUSH_HOSTS = [
  /(^|\.)fcm\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
  /(^|\.)push\.apple\.com$/,
];

function isPushEndpoint(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const sub = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    const endpoint = sub?.endpoint;
    const p256dh = sub?.keys?.p256dh;
    const auth = sub?.keys?.auth;

    if (
      typeof endpoint !== "string" ||
      !isPushEndpoint(endpoint) ||
      endpoint.length > 1000 ||
      typeof p256dh !== "string" ||
      typeof auth !== "string" ||
      p256dh.length > 200 ||
      auth.length > 100
    ) {
      return res.status(400).json({ error: "Invalid subscription" });
    }

    const { error } = await supabase.from("launch_subscribers").upsert(
      {
        endpoint,
        subscription: { endpoint, keys: { p256dh, auth } },
        user_agent: String(req.headers["user-agent"] || "").slice(0, 300),
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return res.status(500).json({ error: "Could not save subscription" });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(400).json({ error: "Bad request" });
  }
}
