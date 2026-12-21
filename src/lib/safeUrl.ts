/**
 * حماية من روابط خبيثة (زي javascript: أو data:) في أي لينك جاي من الداتابيز
 * (ملفات الواجبات، روابط الدروس، فيديو المقدمة...)
 * بيسمح بس بـ http / https أو مسار داخلي يبدأ بـ "/".
 */
export function safeUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** يفتح اللينك في تاب جديدة لو آمن بس */
export function openSafe(url?: string | null) {
  const safe = safeUrl(url);
  if (safe) window.open(safe, "_blank", "noopener,noreferrer");
}
