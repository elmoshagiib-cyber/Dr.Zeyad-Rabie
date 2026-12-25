/** «البث المباشر» عند المستر: الشغال فوق، والقادم، واللي خلص بأرقامه، وتجهيز البث */
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowCounterClockwiseBold, PiBellRingingFill, PiBroadcastFill, PiCalendarXBold, PiChartBarFill, PiCopySimpleBold, PiEyeBold, PiLinkBold, PiPencilSimpleBold, PiPlusBold, PiStarFill, PiTrashBold, PiVideoCameraSlashBold } from "react-icons/pi";
import { useStudents } from "@/features/instructor/layout/students";
import { useCore } from "@/features/instructor/ui/data";
import { ask, Bones, Btn, Card, Chips, dmy, Empty, Fail, few, Menu, num, Page, Panel, shortG, Stats, students as stu, Table, Tag } from "@/features/instructor/ui/kit";
import { Countdown, Cover, LiveStyle, OnAir } from "@/features/live/bits";
import { clock, dayOf, hms, mins, now, rpc, say, tick, useNow } from "@/features/live/store";
import { cancelRow, removeRow, useRows, useYt, type Row } from "./data";
import { LiveForm } from "./LiveForm";
import { Preview } from "./Preview";
import { Setup } from "./Setup";

const YT: Record<string, [string, boolean]> = { ok: ["قناة يوتيوب اتربطت", true], denied: ["ماوافقتش على الربط، فمفيش حاجة اتغيرت", false], expired: ["الربط اتأخر. دوس «اربط القناة» تاني", false], scope: ["لازم توافق على كل الصلاحيات في صفحة جوجل", false], no_channel: ["الحساب ده مفيش عليه قناة يوتيوب", false] };
type Tab = "next" | "done" | "setup";
export default function InstructorLive() {
  const navigate = useNavigate(), [url, setUrl] = useSearchParams(), { rows, bad, load } = useRows(), y = useYt(), all = useStudents(), { d: core } = useCore(), t = useNow();
  const tab = (["done", "setup"].includes(url.get("tab") || "") ? url.get("tab") : "next") as Tab, [form, setForm] = useState<Partial<Row> | null>(null), [look, setLook] = useState<Partial<Row> | null>(null);
  useEffect(() => { const q = url.get("yt"); if (q) { const [m, ok] = YT[q] || ["الربط مانفعش. جرّب تاني", false]; ok ? toast.success(m) : toast.error(m, { duration: 6000 }); setUrl({ tab: "setup" }, { replace: true }); y.load(); } if (url.get("new")) { setForm({}); setUrl({}, { replace: true }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const size = useMemo(() => { const m: Record<string, number> = {}; (all || []).forEach((s) => { if (!s.is_blocked) m[s.grade] = (m[s.grade] || 0) + 1; }); return m; }, [all]);
  const live = (rows || []).filter((r) => r.status === "live"), next = (rows || []).filter((r) => r.status === "scheduled").sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at)), off = (rows || []).filter((r) => r.status === "canceled" && +new Date(r.starts_at) > now()), done = (rows || []).filter((r) => r.status === "ended");
  const came = done.reduce((n, r) => n + r.came, 0), views = done.reduce((n, r) => Math.max(n, r.views), 0), rated = done.filter((r) => r.stars), star = rated.length ? rated.reduce((n, r) => n + Number(r.stars), 0) / rated.length : 0;
  const act = async (f: () => Promise<unknown>, m: string) => { try { await f(); toast.success(m); load(); } catch (e) { toast.error(say(e)); } };
  const cancel = async (r: Row) => { if (await ask({ t: `تلغي «${r.title}»؟`, s: r.notify ? "الطلاب هيوصلهم إشعار بالإلغاء." : "اللي داسوا «ذكرني» هيوصلهم إشعار.", yes: "الغيها", bad: true })) act(() => cancelRow(r), "الحصة اتلغت"); };
  const del = async (r: Row) => { if (await ask({ t: `تمسح «${r.title}»؟`, s: r.status === "ended" ? "هيتمسح تقرير الحضور والملفات بتاعتها، ومش هيرجعوا." : "هتختفي من عند الطلاب من غير إشعار.", yes: "امسحها", bad: true })) act(() => removeRow(r), "اتمسحت"); };
  const again = (r: Row): Partial<Row> => { const d = new Date(r.starts_at); while (+d < Date.now()) d.setDate(d.getDate() + 7); if (+d === +new Date(r.starts_at)) d.setDate(d.getDate() + 7); return { title: r.title, details: r.details, grade: r.grade, course_id: r.course_id, cover: r.cover, minutes: r.minutes, comments_on: r.comments_on, notify: r.notify, hide_after: r.hide_after, starts_at: d.toISOString() }; };
  // حصة جديدة: نفس الصف والساعة والإعدادات بتاعت آخر حصة، فالمستر يكتب العنوان بس
  const fresh = (): Partial<Row> => { const l = [...(rows || [])].sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at))[0]; if (!l) return {}; const o = new Date(l.starts_at), n = new Date(Date.now() + 864e5); n.setHours(o.getHours(), o.getMinutes(), 0, 0); return { grade: l.grade, course_id: l.course_id, minutes: l.minutes, comments_on: l.comments_on, notify: l.notify, hide_after: l.hide_after, starts_at: n.toISOString() }; };
  const link = (r: Row) => navigator.clipboard.writeText(`https://www.zeyadrabie.com/dashboard/live/${r.id}`).then(() => toast.success("رابط الحصة اتنسخ"));
  const course = (r: Partial<Row>) => core?.courses.find((c) => c.id === r.course_id)?.title || null, top = live.length ? undefined : next[0], rest = top ? next.slice(1) : next;
  const acts = (r: Row) => [...(r.status === "scheduled" ? [{ t: "غرفة التحكم", I: PiBroadcastFill, go: () => navigate(`/instructor/live/${r.id}`) }, { t: "معاينة", I: PiEyeBold, go: () => setLook(r) }, { t: "عدّلها", I: PiPencilSimpleBold, go: () => setForm(r) }, { t: "انسخ الرابط", I: PiLinkBold, go: () => link(r) }] : [{ t: "رجّعها", I: PiArrowCounterClockwiseBold, go: () => act(async () => { await rpc("live_set", { p_id: r.id, p_do: "restore" }); tick(); }, "الحصة رجعت") }]), { t: "نفسها الأسبوع الجاي", I: PiCopySimpleBold, go: () => setForm(again(r)) }, ...(r.status === "scheduled" ? [{ t: "الغيها", I: PiCalendarXBold, go: () => cancel(r) }] : []), { t: "امسحها", I: PiTrashBold, bad: true, go: () => del(r) }];
  const Row1 = (r: Row) => { const d = new Date(r.starts_at), late = +d < t; return (
    <li key={r.id} className={`ip-in flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[24px] p-3 pl-2 ${r.status === "canceled" ? "opacity-65" : ""}`}><Cover src={r.cover} className="w-[132px] shrink-0 rounded-[17px] max-md:w-[104px]" />
      <button type="button" onClick={() => navigate(`/instructor/live/${r.id}`)} className="min-w-[150px] flex-1 text-right"><b className="block text-[17.500px] font-black leading-[1.55]">{r.title}</b><span className="is-m block text-[15px] font-bold leading-[1.6]">{shortG(r.grade)}، {dayOf(r.starts_at)} {clock(r.starts_at)}، {mins(r.minutes)}</span></button>
      <span className="flex flex-wrap items-center gap-1.5 max-md:order-last max-md:w-full">{r.status === "canceled" ? <Tag tone="bad">ملغية</Tag> : <>{!r.video_ref && <Tag tone="warn">ناقصها الرابط</Tag>}{late && <Tag tone="bad">ميعادها جه</Tag>}{r.reminders > 0 && <Tag><PiBellRingingFill size={15} className="ml-1.5" />{few(r.reminders, "طالب واحد مستنيها", "طالبين مستنيينها", "طلاب مستنيينها", "طالب مستنيينها")}</Tag>}</>}</span>
      <Menu items={acts(r)} /></li>); };
  if (bad) return <Page title="البث المباشر"><Card><Fail again={load} /></Card></Page>;
  return (
    <Page title="البث المباشر" side={<Btn tone="pri" I={PiPlusBold} onClick={() => setForm(fresh())}>بث مباشر جديد</Btn>}>
      <Chips value={tab} onChange={(v) => setUrl(v === "next" ? {} : { tab: v }, { replace: true })} items={[["next", "القادمة", next.length + live.length], ["done", "المنتهية", done.length], ["setup", "تجهيز البث"]]} />
      {tab !== "setup" && live.map((r) => <Panel key={r.id} className="p-5 md:p-7"><div className="flex flex-wrap items-center gap-x-6 gap-y-4"><div className="min-w-[210px] flex-1"><span className="flex items-center gap-3 text-[16px] font-extrabold"><OnAir /> <bdi className="tabular-nums">{hms((t - +new Date(r.started_at || r.starts_at)) / 1000)}</bdi></span><h2 className="mt-1.5 text-[clamp(23px,2.400vw,33px)] font-black leading-[1.5]">{r.title}</h2><p className="text-[16.500px] font-bold">{shortG(r.grade)}، جوه دلوقتي {stu(r.online || 0)} من {num(size[r.grade] || 0)}</p></div><Btn tone="yel" I={PiBroadcastFill} onClick={() => navigate(`/instructor/live/${r.id}`)}>غرفة التحكم</Btn></div></Panel>)}
      {tab === "setup" ? <Setup y={y} /> : !rows ? <Card><Bones /></Card>
        : tab === "next" ? <>
          {top && <Panel className="p-5 md:p-7"><div className="flex flex-wrap items-center gap-x-8 gap-y-5"><div className="min-w-[210px] flex-1"><span className="text-[16px] font-extrabold">أقرب حصة، {dayOf(top.starts_at)} الساعة {clock(top.starts_at)}</span><h2 className="mt-1 text-[clamp(23px,2.400vw,33px)] font-black leading-[1.5]">{top.title}</h2><p className="text-[16.500px] font-bold">{shortG(top.grade)}، {stu(size[top.grade] || 0)}</p><div className="mt-4 flex flex-wrap gap-2.5"><Btn tone="yel" I={PiBroadcastFill} onClick={() => navigate(`/instructor/live/${top.id}`)}>غرفة التحكم</Btn><Btn I={PiEyeBold} onClick={() => setLook(top)} className="!bg-white/20 !text-white">معاينة</Btn><span className="il-dots flex items-center"><Menu items={acts(top).slice(2)} /></span></div>{!top.video_ref && <p className="mt-3 text-[15.500px] font-black text-[#EACD2C]">ناقصها رابط البث، حطه من «عدّلها»</p>}</div>{+new Date(top.starts_at) > t ? <Countdown to={top.starts_at} /> : <b className="rounded-full bg-white/20 px-6 py-3 text-[17px] font-black">ميعادها جه، ابدأها من غرفة التحكم</b>}</div></Panel>}
          {rest.length + off.length > 0 ? <Card title="باقي الحصص"><ul className="space-y-1.5">{rest.map(Row1)}{off.map(Row1)}</ul></Card>
            : !live.length && !top && <Card><Empty t="مفيش بث قادم" s={done.length ? "حدد ميعاد الحصة الجاية، والطلاب هيوصلهم إشعار" : "أول مرة؟ ابدأ بـ «تجهيز البث»، وبعدها حدد أول حصة"}><span className="flex flex-wrap justify-center gap-2.5"><Btn tone="pri" I={PiPlusBold} onClick={() => setForm(fresh())}>بث مباشر جديد</Btn>{!done.length && <Btn onClick={() => setUrl({ tab: "setup" })}>تجهيز البث</Btn>}</span></Empty></Card>}
        </> : <>
          {done.length > 0 && <Stats items={[{ k: "حصص خلصت", v: num(done.length) }, { k: "متوسط الحضور", v: num(came / done.length), s: "طالب في الحصة" }, { k: "أعلى مشاهدة على يوتيوب", v: views ? num(views) : "لسه", s: views ? "في نفس اللحظة" : "محتاجة ربط القناة" }, { k: "التقييم", v: star ? <span className="flex items-center gap-2">{star.toFixed(1)}<PiStarFill size={24} className="text-[#EACD2C]" /></span> : "لسه", s: star ? `من ${stu(done.reduce((n, r) => n + r.raters, 0))}` : undefined }]} />}
          <Card><Table rows={done} id={(r) => r.id} go={(r) => navigate(`/instructor/live/${r.id}`)} first={{ i: 1, up: false }} empty={<Empty t="لسه مفيش حصص خلصت" s="تقرير كل حصة هيظهر هنا بعد ما تنهيها" />} cols={[
            { h: "الحصة", w: "minmax(200px,2fr)", by: (r) => r.title, cell: (r) => <span className="flex min-w-0 items-center gap-3.5"><Cover src={r.cover} className="w-[92px] shrink-0 rounded-[13px]" /><span className="min-w-0"><b className="block truncate text-[16.500px] font-black">{r.title}</b><span className="is-m block text-[14.500px] font-bold">{shortG(r.grade)}</span></span></span> },
            { h: "اليوم", w: "minmax(96px,.8fr)", sm: "bit", by: (r) => +new Date(r.started_at || r.starts_at), cell: (r) => dmy(r.started_at || r.starts_at) },
            { h: "حضروا", w: "minmax(90px,.8fr)", sm: "bit", by: (r) => r.came, cell: (r) => <><b className="font-black">{num(r.came)}</b> <span className="is-m">من {num(size[r.grade] || 0)}</span></> },
            { h: "متوسط المشاهدة", w: "minmax(120px,1fr)", min: "lg", sm: "bit", by: (r) => Number(r.watch || 0), cell: (r) => (r.watch ? mins(Math.max(1, Math.round(Number(r.watch) / 60))) : "صفر") },
            { h: "التقييم", w: "minmax(80px,.6fr)", sm: "bit", by: (r) => Number(r.stars || 0), cell: (r) => (r.stars ? <span className="inline-flex items-center gap-1.5 font-black">{Number(r.stars).toFixed(1)}<PiStarFill size={17} className="text-[#EACD2C]" /></span> : <span className="is-m">لسه</span>) },
          ]} acts={[{ t: "التقرير", I: PiChartBarFill, go: (r) => navigate(`/instructor/live/${r.id}`) }, { t: "نفسها الأسبوع الجاي", I: PiCopySimpleBold, go: (r) => setForm(again(r)) }, { t: "امسحها", I: PiTrashBold, bad: true, go: del }]} /></Card>
          {done.some((r) => r.video_gone) && <p className="is-m flex items-center gap-2 px-2 text-[15px] font-bold"><PiVideoCameraSlashBold size={18} /> التسجيلات اللي مسحتها من يوتيوب مابترجعش، والتقارير بتفضل.</p>}
        </>}
      <AnimatePresence>{form && <LiveForm key="f" d={form} yt={y.yt} onClose={() => setForm(null)} onPreview={setLook} onSaved={() => { if (!form.id) setUrl({}, { replace: true }); setForm(null); load(); }} />}{look && <Preview key="p" r={look} course={course(look)} onClose={() => setLook(null)} />}</AnimatePresence>
      <LiveStyle /><style>{`.il-dots .ip-dots { height: 48px; width: 48px; background: rgba(255,255,255,.2); color: #FFFFFF; }`}</style>
    </Page>
  );
}
