/** /instructor/live/:id : غرفة التحكم والحصة قادمة أو شغالة، والتقرير بعد ما تخلص */
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiEyeBold } from "react-icons/pi";
import { useCore } from "@/features/instructor/ui/data";
import { Bones, Btn, Card, dmy, Empty, Fail, Page, shortG } from "@/features/instructor/ui/kit";
import { clock, dayOf, rpc, say, tick } from "@/features/live/store";
import { useRows, useYt, type Row } from "./data";
import { Control } from "./Control";
import { LiveForm } from "./LiveForm";
import { Preview } from "./Preview";
import { Report } from "./Report";

export default function LiveRoomAdmin() {
  const { id } = useParams(), navigate = useNavigate(), { rows, bad, load } = useRows(15000), y = useYt(), { d: core } = useCore(), [form, setForm] = useState(false), [look, setLook] = useState<Partial<Row> | null>(null), r = rows?.find((x) => x.id === id);
  const back = <Btn I={PiArrowRightBold} onClick={() => navigate(r?.status === "ended" ? "/instructor/live?tab=done" : "/instructor/live")}>كل الحصص</Btn>;
  if (!r) return <Page title="البث المباشر" side={back}><Card>{bad ? <Fail again={load} /> : !rows ? <Bones /> : <Empty t="الحصة دي مش موجودة" s="ممكن تكون اتمسحت" />}</Card></Page>;
  const at = r.started_at || r.starts_at;
  return (
    <Page title={r.title} n={0} sub={r.status === "ended" ? `${shortG(r.grade)}، ${dmy(at, true)} الساعة ${clock(at)}` : `${shortG(r.grade)}، ${dayOf(r.starts_at)} الساعة ${clock(r.starts_at)}`} side={<>{r.status !== "ended" && <Btn I={PiEyeBold} onClick={() => setLook(r)}>شكلها عند الطالب</Btn>}{back}</>}>
      {r.status === "ended" ? <Report r={r} load={load} /> : r.status === "canceled" ? <Card><Empty t="الحصة دي ملغية" s="مش ظاهرة عند الطلاب كحصة قادمة">{+new Date(r.starts_at) > Date.now() && <Btn tone="pri" I={PiArrowCounterClockwiseBold} onClick={async () => { try { await rpc("live_set", { p_id: r.id, p_do: "restore" }); tick(); load(); } catch (e) { toast.error(say(e)); } }}>رجّعها</Btn>}</Empty></Card> : <Control key={r.id} r={r} yt={y.yt} load={load} onEdit={() => setForm(true)} />}
      <AnimatePresence>{form && <LiveForm key="f" d={r} yt={y.yt} onClose={() => setForm(false)} onPreview={setLook} onSaved={() => { setForm(false); load(); }} />}{look && <Preview key="p" r={look} course={core?.courses.find((c) => c.id === look.course_id)?.title || null} onClose={() => setLook(null)} />}</AnimatePresence>
    </Page>
  );
}
