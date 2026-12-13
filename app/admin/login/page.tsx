export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const p = await searchParams;
  return <main><form className="af" action="/api/admin/login" method="post">
    <h1>admin login</h1><input name="password" type="password" placeholder="password" autoComplete="current-password" required />
    <input type="hidden" name="next" value={p.next || "/admin"} />
    {p.e && <p className="err">{p.e === "slow" ? "Too many attempts. Try later." : "Incorrect password."}</p>}
    <button type="submit">enter</button>
  </form></main>;
}
