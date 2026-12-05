import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { CapturedPage } from "../capture/captured-page.ts";
import { NO_SUGGESTION } from "../messages.ts";
import { suggestFiling } from "./suggest-filing.ts";
import type { SuggestDeps } from "./suggest-filing.ts";
import { fakeCloud } from "./test-support/fake-cloud.test-utils.ts";

const URL = "https://example.test/essays/file-over-app";

const HTML = `<!doctype html><html><head><title>File over app</title></head><body><article>
<h1>File over app</h1>
<p>Keep your writing in files you own, so it outlives the app that made it.</p>
<p>Formats last longer than the tools that read them.</p>
</article></body></html>`;

const depsOf = (captured: CapturedPage | null) => {
  const captures: number[] = [];

  const deps: SuggestDeps = {
    capture: async (tabId) => {
      captures.push(tabId);

      return await Promise.resolve(captured);
    },
    newBlockId: () => crypto.randomUUID(),
  };

  return { captures, deps };
};

describe("a filing suggestion", () => {
  it("reads the page in its tab and asks with its words, answering the library's folder and tags", async () => {
    const cloud = fakeCloud({
      suggest: async () => await Promise.resolve({ parentId: "f-essays", tags: ["writing"] }),
    });

    const { captures, deps } = depsOf({ html: HTML, title: "File over app", url: URL });

    const suggestion = await suggestFiling(deps, cloud.cloud, {
      kind: "page",
      tabId: 7,
      title: "File over app",
      url: URL,
    });

    assert.deepStrictEqual(suggestion, { parentId: "f-essays", tags: ["writing"] });
    assert.deepStrictEqual(captures, [7]);
    assert.partialDeepStrictEqual(cloud.suggested, [
      { kind: "link", title: "File over app", url: URL },
    ]);
    assert.match(cloud.suggested[0]?.text ?? "", /outlives the app that made it/u);
  });

  it("asks of a picture by its title alone, and of an address with no words", async () => {
    const cloud = fakeCloud({});
    const { captures, deps } = depsOf(null);

    await suggestFiling(deps, cloud.cloud, {
      dataUrl: "data:image/png;base64,iVBORw0KGgo=",
      kind: "picture",
      name: "shot.png",
      source: "visible",
      tabId: 7,
      title: "Screenshot of File over app",
    });

    await suggestFiling(deps, cloud.cloud, { kind: "address", tabId: 7, title: "", url: URL });

    assert.deepStrictEqual(captures, []);
    assert.deepStrictEqual(cloud.suggested, [
      { kind: "image", text: "", title: "Screenshot of File over app", url: null },
      { kind: "link", text: "", title: "", url: URL },
    ]);
  });

  it("suggests nothing when the library can't answer", async () => {
    const cloud = fakeCloud({
      suggest: async () => {
        await Promise.resolve();
        throw new Error("offline");
      },
    });

    const { deps } = depsOf(null);

    assert.deepStrictEqual(
      await suggestFiling(deps, cloud.cloud, { kind: "address", tabId: 7, title: "", url: URL }),
      NO_SUGGESTION,
    );
  });
});
