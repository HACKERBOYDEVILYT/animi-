"use client";
import { useEffect, useState } from "react";
export default function Admin() {
  const [tab, setTab] = useState<"src" | "rep">("src");
  const [f, setF] = useState({ malId: "", episode: "", embed: "" });
  const [reps, setReps] = useState<any[]>([]), [msg, setMsg] = useState("");
  const load = () => fetch("/api/admin/reports").then(r => { if (!r.ok) throw new Error("failed"); return r.json(); }).then(setReps).catch(() => setReps([]));
  useEffect(() => { if (tab === "rep") void load(); }, [tab]);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "source", ...f }) });
    setMsg(r.ok ? "saved: MAL " + f.malId + " ep " + f.episode : "fail");
  };
  return <main className="admin"><h1>admin panel</h1><div className="tabs">
    <a href="/admin/import">metadata catalog import</a>
    <button className={tab === "src" ? "on" : ""} onClick={() => setTab("src")}>source mapping</button>
    <button className={tab === "rep" ? "on" : ""} onClick={() => setTab("rep")}>broken reports</button>
    <button onClick={() => fetch("/api/admin/login", { method: "DELETE" }).then(() => { window.location.href = "/admin/login"; })}>logout</button>
  </div>
  {tab === "src" && <form className="af" onSubmit={save}>
    <input placeholder="MAL id" value={f.malId} onChange={e => setF({ ...f, malId: e.target.value })} required />
    <input placeholder="episode" value={f.episode} onChange={e => setF({ ...f, episode: e.target.value })} required />
    <input placeholder="embed / m3u8 URL" type="url" value={f.embed} onChange={e => setF({ ...f, embed: e.target.value })} required />
    <button type="submit">save override</button>{msg && <p className="hint">{msg}</p>}
  </form>}
  {tab === "rep" && <table><tbody>{reps.map(r => <tr key={r.id}><td>MAL {r.malId}</td><td>ep {r.episode}</td>
    <td>{r.done ? "done" : <button onClick={() => fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "done", id: r.id }) }).then(load)}>mark</button>}</td></tr>)}</tbody></table>}
  </main>;
}
