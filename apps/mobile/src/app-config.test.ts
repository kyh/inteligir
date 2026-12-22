import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { parse as parsePlist } from "@expo/plist/build/parse.js";
import { PHONE_ORIGIN } from "@repo/contract/origin";
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { z } from "zod";
import { inheritedEnv } from "./env.ts";

const APP_ROOT = path.resolve(import.meta.dirname, "..");
const EXPO_BIN_DIR = path.join(APP_ROOT, "node_modules", "expo", "bin");
const USAGE_DESCRIPTION = /^NS\w*UsageDescription$/u;
const EXPO_DEFAULT_PURPOSE = "Allow $(PRODUCT_NAME)";
const SPAWN_BUDGET_MS = 120_000;

// oxlint-disable-next-line typescript/strict-void-return -- node documents promisify(execFile) as execFile's promise form; its callback form returns the child, which promisify drops
const runFile = promisify(execFile);

const accessedApiSchema = z.object({
  NSPrivacyAccessedAPIType: z.string(),
  NSPrivacyAccessedAPITypeReasons: z.array(z.string()),
});

const privacyManifestSchema = z.looseObject({
  NSPrivacyAccessedAPITypes: z.array(accessedApiSchema).optional(),
});

const appConfigSchema = z.looseObject({
  ios: z.looseObject({
    bundleIdentifier: z.string(),
    infoPlist: z.record(z.string(), z.unknown()),
    privacyManifests: privacyManifestSchema.optional(),
  }),
  scheme: z.string(),
});

type AppConfig = z.infer<typeof appConfigSchema>;

const expoModulesSchema = z.looseObject({
  modules: z.array(
    z.looseObject({
      packageName: z.string(),
      pods: z.array(z.looseObject({ podspecDir: z.string() })),
    }),
  ),
});

const communityModulesSchema = z.looseObject({
  dependencies: z.record(
    z.string(),
    z.looseObject({
      platforms: z.looseObject({
        ios: z.looseObject({ podspecPath: z.string() }).nullish(),
      }),
    }),
  ),
});

const productVersionSchema = z.looseObject({ version: z.string() });

const purposeSchema = z.string();

interface LinkedPod {
  packageName: string;
  dir: string;
}

interface DeclaredReason {
  packageName: string;
  file: string;
  api: string;
  reason: string;
}

const readCli = async <T>(script: string, args: string[], schema: z.ZodType<T>) => {
  const { stdout } = await runFile(process.execPath, [path.join(EXPO_BIN_DIR, script), ...args], {
    cwd: APP_ROOT,
    env: { ...inheritedEnv(), EXPO_NO_TELEMETRY: "1" },
    maxBuffer: 64 * 1024 * 1024,
  });

  return schema.parse(JSON.parse(stdout));
};

const linkedPods = async () => {
  const expoModules = await readCli(
    "autolinking",
    ["resolve", "-p", "apple", "--json"],
    expoModulesSchema,
  );

  const community = await readCli(
    "autolinking",
    ["react-native-config", "-p", "ios", "--json"],
    communityModulesSchema,
  );

  const pods: LinkedPod[] = expoModules.modules.flatMap((module) =>
    module.pods.map((pod) => ({ dir: pod.podspecDir, packageName: module.packageName })),
  );

  for (const [packageName, dependency] of Object.entries(community.dependencies)) {
    const { ios } = dependency.platforms;

    if (ios !== null && ios !== undefined) {
      pods.push({ dir: path.dirname(ios.podspecPath), packageName });
    }
  }

  return pods;
};

const privacyManifestsUnder = async (dir: string) => {
  const found: string[] = [];

  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory() && entry.name !== "node_modules") {
      found.push(...(await privacyManifestsUnder(full)));
    } else if (entry.isFile() && entry.name.endsWith(".xcprivacy")) {
      found.push(full);
    }
  }

  return found;
};

const declaredReasons = async (pods: LinkedPod[]) => {
  const reasons: DeclaredReason[] = [];
  const read = new Set<string>();

  for (const pod of pods) {
    for (const file of await privacyManifestsUnder(pod.dir)) {
      if (read.has(file)) {
        continue;
      }

      read.add(file);
      const manifest = privacyManifestSchema.parse(parsePlist(await readFile(file, "utf-8")));

      for (const api of manifest.NSPrivacyAccessedAPITypes ?? []) {
        for (const reason of api.NSPrivacyAccessedAPITypeReasons) {
          reasons.push({
            api: api.NSPrivacyAccessedAPIType,
            file: path.relative(pod.dir, file),
            packageName: pod.packageName,
            reason,
          });
        }
      }
    }
  }

  return reasons;
};

const reasonKey = (api: string, reason: string) => `${api} ${reason}`;

describe("the phone's store config", () => {
  let config: AppConfig;
  let productVersion: string;
  let moduleReasons: DeclaredReason[];

  before(
    async () => {
      const [introspected, pods, manifest] = await Promise.all([
        readCli("cli", ["config", "--type", "introspect", "--json"], appConfigSchema),
        linkedPods(),
        readFile(path.join(APP_ROOT, "../../package.json"), "utf-8"),
      ]);

      config = introspected;
      productVersion = productVersionSchema.parse(JSON.parse(manifest)).version;
      moduleReasons = await declaredReasons(pods);
    },
    { timeout: SPAWN_BUDGET_MS },
  );

  it("ships the product's version as the marketing version", () => {
    assert.strictEqual(
      config.ios.infoPlist.CFBundleShortVersionString,
      productVersion,
      "rule: CFBundleShortVersionString is the root package.json's version, the product version the Mac app and the extension carry too\n" +
        "fix: app.config.js passes the root's version through; change it in the root package.json, never there",
    );
  });

  it("declares its encryption exempt, so no build waits on export compliance", () => {
    assert.strictEqual(
      config.ios.infoPlist.ITSAppUsesNonExemptEncryption,
      false,
      "rule: the app uses only the system's HTTPS and Keychain, which App Store Connect exempts; unanswered, every TestFlight build waits on the question\n" +
        "fix: ios.config.usesNonExemptEncryption: false in app.config.js",
    );
  });

  it("states its own purpose for every permission it asks", () => {
    const defaults = Object.entries(config.ios.infoPlist)
      .filter(([key]) => USAGE_DESCRIPTION.test(key))
      .map(([key, value]) => ({ key, purpose: purposeSchema.safeParse(value) }))
      .filter(({ purpose }) => !purpose.success || purpose.data.startsWith(EXPO_DEFAULT_PURPOSE))
      .map(({ key, purpose }) => `${key}: ${purpose.success ? purpose.data : "not a sentence"}`);

    assert.deepStrictEqual(
      defaults,
      [],
      "rule: a purpose string is what the permission prompt shows, and an Expo plugin's default names no reason the user could weigh\n" +
        "fix: pass the plugin the app's own sentence, or false where the app never asks",
    );
  });

  it("opens under the scheme the cloud trusts for the phone's sign-in", () => {
    assert.strictEqual(
      `${config.scheme}://`,
      PHONE_ORIGIN,
      "rule: Better Auth's Expo client names the app's scheme as the phone's origin, which the cloud trusts and reads the phone's cookie under, by PHONE_ORIGIN\n" +
        "fix: app.config.js's scheme and PHONE_ORIGIN in packages/contract/src/cloud-origin.ts are one name",
    );
  });

  it("ships under the bundle id App Store Connect holds the app's record by", () => {
    assert.strictEqual(config.ios.bundleIdentifier, "com.inteligir.mobile");
  });

  it("finds the manifests it holds the config to", () => {
    assert.ok(
      moduleReasons.map((row) => row.packageName).includes("expo-file-system"),
      "expo-file-system ships a privacy manifest; the sweep is broken, not the tree",
    );
  });

  it("declares every required-reason API a linked module declares", () => {
    const declared = new Set(
      (config.ios.privacyManifests?.NSPrivacyAccessedAPITypes ?? []).flatMap((api) =>
        api.NSPrivacyAccessedAPITypeReasons.map((reason) =>
          reasonKey(api.NSPrivacyAccessedAPIType, reason),
        ),
      ),
    );

    const missing = moduleReasons
      .filter((row) => !declared.has(reasonKey(row.api, row.reason)))
      .map((row) => `${row.packageName} (${row.file}): ${row.api} ${row.reason}`);

    assert.deepStrictEqual(
      [...new Set(missing)],
      [],
      "rule: Apple does not reliably read a static pod's own privacy manifest, so the app's must declare every reason a linked module does, or the upload is refused (ITMS-91053)\n" +
        "fix: add the reason under ios.privacyManifests.NSPrivacyAccessedAPITypes in app.config.js",
    );
  });
});
