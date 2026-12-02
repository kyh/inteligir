import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CONNECTOR_SKILLS, connectorSkillCatalog } from "./connector-skills.ts";

const sha256 = async (text: string) => {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );

  return `sha256:${[...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

const LINKED = /\]\((?<path>references\/[^)]+)\)/gu;

describe("the connector's skills", () => {
  it("lists each skill by its SKILL.md, with every file's digest and size", async () => {
    const catalog = await connectorSkillCatalog();

    assert.deepStrictEqual(
      catalog.map(({ uri }) => uri),
      CONNECTOR_SKILLS.map(({ name }) => `skill://${name}/SKILL.md`),
    );

    for (const skill of CONNECTOR_SKILLS) {
      const entry = catalog.find(({ uri }) => uri === `skill://${skill.name}/SKILL.md`);
      const resources = entry?.resources ?? [];

      assert.deepStrictEqual(entry?.frontmatter, {
        description: skill.description,
        name: skill.name,
      });

      for (const file of skill.files) {
        const listed = resources.find(({ uri }) => uri === `skill://${skill.name}/${file.path}`);

        assert.deepStrictEqual(
          { digest: listed?.digest, size: listed?.size },
          { digest: await sha256(file.text), size: new TextEncoder().encode(file.text).byteLength },
        );
      }
    }
  });

  it("opens SKILL.md with the frontmatter it lists, and links only files it serves", () => {
    for (const skill of CONNECTOR_SKILLS) {
      const [main] = skill.files;

      assert.strictEqual(main?.path, "SKILL.md");
      assert.strictEqual(main?.text.startsWith(`---\nname: ${skill.name}\ndescription: `), true);

      const served = new Set(skill.files.map(({ path }) => path));
      const linked = [...(main?.text.matchAll(LINKED) ?? [])].map((match) => match.groups?.path);

      assert.ok(linked.length > 0);

      for (const path of linked) {
        assert.ok(path !== undefined && served.has(path));
      }
    }
  });
});
