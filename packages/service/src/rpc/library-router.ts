import { agentReadRows, agentWriteRows } from "../agent/agent-rows.ts";
import { routineRows } from "../agent/routine-rows.ts";
import { FEED_ROWS } from "../feeds/feed-rows.ts";
import { libraryReadRows } from "./library-read-rows.ts";
import { libraryWriteRows } from "./library-write-rows.ts";

export const libraryRouter = {
  ...libraryReadRows,
  ...libraryWriteRows,
  agent: {
    ...libraryReadRows.agent,
    ...libraryWriteRows.agent,
    ...agentReadRows,
    ...agentWriteRows,
  },
  feeds: FEED_ROWS,
  imports: { ...libraryReadRows.imports, ...libraryWriteRows.imports },
  items: { ...libraryReadRows.items, ...libraryWriteRows.items },
  routines: routineRows,
};
