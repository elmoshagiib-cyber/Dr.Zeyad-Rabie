/** صوت قطع الورق: بيتعمل جوه المتصفح من غير ملف صوت. طقطقة وهو بيشد، وشقة كاملة لما تتقطع */
let ac: AudioContext | null = null, paper: AudioBuffer | null = null;

/** لازم تتنده جوه ضغطة من الطالب، المتصفحات مبتسمحش بصوت قبلها */
export function wake() {
  try {
    ac ||= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ac.state === "suspended") ac.resume().catch(() => {});
  } catch { /* المتصفح مفيهوش صوت */ }
}
/** خشخشة ألياف: ضوضاء متقطعة بنبضات عشوائية، مش هسهسة ناعمة */
export function fibre(ctx: BaseAudioContext) {
  const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0);
  let grain = 0, left = 0;
  for (let i = 0; i < n; i++) { if (left-- <= 0) { left = 20 + Math.random() * 190; grain = Math.random() < 0.34 ? 0.12 : 0.35 + Math.random() * 0.65; } d[i] = (Math.random() * 2 - 1) * grain; }
  return b;
}
export function rip(ctx: BaseAudioContext, buf: AudioBuffer, at: number, dur: number, vol: number, from: number, to: number) {
  const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; hp.type = "highpass"; hp.frequency.value = 750; bp.type = "bandpass"; bp.Q.value = 0.75;
  bp.frequency.setValueAtTime(from, at); bp.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur * 0.25)); g.gain.setValueAtTime(vol, at + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(hp).connect(bp).connect(g).connect(ctx.destination);
  s.start(at, Math.random() * (buf.duration - dur - 0.05), dur + 0.03);
}
const play = (dur: number, vol: number, from: number, to: number, wait = 0) => { if (!ac || ac.state !== "running") return; paper ||= fibre(ac); rip(ac, paper, ac.currentTime + wait, dur, vol, from, to); };
/** p من 0 لـ 1: كل ما يشد أكتر الصوت بيعلى */
export const crackle = (p: number) => play(0.06, 0.22 + p * 0.34, 1300 + p * 1400, 1900 + p * 1600);
export const snap = () => { play(0.26, 0.62, 2100, 5200); play(0.07, 0.3, 900, 500, 0.24); };
/** المقص: شقة واحدة بطول الورقة */
export const slice = () => play(0.36, 0.42, 1500, 4300);
