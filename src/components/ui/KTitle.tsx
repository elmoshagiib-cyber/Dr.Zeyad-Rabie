/**
 * كشيدة للعناوين (فونت Thmanyah Sans بيحوّل التطويل "ـ" لكشيدة مايلة ناعمة لوحده).
 * kashida("كورسات مقترحة ليك") → بيحط تطويل في أنسب مكان (كلمة طويلة، حرف بيتوصل باللي بعده).
 * <KTitle text="..." /> → على الموبايل بكشيدة، وعلى الكمبيوتر النص زي ما هو.
 */
const DUAL = "بتثجحخسشصضطظعغفقكلمنهيئى"; // حروف بتتوصل باللي بعدها
const ARABIC = /[\u0621-\u064A]/;
const AFTER = "اأإآدذرزوؤة";

export function kashida(text: string, n = 3): string {
  if (!text || text.includes("ـ")) return text;
  const words = text.split(" ");
  let best: { w: number; i: number; score: number } | null = null;
  words.forEach((word, w) => {
    const letters = [...word];
    for (let i = 1; i < letters.length - 1; i++) {
      const ch = letters[i];
      const next = letters[i + 1];
      if (!DUAL.includes(ch) || !next || !ARABIC.test(next) || next === "ء") continue;
      // "ال" التعريف و"لا/لأ" ماينفعش يتمدوا (بيبوظ شكل الكلمة)
      if (ch === "ل" && (i === 1 || "اأإآ".includes(next))) continue;
      const prev = letters[i - 1];
      if (!ARABIC.test(prev)) continue;
      // أطول كلمة، والأحلى قبل ا/د/ر/و، وأقرب لنص الكلمة
      const score = letters.length * 10 + (AFTER.includes(next) ? 4 : 0) - Math.abs(i - (letters.length - 1) / 2);
      if (!best || score > best.score) best = { w, i, score };
    }
  });
  if (!best) return text;
  const { w, i } = best as { w: number; i: number };
  const letters = [...words[w]];
  letters.splice(i + 1, 0, "ـ".repeat(n));
  words[w] = letters.join("");
  return words.join(" ");
}

export function KTitle({ text, n = 3, mobileOnly = true }: { text: string; n?: number; mobileOnly?: boolean }) {
  if (!mobileOnly) return <>{kashida(text, n)}</>;
  return (
    <>
      <span className="max-md:hidden">{text}</span>
      <span className="md:hidden">{kashida(text, n)}</span>
    </>
  );
}

export default KTitle;
