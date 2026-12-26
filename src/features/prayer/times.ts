/**
 * مواقيت الصلاة في مصر: بتتحسب على الجهاز نفسه من مكان الشمس، بطريقة هيئة المساحة المصرية
 * (الفجر 19.5 والعشا 17.5 تحت الأفق، والعصر على مذهب الشافعي). مفيش خدمة خارجية ولا نت.
 */
export type Prayer = { k: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha"; name: string; at: number };
const PLACE: Record<string, [number, number]> = {
  "القاهرة": [30.04, 31.24], "الجيزة": [30.01, 31.21], "الإسكندرية": [31.2, 29.92], "الدقهلية": [31.04, 31.38], "البحر الأحمر": [27.26, 33.81], "البحيرة": [31.03, 30.47], "الفيوم": [29.31, 30.84], "الغربية": [30.79, 31.0], "الإسماعيلية": [30.6, 32.27], "المنوفية": [30.55, 31.01], "المنيا": [28.11, 30.75], "القليوبية": [30.46, 31.18], "الوادي الجديد": [25.44, 30.55], "السويس": [29.97, 32.55], "أسوان": [24.09, 32.9], "أسيوط": [27.18, 31.18], "بني سويف": [29.07, 31.1], "بورسعيد": [31.26, 32.3], "دمياط": [31.42, 31.81], "الشرقية": [30.59, 31.5], "جنوب سيناء": [28.24, 33.62], "كفر الشيخ": [31.11, 30.94], "مطروح": [31.35, 27.24], "الأقصر": [25.69, 32.64], "قنا": [26.16, 32.72], "شمال سيناء": [31.13, 33.8], "سوهاج": [26.56, 31.69],
};
const R = Math.PI / 180, sin = (d: number) => Math.sin(d * R), cos = (d: number) => Math.cos(d * R), tan = (d: number) => Math.tan(d * R), acos = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) / R;
/** ميل الشمس وفرق الساعة الشمسية بالساعات */
function sun(jd: number) {
  const d = jd - 2451545, g = 357.529 + 0.98560028 * d, q = 280.459 + 0.98564736 * d, l = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) / R / 15; let eq = q / 15 - ra; eq = ((((eq + 12) % 24) + 24) % 24) - 12;
  return { dec: Math.asin(sin(e) * sin(l)) / R, eq };
}
/** مواقيت يوم (بتوقيت القاهرة) كأوقات حقيقية، فالتوقيت الصيفي بيتظبط لوحده */
export function prayers(day: string, gov?: string | null): Prayer[] {
  const [lat, lng] = PLACE[(gov || "").trim().replace(/^محافظة /, "")] || PLACE["القاهرة"], base = Date.parse(`${day}T00:00:00Z`), jd = base / 864e5 + 2440587.5;
  const at = (guess: number, f: (dec: number) => number) => { let h = guess; for (let i = 0; i < 3; i++) { const { dec, eq } = sun(jd + h / 24); h = 12 - eq - lng / 15 + f(dec); } return base + Math.round(h * 60) * 6e4; };
  const low = (a: number) => (dec: number) => acos((-sin(a) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / 15;
  const asr = (dec: number) => { const a = Math.atan(1 / (1 + tan(Math.abs(lat - dec)))) / R; return acos((sin(a) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / 15; };
  return [{ k: "fajr", name: "الفجر", at: at(3, (d) => -low(19.5)(d)) }, { k: "dhuhr", name: new Date(base).getUTCDay() === 5 ? "الجمعة" : "الضهر", at: at(10, () => 1 / 60) }, { k: "asr", name: "العصر", at: at(13, asr) }, { k: "maghrib", name: "المغرب", at: at(15, low(0.833)) }, { k: "isha", name: "العشا", at: at(17, low(17.5)) }];
}
export const cairoDay = (t = Date.now()) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
/** الصلاة اللي وقتها دخل من شوية (دقايق)، لو فيه */
export const prayerNow = (gov?: string | null, within = 20): Prayer | null => { const t = Date.now(); return prayers(cairoDay(t), gov).find((p) => t >= p.at && t < p.at + within * 6e4) || null; };
export const hour = (t: number) => new Date(t).toLocaleTimeString("ar-EG-u-nu-latn", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" });
