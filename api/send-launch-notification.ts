import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";

/**
 * GET/POST /api/send-launch-notification
 * بيبعت إشعار الافتتاح لكل المشتركين، وبعدها بيمسحهم (إشعار مرة واحدة بس).
 *
 * - بيشتغل لوحده يوم الافتتاح عن طريق Vercel Cron (vercel.json)
 * - ممكن تشغّله يدوي: لازم Header  Authorization: Bearer <CRON_SECRET>
 * - مش هيبعت أي حاجة قبل ميعاد الافتتاح (إلا لو بعت ?force=1 مع نفس الـ secret)
 */

const OPEN_AT = new Date("2027-01-01T00:00:00+02:00").getTime();

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || "mailto:admin@example.com",
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

export default async function handler(req: any, res: any) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const force = req.query?.force === "1";
  if (Date.now() < OPEN_AT && !force) {
    return res.status(200).json({ skipped: true, reason: "before launch" });
  }

  const payload = JSON.stringify({
    title: "المنصة فتحت!",
    body: "منصة مستر زياد ربيع رجعت بنسخة جديدة — والمراجعات النهائية لتالتة ثانوي مستنياك.",
    url: "/",
    tag: "zr-launch",
  });

  let sent = 0;
  let failed = 0;
  const done: string[] = [];
  const pageSize = 500;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("launch_subscribers")
      .select("endpoint, subscription")
      .range(from, from + pageSize - 1);

    if (error) return res.status(500).json({ error: "DB error", sent, failed });
    if (!data || data.length === 0) break;

    const results = await Promise.allSettled(
      data.map((row: any) => webpush.sendNotification(row.subscription, payload, { TTL: 60 * 60 * 24 }))
    );

    results.forEach((r, i) => {
      const endpoint = data[i].endpoint;
      if (r.status === "fulfilled") {
        sent++;
        done.push(endpoint);
      } else {
        failed++;
        const code = (r.reason as any)?.statusCode;
        if (code === 404 || code === 410) done.push(endpoint); // اشتراك منتهي
      }
    });

    if (data.length < pageSize) break;
  }

  // امسح اللي اتبعتلهم أو اللي اشتراكهم منتهي، عشان الإشعار ما يتكررش
  for (let i = 0; i < done.length; i += 200) {
    await supabase.from("launch_subscribers").delete().in("endpoint", done.slice(i, i + 200));
  }

  return res.status(200).json({ sent, failed });
}
