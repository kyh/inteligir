import { defineBackground } from "wxt/utils/define-background";

import { startWorker } from "../background/worker.ts";

export default defineBackground({
  main() {
    startWorker({ storeBuild: import.meta.env.MODE === "store" });
  },
  type: "module",
});
