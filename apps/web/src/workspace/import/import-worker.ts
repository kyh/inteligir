import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import { configure } from "@zip.js/zip.js/lib/zip-core-native.js";
import { z } from "zod";

import { importWorkspaceOver } from "./import-workspace.ts";
import { importAskSchema } from "./import-news.ts";
import type { ImportNews } from "./import-news.ts";
import { readImport } from "./import-reading.ts";

z.config({ jitless: true });

configure({ useWebWorkers: false });

const tell = (news: ImportNews) => {
  self.postMessage(news, { transfer: [] });
};

const sessionEnded = (end: SessionEnd) => {
  tell({ end, kind: "session-ended" });
};

self.addEventListener(
  "message",
  (event) => {
    const ask = importAskSchema.parse(event.data);

    const transport: V1Transport = {
      fetch: async (request) => await fetch(request),
      origin: self.location.origin,
    };

    void readImport(ask, importWorkspaceOver(transport, sessionEnded), tell);
  },
  { once: true },
);
