import { useEffect, useMemo, useState } from "react";
import { articles, opinionTypes, publicationById, type Article, type Lang } from "./data";
import { formatDate, paths, t } from "./i18n";

type Genre = "all" | "opinion" | "news";

const repo = "https://github.com/skagedal/ai-media";

function readParams() {
  if (typeof window === "undefined") return { q: "", genre: "all" as Genre, pub: "" };
  const p = new URLSearchParams(window.location.search);
  const genre = p.get("show");
  return { q: p.get("q") ?? "", genre: (genre === "opinion" || genre === "news" ? genre : "all") as Genre, pub: p.get("pub") ?? "" };
}

function matches(a: Article, q: string, lang: Lang) {
  if (!q) return true;
  const pub = publicationById.get(a.publication)?.name ?? "";
  const hay = [a.title, pub, ...a.authors, a.summary?.[lang] ?? ""].join(" ").toLocaleLowerCase(lang);
  return q
    .toLocaleLowerCase(lang)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

function Entry({ a, lang }: { a: Article; lang: Lang }) {
  const s = t(lang);
  const pub = publicationById.get(a.publication);
  return (
    <article className="entry">
      <img className="logo" src={`/logos/${a.publication}.png`} alt="" width={40} height={40} loading="lazy" />
      <div className="body">
        <h3 lang="sv">
          {a.url ? <a href={a.url}>{a.title}</a> : a.title}
        </h3>
        <p className="meta">
          <time dateTime={a.date}>{formatDate(a.date, lang)}</time>
          <span>{pub?.name ?? a.publication}</span>
          <span>{s.types[a.type] ?? a.type}</span>
          {a.access === "paywall" && <span className="paywall">{s.paywall}</span>}
        </p>
        {a.authors.length > 0 && (
          <p className="authors">
            {s.by} {a.authors.join(", ")}
          </p>
        )}
        {a.summary?.[lang] && <p className="summary">{a.summary[lang]}</p>}
      </div>
    </article>
  );
}

export function App({ lang }: { lang: Lang }) {
  const s = t(lang);
  // The server renders the unfiltered list; the browser then applies the address's filters.
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState<Genre>("all");
  const [pub, setPub] = useState("");

  useEffect(() => {
    const p = readParams();
    setQ(p.q);
    setGenre(p.genre);
    setPub(p.pub);
  }, []);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (genre !== "all") p.set("show", genre);
    if (pub) p.set("pub", pub);
    const search = p.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  }, [q, genre, pub]);

  const shown = useMemo(
    () =>
      articles.filter(
        (a) =>
          (genre === "all" || (genre === "opinion") === opinionTypes.has(a.type)) &&
          (!pub || a.publication === pub) &&
          matches(a, q.trim(), lang),
      ),
    [q, genre, pub, lang],
  );

  const pubs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) counts.set(a.publication, (counts.get(a.publication) ?? 0) + 1);
    return [...counts.entries()]
      .map(([id, n]) => ({ id, n, name: publicationById.get(id)?.name ?? id }))
      .sort((x, y) => x.name.localeCompare(y.name, "sv"));
  }, []);

  const filtered = q !== "" || genre !== "all" || pub !== "";
  const other: Lang = lang === "en" ? "sv" : "en";
  // Remembers the choice, and keeps the filters across the switch.
  const remember = (l: Lang) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = paths[l] + window.location.search;
    try {
      localStorage.setItem("lang", l);
    } catch {
      // Private browsing may refuse storage; the link still works.
    }
  };

  return (
    <div className="page">
      <header className="site-header">
        <nav>
          <a className="home" href="https://skagedal.tech/">
            skagedal.tech <span aria-hidden="true">✨</span>
          </a>
          <a className="lang-switch" href={paths[other]} hrefLang={other} lang={other} onClick={remember(other)}>
            {other === "sv" ? "Svenska" : "English"}
          </a>
        </nav>
      </header>

      <main>
        <h1>{s.title}</h1>
        <p className="intro">{s.intro(articles.length, pubs.length)}</p>
        <p className="note">{s.titlesNote}</p>

        <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="search">
            <span className="visually-hidden">{s.search}</span>
            <input type="search" value={q} placeholder={s.searchPlaceholder} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="controls">
            <div className="segmented" role="radiogroup" aria-label={s.genre}>
              {(["all", "opinion", "news"] as Genre[]).map((g) => (
                <button key={g} type="button" role="radio" aria-checked={genre === g} onClick={() => setGenre(g)}>
                  {g === "all" ? s.all : g === "opinion" ? s.opinion : s.news}
                </button>
              ))}
            </div>
            <label className="select">
              <span className="visually-hidden">{s.publication}</span>
              <select value={pub} onChange={(e) => setPub(e.target.value)}>
                <option value="">{s.allPublications}</option>
                {pubs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.n})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="status" aria-live="polite">
            {s.showing(shown.length, articles.length)}
            {filtered && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  setQ("");
                  setGenre("all");
                  setPub("");
                }}
              >
                {s.clear}
              </button>
            )}
          </p>
        </form>

        <section className="entries">
          {shown.map((a) => (
            <Entry key={a.id} a={a} lang={lang} />
          ))}
          {shown.length === 0 && <p className="none">{s.none}</p>}
        </section>
      </main>

      <footer className="site-footer">
        <p>
          {s.collectedBy} <a href="https://skagedal.tech/">Simon Kågedal</a> · <a href={repo}>{s.source}</a>
        </p>
        <p className="languages">
          <span>{s.language}:</span>
          {(["en", "sv"] as Lang[]).map((l) =>
            l === lang ? (
              <strong key={l} lang={l}>
                {l === "en" ? "English" : "Svenska"}
              </strong>
            ) : (
              <a key={l} href={paths[l]} hrefLang={l} lang={l} onClick={remember(l)}>
                {l === "en" ? "English" : "Svenska"}
              </a>
            ),
          )}
        </p>
      </footer>
    </div>
  );
}
