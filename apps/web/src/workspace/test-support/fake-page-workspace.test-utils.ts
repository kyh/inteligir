import { pageData } from "../cloud/page-data.ts";
import { createORPCClient, DynamicLink } from "@orpc/client";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import type { FakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type {
  threadEventRowSchema,
  threadRowSchema,
} from "@repo/contract/workspace/workspace-wire";
import { z } from "zod";

import type { PageWorkspace } from "../cloud/workspace-context.tsx";
import { createFrameStore } from "../frame-store.ts";

export type ThreadRow = z.infer<typeof threadRowSchema>;

export type ThreadEventRow = z.infer<typeof threadEventRowSchema>;

export interface WorkspaceCall {
  readonly path: string;
  readonly input: unknown;
}

type Answer = object | undefined;

const unread = (): never => {
  throw new Error("this screen's suite holds no such part of the page workspace");
};

const nothingToStop = () => {};

const LIVE = { kind: "live" } as const;

const eventsInput = z.object({ threadId: z.string() });

interface FakePageWorkspace {
  readonly workspace: PageWorkspace;
  readonly calls: WorkspaceCall[];
}

const streamed = async function* streamed(
  rows: readonly ThreadEventRow[],
  lastEventId: string | undefined,
  draft: string,
) {
  for (const row of rows.slice(rows.findIndex(({ eventId }) => eventId === lastEventId) + 1)) {
    yield await Promise.resolve({ kind: "event", row });
  }

  yield { kind: "caughtUp" };

  if (draft !== "") {
    yield { kind: "draft", text: draft };
  }
};

export const fakePageWorkspace = ({
  fake = createFakeWorkspace(),
  threads = [],
  events = [],
  draft = "",
  answer = () => {},
}: {
  fake?: FakeWorkspace;
  threads?: readonly ThreadRow[];
  events?: readonly ThreadEventRow[];
  draft?: string;
  answer?: (call: WorkspaceCall) => Answer | Promise<Answer>;
} = {}) => {
  const calls: WorkspaceCall[] = [];

  const answered: (
    call: WorkspaceCall,
    lastEventId: string | undefined,
  ) => Answer | Promise<Answer> = (call: WorkspaceCall, lastEventId: string | undefined) => {
    switch (call.path) {
      case "workspace.agent.list": {
        return { cursor: null, threads: [...threads] } satisfies Answer | Promise<Answer>;
      }

      case "workspace.agent.events": {
        const { threadId } = eventsInput.parse(call.input);
        const rows = events.filter((row) => row.threadId === threadId);

        return streamed(rows, lastEventId, draft);
      }

      default: {
        return answer(call);
      }
    }
  };

  const fakeLink = fake.device("page").link;

  const client = createORPCClient<V1Client>(
    new DynamicLink(async ({ lastEventId }, path, input) => {
      const call = { input, path: path.join(".") };
      calls.push(call);
      const held = await answered(call, lastEventId);

      return held === undefined ? fakeLink : { call: async () => await Promise.resolve(held) };
    }),
  );

  return {
    calls,
    workspace: {
      account: { email: "person@example.com", name: "" },
      start: () => nothingToStop,
      left: unread,
      session: { get: () => LIVE, subscribe: () => () => {} },
      ...pageData(
        { client, orpc: createTanstackQueryUtils(client) },
        { fetch: unread, onSessionEnd: unread, origin: "https://workspace.test" },
      ),
      frame: createFrameStore(),
    },
  } satisfies FakePageWorkspace;
};
