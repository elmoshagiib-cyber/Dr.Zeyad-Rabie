/** تجهيز البث: ربط القناة، دليل OBS خطوة بخطوة، والموزّع اللحظي للأعداد الكبيرة */
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowSquareOutBold, PiCaretDownBold, PiCheckBold, PiCheckCircleFill, PiCopyBold, PiEyeBold, PiEyeSlashBold, PiLinkBreakBold, PiPlugsConnectedFill, PiWarningCircleFill, PiYoutubeLogoFill } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { api, say } from "@/features/live/store";
import { ask, Av, Bones, Btn, Card, EASE, Fail, Field, Tag } from "@/features/instructor/ui/kit";
import type { useYt } from "./data";

const copy = (t: string, m = "اتنسخ") => navigator.clipboard.writeText(t).then(() => toast.success(m), () => toast.error("النسخ مانفعش"));
const Copy = ({ v, label, hide }: { v: string; label: string; hide?: boolean }) => { const [on, set] = useState(!hide); return <div className="ip-in flex items-center gap-2 rounded-[18px] p-2 pr-4"><span className="min-w-0 flex-1"><span className="is-m block text-[14px] font-bold leading-[1.5]">{label}</span><bdi dir="ltr" className="block select-all truncate text-right text-[15.500px] font-black tracking-wide">{on ? v : "•".repeat(22)}</bdi></span>{hide && <Btn small I={on ? PiEyeSlashBold : PiEyeBold} label={on ? "اخفيه" : "اظهره"} onClick={() => set(!on)} />}<Btn small I={PiCopyBold} label={`انسخ ${label}`} onClick={() => copy(v)} /></div>; };
const Out = ({ to, children }: { to: string; children: ReactNode }) => <a href={to} target="_blank" rel="noopener noreferrer" className="ip-pri inline-flex items-center gap-1 font-black underline underline-offset-4">{children}<PiArrowSquareOutBold size={15} /></a>;
const K = ({ children }: { children: string }) => <bdi dir="ltr" className="su-k mx-0.5 inline-block rounded-[9px] px-2 text-[15px] font-black leading-[1.7]">{children}</bdi>;

const Tap = ({ v }: { v: string }) => <button type="button" onClick={() => copy(v)} title="دوس عشان تنسخها" className="su-k mx-0.5 inline-flex items-center gap-1.5 rounded-[9px] px-2 text-[15px] font-black leading-[1.7]"><bdi dir="ltr">{v}</bdi><PiCopyBold size={15} /></button>;

/** الخطوات اللي اتعملت بتفضل متعلّمة على الجهاز ده */
const DONE = "live-setup";
const readDone = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(DONE) || "[]")); } catch { return new Set<string>(); } };
type Step = { id: string; t: string; s: string; body: ReactNode };
function Steps({ list }: { list: Step[] }) {
  const [done, setDone] = useState(readDone), [open, setOpen] = useState(() => list.find((x) => !readDone().has(x.id))?.id || "");
  const mark = (id: string) => { const s = new Set(done); if (!s.delete(id)) { s.add(id); setOpen(list[list.findIndex((x) => x.id === id) + 1]?.id || ""); } setDone(s); try { localStorage.setItem(DONE, JSON.stringify([...s])); } catch { /* مش مهم */ } };
  return <ol className="space-y-2">{list.map((x, i) => { const on = open === x.id, ok = done.has(x.id); return (
    <li key={x.id} className="ip-in overflow-hidden rounded-[24px]"><button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : x.id)} className="flex w-full items-center gap-4 p-4 text-right"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[18px] font-black ${ok ? "bg-[#1E9A64] text-white" : "bg-[#EACD2C] text-[#17112B]"}`}>{ok ? <PiCheckBold size={20} /> : i + 1}</span><span className="min-w-0 flex-1"><b className="block text-[17.500px] font-black leading-[1.6]">{x.t}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{x.s}</span></span><PiCaretDownBold size={18} className={`shrink-0 transition-transform ${on ? "rotate-180" : ""}`} /></button>
      <AnimatePresence initial={false}>{on && <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden"><div className="su-b px-4 pb-4 md:pr-[76px]">{x.body}<Btn small tone={ok ? "soft" : "pri"} onClick={() => mark(x.id)} className="mt-4">{ok ? "لسه مخلصتهاش" : "خلّصتها"}</Btn></div></motion.div>}</AnimatePresence></li>); })}</ol>;
}

function ObsKey({ ready }: { ready: boolean }) {
  const [k, set] = useState<{ server: string; key: string } | null>(null), [busy, setBusy] = useState(false);
  const get = async () => { setBusy(true); try { set(await api("youtube", { do: "key" })); } catch (e) { toast.error(say(e)); } finally { setBusy(false); } };
  if (!ready) return <p>من <Out to="https://studio.youtube.com/channel/UC/livestreaming">صفحة البث في يوتيوب</Out> هتلاقي <K>Stream key</K>، انسخه وحطه في OBS.</p>;
  return k ? <div className="mt-2 space-y-2"><Copy label="Server" v={k.server} /><Copy label="Stream Key" v={k.key} hide /><p className="ip-hot !text-[15px]">المفتاح ده زي الباسورد: اللي معاه يقدر يبث على قناتك. ماتبعتهوش لحد ومتظهروش في الشاشة.</p></div> : <Btn small tone="pri" disabled={busy} onClick={get} className="mt-1">{busy ? "بنجيبه من يوتيوب" : "هات مفتاح البث"}</Btn>;
}

export function Setup({ y }: { y: ReturnType<typeof useYt> }) {
  const { yt, bad, load, set } = y, [busy, setBusy] = useState(false), [hub, setHub] = useState<string | null>(null), [saved, setSaved] = useState(""), on = !!yt?.channel;
  useEffect(() => { supabase.from("live_settings").select("hub_url").maybeSingle().then(({ data }) => { setHub(data?.hub_url || ""); setSaved(data?.hub_url || ""); }); }, []);
  const connect = async () => { setBusy(true); try { const { url } = await api<{ url: string }>("youtube", { do: "connect" }); window.location.assign(url); } catch (e) { toast.error(say(e)); setBusy(false); } };
  const off = async () => { if (!yt || !(await ask({ t: "تفصل قناة يوتيوب؟", s: "الحصص اللي اتعملت هتفضل زي ما هي، بس الحالة مش هتتحدّث لوحدها.", yes: "افصلها", bad: true }))) return; try { await api("youtube", { do: "disconnect" }); set({ ...yt, channel: null }); toast.success("القناة اتفصلت"); } catch (e) { toast.error(say(e)); } };
  const saveHub = async () => {
    const u = (hub || "").trim().replace(/\/+$/, ""); if (u && !/^https:\/\/[\w.-]+$/.test(u)) return void toast.error("العنوان لازم يبدأ بـ https://");
    if (u) { try { const r = await fetch(u); if (!(await r.text()).includes("live hub")) throw 0; } catch { return void toast.error("مفيش موزّع على العنوان ده"); } }
    const { data, error } = await supabase.from("live_settings").update({ hub_url: u || null }).eq("one", true).select("one"); if (error || !data?.length) return void toast.error("ماتحفظش"); setSaved(u); toast.success(u ? "الموزّع شغال من أول حصة جاية" : "الموزّع اتقفل");
  };
  const steps: Step[] = [
    { id: "yt", t: "فعّل البث على القناة", s: "يوتيوب بياخد لحد 24 ساعة", body: <p>ادخل <Out to="https://www.youtube.com/features">إعدادات ميزات القناة</Out> وأكّد رقم الموبايل، وبعدها افتح <Out to="https://www.youtube.com/live_dashboard">صفحة البث</Out> ودوس تفعيل.</p> },
    { id: "obs", t: "نزّل OBS ووصّله بالقناة", s: "البرنامج اللي بتبث منه، ومجاني", body: <><p>نزّله من <Out to="https://obsproject.com/download">الموقع الرسمي</Out>. افتح <K>Settings</K> وبعدها <K>Stream</K>، واختار <K>YouTube - RTMPS</K> ودوس <K>Use Stream Key</K> وحط المفتاح ده. جودة <K>1280x720</K> كفاية للشرح.</p><ObsKey ready={on} /></> },
    { id: "scene", t: "ضيف الشاشة والكاميرا والمايك", s: "بيفضلوا محفوظين لكل الحصص", body: <><p>من مربع <K>Sources</K> دوس + وضيف:</p><ul><li><K>Window Capture</K> لبرنامج الشرح بس، عشان رسايلك متظهرش للطلاب.</li><li><K>Video Capture Device</K> للكاميرا، وصغّرها في ركن.</li><li><K>Audio Input Capture</K> للمايك.</li></ul></> },
    { id: "auto", t: "خلّي OBS يبث لوحده أول ما يتفتح", s: "بتوفّر دوسة في كل حصة", body: <p>كليك يمين على أيقونة OBS على سطح المكتب، وبعدها <K>Properties</K>، وفي آخر خانة <K>Target</K> سيب مسافة وحط <Tap v="--startstreaming" />. {on ? "الطلاب مش هيشوفوا حاجة قبل ميعاد الحصة." : "اعمل الخطوة دي بعد ما تربط القناة، عشان من غير الربط البث ممكن يبدأ على يوتيوب على طول."}</p> },
  ];
  const day: [string, string][] = on ? [["افتح OBS", "قبلها بعشر دقايق"], ["اشرح", "الحصة بتبدأ عند الطلاب في ميعادها لوحدها"], ["دوس «إنهاء الحصة»", "من غرفة التحكم، وبعدها اقفل OBS"]] : [["دوس Start Streaming", "في OBS"], ["دوس «ابدأ الحصة»", "من غرفة التحكم"], ["دوس «إنهاء الحصة»", "وبعدها اقفل OBS"]];
  return (
    <div className="space-y-4">
      <Card title="ربط قناة يوتيوب" side={yt && <Tag tone={on ? "good" : "warn"}>{on ? "متوصلة" : "مش متوصلة"}</Tag>}>
        {bad ? <Fail again={load} /> : !yt ? <Bones n={1} /> : on ? <div className="ip-in flex flex-wrap items-center gap-4 rounded-[24px] p-4"><Av name={yt.channel!.title} pic={yt.channel!.pic} size={54} /><span className="min-w-[160px] flex-1"><b className="block text-[18px] font-black leading-[1.6]">{yt.channel!.title}</b><span className="is-m block text-[15px] font-bold leading-[1.7]">البث بيتعمل ويبدأ ويتقفل لوحده مع كل حصة</span></span><Btn small I={PiLinkBreakBold} onClick={off}>افصلها</Btn></div>
          : yt.configured ? <div className="flex flex-wrap items-center gap-x-6 gap-y-4"><p className="min-w-[230px] flex-1 text-[16.500px] font-bold leading-[1.9]">دوس على الزرار واختار حساب القناة ووافق. لو ظهرتلك صفحة «Google hasn’t verified this app» دي طبيعية لأن التطبيق خاص بيك: دوس <K>Advanced</K> وبعدها <K>Go to</K>.</p><Btn tone="pri" I={PiYoutubeLogoFill} disabled={busy} onClick={connect}>{busy ? "بنفتح جوجل" : "اربط القناة"}</Btn></div>
          : <div className="space-y-3"><p className="flex items-start gap-3 text-[16.500px] font-bold leading-[1.9]"><PiWarningCircleFill size={24} className="mt-1 shrink-0 text-[#EACD2C]" /><span>الربط التلقائي محتاج مفتاحين مجانيين من جوجل يتحطوا في إعدادات الموقع مرة واحدة، وده شغل المبرمج. لحد ما يتحطوا، كل حاجة شغالة بالرابط اليدوي: اعمل البث من يوتيوب وحط رابطه في المنصة.</span></p><Copy label="العنوان المطلوب في Google Cloud (Authorized redirect URI)" v={yt.redirect} /></div>}
      </Card>
      <Card title="يوم الحصة"><ol className="grid gap-2 md:grid-cols-3">{day.map(([a, b], i) => <li key={a} className="ip-in flex items-center gap-3.5 rounded-[22px] p-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EACD2C] text-[18px] font-black text-[#17112B]">{i + 1}</span><span className="min-w-0"><b className="block text-[17px] font-black leading-[1.6]">{a}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{b}</span></span></li>)}</ol><p className="is-m mt-3 text-[15.500px] font-bold leading-[1.8]">لو النت قطع في النص متقلقش، افتح OBS تاني والحصة هتكمّل.</p></Card>
      <Card title="تجهيز الجهاز، مرة واحدة بس"><Steps list={steps} /></Card>
      <Card title="لو الحصة هتعدّي 300 طالب" side={<Tag tone={saved ? "good" : "mute"}>{saved ? "شغال" : "اختياري"}</Tag>}><p className="mb-3 text-[16px] font-bold leading-[1.9]">الموزّع اللحظي خدمة صغيرة مجانية على Cloudflare بتوصّل التعليقات لكل الطلاب في نفس اللحظة من غير ضغط على قاعدة البيانات. من غيره التعليقات بتوصل بعد كام ثانية لما العدد يكبر. المبرمج بيركّبه مرة واحدة من فولدر <K>live-hub</K> ويحط عنوانه هنا.</p><form onSubmit={(e) => { e.preventDefault(); saveHub(); }} className="flex flex-wrap items-end gap-2.5"><div className="min-w-[230px] flex-1"><Field label="عنوان الموزّع"><input dir="ltr" value={hub ?? ""} onChange={(e) => setHub(e.target.value)} placeholder="https://alkemiaei-live.name.workers.dev" className="ip-inp text-left" /></Field></div><Btn tone="pri" type="submit" I={PiPlugsConnectedFill} disabled={hub === null || hub.trim() === saved}>احفظ</Btn></form>{saved && <p className="ip-good mt-2 flex items-center gap-1.5 text-[15px] font-black"><PiCheckCircleFill size={18} /> الطلاب بيتوصلوا بيه</p>}</Card>
      <style>{`.su-k { background: var(--card); } .ip-card > p .su-k, .ip-card > div > p .su-k, .ip-card span .su-k { background: var(--in); } .su-b { font-size: 16.5px; font-weight: 700; line-height: 1.95; } .su-b ul { list-style: none; } .su-b li { position: relative; padding-right: 20px; margin-top: 6px; } .su-b li::before { content: ""; position: absolute; right: 2px; top: .8em; width: 8px; height: 8px; border-radius: 50%; background: #6323E6; } html.dark .su-b li::before { background: #EACD2C; } .su-b .ip-in { background: var(--card); }`}</style>
    </div>
  );
}
