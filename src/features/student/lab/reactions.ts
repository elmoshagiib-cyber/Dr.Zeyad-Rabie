/** تفاعلات المختبر الافتراضي: كل فلز مع الميه ومع حمض الهيدروكلوريك المخفف */
export type Mode = "water" | "acid";
export type Metal = { s: string; n: number; name: string; color: string; float?: boolean };
export const METALS: Metal[] = [
  { s: "Na", n: 11, name: "صوديوم", color: "#C9CBD1", float: true },
  { s: "K", n: 19, name: "بوتاسيوم", color: "#B9BCC6", float: true },
  { s: "Li", n: 3, name: "ليثيوم", color: "#D5D7DC", float: true },
  { s: "Mg", n: 12, name: "ماغنسيوم", color: "#DADCE0" },
  { s: "Ca", n: 20, name: "كالسيوم", color: "#CFCDC6" },
  { s: "Zn", n: 30, name: "خارصين", color: "#A9B4C2" },
  { s: "Fe", n: 26, name: "حديد", color: "#7E8188" },
  { s: "Cu", n: 29, name: "نحاس", color: "#C9793F" },
  { s: "Rb", n: 37, name: "روبيديوم", color: "#BDB9C4" },
  { s: "Cs", n: 55, name: "سيزيوم", color: "#D8C27A" },
];

/** life: بيخلص في كام ثانية، fizz: فقاعات في الثانية، heat: بيسخّن كام درجة */
export type Reaction = { eq: string; text: string; life: number; fizz: number; heat: number; flame?: string; dart?: boolean; boom?: boolean; milky?: boolean; tint?: string; hot?: number };
const R: Record<string, Reaction> = {
  "Li-water": { eq: "2Li + 2H₂O → 2LiOH + H₂", text: "بيطفو ويفور بهدوء، ويطلع هيدروجين. أهدى فلزات الأقلاء.", life: 9, fizz: 16, heat: 10 },
  "Na-water": { eq: "2Na + 2H₂O → 2NaOH + H₂", text: "حرارة التفاعل سيّحته كورة بتجري على وش الميه، وممكن الهيدروجين يولّع.", life: 6.5, fizz: 34, heat: 20, flame: "#F59E0B", dart: true },
  "K-water": { eq: "2K + 2H₂O → 2KOH + H₂", text: "أنشط من الصوديوم: الهيدروجين ولّع على طول بلهب بنفسجي فاتح.", life: 4.5, fizz: 44, heat: 28, flame: "#B794F6", dart: true },
  "Rb-water": { eq: "2Rb + 2H₂O → 2RbOH + H₂", text: "انفجار. كل ما ننزل في مجموعة الأقلاء النشاط بيزيد.", life: 0.7, fizz: 60, heat: 35, flame: "#C084FC", boom: true },
  "Cs-water": { eq: "2Cs + 2H₂O → 2CsOH + H₂", text: "انفجار أول ما لمس الميه. من أنشط الفلزات في الجدول.", life: 0.25, fizz: 60, heat: 40, flame: "#A78BFA", boom: true },
  "Ca-water": { eq: "Ca + 2H₂O → Ca(OH)₂ + H₂", text: "غطس وفوّر، والميه اتعكّرت لأن هيدروكسيد الكالسيوم قليل الذوبان.", life: 8, fizz: 26, heat: 14, milky: true },
  "Mg-water": { eq: "Mg + 2H₂O → Mg(OH)₂ + H₂", text: "الميه السخنة خلّته يتفاعل ببطء. في الباردة مكانش بيحصل حاجة تقريبًا.", life: 16, fizz: 8, heat: 4, hot: 70 },
  "Li-acid": { eq: "2Li + 2HCl → 2LiCl + H₂", text: "أسرع بكتير من الميه، لأن الحمض مليان أيونات هيدروجين.", life: 4, fizz: 40, heat: 22 },
  "Na-acid": { eq: "2Na + 2HCl → 2NaCl + H₂", text: "عنيف جدًا، والناتج كلوريد صوديوم: ملح الطعام.", life: 2.2, fizz: 60, heat: 32, flame: "#F59E0B", dart: true },
  "K-acid": { eq: "2K + 2HCl → 2KCl + H₂", text: "انفجار، والناتج كلوريد بوتاسيوم.", life: 0.6, fizz: 60, heat: 36, flame: "#B794F6", boom: true },
  "Rb-acid": { eq: "2Rb + 2HCl → 2RbCl + H₂", text: "انفجار أعنف من البوتاسيوم.", life: 0.4, fizz: 60, heat: 38, flame: "#C084FC", boom: true },
  "Cs-acid": { eq: "2Cs + 2HCl → 2CsCl + H₂", text: "انفجار فوري.", life: 0.2, fizz: 60, heat: 42, flame: "#A78BFA", boom: true },
  "Ca-acid": { eq: "Ca + 2HCl → CaCl₂ + H₂", text: "فوران سريع، والمحلول فضل رايق لأن كلوريد الكالسيوم بيذوب.", life: 4, fizz: 46, heat: 22 },
  "Mg-acid": { eq: "Mg + 2HCl → MgCl₂ + H₂", text: "فوران قوي وسخونية. في الميه الباردة كان واقف ما بيتفاعلش.", life: 5.5, fizz: 42, heat: 20 },
  "Zn-acid": { eq: "Zn + 2HCl → ZnCl₂ + H₂", text: "فقاعات هيدروجين منتظمة. دي الطريقة المشهورة لتحضيره في المعمل.", life: 11, fizz: 18, heat: 8 },
  "Fe-acid": { eq: "Fe + 2HCl → FeCl₂ + H₂", text: "تفاعل بطيء، والمحلول بيميل للأخضر الفاتح من أيونات الحديد الثنائي.", life: 15, fizz: 8, heat: 4, tint: "#A9D6A0" },
};
export const TOTAL = Object.keys(R).length;
export const reactionOf = (m: string, mode: Mode): Reaction | undefined => R[`${m}-${mode}`];

/** ليه مفيش تفاعل */
export function noReaction(m: string, mode: Mode): string {
  if (m === "Cu") return mode === "acid" ? "النحاس بعد الهيدروجين في السلسلة الكهروكيميائية، فميقدرش يطرده من الحمض." : "النحاس مبيتفاعلش مع الميه، وعشان كده بيتعمل منه مواسير.";
  if (m === "Mg") return "الماغنسيوم تقريبًا مبيتفاعلش مع الميه الباردة. ولّع الموقد لحد 70 درجة وشوف.";
  return m === "Fe" ? "الحديد مبيتفاعلش بسرعة مع الميه الباردة، بس بيصدّي ببطء مع الهوا والرطوبة. جرّبه في الحمض." : "الخارصين مبيتفاعلش مع الميه الباردة. جرّبه في الحمض.";
}
