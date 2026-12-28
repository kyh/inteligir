import { WORKSPACE_TOOLS } from "@repo/contract/workspace/agent-tools";
import { oauthAccessToken } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { walkProcedureContractsSync } from "@orpc/server";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { listAssistants, revokeAssistant } from "../auth/connected-assistants.ts";
import { hashOAuthToken, OAUTH_TOKEN_PREFIX, WORKSPACE_RESOURCE } from "../auth/oauth-auth.ts";
import { TAGGED_ROWS } from "../workspace/workspace-tools.ts";
import { workspaceRouter } from "../rpc/workspace-router.ts";
import { CONNECTOR_SKILLS, connectorSkillCatalog } from "./connector-skills.ts";
import { signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import {
  connectAssistant,
  connectorFetch,
  dpopKey,
  refreshTokens,
  rpc,
  tokensOf,
} from "../test-support/connector-grants.test-utils.ts";

const FULL = "workspace:read workspace offline_access";
const READ_ONLY = "workspace:read offline_access";

const errorSchema = z.object({ error: z.object({ message: z.string() }) });

const listedSchema = z.object({
  result: z.object({
    tools: z.array(
      z.object({
        annotations: z.object({ openWorldHint: z.boolean(), title: z.string() }),
        inputSchema: z.object({ type: z.literal("object") }),
        name: z.string(),
      }),
    ),
  }),
});

const calledSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string(), type: z.literal("text") })),
    isError: z.boolean().optional(),
    structuredContent: z.json().optional(),
  }),
});

const ROUTED_TOOLS = (() => {
  const routed = new Set<string>();
  walkProcedureContractsSync(workspaceRouter, (_row, path) => {
    routed.add(path.join("."));
  });

  return TAGGED_ROWS.flatMap(({ path, tool }) =>
    routed.has(path.join(".")) && tool.name !== undefined
      ? [{ name: tool.name, reads: tool.annotations?.readOnlyHint === true }]
      : [],
  );
})();

const signedUp = async (email: string) => {
  const { cookie } = await signUpUser(email);

  return { cookie, userId: await userIdOf(cookie) };
};

const listTools = async (bearer: string) => {
  const response = await connectorFetch({ bearer, body: rpc("tools/list") });
  assert.strictEqual(response.status, 200);

  return listedSchema.parse(await response.json()).result.tools.map(({ name }) => name);
};

const callTool = async (bearer: string, name: string, args: Record<string, string> = {}) => {
  const response = await connectorFetch({
    bearer,
    body: rpc("tools/call", { arguments: args, name }),
  });

  assert.strictEqual(response.status, 200);

  return calledSchema.parse(await response.json()).result;
};

dbSuite("the connector", () => {
  describe("before a token", () => {
    it("refuses a page of another site before it reads anything", async () => {
      const response = await connectorFetch({
        body: rpc("tools/list"),
        headers: { origin: "https://evil.example" },
      });

      assert.strictEqual(response.status, 403);
    });

    it("challenges a call with no token, naming its metadata and every scope", async () => {
      const response = await connectorFetch({ body: rpc("initialize") });
      assert.strictEqual(response.status, 401);
      const challenge = response.headers.get("www-authenticate") ?? "";
      assert.match(challenge, /^Bearer /u);
      assert.ok(challenge.includes(`resource_metadata="${WORKSPACE_RESOURCE.metadataUrl}"`));
      assert.ok(challenge.includes('scope="workspace:read workspace offline_access"'));
      assert.ok(!challenge.includes("error="));
      errorSchema.parse(await response.json());
    });

    it("challenges a token it never minted as invalid", async () => {
      for (const bearer of ["not-a-token", `${OAUTH_TOKEN_PREFIX}forged`]) {
        const response = await connectorFetch({ bearer, body: rpc("tools/list") });
        assert.strictEqual(response.status, 401);
        assert.ok(
          (response.headers.get("www-authenticate") ?? "").includes('error="invalid_token"'),
        );
      }
    });

    it("takes no session of the person's own", async () => {
      const { cookie } = await signedUp("connector-session@example.com");
      const response = await connectorFetch({ body: rpc("tools/list"), headers: { cookie } });
      assert.strictEqual(response.status, 401);
    });
  });

  it("lists every tool to a grant that changes the workspace and calls one as the assistant", async () => {
    const { cookie, userId } = await signedUp("connector-full@example.com");
    const { tokens } = await connectAssistant("Claude", { allowed: FULL, cookie, scope: FULL });
    assert.strictEqual(tokens.access_token.startsWith(OAUTH_TOKEN_PREFIX), true);
    assert.deepStrictEqual(tokens.scope.split(" ").toSorted(), FULL.split(" ").toSorted());

    const names = await listTools(tokens.access_token);
    assert.deepStrictEqual(names.toSorted(), ROUTED_TOOLS.map(({ name }) => name).toSorted());
    assert.deepStrictEqual(
      names.toSorted(),
      [...Object.keys(WORKSPACE_TOOLS), "read_filing_rules", "read_guide"].toSorted(),
    );

    const guide = await callTool(tokens.access_token, "read_guide");
    assert.match(
      z.object({ markdown: z.string() }).parse(guide.structuredContent).markdown,
      /::::tabs/u,
    );

    const created = await callTool(tokens.access_token, "create_note", {
      markdown: "The quick brown fox.",
      title: "Fox notes",
    });

    assert.notStrictEqual(created.isError, true);

    const { file } = z
      .object({ file: z.object({ id: z.string() }) })
      .parse(created.structuredContent);

    const found = await callTool(tokens.access_token, "search_workspace", { query: "quick fox" });
    assert.partialDeepStrictEqual(found.structuredContent, { hits: [{ id: file.id }] });

    const refused = await callTool(tokens.access_token, "read_file", { id: "not-an-id" });
    assert.strictEqual(refused.isError, true);
    assert.match(
      refused.content[0]?.text ?? "",
      /"guidance":"Fix id \(Invalid UUID\), then call again\."/u,
    );

    const assistants = await listAssistants(userId);
    assert.strictEqual(assistants.length, 1);
    assert.partialDeepStrictEqual(assistants, [
      { clientName: "Claude", mayChange: true, reaches: "workspace" },
    ]);
  });

  it("lists a grant that only reads the reads alone, and lets it change nothing", async () => {
    const { cookie } = await signedUp("connector-read@example.com");

    const { tokens } = await connectAssistant("ChatGPT", {
      allowed: READ_ONLY,
      cookie,
      scope: FULL,
    });

    const names = await listTools(tokens.access_token);
    assert.deepStrictEqual(
      names.toSorted(),
      ROUTED_TOOLS.filter(({ reads }) => reads)
        .map(({ name }) => name)
        .toSorted(),
    );

    const write = await connectorFetch({
      bearer: tokens.access_token,
      body: rpc("tools/call", { arguments: { markdown: "Nope." }, name: "create_note" }),
    });

    assert.ok(errorSchema.parse(await write.json()).error.message.includes("create_note"));
  });

  it("serves the writing guide as a skill, its files as resources, to any grant", async () => {
    const { cookie } = await signedUp("connector-skills@example.com");

    const { tokens } = await connectAssistant("Claude", {
      allowed: READ_ONLY,
      cookie,
      scope: FULL,
    });

    const bearer = tokens.access_token;

    const send = async (method: string, params: Parameters<typeof rpc>[1] = {}) => {
      const response = await connectorFetch({ bearer, body: rpc(method, params) });

      assert.strictEqual(response.status, 200);

      return z.json().parse(await response.json());
    };

    const initialized = await send("initialize", {
      capabilities: {},
      clientInfo: { name: "Claude", version: "1.0.0" },
      protocolVersion: "2025-06-18",
    });

    assert.partialDeepStrictEqual(initialized, {
      result: {
        capabilities: { extensions: { "io.modelcontextprotocol/skills": {} }, resources: {} },
      },
    });
    const { id: _, ...listed } = z.looseObject({ id: z.number() }).parse(await send("skills/list"));
    assert.deepStrictEqual(listed, {
      jsonrpc: "2.0",
      result: {
        cacheScope: "public",
        resultType: "complete",
        skills: await connectorSkillCatalog(),
        ttlMs: 3_600_000,
      },
    });
    assert.partialDeepStrictEqual(
      await send("skills/get", { uri: "skill://workspace-notes/SKILL.md" }),
      {
        result: { skill: { uri: "skill://workspace-notes/SKILL.md" } },
      },
    );
    assert.partialDeepStrictEqual(await send("skills/get", { uri: "skill://nope/SKILL.md" }), {
      error: { code: -32_602 },
    });

    const canvas = CONNECTOR_SKILLS[0]?.files.find(({ path }) => path === "references/canvas.md");

    assert.partialDeepStrictEqual(
      await send("resources/read", { uri: "skill://workspace-notes/references/canvas.md" }),
      { result: { contents: [{ mimeType: "text/markdown", text: canvas?.text }] } },
    );
  });

  it("answers in its own protocol: one message a POST, no session to open or end", async () => {
    const { cookie } = await signedUp("connector-protocol@example.com");
    const { tokens } = await connectAssistant("Cursor", { allowed: FULL, cookie, scope: FULL });
    const bearer = tokens.access_token;

    for (const method of ["GET", "DELETE"] as const) {
      const response = await connectorFetch({ bearer, method });
      assert.strictEqual(response.status, 405);
      assert.strictEqual(response.headers.get("allow"), "POST");
    }

    const batch = await connectorFetch({ bearer, body: [rpc("tools/list"), rpc("tools/list")] });
    assert.strictEqual(batch.status, 400);

    const text = await connectorFetch({
      bearer,
      body: "x",
      headers: { "content-type": "text/plain" },
    });

    assert.strictEqual(text.status, 415);
  });

  it("takes a token bound to a key only with a fresh proof of that key, and a bearer token only as one", async () => {
    const { cookie } = await signedUp("connector-dpop@example.com");
    const key = dpopKey();

    const { tokens } = await connectAssistant("Claude", {
      allowed: FULL,
      cookie,
      dpop: key,
      scope: FULL,
    });

    assert.strictEqual(tokens.token_type, "DPoP");
    const token = tokens.access_token;

    const sent = async (scheme: "Bearer" | "DPoP", proof?: string) => {
      const headers = { authorization: `${scheme} ${token}` };

      return await connectorFetch({ body: rpc("tools/list"), headers, proof });
    };

    const proof = key.proof("POST", WORKSPACE_RESOURCE.url, token);
    const served = await sent("DPoP", proof);
    assert.strictEqual(served.status, 200);

    const refusals: [string, "Bearer" | "DPoP", string | undefined, string][] = [
      ["a replayed proof", "DPoP", proof, "invalid_dpop_proof"],
      [
        "another key",
        "DPoP",
        dpopKey().proof("POST", WORKSPACE_RESOURCE.url, token),
        "invalid_dpop_proof",
      ],
      [
        "another URL",
        "DPoP",
        key.proof("POST", `${WORKSPACE_RESOURCE.url}/x`, token),
        "invalid_dpop_proof",
      ],
      [
        "another method",
        "DPoP",
        key.proof("GET", WORKSPACE_RESOURCE.url, token),
        "invalid_dpop_proof",
      ],
      [
        "no token presented",
        "DPoP",
        key.proof("POST", WORKSPACE_RESOURCE.url),
        "invalid_dpop_proof",
      ],
      ["no proof", "DPoP", undefined, "invalid_dpop_proof"],
      ["as a bearer token", "Bearer", undefined, "invalid_token"],
    ];

    for (const [why, scheme, proofJwt, error] of refusals) {
      const response = await sent(scheme, proofJwt);
      assert.strictEqual(response.status, 401, why);
      assert.match(
        response.headers.get("www-authenticate") ?? "",
        new RegExp(`^DPoP algs="[^"]*ES256[^"]*", error="${error}"`, "u"),
        why,
      );
    }

    const plain = await connectAssistant("Cursor", { allowed: FULL, cookie, scope: FULL });
    assert.strictEqual(plain.tokens.token_type, "Bearer");

    const asDpop = await connectorFetch({
      body: rpc("tools/list"),
      headers: { authorization: `DPoP ${plain.tokens.access_token}` },
      proof: key.proof("POST", WORKSPACE_RESOURCE.url, plain.tokens.access_token),
    });

    assert.strictEqual(asDpop.status, 401);
  });

  it("refreshes past an access token's expiry, and a disconnect ends both tokens at once", async () => {
    const { cookie, userId } = await signedUp("connector-revoke@example.com");

    const { clientId, tokens } = await connectAssistant("Gemini", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    await db
      .update(oauthAccessToken)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(
        eq(
          oauthAccessToken.token,
          hashOAuthToken(tokens.access_token.slice(OAUTH_TOKEN_PREFIX.length)),
        ),
      );
    const expired = await connectorFetch({ bearer: tokens.access_token, body: rpc("tools/list") });
    assert.strictEqual(expired.status, 401);

    const refreshed = await refreshTokens(clientId, tokens.refresh_token);
    assert.strictEqual(refreshed.status, 200);
    const fresh = await tokensOf(refreshed);
    const tools = await listTools(fresh.access_token);
    assert.ok(tools.includes("search_workspace"));

    const [grant] = await listAssistants(userId);
    assert.strictEqual(await revokeAssistant(userId, grant?.grantId ?? ""), true);
    const revoked = await connectorFetch({ bearer: fresh.access_token, body: rpc("tools/list") });
    assert.strictEqual(revoked.status, 401);
    const dead = await refreshTokens(clientId, fresh.refresh_token);
    assert.notStrictEqual(dead.status, 200);
    assert.strictEqual(await revokeAssistant(userId, grant?.grantId ?? ""), false);
  });
});
