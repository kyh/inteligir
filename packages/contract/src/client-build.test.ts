import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CLIENT_BUILD_HEADER,
  clientBuildHeaders,
  meetsBuildFloor,
  parseClientBuildHeader,
  parseReleaseVersion,
} from "./client-build.ts";
import type { ClientBuild } from "./client-build.ts";

const BUILD: ClientBuild = { platform: "mobile", version: "0.7.0" };
const SENT = "0.7.0+mobile";

const release = (text: string) => {
  const parsed = parseReleaseVersion(text);

  if (parsed === null) {
    throw new Error(`${text} is no release`);
  }

  return parsed;
};

const meets = (header: string, floor: string) => {
  const build = parseClientBuildHeader(header);

  return build !== null && meetsBuildFloor(build, release(floor));
};

describe("the build header", () => {
  it("says the version and the platform in semver's build-metadata slot", () => {
    assert.deepStrictEqual(clientBuildHeaders(BUILD), { [CLIENT_BUILD_HEADER]: SENT });
    assert.deepStrictEqual(parseClientBuildHeader(SENT), {
      major: 0,
      minor: 7,
      patch: 0,
      prerelease: false,
    });
  });

  it("reads a platform it does not know, since the platform gates nothing", () => {
    assert.notStrictEqual(parseClientBuildHeader("0.7.0+android"), null);
  });

  it("refuses what is absent or not that grammar", () => {
    for (const header of [null, "", "0.7.0", "0.7+mobile", "v0.7.0+mobile", "07.0.0+mobile"]) {
      assert.strictEqual(parseClientBuildHeader(header), null, String(header));
    }
  });

  it("holds a floor to a release", () => {
    assert.notStrictEqual(parseReleaseVersion("0.7.0"), null);
    assert.strictEqual(parseReleaseVersion("0.7.0-beta.1"), null);
    assert.strictEqual(parseReleaseVersion("0.7.0+mobile"), null);
  });

  it("admits a build at or above the floor, and a prerelease only past its release", () => {
    assert.strictEqual(meets("0.7.0+mobile", "0.7.0"), true);
    assert.strictEqual(meets("0.7.1+desktop", "0.7.0"), true);
    assert.strictEqual(meets("1.0.0+desktop", "0.7.0"), true);
    assert.strictEqual(meets("0.10.0+desktop", "0.9.0"), true);
    assert.strictEqual(meets("0.6.9+desktop", "0.7.0"), false);
    assert.strictEqual(meets("0.7.0-beta.1+desktop", "0.7.0"), false);
    assert.strictEqual(meets("0.7.1-beta.1+desktop", "0.7.0"), true);
  });
});
