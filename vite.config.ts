import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { parse } from "yaml";

// The data files are YAML; they reach the page as JSON, without a parser.
function yamlData(): Plugin {
  return {
    name: "yaml-data",
    transform(code, id) {
      if (!id.endsWith(".yaml")) return null;
      return { code: `export default ${JSON.stringify(parse(code))};`, map: null };
    },
  };
}

export default defineConfig({
  // A pull request's preview is served from /pr/<number>/.
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), yamlData()],
});
