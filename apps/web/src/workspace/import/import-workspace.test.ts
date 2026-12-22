import { V1_RPC_PATH, v1Contract } from "@repo/contract/rpc/v1-contract";
import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import { TooManyRequestsError, V1_ERROR_STATUS_MAP } from "@repo/contract/rpc/v1-errors";
import { refusalResponse } from "@repo/contract/test-support/refusal-response.test-utils";
import { implement } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { BlobWriter, Uint8ArrayReader, ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importWorkspaceOver } from "./import-workspace.ts";
import type { ImportNews } from "./import-news.ts";
import { readImport } from "./import-reading.ts";

const ORIGIN = "http://localhost:5174";
const encoder = new TextEncoder();

const os = implement(v1Contract);

const handler = new RPCHandler(
  {
    workspace: {
      blobs: { reserve: os.workspace.blobs.reserve.handler(() => ({ kind: "held" as const })) },
      imports: {
        write: os.workspace.imports.write.handler(({ input }) => ({
          added: input.files.length,
          alreadySaved: 0,
          unreadable: 0,
        })),
        named: os.workspace.imports.named.handler(() => ({ named: [], originals: [] })),
        settle: os.workspace.imports.settle.handler(({ input }) => ({
          notes: input.notes.map((note) => ({ id: note.id, status: "new" as const })),
        })),
      },
    },
  },
  { errorStatuses: V1_ERROR_STATUS_MAP },
);

const busyFirst = () => {
  const asked: string[] = [];

  const transport: V1Transport = {
    fetch: async (request) => {
      asked.push(new URL(request.url).pathname);

      if (asked.length % 2 === 1) {
        const busy = refusalResponse(new TooManyRequestsError());
        busy.headers.set("retry-after", "0");

        return busy;
      }

      const { response } = await handler.handle(request, { prefix: V1_RPC_PATH });

      return response ?? new Response(null, { status: 404 });
    },
    origin: ORIGIN,
  };

  return { asked, transport };
};

const zipOf = async (entries: Readonly<Record<string, Uint8Array>>) => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));

  for (const [path, bytes] of Object.entries(entries)) {
    await writer.add(path, new Uint8ArrayReader(bytes));
  }

  return await writer.close();
};

describe(importWorkspaceOver.name, () => {
  it("goes on past each busy answer that names its wait, to the import's end", async () => {
    const cloud = busyFirst();
    const news: ImportNews[] = [];
    const ended: SessionEnd[] = [];
    await readImport(
      {
        file: await zipOf({
          "Alpha.md": encoder.encode("# Alpha\n\n![[pic.png]]\n"),
          "Beta.md": encoder.encode("Beta.\n"),
          "pic.png": new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]),
        }),
        source: "markdown",
      },
      importWorkspaceOver(cloud.transport, (end) => {
        ended.push(end);
      }),
      (heard) => {
        news.push(heard);
      },
    );

    assert.deepStrictEqual(news.at(-1), {
      counts: { added: 3, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    assert.deepStrictEqual(ended, []);
    assert.deepStrictEqual(
      cloud.asked.map((path) => path.slice(V1_RPC_PATH.length + 1)),
      [
        "workspace/imports/named",
        "workspace/imports/named",
        "workspace/blobs/reserve",
        "workspace/blobs/reserve",
        "workspace/imports/settle",
        "workspace/imports/settle",
        "workspace/imports/write",
        "workspace/imports/write",
        "workspace/imports/named",
        "workspace/imports/named",
        "workspace/imports/write",
        "workspace/imports/write",
      ],
    );
  });
});
