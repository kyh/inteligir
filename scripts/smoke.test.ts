import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { ContractClient } from "@repo/contract";
import { z } from "zod";

import { deleteAccount, describeResponse, signUp } from "./app-session.ts";
import { appUrl } from "./env.ts";
import { mcpConformance } from "./mcp-conformance.ts";

const BASE_URL = appUrl().replace(/\/$/u, "");

const deadline = () => AbortSignal.timeout(15_000);

const BOOT_BUDGET_MS = 90_000;

const url = (path: string) => `${BASE_URL}${path}`;

const BROWSER_HEADERS = { origin: BASE_URL };

let cookie = "";

const link = new RPCLink({
  fetch: async (request, init) => await fetch(request, { ...init, signal: deadline() }),
  headers: () => (cookie ? { cookie } : {}),
  origin: BASE_URL,
  url: "/api/orpc",
});

const client: ContractClient = createORPCClient(link);

const probeHealth = async () => {
  try {
    const response = await fetch(url("/api/health"), { signal: deadline() });

    const body = z
      .object({ status: z.string().optional() })
      .catch({})
      .parse(await response.json());

    return response.ok && body.status === "ok"
      ? null
      : `HTTP ${response.status} ${JSON.stringify(body)}`;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const waitForServer = async (startedAt = performance.now(), attempts = 1) => {
  const lastSeen = await probeHealth();

  if (lastSeen === null) {
    return;
  }

  if (performance.now() - startedAt >= BOOT_BUDGET_MS) {
    assert.fail(
      `server never became healthy at ${BASE_URL} within ${BOOT_BUDGET_MS / 1000}s ` +
        `(${attempts} attempts) — last saw: ${lastSeen}`,
    );
  }

  await sleep(250);
  await waitForServer(startedAt, attempts + 1);
};

const compileRoute = async (path: string) => {
  const response = await fetch(url(path), { signal: AbortSignal.timeout(60_000) });
  await response.body?.cancel();
};

describe(`smoke → ${BASE_URL}`, () => {
  before(
    async () => {
      await waitForServer();
      ({ cookie } = await signUp(BASE_URL));
    },
    { timeout: BOOT_BUDGET_MS + 30_000 },
  );

  after(async () => {
    await deleteAccount(BASE_URL, cookie);
  });

  test("a person's calls are refused without a session", async () => {
    const response = await fetch(url("/api/orpc/vault/overview"), {
      body: JSON.stringify({ json: {} }),
      headers: { ...BROWSER_HEADERS, "content-type": "application/json" },
      method: "POST",
      signal: deadline(),
    });

    assert.equal(response.status, 401);
  });

  describe("/mcp", () => {
    const name = `smoke-${Date.now()}`;
    let failed: readonly string[] = [];

    const keysNamedSo = async () => {
      const { keys } = await client.vault.overview();

      return keys.filter((key) => key.name === name);
    };

    before(async () => {
      await compileRoute("/mcp");
      const { key } = await client.vault.keys.create({ kind: "vault", name });
      failed = await mcpConformance(url("/mcp"), key);
    });

    after(async () => {
      const keys = await keysNamedSo();

      await Promise.all(keys.map(async ({ id }) => await client.vault.keys.delete({ id })));
    });

    test("turns away a request with no token", async () => {
      const response = await fetch(url("/mcp"), { method: "POST", signal: deadline() });

      assert.equal(response.status, 401);
      assert.match(response.headers.get("www-authenticate") ?? "", /resource_metadata=/u);
    });

    test("passes MCPJam conformance on both protocol eras", () => {
      assert.deepEqual(failed, [], `MCPJam failed on ${failed.join(", ")}`);
    });

    test("lists the key as used", async () => {
      const [key] = await keysNamedSo();

      assert.ok(key?.usedAt instanceof Date);
    });
  });

  test("the dashboard renders only for somebody signed in", async () => {
    const signedIn = await fetch(url("/dashboard"), {
      headers: { ...BROWSER_HEADERS, cookie },
      signal: deadline(),
    });

    if (!signedIn.ok) {
      assert.fail(`/dashboard failed: ${await describeResponse(signedIn)}`);
    }

    const signedOut = await fetch(url("/dashboard"), { redirect: "manual", signal: deadline() });

    assert.equal(signedOut.status, 307);
  });
});
