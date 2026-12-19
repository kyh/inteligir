import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sameDocument } from "./same-document.ts";

const HELD = "file:///var/mobile/Containers/Data/Application/A1/Workspace/Caches/attachments";

describe(sameDocument.name, () => {
  it("is the document it was handed, however WebKit escapes it", () => {
    const raw = `${HELD}/Lecture notes.pdf`;
    const escaped = `${HELD}/Lecture%20notes.pdf`;
    assert.strictEqual(sameDocument(raw, raw), true);
    assert.strictEqual(sameDocument(escaped, raw), true);
    assert.strictEqual(sameDocument(raw, escaped), true);
    assert.strictEqual(sameDocument(`${HELD}/Caf%C3%A9.pdf`, `${HELD}/Café.pdf`), true);
  });

  it("drops a fragment, which never names another document", () => {
    assert.strictEqual(sameDocument(`${HELD}/a1b2.pdf#page=3`, `${HELD}/a1b2.pdf`), true);
    assert.strictEqual(
      sameDocument(`${HELD}/Lecture%20notes.pdf#page=1`, `${HELD}/Lecture notes.pdf`),
      true,
    );
  });

  it("compares an escape that does not decode as it is written", () => {
    assert.strictEqual(sameDocument(`${HELD}/100%.pdf`, `${HELD}/100%.pdf`), true);
    assert.strictEqual(sameDocument(`${HELD}/100%25.pdf`, `${HELD}/100%.pdf`), true);
  });

  it("is never another file, another folder or the web", () => {
    assert.strictEqual(sameDocument(`${HELD}/b.pdf`, `${HELD}/a.pdf`), false);
    assert.strictEqual(sameDocument(`${HELD}/../a.pdf`, `${HELD}/a.pdf`), false);
    assert.strictEqual(sameDocument("file:///etc/passwd", `${HELD}/a.pdf`), false);
    assert.strictEqual(sameDocument("https://example.com/a.pdf", `${HELD}/a.pdf`), false);
    assert.strictEqual(sameDocument(`${HELD}/a.pdf.html`, `${HELD}/a.pdf`), false);
  });
});
