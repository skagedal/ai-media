import { hydrateRoot, createRoot } from "react-dom/client";
import { App } from "./App";
import type { Lang } from "./data";
import "./styles.css";

const root = document.getElementById("root")!;
const lang: Lang = document.documentElement.lang === "sv" ? "sv" : "en";

// The built pages are rendered ahead; `pnpm dev` serves the bare template.
if (root.firstElementChild) hydrateRoot(root, <App lang={lang} />);
else createRoot(root).render(<App lang={lang} />);
