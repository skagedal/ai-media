import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { articles, opinionTypes, publicationById, tagTitle, type Article, type Lang } from "./data";
import { formatDate, formatDay, formatMonth, paths, t, type AboutPart, type Strings } from "./i18n";

type Genre = "opinion" | "news";
const genres: Genre[] = ["opinion", "news"];
const genreOf = (a: Article): Genre => (opinionTypes.has(a.type) ? "opinion" : "news");

const yearOf = (a: Article) => a.date.slice(0, 4);
const monthOf = (a: Article) => a.date.slice(0, 7);

type Filters = { q: string; genres: Genre[]; years: string[]; pubs: string[]; authors: string[]; tags: string[]; people: string[] };
const noFilters: Filters = { q: "", genres: [], years: [], pubs: [], authors: [], tags: [], people: [] };

const links = { contact: "https://skagedal.tech/contact", repo: "https://github.com/skagedal/ai-media" };

/** Remembers a per-viewer setting; private browsing may refuse storage. */
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The setting then lasts only for this page.
  }
}

function readParams(): Filters {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get("q") ?? "",
    genres: p.getAll("show").filter((g): g is Genre => (genres as string[]).includes(g)),
    years: p.getAll("year"),
    pubs: p.getAll("pub"),
    authors: p.getAll("author"),
    tags: p.getAll("tag"),
    people: p.getAll("person"),
  };
}

function writeParams(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const g of f.genres) p.append("show", g);
  for (const y of f.years) p.append("year", y);
  for (const id of f.pubs) p.append("pub", id);
  for (const name of f.authors) p.append("author", name);
  for (const id of f.tags) p.append("tag", id);
  for (const name of f.people) p.append("person", name);
  const search = p.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
}

const searchWords = (q: string) => q.trim().split(/\s+/).filter(Boolean);

/** Marks every occurrence of the search words, ignoring case. */
function highlight(text: string, words: string[]) {
  if (words.length === 0) return text;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((x, y) => y.length - x.length);
  return text.split(new RegExp(`(${escaped.join("|")})`, "giu")).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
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
  bars = false,
  s,
}: {
  title: string;
  items: Item[];
  selected: string[];
  onChange: (next: string[]) => void;
  initial: number;
  step: number;
  bars?: boolean;
  s: Strings;
}) {
  const [limit, setLimit] = useState(initial);
  const max = Math.max(1, ...items.map((i) => i.n));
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
          {bars && <span className="bar" style={{ "--share": i.n / max } as React.CSSProperties} />}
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
      {!broken && <img ref={img} src={`${import.meta.env.BASE_URL}logos/${id}.png`} alt="" width={40} height={40} loading="lazy" onError={() => setBroken(true)} />}
    </span>
  );
}

/** Labels or people as pills; pressing one turns its filter on or off. */
function Pills({ kind, title, items, selected, onToggle, s }: { kind: "tag" | "person"; title: string; items: { id: string; label: string }[]; selected: string[]; onToggle: (id: string) => void; s: Strings }) {
  if (items.length === 0) return null;
  return (
    <ul className="pills" aria-label={title}>
      {items.map(({ id, label }) => (
        <li key={id}>
          <button type="button" className={`pill ${kind}`} aria-pressed={selected.includes(id)} title={s.filterBy(label)} onClick={() => onToggle(id)}>
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
}

type EntryProps = {
  a: Article;
  lang: Lang;
  compact: boolean;
  words: string[];
  authors: string[];
  tags: string[];
  people: string[];
  onAuthor: (name: string) => void;
  onTag: (id: string) => void;
  onPerson: (name: string) => void;
};

function Entry({ a, lang, compact, words, authors, tags, people, onAuthor, onTag, onPerson }: EntryProps) {
  const s = t(lang);
  const pub = publicationById.get(a.publication);
  const title = highlight(a.title, words);
  if (compact)
    return (
      <article className="entry compact" title={pub?.name}>
        <Logo id={a.publication} name={pub?.name ?? a.publication} />
        <h3 lang="sv">{a.url ? <a href={a.url}>{title}</a> : title}</h3>
        <span className="authors">{a.authors.join(", ")}</span>
        <time dateTime={a.date}>{formatDay(a.date, lang)}</time>
      </article>
    );
  return (
    <article className="entry">
      <Logo id={a.publication} name={pub?.name ?? a.publication} />
      <div className="body">
        <h3 lang="sv">{a.url ? <a href={a.url}>{title}</a> : title}</h3>
        <p className="meta">
          <time dateTime={a.date}>{formatDate(a.date, lang)}</time>
          <span>{pub?.name ?? a.publication}</span>
          <span>{s.types[a.type] ?? a.type}</span>
          {a.access === "paywall" && <span className="paywall">{s.paywall}</span>}
        </p>
        {a.authors.length > 0 && (
          <p className="authors">
            {s.by}{" "}
            {a.authors.map((name, i) => (
              <Fragment key={name}>
                {i > 0 && ", "}
                <button type="button" className="author" aria-pressed={authors.includes(name)} title={s.filterByAuthor(name)} onClick={() => onAuthor(name)}>
                  {name}
                </button>
              </Fragment>
            ))}
          </p>
        )}
        {a.summary?.[lang] && (
          <p className="summary">
            <span className="summary-label">{s.summaryLabel}</span>{" "}
            {highlight(a.summary[lang], words)}
          </p>
        )}
        {(a.tags?.length || a.people?.length) && (
          <div className="pill-row">
            <Pills kind="tag" title={s.tags} items={(a.tags ?? []).map((id) => ({ id, label: tagTitle(id, lang) }))} selected={tags} onToggle={onTag} s={s} />
            <Pills kind="person" title={s.people} items={(a.people ?? []).map((name) => ({ id: name, label: name }))} selected={people} onToggle={onPerson} s={s} />
          </div>
        )}
      </div>
    </article>
  );
}

/** The about text split into paragraphs at each "\n". */
function paragraphs(parts: AboutPart[]): AboutPart[][] {
  const result: AboutPart[][] = [[]];
  for (const part of parts) {
    if (part === "\n") result.push([]);
    else result[result.length - 1].push(part);
  }
  return result;
}

/** Pieces grouped by month, newest first; a piece dated only by year is grouped under its year. */
function months(pieces: Article[]): [string, Article[]][] {
  const groups: [string, Article[]][] = [];
  for (const a of pieces) {
    const key = monthOf(a);
    const last = groups.at(-1);
    if (last && last[0] === key) last[1].push(a);
    else groups.push([key, [a]]);
  }
  return groups;
}

export function App({ lang }: { lang: Lang }) {
  const s = t(lang);
  // The server renders the unfiltered list; the browser then applies the address's filters.
  const [f, setF] = useState<Filters>(noFilters);
  const [loaded, setLoaded] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    setF(readParams());
    setLoaded(true);
    try {
      setCompact(localStorage.getItem("compact") === "1");
    } catch {
      // Without storage the list starts in full.
    }
  }, []);

  useEffect(() => {
    if (loaded) writeParams(f);
  }, [f, loaded]);

  // Each facet counts what the filters above it leave.
  const { genreItems, yearItems, tagItems, personItems, pubItems, authorItems, shown } = useMemo(() => {
    const byQuery = articles.filter((a) => matches(a, f.q.trim(), lang));
    const genreItems = genres.map((g) => ({ id: g, label: g === "opinion" ? s.opinion : s.news, n: byQuery.filter((a) => genreOf(a) === g).length }));
    const byGenre = f.genres.length ? byQuery.filter((a) => f.genres.includes(genreOf(a))) : byQuery;
    const yearItems = tally(byGenre, (a) => [yearOf(a)], (y) => y, f.years).sort((x, y) => y.id.localeCompare(x.id));
    const byYear = f.years.length ? byGenre.filter((a) => f.years.includes(yearOf(a))) : byGenre;
    const tagItems = tally(byYear, (a) => a.tags ?? [], (id) => tagTitle(id, lang), f.tags);
    const byTag = f.tags.length ? byYear.filter((a) => a.tags?.some((id) => f.tags.includes(id))) : byYear;
    const personItems = tally(byTag, (a) => a.people ?? [], (name) => name, f.people);
    const byPerson = f.people.length ? byTag.filter((a) => a.people?.some((name) => f.people.includes(name))) : byTag;
    const pubItems = tally(byPerson, (a) => [a.publication], (id) => publicationById.get(id)?.name ?? id, f.pubs);
    const byPub = f.pubs.length ? byPerson.filter((a) => f.pubs.includes(a.publication)) : byPerson;
    const authorItems = tally(byPub, (a) => a.authors, (name) => name, f.authors);
    const shown = f.authors.length ? byPub.filter((a) => a.authors.some((name) => f.authors.includes(name))) : byPub;
    return { genreItems, yearItems, tagItems, personItems, pubItems, authorItems, shown };
  }, [f, lang, s]);

  const words = useMemo(() => searchWords(f.q), [f.q]);
  const active = f.genres.length + f.years.length + f.pubs.length + f.authors.length + f.tags.length + f.people.length;
  const filtered = f.q !== "" || active > 0;
  // Remembers the choice, and keeps the filters across the switch.
  const remember = (l: Lang) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = paths[l] + window.location.search;
    store("lang", l);
  };
  const switchTo = (l: Lang) => {
    store("lang", l);
    window.location.href = paths[l] + window.location.search;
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
              {s.byline}
            </a>
          </p>
          <div className="settings">
            <button
              type="button"
              role="switch"
              className="switch"
              aria-checked={compact}
              onClick={() => {
                setCompact(!compact);
                store("compact", compact ? "0" : "1");
              }}
            >
              <span className="track" aria-hidden="true">
                <span className="thumb" />
              </span>
              {s.compact}
            </button>
            <label className="lang-select">
              <span className="visually-hidden">{s.language}</span>
              <select value={lang} onChange={(e) => switchTo(e.target.value as Lang)}>
                <option value="en" lang="en">
                  English
                </option>
                <option value="sv" lang="sv">
                  Svenska
                </option>
              </select>
            </label>
          </div>
        </nav>
      </header>

      <div className="layout">
        <aside className="about">
          <div className="sticky">
            <h1 className="visually-hidden">{s.title}</h1>
            <p className="intro">{s.intro}</p>
            {paragraphs(s.about).map((parts, p) => (
              <p key={p} className="note">
                {parts.map((part, i) =>
                  typeof part === "string" ? (
                    <Fragment key={i}>{part}</Fragment>
                  ) : (
                    <a key={i} href={links[part.href]}>
                      {part.text}
                    </a>
                  ),
                )}
              </p>
            ))}
          </div>
        </aside>

        <aside className="filters" aria-label={s.filters}>
          <form className="sticky" role="search" onSubmit={(e) => e.preventDefault()}>
            <label className="search">
              <span className="visually-hidden">{s.search}</span>
              <input
                type="search"
                value={f.q}
                placeholder={s.searchPlaceholder}
                aria-describedby="search-hint"
                onChange={(e) => set({ q: e.target.value })}
              />
              <span id="search-hint" className="hint">
                {s.searchHint}
              </span>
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
              <Facet title={s.year} items={yearItems} selected={f.years} onChange={(years) => set({ years })} initial={8} step={Infinity} bars s={s} />
              <Facet title={s.tags} items={tagItems} selected={f.tags} onChange={(tags) => set({ tags })} initial={8} step={Infinity} s={s} />
              <Facet title={s.people} items={personItems} selected={f.people} onChange={(people) => set({ people })} initial={8} step={25} s={s} />
              <Facet title={s.publications} items={pubItems} selected={f.pubs} onChange={(pubs) => set({ pubs })} initial={8} step={Infinity} s={s} />
              <Facet title={s.authors} items={authorItems} selected={f.authors} onChange={(authors) => set({ authors })} initial={8} step={25} s={s} />
            </div>
          </form>
        </aside>

        <main>
          <div className={compact ? "entries compact" : "entries"}>
            {months(shown).map(([key, pieces]) => (
              <section key={key} className="month" aria-labelledby={`m-${key}`}>
                <h2 id={`m-${key}`}>{formatMonth(key, lang)}</h2>
                <div className="list">
                  {pieces.map((a) => (
                    <Entry
                      key={a.id}
                      a={a}
                      lang={lang}
                      compact={compact}
                      words={words}
                      authors={f.authors}
                      tags={f.tags}
                      people={f.people}
                      onAuthor={(name) => set({ authors: toggle(f.authors, name) })}
                      onTag={(id) => set({ tags: toggle(f.tags, id) })}
                      onPerson={(name) => set({ people: toggle(f.people, name) })}
                    />
                  ))}
                </div>
              </section>
            ))}
            {shown.length === 0 && <p className="none">{s.none}</p>}
          </div>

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
