/** كلام تشجيع قصير بيظهر بين الأقواس تحت اسم الطالب، وكل مرة يفتح الصفحة بتيجي جملة غير اللي قبلها */
const ANY = [
  "درس واحد النهارده هيفرق معاك في آخر السنة",
  "الكيميا بتتفهم مش بتتحفظ، وإنت قدّها",
  "ابدأ بعشر دقايق بس، والباقي هييجي لوحده",
  "غلطة وإنت بتذاكر أحسن من غلطة في الامتحان",
  "الدرجة النهائية بتيجي من مذاكرة كل يوم",
  "كل تفاعل محتاج طاقة عشان يبدأ، وإنت كمان",
  "اللي صعب عليك النهارده هتحلّه بسهولة بكرة",
  "افهم الفكرة مرة، وحلّ عليها مية مسألة",
  "خطوة صغيرة كل يوم زي العامل الحفّاز، بتسرّع اللي بعدها",
  "محدش اتولد شاطر في الكيميا، كلهم ذاكروا",
  "كمّل، إنت أقرب للي عايزه من ما تتخيّل",
  "المجهود زي الطاقة: مبيضيعش، بيتحوّل لدرجات",
];
const WORK = [
  "خلّص اللي عليك بدري وارتاح بقلب مطمّن",
  "حاجة ورا حاجة، وهتلاقي اللي عليك خلص",
  "اللي تخلّصه دلوقتي مش هيستنّاك بالليل",
];
const DONE = [
  "خلّصت اللي عليك، شغل جامد",
  "إنت سابق بخطوة، خليك كده",
  "اللي عليك خلص، راجع درس بتحبّه",
];
const KEY = "cheer-n";
let picked: number | null = null;
/** رقم الزيارة: ثابت طول ما الصفحة مفتوحة، وبيزيد واحد في المرة اللي بعدها */
function visit() {
  if (picked !== null) return picked;
  let n = Math.floor(Math.random() * ANY.length);
  try { const old = localStorage.getItem(KEY); if (old !== null) n = Number(old) + 1 || 0; localStorage.setItem(KEY, String(n)); } catch { /* مش مهم */ }
  return (picked = n);
}
export const nextCheer = () => { picked = null; };
/** left: عدد الحاجات اللي عليه، و null لو لسه منعرفش */
export function cheer(left: number | null): string {
  const n = visit();
  // مرة من كل تلاتة الجملة بتبقى على حسب اللي وراه
  if (left !== null && n % 3 === 2) { const l = left ? WORK : DONE; return l[Math.floor(n / 3) % l.length]; }
  return ANY[(n - Math.floor(n / 3)) % ANY.length];
}
/** الحروف اللي بتطلع لفوق أو تنزل تحت السطر، عشان الاسم يقرب من اللي فوقه وتحته من غير فراغ */
export const tall = (s: string) => /[اأإآلكطظ]/.test(s);
/** 2: حرف ديله طويل زي الياء والحاء، 1: نازل شوية، 0: على السطر */
export const deep = (s: string) => (/[جحخعغيىئ]$/.test(s) ? 2 : /[روزؤ]|[منسشصضقل]$/.test(s) ? 1 : 0);
/** الجملة على سطرين قد بعض، عشان القوس التاني يقفل جنب الكلام على طول */
export function lines(t: string): string[] {
  const w = t.split(" "); let best = 1, gap = Infinity;
  for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length) - (/[،:]$/.test(w[i - 1]) ? 6 : 0); if (d < gap) { gap = d; best = i; } }
  return [w.slice(0, best).join(" "), w.slice(best).join(" ")];
}
