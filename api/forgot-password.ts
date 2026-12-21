import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/forgot-password  { phone }
 * بيبعت رابط تغيير الباسورد على إيميل الطالب من غير ما يكشف الإيميل.
 * الرد دايمًا واحد (عشان محدش يعرف الرقم مسجل ولا لأ).
 */
const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PHONE_RE = /^01[0125][0-9]{8}$/;
const REDIRECT_TO = "https://www.zeyadrabie.com/reset-password";

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!PHONE_RE.test(phone)) {
      return res.status(400).json({ error: "رقم الهاتف غير صحيح" });
    }

    // نفس عداد المحاولات بتاع الدخول عشان محدش يغرق إيميل حد برسايل
    const { data: allowed } = await admin.rpc("check_login_allowed", { p_phone: phone });
    if (allowed === false) {
      return res.status(429).json({ error: "محاولات كثيرة، حاول بعد 15 دقيقة" });
    }
    await admin.rpc("record_failed_login", { p_phone: phone });

    const { data: student } = await admin
      .from("students")
      .select("email")
      .eq("phone", phone)
      .limit(1)
      .maybeSingle();

    if (student?.email) {
      await admin.auth.resetPasswordForEmail(student.email, { redirectTo: REDIRECT_TO });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(200).json({ ok: true });
  }
}
