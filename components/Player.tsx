"use client";
import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
export default function Player({ malId, ep }: { malId: number; ep: number }) {
  const [s, setS] = useState<any>(null), [err, setErr] = useState(false);
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    setS(null); setErr(false);
    fetch(`/api/src?malId=${malId}&ep=${ep}`, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error("source unavailable"); return r.json(); })
      .then(setS).catch(e => { if (e.name !== "AbortError") setErr(true); });
    return () => controller.abort();
  }, [malId, ep]);
  useEffect(() => {
    if (s?.kind !== "hls" || !v.current) return;
    const hls = new Hls({ maxBufferLength: 30 });
    hls.loadSource("/api/hls?u=" + encodeURIComponent(s.url));
    hls.attachMedia(v.current);
    hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) setErr(true); });
    return () => hls.destroy();
  }, [s]);
  if (err) return <p className="err">source paoa jay nai — <a href="/admin">admin</a> theke embed add koro ba <a href={`/watch/${malId}/${ep}`}>retry</a>.</p>;
  if (!s) return <div className="pbox skel" />;
  if (s.kind === "iframe") return <iframe className="pbox" src={s.url} title="Anime video player" allowFullScreen referrerPolicy="no-referrer" />;
  return <video ref={v} className="pbox" controls playsInline />;
}
