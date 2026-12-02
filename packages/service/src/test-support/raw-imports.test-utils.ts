import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  load: (url, context, nextLoad) => {
    const asked = new URL(url);

    if (asked.search !== "?raw") {
      return nextLoad(url, context);
    }

    asked.search = "";

    return {
      format: "module",
      shortCircuit: true,
      source: `export default ${JSON.stringify(readFileSync(asked, "utf-8"))};`,
    };
  },
});
