import { useEffect, useMemo, useRef, useState } from "react";
import { articles, opinionTypes, publicationById, type Article, type Lang } from "./data";
import { formatDate, paths, t, type Strings } from "./i18n";

type Genre = "opinion" | "news";
const genres: Genre[] = ["opinion", "news"];
const genreOf = (a: Article): Genre => (opinionTypes.has(a.type) ? "opinion" : "news");

type Filters = { q: string; genres: Genre[]; pubs: string[]; authors: string[] };
const noFilters: Filters = { q: "", genres: [], pubs: [], authors: [] };

const repo = "https://github.com/skagedal/ai-media";

function readParams(): Filters {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") ?? "",
    genres: p.getAll("show").filter((g): g is Genre => (genres as string[]).includes(g)),
    pubs: p.getAll("pub"),
    authors: p.getAll("author"),
  };
}

function writeParams(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const g of f.genres) p.append("show", g);
  for (const id of f.pubs) p.append("pub", id);
  for (const name of f.authors) p.append("author", name);
  const search = p.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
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

type Item = { id: string; label: string; n: number };

/** Items with pieces left under the other filters, largest first; selected ones stay even at zero. */
function tally(pieces: Article[], keys: (a: Article) => string[], label: (id: string) => string, selected: string[]): Item[] {
  const counts = new Map<string, number>(selected.map((id) => [id, 0]));
  for (const a of pieces) for (const k of keys(a)) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, n]) => ({ id, n, label: label(id) }))
    .sort((x, y) => y.n - x.n || x.label.localeCompare(y.label, "sv"));
}

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

function Facet({
  title,
  items,
  selected,
  onChange,
  initial,
  step,
  s,
}: {
  title: string;
  items: Item[];
  selected: string[];
  onChange: (next: string[]) => void;
  initial: number;
  step: number;
  s: Strings;
}) {
  const [limit, setLimit] = useState(initial);
  const top = items.slice(0, limit);
  const visible = [...top, ...items.filter((i) => selected.includes(i.id) && !top.includes(i))];
  return (
    <fieldset className="facet">
      <legend>{title}</legend>
      <label className="option">
        <input type="checkbox" checked={selected.length === 0} onChange={() => onChange([])} />
        <span className="name">{s.all}</span>
      </label>
      {visible.map((i) => (
        <label key={i.id} className="option">
          <input type="checkbox" checked={selected.includes(i.id)} onChange={() => onChange(toggle(selected, i.id))} />
          <span className="name">{i.label}</span>
          <span className="count">{i.n}</span>
        </label>
      ))}
      {(items.length > limit || limit > initial) && (
        <p className="more">
          {items.length > limit && (
            <button type="button" className="link" onClick={() => setLimit(limit + step)}>
              {s.showMore}
            </button>
          )}
          {limit > initial && (
            <button type="button" className="link" onClick={() => setLimit(initial)}>
              {s.showFewer}
            </button>
          )}
        </p>
      )}
    </fieldset>
  );
}

const monogram = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter((w) => /^\p{Lu}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("") || name[0].toUpperCase();

/** The publication's icon, or its monogram where there is none. */
function Logo({ id, name }: { id: string; name: string }) {
  const [broken, setBroken] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // An icon may fail before hydration, when onError is not yet attached.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setBroken(true);
  }, []);
  return (
    <span className="logo" aria-hidden="true">
      <span className="monogram">{monogram(name)}</span>
      {!broken && <img ref={img} src={`/logos/${id}.png`} alt="" width={40} height={40} loading="lazy" onError={() => setBroken(true)} />}
    </span>
  );
}

function Entry({ a, lang }: { a: Article; lang: Lang }) {
  const s = t(lang);
  const pub = publicationById.get(a.publication);
  return (
    <article className="entry">
      <Logo id={a.publication} name={pub?.name ?? a.publication} />
      <div className="body">
        <h3 lang="sv">{a.url ? <a href={a.url}>{a.title}</a> : a.title}</h3>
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
  const [f, setF] = useState<Filters>(noFilters);
  const [loaded, setLoaded] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    setF(readParams());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) writeParams(f);
  }, [f, loaded]);

  // Each facet counts what the filters above it leave.
  const { genreItems, pubItems, authorItems, shown } = useMemo(() => {
    const byQuery = articles.filter((a) => matches(a, f.q.trim(), lang));
    const genreItems = genres.map((g) => ({ id: g, label: g === "opinion" ? s.opinion : s.news, n: byQuery.filter((a) => genreOf(a) === g).length }));
    const byGenre = f.genres.length ? byQuery.filter((a) => f.genres.includes(genreOf(a))) : byQuery;
    const pubItems = tally(byGenre, (a) => [a.publication], (id) => publicationById.get(id)?.name ?? id, f.pubs);
    const byPub = f.pubs.length ? byGenre.filter((a) => f.pubs.includes(a.publication)) : byGenre;
    const authorItems = tally(byPub, (a) => a.authors, (name) => name, f.authors);
    const shown = f.authors.length ? byPub.filter((a) => a.authors.some((name) => f.authors.includes(name))) : byPub;
    return { genreItems, pubItems, authorItems, shown };
  }, [f, lang, s]);

  const active = f.genres.length + f.pubs.length + f.authors.length;
  const filtered = f.q !== "" || active > 0;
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
    <>
      <header className="topbar">
        <nav>
          <p className="brand">
            <a className="name" href={paths[lang]}>
              ai-media
            </a>{" "}
            <a className="by" href="https://skagedal.tech/">
              by skagedal.tech
            </a>
          </p>
          <a className="lang-switch" href={paths[other]} hrefLang={other} lang={other} onClick={remember(other)}>
            {other === "sv" ? "Svenska" : "English"}
          </a>
        </nav>
      </header>

      <div className="layout">
        <aside className="about">
          <div className="sticky">
            <h1 className="visually-hidden">{s.title}</h1>
            <p className="intro">{s.intro(articles.length, publicationById.size)}</p>
            <p className="note">{s.titlesNote}</p>
            <p className="credits">
              {s.collectedBy} <a href="https://skagedal.tech/">Simon Kågedal</a>
              <br />
              <a href={repo}>{s.source}</a>
            </p>
          </div>
        </aside>

        <aside className="filters" aria-label={s.filters}>
          <form className="sticky" role="search" onSubmit={(e) => e.preventDefault()}>
            <label className="search">
              <span className="visually-hidden">{s.search}</span>
              <input type="search" value={f.q} placeholder={s.searchPlaceholder} onChange={(e) => set({ q: e.target.value })} />
            </label>
            <div className="status-row">
              <p className="status" aria-live="polite">
                {s.showing(shown.length, articles.length)}
                {filtered && (
                  <button type="button" className="link" onClick={() => setF(noFilters)}>
                    {s.clear}
                  </button>
                )}
              </p>
              <button type="button" className="panel-toggle" aria-expanded={panelOpen} aria-controls="facets" onClick={() => setPanelOpen(!panelOpen)}>
                {s.filters}
                {active > 0 && ` (${active})`}
              </button>
            </div>
            <div id="facets" className={panelOpen ? "facets open" : "facets"}>
              <fieldset className="facet">
                <legend>{s.type}</legend>
                {genreItems.map((g) => (
                  <label key={g.id} className="option">
                    <input type="checkbox" checked={f.genres.includes(g.id)} onChange={() => set({ genres: toggle(f.genres, g.id) })} />
                    <span className="name">{g.label}</span>
                  </label>
                ))}
              </fieldset>
              <Facet title={s.publications} items={pubItems} selected={f.pubs} onChange={(pubs) => set({ pubs })} initial={8} step={Infinity} s={s} />
              <Facet title={s.authors} items={authorItems} selected={f.authors} onChange={(authors) => set({ authors })} initial={8} step={25} s={s} />
            </div>
          </form>
        </aside>

        <main>
          <section className="entries">
            {shown.map((a) => (
              <Entry key={a.id} a={a} lang={lang} />
            ))}
            {shown.length === 0 && <p className="none">{s.none}</p>}
          </section>

          <footer className="site-footer">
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
        </main>
      </div>
    </>
  );
}
