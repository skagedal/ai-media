import type { Lang } from "./data";

export const paths: Record<Lang, string> = { en: "/", sv: "/sv/" };
export const locales: Record<Lang, string> = { en: "en-GB", sv: "sv-SE" };

const strings = {
  en: {
    title: "AI in Swedish media",
    description: "What Swedish newspapers and magazines write about artificial intelligence and its risks: news, editorials, op-eds and columns, most with a short summary.",
    intro: (n: number, pubs: number) =>
      `What Swedish newspapers and magazines write about artificial intelligence and the risks it brings. ${n} pieces from ${pubs} publications, most with a short summary.`,
    titlesNote: "Titles are as published, in Swedish. The summaries are written for this collection; follow the links to read the pieces.",
    search: "Search",
    searchPlaceholder: "Search titles, authors and summaries",
    all: "All",
    opinion: "Opinion",
    news: "News",
    genre: "Show",
    publication: "Publication",
    allPublications: "All publications",
    showing: (n: number, total: number) => (n === total ? `${total} pieces` : `${n} of ${total} pieces`),
    clear: "Clear",
    none: "Nothing matches.",
    paywall: "Paywall",
    by: "By",
    language: "Language",
    collectedBy: "Collected by",
    source: "Data and source on GitHub",
    types: {
      news: "News",
      editorial: "Editorial",
      "op-ed": "Op-ed",
      letter: "Letter",
      column: "Column",
      essay: "Essay",
      "blog-post": "Blog post",
    } as Record<string, string>,
  },
  sv: {
    title: "AI i svenska medier",
    description: "Vad svenska tidningar och tidskrifter skriver om artificiell intelligens och dess risker: nyheter, ledare, debattartiklar och krönikor, de flesta med en kort sammanfattning.",
    intro: (n: number, pubs: number) =>
      `Vad svenska tidningar och tidskrifter skriver om artificiell intelligens och riskerna med den. ${n} texter från ${pubs} publikationer, de flesta med en kort sammanfattning.`,
    titlesNote: "Rubrikerna är som de publicerades. Sammanfattningarna är skrivna för den här samlingen; följ länkarna för att läsa texterna.",
    search: "Sök",
    searchPlaceholder: "Sök bland rubriker, skribenter och sammanfattningar",
    all: "Allt",
    opinion: "Opinion",
    news: "Nyheter",
    genre: "Visa",
    publication: "Publikation",
    allPublications: "Alla publikationer",
    showing: (n: number, total: number) => (n === total ? `${total} texter` : `${n} av ${total} texter`),
    clear: "Rensa",
    none: "Inget matchar.",
    paywall: "Betalvägg",
    by: "Av",
    language: "Språk",
    collectedBy: "Samlat av",
    source: "Data och källkod på GitHub",
    types: {
      news: "Nyhet",
      editorial: "Ledare",
      "op-ed": "Debattartikel",
      letter: "Insändare",
      column: "Krönika",
      essay: "Kulturartikel",
      "blog-post": "Blogginlägg",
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
