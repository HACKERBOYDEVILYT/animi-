import "./globals.css";
export const metadata = { title: process.env.NEXT_PUBLIC_SITE_NAME || "AniVerse" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="bn"><body>
    <header className="nav"><a href="/" className="logo">{metadata.title}</a><a href="/catalog">Catalog</a>
      <form action="/search" className="sf"><input name="q" placeholder="anime khujo..." aria-label="Anime search" /></form></header>
    {children}
    <footer className="foot">Metadata: AniList / TMDB / Jikan · playback: authorized providers</footer>
  </body></html>;
}
