import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

registerHooks({
  load: (url, context, nextLoad) => {
    const target = new URL(url);

    if (target.search !== "?raw") {
      return nextLoad(url, context);
    }

    target.search = "";
    const text = readFileSync(fileURLToPath(target), "utf-8");

    return {
      format: "module",
      shortCircuit: true,
      source: `export default ${JSON.stringify(text)};`,
    };
  },
});
