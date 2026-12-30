import type { Lang } from "./data";

export const paths: Record<Lang, string> = { en: import.meta.env.BASE_URL, sv: `${import.meta.env.BASE_URL}sv/` };
export const locales: Record<Lang, string> = { en: "en-GB", sv: "sv-SE" };

/** Plain text, a paragraph break ("\n"), or a link to the contact page or the repository. */
export type AboutPart = string | { href: "contact" | "repo"; text: string };

const strings = {
  en: {
    title: "AI in Swedish media",
    description: "What is written in Swedish newspapers and magazines about artificial intelligence and its risks: news, editorials, op-eds and columns, some with a short summary.",
    intro: "What is written in Swedish newspapers and magazines about artificial intelligence and the risks it brings.",
    about: [
      "The selection is curated and summarised with the help of AI. Titles are as published, in Swedish. A summary is missing where I don't have access to the piece. Updates are made continually, but not automatically.",
      "\n",
      { href: "contact", text: "Contact me" },
      " for additions, corrections and comments. Or contribute on ",
      { href: "repo", text: "GitHub" },
      ".",
    ] as AboutPart[],
    byline: "by skagedal.tech",
    search: "Search",
    searchPlaceholder: "Search",
    searchHint: "Searches titles, authors and summaries",
    summaryLabel: "Summary",
    all: "All",
    opinion: "Opinion",
    news: "News",
    filters: "Filters",
    type: "Type",
    year: "Year",
    compact: "Compact",
    publications: "Publications",
    authors: "Authors",
    tags: "Labels",
    people: "People mentioned",
    filterBy: (name: string) => `Show only pieces with ${name}`,
    filterByAuthor: (name: string) => `Show only pieces by ${name}`,
    showMore: "Show more",
    showFewer: "Show fewer",
    showing: (n: number, total: number) => (n === total ? `${total} pieces` : `${n} of ${total} pieces`),
    clear: "Clear",
    none: "Nothing matches.",
    paywall: "Paywall",
    by: "By",
    language: "Language",
    types: {
      news: "News",
      editorial: "Editorial",
      "op-ed": "Op-ed",
      letter: "Letter",
      column: "Column",
      essay: "Essay",
      "blog-post": "Blog post",
      broadcast: "Broadcast",
    } as Record<string, string>,
  },
  sv: {
    title: "AI i svenska medier",
    description: "Vad som skrivs i svenska tidningar och tidskrifter om artificiell intelligens och dess risker: nyheter, ledare, debattartiklar och krönikor, en del med en kort sammanfattning.",
    intro: "Vad som skrivs i svenska tidningar och tidskrifter om artificiell intelligens och riskerna med den.",
    about: [
      "Urvalet är kurerat och sammanfattat med hjälp av AI. Rubrikerna är som de publicerades. Sammanfattning saknas där jag saknar tillgång till artikeln. Uppdateringar sker fortlöpande, men inte automatiskt.",
      "\n",
      { href: "contact", text: "Kontakta mig" },
      " för tillägg, rättningar och kommentarer. Eller bidra via ",
      { href: "repo", text: "GitHub" },
      ".",
    ] as AboutPart[],
    byline: "från skagedal.tech",
    search: "Sök",
    searchPlaceholder: "Sök",
    searchHint: "Söker i rubriker, skribenter och sammanfattningar",
    summaryLabel: "Sammanfattning",
    all: "Alla",
    opinion: "Opinion",
    news: "Nyheter",
    filters: "Filter",
    type: "Typ",
    year: "År",
    compact: "Kompakt",
    publications: "Publikationer",
    authors: "Skribenter",
    tags: "Etiketter",
    people: "Omnämnda personer",
    filterBy: (name: string) => `Visa bara texter med ${name}`,
    filterByAuthor: (name: string) => `Visa bara texter av ${name}`,
    showMore: "Visa fler",
    showFewer: "Visa färre",
    showing: (n: number, total: number) => (n === total ? `${total} texter` : `${n} av ${total} texter`),
    clear: "Rensa",
    none: "Inget matchar.",
    paywall: "Betalvägg",
    by: "Av",
    language: "Språk",
    types: {
      news: "Nyhet",
      editorial: "Ledare",
      "op-ed": "Debattartikel",
      letter: "Insändare",
      column: "Krönika",
      essay: "Kulturartikel",
      "blog-post": "Blogginlägg",
      broadcast: "Inslag",
    } as Record<string, string>,
  },
};

export type Strings = (typeof strings)["en"];
export const t = (lang: Lang): Strings => strings[lang];

/** A date may be a full date, a year and month, or only a year. */
export function formatDate(value: string, lang: Lang): string {
  if (value.length === 4) return value;
  const date = new Date(`${value.length === 7 ? `${value}-01` : value}T12:00:00Z`);
  const options: Intl.DateTimeFormatOptions =
    value.length === 7 ? { month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" };
  return date.toLocaleDateString(locales[lang], { ...options, timeZone: "UTC" });
}

/** A day without its year, for under a month's heading; a month or a year as it is. */
export function formatDay(value: string, lang: Lang): string {
  if (value.length < 10) return formatDate(value, lang);
  return new Date(`${value}T12:00:00Z`).toLocaleDateString(locales[lang], { day: "numeric", month: "short", timeZone: "UTC" });
}

/** The heading for a month ("2026-12") or a year ("2015"). */
export function formatMonth(key: string, lang: Lang): string {
  const text = formatDate(key, lang);
  return text.charAt(0).toLocaleUpperCase(locales[lang]) + text.slice(1);
}
