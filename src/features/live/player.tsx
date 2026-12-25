/**
 * مشغل البث. الصفحة بتتعامل مع <Player provider ref/> وبس، فلو اتغير المزوّد بيتضاف مشغله هنا في PLAYERS من غير ما حاجة تانية تتغير.
 * يوتيوب بالمشغل الرسمي وزراره زي ما هي، من غير أي حاجة فوقه.
 */
import { useEffect, useRef } from "react";

export type PlayerProps = { video: string; title: string; muted?: boolean; /** كام ثانية الفيديو اشتغل فيها فعلًا، مش الصفحة مفتوحة بس */ meter?: { secs: number; playing: boolean }; onBad?: () => void };

/** بيقبل أي شكل من روابط يوتيوب أو رقم الفيديو لوحده */
export function videoId(s: string): string | null {
  const t = s.trim(); if (/^[\w-]{11}$/.test(t)) return t;
  try {
    const u = new URL(/^https?:/i.test(t) ? t : `https://${t}`), h = u.hostname.replace(/^(www|m|music)\./, "");
    const id = h === "youtu.be" ? u.pathname.slice(1).split("/")[0] : /^(youtube|youtube-nocookie)\.com$/.test(h) ? u.searchParams.get("v") || u.pathname.match(/^\/(?:live|embed|shorts|v)\/([\w-]{11})/)?.[1] : studio(h, u);
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
const studio = (h: string, u: URL) => (h === "studio.youtube.com" ? u.pathname.match(/^\/video\/([\w-]{11})/)?.[1] : undefined);

let ready: Promise<any> | null = null;
function yt(): Promise<any> {
  return (ready ??= new Promise((ok, no) => {
    const w = window as any; if (w.YT?.Player) return ok(w.YT);
    const old = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { old?.(); ok(w.YT); };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; s.onerror = () => { ready = null; no(new Error("yt")); }; document.head.append(s);
  }));
}

function YouTube({ video, title, muted, meter, onBad }: PlayerProps) {
  const f = useRef<HTMLIFrameElement>(null), bad = useRef(onBad); bad.current = onBad;
  const q = new URLSearchParams({ autoplay: "1", playsinline: "1", rel: "0", hl: "ar", enablejsapi: "1", origin: window.location.origin, ...(muted ? { mute: "1" } : {}) });
  useEffect(() => {
    let p: any = null, t = 0, alive = true;
    yt().then((YT) => {
      if (!alive || !f.current) return;
      p = new YT.Player(f.current, { events: { onError: () => bad.current?.() } });
      let was = performance.now();
      t = window.setInterval(() => {
        const n = performance.now(), gap = (n - was) / 1000; was = n; if (!meter) return;
        let on = false; try { on = p.getPlayerState?.() === 1; } catch { /* لسه بيحمّل */ }
        meter.playing = on; if (on) meter.secs += Math.min(gap, 65);
      }, 1000);
    }).catch(() => {});
    return () => { alive = false; clearInterval(t); if (meter) meter.playing = false; };
  }, [video, meter]);
  return <iframe ref={f} key={video} src={`https://www.youtube.com/embed/${video}?${q}`} title={title} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full border-0" />;
}
const PLAYERS: Record<string, (p: PlayerProps) => React.ReactNode> = { youtube: YouTube };
export const Player = ({ provider = "youtube", ...p }: PlayerProps & { provider?: string }) => { const P = PLAYERS[provider] || YouTube; return <P {...p} />; };
