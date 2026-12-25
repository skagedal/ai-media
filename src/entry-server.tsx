import { renderToString } from "react-dom/server";
import { App } from "./App";
import type { Lang } from "./data";
import { t } from "./i18n";

export function render(lang: Lang) {
  const s = t(lang);
  return { html: renderToString(<App lang={lang} />), title: s.title, description: s.description };
}
