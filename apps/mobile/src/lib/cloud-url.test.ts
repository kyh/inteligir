import { PRODUCTION_CLOUD_ORIGIN } from "@repo/contract/origin";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCloudUrl } from "./cloud-url.ts";

describe("the phone's cloud origin", () => {
  it("is the production origin when nothing names another", () => {
    assert.strictEqual(getCloudUrl(undefined), PRODUCTION_CLOUD_ORIGIN);
  });

  it("is the production origin when the variable is empty", () => {
    assert.strictEqual(getCloudUrl("  "), PRODUCTION_CLOUD_ORIGIN);
  });

  it("is the named origin, without the path it was given", () => {
    assert.strictEqual(getCloudUrl(" http://localhost:8787/app/devices "), "http://localhost:8787");
  });

  for (const value of ["localhost:8787", "not a url", "ftp://example.com", "https://"]) {
    it(`refuses ${JSON.stringify(value)} rather than guess`, () => {
      assert.throws(() => getCloudUrl(value), /EXPO_PUBLIC_CLOUD_URL/u);
    });
  }
});
