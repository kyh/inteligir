import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parseArgs, parseEnv } from "node:util";
import { build, Platform } from "electron-builder";
import manifest from "../../../package.json" with { type: "json" };
import { releaseNotes } from "./release-notes.ts";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const packageRoot = path.resolve(import.meta.dirname, "..");
const outDir = path.join(packageRoot, ".output", "bin");
const keyDir = path.join(homedir(), ".appstoreconnect", "private_keys");
const { version } = manifest;
const tag = `v${version}`;

const DMG_NAME = "Inteligir-arm64.dmg";
const ZIP_NAME = "Inteligir-arm64.zip";
const FEED_NAME = "latest-mac.yml";
const IDENTITY_PREFIX = "Developer ID Application: ";

const app = path.join(outDir, "mac-arm64", "Inteligir.app");
const dmg = path.join(outDir, DMG_NAME);
const feed = path.join(outDir, FEED_NAME);

const assets = [DMG_NAME, ZIP_NAME, `${ZIP_NAME}.blockmap`, FEED_NAME].map((name) =>
  path.join(outDir, name),
);

const { values: flags } = parseArgs({
  options: {
    check: { type: "boolean", default: false },
    pack: { type: "boolean", default: false },
  },
});

if (flags.check && flags.pack) {
  process.stderr.write("release: --check and --pack are separate runs; pass one\n");
  process.exit(1);
}

const releaseMode = () => {
  if (flags.check) {
    return "check";
  }

  return flags.pack ? "pack" : "release";
};

const mode = releaseMode();

const shellEnv = { ...process.env };

const isReleaseSecret = (name: string) =>
  name.startsWith("CSC_") ||
  name.startsWith("APPLE_") ||
  name === "GH_TOKEN" ||
  name === "GITHUB_TOKEN";

const cleanEnv = Object.fromEntries(
  Object.entries(shellEnv).filter(([name]) => !isReleaseSecret(name)),
);

const attempt = (command: string, args: string[]) => {
  const result = spawnSync(command, args, { cwd: repoRoot, encoding: "utf-8", env: shellEnv });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();

  return result.status === 0
    ? { ok: true, out: (result.stdout ?? "").trim() }
    : { ok: false, out: output === "" ? String(result.error ?? `${command} failed`) : output };
};

const step = (command: string, args: string[], env: NodeJS.ProcessEnv, input?: string) => {
  execFileSync(command, args, {
    cwd: repoRoot,
    env,
    input,
    stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
  });
};

const parseVersion = (value: string) => {
  const groups = /^v?(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)$/u.exec(value)?.groups;

  return groups === undefined
    ? undefined
    : [Number(groups.major), Number(groups.minor), Number(groups.patch)];
};

const isNewer = (candidate: number[], than: number[]) => {
  const index = candidate.findIndex((part, at) => part !== than[at]);
  const theirs = than[index];

  return index !== -1 && theirs !== undefined && (candidate[index] ?? 0) > theirs;
};

const failures: string[] = [];

const fail = (sentence: string) => {
  failures.push(sentence);
};

const ownVersion = parseVersion(version);

if (ownVersion === undefined) {
  fail(`the root package.json's version "${version}" is not major.minor.patch`);
}

const dotenvPath = path.join(repoRoot, ".env");
const dotenv = existsSync(dotenvPath) ? parseEnv(readFileSync(dotenvPath, "utf-8")) : {};
const keyId = dotenv.APPLE_API_KEY ?? "";
const issuer = dotenv.APPLE_API_ISSUER ?? "";
const keyPath = path.join(keyDir, `AuthKey_${keyId}.p8`);

if (!/^[A-Z0-9]{10}$/u.test(keyId)) {
  fail(
    keyId === ""
      ? "the root .env names no APPLE_API_KEY: set it to the App Store Connect key's id"
      : "the root .env's APPLE_API_KEY is not a key id: it is the key's ten-character id, never a path",
  );
} else if (!existsSync(keyPath)) {
  fail(`the notary key is missing: put AuthKey_${keyId}.p8 in ${keyDir}`);
}

if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/iu.test(issuer)) {
  fail(
    issuer === ""
      ? "the root .env names no APPLE_API_ISSUER: set it to the App Store Connect key's issuer id"
      : "the root .env's APPLE_API_ISSUER is not an issuer id: it is the App Store Connect key's issuer UUID",
  );
}

for (const folder of [repoRoot, path.join(repoRoot, ".release")]) {
  const keys = existsSync(folder)
    ? readdirSync(folder).filter((name) => /^AuthKey_.*\.p8$/u.test(name))
    : [];

  for (const name of keys) {
    fail(`${path.join(folder, name)} is a notary key inside the checkout: move it to ${keyDir}`);
  }
}

const identities = [
  ...new Set(
    [
      ...attempt("security", ["find-identity", "-v", "-p", "codesigning"]).out.matchAll(
        new RegExp(`"${IDENTITY_PREFIX}([^"]+)"`, "gu"),
      ),
    ].flatMap((match) => (match[1] === undefined ? [] : [match[1]])),
  ),
];

const askedIdentity = (shellEnv.APPLE_SIGNING_IDENTITY ?? dotenv.APPLE_SIGNING_IDENTITY ?? "")
  .replace(IDENTITY_PREFIX, "")
  .trim();

const identity = askedIdentity === "" && identities.length === 1 ? identities[0] : askedIdentity;

if (identities.length === 0) {
  fail("the keychain holds no Developer ID Application identity: import the certificate");
} else if (identity === undefined || identity === "") {
  fail(
    `the keychain holds several Developer ID Application identities: set APPLE_SIGNING_IDENTITY to one of ${identities.join(", ")}`,
  );
} else if (!identities.includes(identity)) {
  fail(
    `APPLE_SIGNING_IDENTITY "${identity}" is not a Developer ID Application identity in the keychain`,
  );
}

for (const tool of ["notarytool", "stapler"]) {
  if (!attempt("xcrun", ["--find", tool]).ok) {
    fail(`xcrun finds no ${tool}: install Xcode or its command line tools`);
  }
}

let notes = "";
let head = "";

if (mode !== "pack") {
  const branch = attempt("git", ["symbolic-ref", "--short", "-q", "HEAD"]).out;

  if (branch !== "main") {
    fail(`the checkout is on ${branch === "" ? "a detached HEAD" : branch}, not main`);
  }

  const dirty = attempt("git", ["status", "--porcelain", "--untracked-files=all"]).out;

  if (dirty !== "") {
    fail(`the tree is not clean:\n${dirty.replaceAll(/^/gmu, "    ")}`);
  }

  head = attempt("git", ["rev-parse", "HEAD"]).out;
  const [remoteMain] = attempt("git", ["ls-remote", "origin", "refs/heads/main"]).out.split(/\s/u);

  if (head === "" || remoteMain !== head) {
    fail("HEAD is not origin's main: push it, or pull what origin has");
  }

  if (attempt("git", ["rev-parse", "-q", "--verify", `refs/tags/${tag}`]).ok) {
    fail(`the tag ${tag} exists locally`);
  }

  const remoteTag = attempt("git", ["ls-remote", "--tags", "origin", `refs/tags/${tag}`]);

  if (!remoteTag.ok || remoteTag.out !== "") {
    fail(
      remoteTag.ok
        ? `the tag ${tag} exists on origin`
        : `origin's tags are unreadable: ${remoteTag.out}`,
    );
  }

  const latest = attempt("gh", [
    "release",
    "list",
    "--json",
    "tagName,isLatest",
    "--jq",
    ".[] | select(.isLatest) | .tagName",
  ]);

  const latestVersion = parseVersion(latest.out);

  if (!latest.ok) {
    fail(`GitHub's releases are unreadable (gh auth status): ${latest.out}`);
  } else if (
    latest.out !== "" &&
    ownVersion !== undefined &&
    (latestVersion === undefined || !isNewer(ownVersion, latestVersion))
  ) {
    fail(
      `${version} is not newer than the latest release, ${latest.out}: raise the root package.json's version`,
    );
  }

  const changelog = releaseNotes(
    readFileSync(path.join(repoRoot, "CHANGELOG.md"), "utf-8"),
    version,
  );

  if (changelog.ok) {
    ({ notes } = changelog);
  } else {
    fail(changelog.reason);
  }
}

if (failures.length > 0) {
  process.stderr.write(
    `release: ${failures.length} check${failures.length === 1 ? "" : "s"} failed\n${failures.map((sentence) => `  ✗ ${sentence}`).join("\n")}\n`,
  );
  process.exit(1);
}

if (mode === "check") {
  process.stdout.write(
    `release: ${tag} is ready, signed by "${IDENTITY_PREFIX}${identity}", with these notes:\n\n${notes}\n`,
  );
  process.exit(0);
}

for (const name of Object.keys(process.env)) {
  if (isReleaseSecret(name)) {
    Reflect.deleteProperty(process.env, name);
  }
}

Object.assign(process.env, {
  APPLE_API_ISSUER: issuer,
  APPLE_API_KEY: keyPath,
  APPLE_API_KEY_ID: keyId,
  CSC_NAME: identity,
});

step("pnpm", ["--filter", "@repo/desktop", "build"], cleanEnv);

await build({
  config: { extraMetadata: { version } },
  projectDir: packageRoot,
  publish: "never",
  targets: Platform.MAC.createTarget(),
});

step("xcrun", ["stapler", "validate", app], cleanEnv);

step(
  "xcrun",
  ["notarytool", "submit", dmg, "--wait", "--key", keyPath, "--key-id", keyId, "--issuer", issuer],
  cleanEnv,
);

step("xcrun", ["stapler", "staple", dmg], cleanEnv);

const sha512 = createHash("sha512").update(readFileSync(dmg)).digest("base64");
const { size } = statSync(dmg);
const feedBefore = readFileSync(feed, "utf-8");

const feedAfter = feedBefore.replace(
  new RegExp(
    `(- url: ${DMG_NAME.replaceAll(".", "\\.")}\\n\\s+sha512: )\\S+(\\n\\s+size: )\\d+`,
    "u",
  ),
  `$1${sha512}$2${size}`,
);

if (feedAfter === feedBefore) {
  throw new Error(
    `${FEED_NAME} names no ${DMG_NAME} entry to give the stapled dmg's sha512 and size`,
  );
}

writeFileSync(feed, feedAfter);

step("codesign", ["--verify", "--deep", "--strict", "--verbose=2", app], cleanEnv);

step("xcrun", ["stapler", "validate", dmg], cleanEnv);

step("spctl", ["--assess", "--type", "execute", "--verbose=4", app], cleanEnv);

for (const asset of assets) {
  statSync(asset);
}

if (mode === "pack") {
  process.stdout.write(`release: packed ${tag} in ${outDir}; nothing published\n`);
  process.exit(0);
}

try {
  step(
    "gh",
    [
      "release",
      "create",
      tag,
      "--draft",
      "--target",
      head,
      "--title",
      tag,
      "--notes-file",
      "-",
      ...assets,
    ],
    shellEnv,
    notes,
  );
} catch (error) {
  attempt("gh", ["release", "delete", tag, "--yes"]);
  process.stderr.write(
    `release: the upload failed, so the draft ${tag} is deleted; nothing is published\n`,
  );
  throw error;
}

step("gh", ["release", "edit", tag, "--draft=false", "--latest"], shellEnv);

process.stdout.write(`release: ${tag} is published and latest\n`);
