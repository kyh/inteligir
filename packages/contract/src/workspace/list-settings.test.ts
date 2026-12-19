import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { JsonValue } from "./canonical-json.ts";
import { listSettingsSchema } from "./workspace-file.ts";
import { groupsOf, NEW_LIST, renamedProperties } from "./list-settings.ts";

const row = (id: string, status?: string) => {
  const properties: Record<string, JsonValue> = status === undefined ? {} : { Status: status };

  return { id, properties };
};

describe(groupsOf.name, () => {
  it("groups by the select in its options' order, the unset last and only when held", () => {
    const groups = groupsOf(NEW_LIST, [
      row("a", "Done"),
      row("b"),
      row("c", "To do"),
      row("d", "Gone"),
    ]);

    assert.deepStrictEqual(
      groups.map(({ files, option }) => [option, files.map(({ id }) => id)]),
      [
        ["To do", ["c"]],
        ["In progress", []],
        ["Done", ["a"]],
        [null, ["b", "d"]],
      ],
    );
    assert.deepStrictEqual(
      groupsOf(NEW_LIST, [row("a", "Done")]).map(({ option }) => option),
      ["To do", "In progress", "Done"],
    );
  });

  it("is one group when nothing groups it", () => {
    assert.deepStrictEqual(groupsOf({ ...NEW_LIST, groupBy: null }, [row("a")]), [
      { files: [row("a")], option: null },
    ]);
  });
});

describe("a list's settings", () => {
  it("names each property and option once and groups only by a select", () => {
    assert.strictEqual(listSettingsSchema.safeParse(NEW_LIST).success, true);
    assert.strictEqual(
      listSettingsSchema.safeParse({
        groupBy: null,
        properties: [
          { name: "Link", type: "url" },
          { name: "link", type: "text" },
        ],
      }).success,
      false,
    );
    assert.strictEqual(
      listSettingsSchema.safeParse({ groupBy: "Link", properties: [{ name: "Link", type: "url" }] })
        .success,
      false,
    );
  });

  it("lets a renamed value win over a key the file already held, whatever the keys' order", () => {
    assert.deepStrictEqual(
      renamedProperties({ Stage: "Old", Status: "Done" }, [{ from: "Status", to: "Stage" }]),
      { Stage: "Done" },
    );
    assert.deepStrictEqual(
      renamedProperties({ Status: "Done", Stage: "Old" }, [{ from: "Status", to: "Stage" }]),
      { Stage: "Done" },
    );
  });

  it("carries a value across a rename and leaves the rest", () => {
    assert.deepStrictEqual(
      renamedProperties({ Notes: "x", Status: "Done" }, [{ from: "Status", to: "Stage" }]),
      {
        Notes: "x",
        Stage: "Done",
      },
    );
  });
});
