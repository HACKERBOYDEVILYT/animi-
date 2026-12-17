"use client";
import { useCallback, useEffect, useState } from "react";

type Stats = { jobs: any[]; counts: { provider: string; kind: string; _count: { _all: number } }[] };
export default function MetadataImportPage() {
  const [provider, setProvider] = useState("anilist");
  const [mediaKind, setMediaKind] = useState("anime");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState<Stats>({ jobs: [], counts: [] });
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/import", { cache: "no-store" });
    if (response.ok) setStats(await response.json());
  }, []);
  useEffect(() => { void load(); }, [load]);
  const run = async () => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/import", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, mediaKind, page }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Import failed");
      setMessage("Imported " + data.imported + " / " + data.received + " records; failed " + data.failed + ".");
      setPage((p) => p + 1);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed");
      await load();
    } finally { setBusy(false); }
  };
  return <main className="admin">
    <h1>Metadata catalog</h1>
    <p className="hint">Import public catalog metadata. This does not download or host video files.</p>
    <div className="tabs"><a href="/admin">← Admin</a><a href="/catalog">Open catalog</a></div>
    <section className="af">
      <label>Provider<select value={provider} onChange={e => { setProvider(e.target.value); setPage(1); if (e.target.value === "anilist") setMediaKind("anime"); }}>
        <option value="anilist">AniList — anime</option><option value="tmdb">TMDB — movies / TV</option>
      </select></label>
      <label>Media type<select value={mediaKind} disabled={provider === "anilist"} onChange={e => { setMediaKind(e.target.value); setPage(1); }}>
        <option value="anime">Anime</option><option value="movie">Movies</option><option value="tv">TV / Drama</option>
      </select></label>
      <label>Page number<input type="number" min="1" max="500" value={page} onChange={e => setPage(Math.max(1, Number(e.target.value) || 1))} /></label>
      <button disabled={busy} onClick={run}>{busy ? "Importing…" : "Import this page"}</button>
      {message && <p className="hint" role="status">{message}</p>}
    </section>
    <h2>Imported catalog totals</h2>
    <table><thead><tr><th>Provider</th><th>Type</th><th>Records</th></tr></thead><tbody>
      {stats.counts.map((x, i) => <tr key={i}><td>{x.provider}</td><td>{x.kind}</td><td>{x._count._all}</td></tr>)}
    </tbody></table>
    <h2>Recent import jobs</h2>
    <table><thead><tr><th>Source</th><th>Type</th><th>Page</th><th>Status</th><th>Imported</th><th>Failed</th></tr></thead><tbody>
      {stats.jobs.map(job => <tr key={job.id}><td>{job.provider}</td><td>{job.mediaKind}</td><td>{job.page}</td><td>{job.status}</td><td>{job.imported}</td><td>{job.failed}</td></tr>)}
    </tbody></table>
  </main>;
}
