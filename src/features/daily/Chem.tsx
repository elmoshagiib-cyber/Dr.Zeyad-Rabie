/** المعادلات بتتكتب صح لوحدها: H2SO4 و C₆H₆ أرقامها تحت، و Fe2+ و Cu²⁺ و 10²³ فوق، والاتجاه من الشمال لليمين */
const SUB = "₀₁₂₃₄₅₆₇₈₉", SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const TOKEN = /([A-Z(][A-Za-z0-9₀-₉()⁰¹²³⁴-⁹⁺⁻]*(?:[+-](?![A-Za-z0-9]))?|[\d.]+ × 10[⁰¹²³⁴-⁹]+)/;
const plain = (c: string) => [...c].map((n) => (SUB.includes(n) ? SUB.indexOf(n) : SUP.includes(n) ? SUP.indexOf(n) : n === "⁺" ? "+" : n === "⁻" || n === "-" ? "−" : n)).join("");
function parts(x: string): [string, "" | "sub" | "sup"][] {
  if (x.includes("×")) return x.split(/([⁰¹²³⁴-⁹]+)/).map((c, i) => [plain(c), i % 2 ? "sup" : ""]);
  // Fe2+ عنصر لوحده: الرقم شحنة مش عدد ذرات
  const ion = /^([A-Z][a-z]?)(\d*[+-])$/.exec(x); if (ion) return [[ion[1], ""], [plain(ion[2]), "sup"]];
  return x.split(/([\d₀-₉]+|[⁰¹²³⁴-⁹⁺⁻]+|[+-]$)/).filter(Boolean).map((c) => [plain(c), /^[\d₀-₉]/.test(c) ? "sub" : /^[⁰¹²³⁴-⁹⁺⁻+-]/.test(c) ? "sup" : ""]);
}
export const Chem = ({ t }: { t: string }) => (
  <>{t.split(TOKEN).map((x, i) => (i % 2 === 0 ? x : (
    <bdi key={i} dir="ltr" className="inline-block" style={{ fontFamily: "'Geist Variable', Arial, sans-serif" }}>
      {parts(x).map(([c, k], j) => (k === "sub" ? <sub key={j} className="text-[.68em]">{c}</sub> : k === "sup" ? <sup key={j} className="text-[.68em]">{c}</sup> : c))}
    </bdi>
  )))}</>
);
