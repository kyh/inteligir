import { libraryQueries } from "@repo/client/library-queries";
import type { FileCloud } from "./library-files.ts";
import { libraryWrites } from "./library-writes.ts";
import type { CloudWire } from "./v1.ts";

export const pageData = (wire: CloudWire, cloud: FileCloud) => ({
  cloud,
  queries: libraryQueries(wire),
  wire,
  writes: libraryWrites({ cloud, wire }),
});
