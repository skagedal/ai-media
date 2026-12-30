import articlesData from "../data/articles.yaml";
import publicationsData from "../data/publications.yaml";
import tagsData from "../data/tags.yaml";

export type Lang = "en" | "sv";

export type Article = {
  id: string;
  title: string;
  authors: string[];
  publication: string;
  date: string;
  type: string;
  access?: "open" | "paywall";
  section?: string;
  url?: string;
  language?: string;
  summary?: Partial<Record<Lang, string>>;
  tags?: string[];
  people?: string[];
};

export type Tag = { id: string; title: string; title_sv?: string };

export type Publication = {
  id: string;
  name: string;
  kind: string;
  url: string;
  editorial_line?: string;
};

export const articles = (articlesData as Article[])
  .map((a) => ({ ...a, date: String(a.date), authors: a.authors ?? [] }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const publications = publicationsData as Publication[];
export const publicationById = new Map(publications.map((p) => [p.id, p]));

const tagById = new Map((tagsData as Tag[]).map((tag) => [tag.id, tag]));
export const tagTitle = (id: string, lang: Lang) => {
  const tag = tagById.get(id);
  return (lang === "sv" && tag?.title_sv) || tag?.title || id;
};

export const opinionTypes = new Set(["editorial", "op-ed", "letter", "column", "essay", "blog-post"]);
