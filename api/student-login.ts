import { createClient } from "@supabase/supabase-js";

/**
 * POST /api/student-login  { phone, password }
 * تسجيل دخول الطالب برقم الهاتف على السيرفر:
 * - الإيميل المرتبط بالرقم ما بيوصلش للمتصفح خالص
 * - عداد المحاولات الفاشلة بيتطبق هنا (5 محاولات ثم قفل 15 دقيقة)
 */
const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PHONE_RE = /^01[0125][0-9]{8}$/;
const GENERIC_ERROR = "رقم الهاتف أو كلمة المرور غير صحيحة";

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!PHONE_RE.test(phone) || !password || password.length > 200) {
      return res.status(400).json({ error: GENERIC_ERROR });
    }

    const { data: allowed } = await admin.rpc("check_login_allowed", { p_phone: phone });
    if (allowed === false) {
      return res.status(429).json({
        error: "تم إيقاف الدخول مؤقتًا بسبب محاولات كثيرة خاطئة، حاول بعد 15 دقيقة",
      });
    }

    const { data: student } = await admin
      .from("students")
      .select("email")
      .eq("phone", phone)
      .limit(1)
      .maybeSingle();

    if (!student?.email) {
      await admin.rpc("record_failed_login", { p_phone: phone });
      return res.status(401).json({ error: GENERIC_ERROR });
    }

    // عميل منفصل لتسجيل الدخول عشان الجلسة ما تتخزنش على السيرفر
    const authClient = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await authClient.auth.signInWithPassword({
      email: student.email,
      password,
    });

    if (error || !data.session) {
      await admin.rpc("record_failed_login", { p_phone: phone });
      return res.status(401).json({ error: GENERIC_ERROR });
    }

    await admin.from("login_attempts").delete().eq("phone", phone);

    return res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch {
    return res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
  }
}
