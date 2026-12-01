import { describe, expect, it } from "vitest";

import { saveFolderOf, scopeTitle } from "./library-labels.ts";

const FOLDER = "0199a4c2-0000-7000-8000-0000000000f1";

describe("what a device calls a scope", () => {
  it("titles a header, every item by the name the device gives it", () => {
    const folders = [{ id: FOLDER, title: "Reading" }];
    expect(scopeTitle({ kind: "all" }, folders, "Library")).toBe("Library");
    expect(scopeTitle({ parentId: FOLDER, kind: "parent" }, folders, "Library")).toBe("Reading");
    expect(scopeTitle({ kind: "unsorted" }, folders, "Library")).toBe("Unsorted");
    expect(scopeTitle({ kind: "tag", tag: "papers" }, [], "Library")).toBe("#papers");
  });

  it("saves where a folder is shown, and in Unsorted from every other scope", () => {
    expect(saveFolderOf({ parentId: FOLDER, kind: "parent" })).toBe(FOLDER);
    expect(saveFolderOf({ kind: "tag", tag: "papers" })).toBeNull();
  });
});
