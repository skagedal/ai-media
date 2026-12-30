// Renders the page in each language into dist/, after `vite build` has built
// the client and `vite build --ssr` the renderer.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

type Lang = "en" | "sv";

const dist = join(import.meta.dirname, "..", "dist");
const ssr = join(import.meta.dirname, "..", "dist-ssr", "entry-server.js");
const site = "https://ai-media.skagedal.tech";
const paths: Record<Lang, string> = { en: "/", sv: "/sv/" };
// Where the site is served from; not the root for a pull request's preview.
const base = process.env.BASE_PATH ?? "/";
const preview = base !== "/";

// English is at the root. A first visit from a browser that prefers Swedish
// goes to /sv/; a choice made in the language links is remembered either way.
const redirects: Record<Lang, string> = {
  en: `<script>try{var l=localStorage.getItem("lang");if(l==="sv"||(!l&&/^sv\\b/i.test(navigator.language)))location.replace("${base}sv/"+location.search)}catch(e){}</script>`,
  sv: `<script>try{if(localStorage.getItem("lang")==="en")location.replace("${base}"+location.search)}catch(e){}</script>`,
};

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const template = readFileSync(join(dist, "index.html"), "utf8");
const { render } = (await import(pathToFileURL(ssr).href)) as {
  render: (lang: Lang) => { html: string; title: string; description: string };
};

for (const lang of ["en", "sv"] as Lang[]) {
  const { html, title, description } = render(lang);
  const page = template
    .replaceAll("%lang%", lang)
    .replaceAll("%title%", escape(title))
    .replaceAll("%description%", escape(description))
    .replaceAll("%url%", site + paths[lang])
    .replace("<!--robots-->", preview ? '<meta name="robots" content="noindex" />' : "")
    .replace("<!--lang-redirect-->", redirects[lang])
    .replace("<!--app-html-->", html);
  const dir = join(dist, paths[lang]);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), page);
  console.log(`rendered ${paths[lang]}`);
}

rmSync(join(import.meta.dirname, "..", "dist-ssr"), { recursive: true, force: true });
