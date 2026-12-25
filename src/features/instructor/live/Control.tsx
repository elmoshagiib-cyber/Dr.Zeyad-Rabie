/** غرفة التحكم: المعاينة والتعليقات والطلاب والتصويت والملفات في شاشة واحدة، وقبل البداية قايمة تأكيد */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowBendUpLeftBold, PiBroadcastFill, PiChatCircleSlashBold, PiChatCircleTextFill, PiCheckBold, PiHandPalmFill, PiPaperPlaneTiltFill, PiPencilSimpleBold, PiProhibitBold, PiPushPinBold, PiStopFill, PiTrashBold, PiUserBold, PiXBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { match, useStudents, type Stu } from "@/features/instructor/layout/students";
import { ask, Btn, Card, Chips, Empty, num, Search, shortG, Stats, Switch, Tag, Who } from "@/features/instructor/ui/kit";
import { Blank, Countdown, LiveStyle, Notes, OnAir, Pin } from "@/features/live/bits";
import { Player } from "@/features/live/player";
import { api, hms, rpc, say, tick, useNow, useRoom, type Note } from "@/features/live/store";
import { patchRow, type Row, type Yt } from "./data";
import { FileBox } from "./FileBox";
import { PollBox, type LP } from "./PollBox";

type Seat = { id: number; on: boolean; hand: number; muted: boolean; comments: number; room: number; watch: number };
type Health = { managed: boolean; sending?: boolean; life?: string; quality?: string | null; viewers?: number | null };
const QUALITY: Record<string, string> = { good: "الإشارة ممتازة", ok: "الإشارة كويسة", bad: "الإشارة ضعيفة، قلل جودة OBS", noData: "OBS مش بيبعت" };

/** اللي المنصة تعرفه بيتعلّم لوحده، والباقي لازم المستر يتأكد منه بنفسه */
const MANUAL: [string, string, string][] = [["mic", "المايك", "اتكلمت وشريط الصوت في OBS بيتحرك"], ["screen", "الشاشة", "المذكرة أو السلايدات باينة في OBS والخط واضح"], ["quiet", "الإشعارات", "إشعارات الجهاز والموبايل مقفولة"], ["net", "النت والشاحن", "النت بسلك لو ينفع، واللابتوب على الشاحن"]];
function Checklist({ r, yt, h, students, onEdit }: { r: Row; yt: Yt | null; h: Health | null; students: number; onEdit: () => void }) {
  const key = `live-check:${r.id}`, [on, setOn] = useState<string[]>(() => { try { return JSON.parse(sessionStorage.getItem(key) || "[]"); } catch { return []; } });
  const flip = (k: string) => { const v = on.includes(k) ? on.filter((x) => x !== k) : [...on, k]; setOn(v); try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* مش مهم */ } };
  const auto: [string, string, boolean | null][] = [["رابط البث", r.video_ref ? (r.managed ? "المنصة عملته على قناتك" : "موجود") : "لسه ناقص، ومن غيره الحصة مش هتبدأ", !!r.video_ref], ["الطلاب", students ? `${num(students)} طالب في ${shortG(r.grade)}` : "مفيش طلاب في الصف ده", students > 0], ...(r.managed ? [["OBS", h?.sending ? QUALITY[h.quality || ""] || "بيبعت" : "دوس Start Streaming في OBS", h ? !!h.sending : null] as [string, string, boolean | null]] : [["بداية البث", yt?.channel ? "هتتعرف لوحدها من يوتيوب" : "هتبدأها بزرار «ابدأ الحصة»", true] as [string, string, boolean]])];
  const left = auto.filter((x) => !x[2]).length + MANUAL.filter((x) => !on.includes(x[0])).length;
  return <Card title="قبل ما تبدأ" side={<Tag tone={left ? "warn" : "good"}>{left ? `فاضل ${left}` : "كله تمام"}</Tag>}>
    <ul className="grid gap-2 lg:grid-cols-2">{auto.map(([t, s, ok]) => <li key={t} className="ip-in flex items-center gap-3.5 rounded-[20px] p-3.5"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ok ? "bg-[#1E9A64] text-white" : "bg-[#EACD2C] text-[#17112B]"}`}>{ok ? <PiCheckBold size={18} /> : <b className="text-[18px] font-black">!</b>}</span><span className="min-w-0 flex-1"><b className="block text-[16.500px] font-black leading-[1.5]">{t}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{s}</span></span>{t === "رابط البث" && !ok && <Btn small onClick={onEdit}>حطه</Btn>}</li>)}
      {MANUAL.map(([k, t, s]) => { const ok = on.includes(k); return <li key={k}><button type="button" role="checkbox" aria-checked={ok} onClick={() => flip(k)} className="ip-in flex h-full w-full items-center gap-3.5 rounded-[20px] p-3.5 text-right"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${ok ? "bg-[#1E9A64] text-white" : "ck-off"}`}>{ok && <PiCheckBold size={18} />}</span><span className="min-w-0"><b className="block text-[16.500px] font-black leading-[1.5]">{t}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{s}</span></span></button></li>; })}</ul>
    <p className="is-m mt-3 text-[15px] font-bold">المايك والشاشة والنت المنصة مش بتشوفهم، فاتأكد منهم بنفسك ودوس عليهم.</p><style>{`.ck-off { box-shadow: inset 0 0 0 2.5px var(--m); }`}</style></Card>;
}

function Chat({ r, room, mute, load }: { r: Row; room: ReturnType<typeof useRoom>; mute: (id: number, on: boolean) => void; load: () => void }) {
  const [t, setT] = useState(""), [re, setRe] = useState<Note | null>(null), [busy, setBusy] = useState(false), [open, setOpen] = useState(0), box = useRef<HTMLInputElement>(null), on = room.state?.comments_on ?? r.comments_on;
  const send = async () => { const v = t.trim(); if (!v || busy) return; setBusy(true); try { if (!(await rpc<number | null>("live_say", { p_id: r.id, p_body: v, p_reply: re?.id ?? null }))) throw 0; setT(""); setRe(null); room.poke(); } catch { toast.error("ماتبعتش، جرّب تاني"); } finally { setBusy(false); box.current?.focus(); } };
  const pin = async (id: number | null) => { try { await patchRow(r.id, { pinned: id }); room.poke(); } catch { toast.error("ماتحفظش"); } };
  const del = async (n: Note) => { const { data, error } = await supabase.from("live_comments").update({ gone_at: new Date().toISOString() }).eq("id", n.id).select("id"); if (error || !data?.length) return void toast.error("ماتمسحش"); room.poke(); };
  const flip = async () => { try { await patchRow(r.id, { comments_on: !on }); room.poke(); load(); toast.success(on ? "التعليقات اتقفلت عند الطلاب" : "التعليقات اتفتحت"); } catch { toast.error("ماتحفظش"); } };
  const acts = (n: Note) => { const B = (I: typeof PiPushPinBold, l: string, f: () => void, bad?: boolean) => <button key={l} type="button" aria-label={l} title={l} onClick={() => { setOpen(0); f(); }} className={`flex h-10 w-10 items-center justify-center rounded-full ${bad ? "ip-hot" : ""}`}><I size={18} /></button>; return <span className={`ct-acts flex shrink-0 items-center rounded-full ${open === n.id ? "ct-on" : ""}`}>{n.s && B(PiArrowBendUpLeftBold, "رد", () => { setRe(n); box.current?.focus(); })}{B(PiPushPinBold, "ثبّته", () => pin(n.id))}{n.s && B(PiProhibitBold, "امنعه من التعليق", async () => { if (await ask({ t: `تمنع ${n.n} من التعليق؟`, s: "هيفضل يتفرج عادي، وتقدر ترجّعه من قايمة الطلاب.", yes: "امنعه", bad: true })) mute(n.s!, true); })}{B(PiTrashBold, "امسحه", () => del(n), true)}</span>; };
  return (
    <section className="ip-card ct flex min-h-0 flex-col overflow-hidden rounded-[28px]"><header className="flex shrink-0 items-center gap-3 px-4 pb-1 pt-4"><h2 className="flex-1 text-[20px] font-black">التعليقات</h2><span className="is-m text-[15px] font-bold">{on ? "مفتوحة" : "مقفولة"}</span><Switch on={on} set={flip} label="التعليقات" /></header>
      <Pin p={room.state?.pin || null} onOff={() => pin(null)} />
      <div className="lv ct-list flex min-h-0 flex-1 flex-col" onClick={(e) => { const li = (e.target as HTMLElement).closest("li"); if (!li || (e.target as HTMLElement).closest("button")) return; const i = [...li.parentElement!.children].indexOf(li); setOpen(open === room.notes[i]?.id ? 0 : room.notes[i]?.id || 0); }}><Notes list={room.notes} menu={acts} teacher empty={<Blank t="لسه مفيش تعليقات" s={r.status === "live" ? "كلام الطلاب هيظهر هنا لحظة بلحظة" : "هتفتح مع بداية الحصة"} />} /></div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="shrink-0 p-3">{re && <p className="ip-in mb-2 flex items-center gap-2 rounded-[16px] py-1.5 pl-1.5 pr-4 text-[15px] font-bold"><span className="min-w-0 flex-1 truncate">رد على {re.n}: {re.b}</span><button type="button" onClick={() => setRe(null)} aria-label="إلغاء الرد" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"><PiXBold size={15} /></button></p>}
        <label className="ip-field flex h-[52px] items-center rounded-full pl-1.5 pr-5"><input ref={box} data-raw="" value={t} onChange={(e) => setT(e.target.value)} maxLength={400} disabled={r.status !== "live"} placeholder={re ? "اكتب ردك" : "اكتب للطلاب"} aria-label="اكتب للطلاب" className="is-raw h-full min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none" /><button type="submit" disabled={!t.trim() || busy} aria-label="ابعت" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6323E6] text-white disabled:opacity-40"><PiPaperPlaneTiltFill size={19} /></button></label></form>
      <style>{`.ct { height: 560px; } .ct-list .lv-card, .ct-list { --lc: transparent; } .ct-acts { display: none; background: var(--in); } .ct-on { display: flex; } @media (hover: hover) { .lv-note:hover .ct-acts { display: flex; } } @media (min-width: 1100px) { .ct { height: auto; position: sticky; top: 16px; max-height: calc(100dvh - 150px); min-height: 520px; } }`}</style>
    </section>
  );
}

export function Control({ r, yt, load, onEdit }: { r: Row; yt: Yt | null; load: () => void; onEdit: () => void }) {
  const navigate = useNavigate(), all = useStudents(), t = useNow(), live = r.status === "live";
  const [key, setKey] = useState<{ k: string; hub: string | null } | null>(null), room = useRoom(live && key ? key.k : null, key?.hub, true), [data, setData] = useState<{ seats: Seat[]; polls: LP[] } | null>(null), [h, setH] = useState<Health | null>(null), [tab, setTab] = useState<"who" | "poll" | "files">("who"), [q, setQ] = useState(""), [nf, setNf] = useState(r.files), [busy, setBusy] = useState("");
  useEffect(() => { Promise.all([supabase.from("live_sessions").select("feed_key").eq("id", r.id).single(), supabase.from("live_settings").select("hub_url").maybeSingle()]).then(([a, b]) => a.data && setKey({ k: a.data.feed_key, hub: b.data?.hub_url || null })); }, [r.id]);
  const seats = useCallback(async () => { try { const x = await rpc<{ seats: number[][]; polls: LP[] }>("live_room", { p_id: r.id }); setData({ seats: x.seats.map(([id, on, hand, muted, comments, rm, watch]) => ({ id, on: !!on, hand, muted: !!muted, comments, room: rm, watch })), polls: x.polls }); } catch { /* المرة الجاية */ } }, [r.id]);
  const many = (data?.seats.length || 0) > 300;
  useEffect(() => { if (!live) return; seats(); const i = setInterval(() => { if (!document.hidden) seats(); }, many ? 12000 : 4000); return () => clearInterval(i); }, [live, seats, many]);
  useEffect(() => { if (room.over) load(); }, [room.over]); // eslint-disable-line react-hooks/exhaustive-deps
  // قريب من الميعاد: نسأل يوتيوب عن OBS، وأول ما البث يطلع بنبدأ الحصة عند الطلاب لوحدها
  const near = live || +new Date(r.starts_at) - t < 60 * 60000;
  useEffect(() => { if (!r.managed || !near) return; let on = true; const f = () => { if (document.hidden) return; api<Health>("youtube", { do: "health", id: r.id }).then(async (x) => { if (!on) return; setH(x); if (!live && x.sending && x.life === "live") { await rpc("live_set", { p_id: r.id, p_do: "start" }); tick(); load(); } }).catch(() => {}); }; f(); const i = setInterval(f, live ? 30000 : 12000); return () => { on = false; clearInterval(i); }; }, [r.id, r.managed, near, live]); // eslint-disable-line react-hooks/exhaustive-deps
  const by = useMemo(() => new Map((all || []).map((s) => [s.id, s])), [all]), size = (all || []).filter((s) => s.grade === r.grade && !s.is_blocked).length, online = room.nums.on || data?.seats.filter((s) => s.on).length || 0, hands = (data?.seats || []).filter((s) => s.on && s.hand).sort((a, b) => a.hand - b.hand);
  const list = (data?.seats || []).map((s) => ({ ...s, st: by.get(s.id) })).filter((s) => !q || (s.st && match(s.st as Stu, q))).sort((a, b) => Number(b.on) - Number(a.on) || (a.hand || 9e12) - (b.hand || 9e12) || (a.st?.full_name || "").localeCompare(b.st?.full_name || "", "ar"));
  const mute = async (id: number, on: boolean) => { const { data: d, error } = await supabase.from("live_attendance").update({ muted: on, ...(on ? { hand_at: null } : {}) }).eq("session_id", r.id).eq("student_id", id).select("student_id"); if (error || !d?.length) return void toast.error("ماتحفظش"); toast.success(on ? "اتمنع من التعليق" : "رجع يعلّق"); seats(); };
  const down = async (id: number) => { await supabase.from("live_attendance").update({ hand_at: null }).eq("session_id", r.id).eq("student_id", id); seats(); };
  const start = async () => {
    if (!r.video_ref) { toast("حط رابط البث الأول"); return onEdit(); }
    if (r.managed && h && !h.sending) return void toast.error("OBS لسه مبيبعتش. دوس Start Streaming الأول");
    if (!(await ask({ t: "تبدأ الحصة دلوقتي؟", s: "الطلاب هيوصلهم إشعار وهيقدروا يدخلوا على طول.", yes: "ابدأ" }))) return;
    setBusy("start"); try { if (r.managed) await api("youtube", { do: "start", id: r.id }).catch((e) => toast.error(say(e))); await rpc("live_set", { p_id: r.id, p_do: "start" }); tick(); toast.success("انت على الهوا"); await load(); } catch (e) { toast.error(say(e)); } finally { setBusy(""); }
  };
  const end = async () => {
    if (!(await ask({ t: "تنهي الحصة؟", s: `هتتقفل عند كل الطلاب والتعليقات هتتمسح، وتقرير الحضور هيتحفظ.${r.managed ? " والبث على يوتيوب هيتقفل كمان." : ""}`, yes: "انهيها", bad: true }))) return;
    setBusy("end"); try { let warn = ""; if (r.managed) await api("youtube", { do: "end", id: r.id }).catch((e) => { warn = say(e); }); await rpc("live_set", { p_id: r.id, p_do: "end" }); toast.success("الحصة خلصت، والتقرير جاهز"); if (warn) toast.error(`البث على يوتيوب ماتقفلش: ${warn}. اقفله من يوتيوب`, { duration: 9000 }); else if (!r.managed) toast("اقفل البث من OBS ويوتيوب كمان", { duration: 7000 }); await load(); } catch (e) { toast.error(say(e)); } finally { setBusy(""); }
  };
  const slow = async (v: string) => { try { await patchRow(r.id, { slow_secs: Number(v) }); room.poke(); load(); } catch { toast.error("ماتحفظش"); } };
  const cut = live && h?.managed && h.sending === false;
  return (
    <div className="space-y-4">
      <div className="ip-card flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[28px] p-3 pr-5">
        {live ? <><OnAir big /><b className="text-[25px] font-black tabular-nums" aria-label="المدة">{hms((t - +new Date(r.started_at || r.starts_at)) / 1000)}</b></> : <><b className="text-[18px] font-black">{+new Date(r.starts_at) > t ? "لسه مابدأتش" : "ميعادها جه"}</b></>}
        {h?.managed && <Tag tone={h.sending ? (h.quality === "bad" ? "warn" : "good") : "bad"}>{h.sending ? QUALITY[h.quality || ""] || "OBS بيبعت" : "OBS مش بيبعت"}</Tag>}
        <span className="mr-auto flex flex-wrap gap-2"><Btn I={PiPencilSimpleBold} onClick={onEdit}>عدّل</Btn>{live ? <Btn tone="bad" I={PiStopFill} disabled={!!busy} onClick={end}>{busy ? "بنقفل" : "إنهاء الحصة"}</Btn> : <Btn tone="pri" I={PiBroadcastFill} disabled={!!busy} onClick={start}>{busy ? "بنبدأ" : "ابدأ الحصة"}</Btn>}</span>
      </div>
      {cut && <p role="alert" className="rounded-[24px] bg-[#EACD2C] px-5 py-4 text-[16.500px] font-black leading-[1.7] text-[#17112B]">OBS وقف يبعت. لو النت قطع شغّله تاني والحصة هتكمّل عند الطلاب، ولو خلصت دوس «إنهاء الحصة».</p>}
      {!live && <Checklist r={r} yt={yt} h={h} students={size} onEdit={onEdit} />}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(330px,.62fr)]">
        <div className="min-w-0 space-y-4">
          <div className="relative aspect-video w-full overflow-hidden rounded-[28px] bg-black">{r.video_ref ? <Player provider={r.provider} video={r.video_ref} title={r.title} muted /> : <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white">{+new Date(r.starts_at) > t && <Countdown to={r.starts_at} />}<b className="text-[17px] font-black">المعاينة هتظهر بعد ما تحط الرابط</b></span>}</div>
          {live && <p className="is-m px-2 text-[15px] font-bold leading-[1.7]">المعاينة من غير صوت ومتأخرة كام ثانية عن كلامك، وده طبيعي في يوتيوب.</p>}
          {live && <Stats items={[{ k: "جوه دلوقتي", v: num(online), s: `من ${num(size)}` }, { k: "أعلى عدد", v: num(Math.max(r.peak, online)) }, { k: "دخلوا", v: num(data?.seats.length || 0) }, ...(h?.viewers ? [{ k: "على يوتيوب", v: num(h.viewers) }] : [])]} />}
          <Card><Chips value={tab} onChange={setTab} items={[["who", "الطلاب", live ? online : undefined], ["poll", "سؤال وتصويت", data?.polls.length || undefined], ["files", "الملفات", nf || undefined]]} className="mb-4" />
            {tab === "files" ? <FileBox sid={r.id} onN={setNf} /> : tab === "poll" ? (live ? <PollBox sid={r.id} list={data?.polls || []} load={() => { seats(); room.poke(); }} /> : <Empty t="الأسئلة وقت الحصة" s="أول ما تبدأ تقدر تسأل وتشوف الإجابات لحظة بلحظة" />)
              : !live ? <Empty t="لسه محدش دخل" s={r.reminders ? `${num(r.reminders)} طالب طلبوا تذكير بالموعد` : "أسماء الطلاب هتظهر هنا مع بداية الحصة"} /> : <>
                <AnimatePresence initial={false}>{hands.length > 0 && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mb-3 rounded-[22px] bg-[#EACD2C] p-3 text-[#17112B]"><b className="flex items-center gap-2 px-1 text-[16px] font-black"><PiHandPalmFill size={21} /> رافعين إيدهم</b><ul className="mt-2 flex flex-wrap gap-1.5">{hands.slice(0, 12).map((s) => <li key={s.id}><button type="button" onClick={() => down(s.id)} title="نزّل إيده" className="flex h-10 items-center gap-2 rounded-full bg-[#17112B] pl-3 pr-4 text-[15px] font-black text-white">{(by.get(s.id)?.full_name || "طالب").split(/\s+/).slice(0, 2).join(" ")}<PiXBold size={13} /></button></li>)}{hands.length > 12 && <li className="flex h-10 items-center px-2 text-[15px] font-black">و{hands.length - 12} كمان</li>}</ul></div></motion.div>}</AnimatePresence>
                <Search value={q} onChange={setQ} ph="الاسم أو الموبايل" />
                <ul className="mt-3 max-h-[430px] space-y-1.5 overflow-y-auto">{list.slice(0, 150).map((s) => <li key={s.id} className={`ip-in flex items-center gap-3 rounded-[20px] p-2.5 pl-3 ${s.on ? "" : "opacity-60"}`}><span className="min-w-0 flex-1"><Who name={s.st?.full_name} pic={s.st?.avatar_url} sub={s.on ? `اتفرج ${hms(s.watch)}${s.comments ? `، ${s.comments} تعليق` : ""}` : "خرج"} /></span>{s.on && !!s.hand && <PiHandPalmFill size={22} className="shrink-0 text-[#EACD2C]" />}<Btn small I={s.muted ? PiChatCircleTextFill : PiChatCircleSlashBold} label={s.muted ? "رجّعه يعلّق" : "امنعه من التعليق"} tone={s.muted ? "bad" : "soft"} onClick={() => mute(s.id, !s.muted)} /><Btn small label="ملف الطالب" I={PiUserBold} onClick={() => navigate(`/instructor/students/${s.id}`)} className="max-md:hidden" /></li>)}</ul>
                {!list.length && <Empty t={q ? "محدش بالاسم ده" : "لسه محدش دخل"} s={q ? undefined : "الطلاب وصلهم إشعار، ثواني ويبدأوا يدخلوا"} />}{list.length > 150 && <p className="is-m mt-3 text-center text-[15px] font-bold">ظاهر أول 150، ابحث بالاسم عن الباقي</p>}
              </>}
          </Card>
          {live && <Card title="سرعة التعليقات"><Chips value={String(r.slow_secs)} onChange={slow} className="flex-wrap" items={[["3", "عادي"], ["10", "كل 10 ثواني"], ["30", "كل نص دقيقة"], ["60", "كل دقيقة"], ...([3, 10, 30, 60].includes(r.slow_secs) ? [] : [[String(r.slow_secs), `كل ${r.slow_secs} ثانية`] as [string, string]])]} /><p className="is-m mt-2 text-[15px] font-bold leading-[1.7]">لو التعليقات جرت بسرعة ومش ملاحق تقراها، خلّي كل طالب يستنى شوية بين التعليق والتاني.</p></Card>}
        </div>
        <Chat r={r} room={room} mute={mute} load={load} />
      </div>
      <LiveStyle />
    </div>
  );
}
