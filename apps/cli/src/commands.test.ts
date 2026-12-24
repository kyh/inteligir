import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { CLIENT_BUILD_HEADER } from "@repo/contract/client-build";
import { V1_RPC_PATH, v1Contract } from "@repo/contract/rpc/v1-contract";
import { V1_ERROR_STATUS_MAP } from "@repo/contract/rpc/v1-errors";
import { implement } from "@orpc/server";
import type { AnyRouter } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { createConsola } from "consola";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";

import { run } from "./commands.ts";
import { credentialsPath, readHeld, writeHeld } from "./credentials.ts";
import { BUILD } from "./product.ts";

const SITE = "http://localhost:5174";
const BEARER = "session-token.signature";
const EMAIL = "kai@example.test";
const USER_AGENT = "inteligir-command/0.7.0 (Linux)";

const site = setupServer();

before(() => {
  site.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  site.resetHandlers();
});

after(() => {
  site.close();
});

const os = implement(v1Contract);

const served = (router: AnyRouter) => {
  const handler = new RPCHandler(router, { errorStatuses: V1_ERROR_STATUS_MAP });
  const seen: Headers[] = [];

  site.use(
    http.post(`${SITE}${V1_RPC_PATH}/*`, async ({ request }) => {
      seen.push(request.headers);
      const { response } = await handler.handle(request, { context: {}, prefix: V1_RPC_PATH });

      return response ?? new HttpResponse(null, { status: 404 });
    }),
  );

  return seen;
};

const sessionAnswers = () => {
  site.use(
    http.get(`${SITE}/api/auth/get-session`, ({ request }) =>
      request.headers.get("authorization") === `Bearer ${BEARER}`
        ? HttpResponse.json({ session: { id: "s1" }, user: { email: EMAIL } })
        : HttpResponse.json(null),
    ),
  );
};

const harness = async () => {
  const env = { XDG_CONFIG_HOME: await mkdtemp(path.join(tmpdir(), "inteligir-cli-")) };
  const out: string[] = [];
  const said: string[] = [];
  const opened: string[] = [];
  const waited: number[] = [];
  let clock = 0;

  const pass = (ms: number) => {
    clock += ms;
  };

  const say = createConsola({
    level: 5,
    reporters: [
      {
        log: ({ args }) => {
          said.push(args.map(String).join(" "));
        },
      },
    ],
  });

  const call = async (...argv: string[]) =>
    await run(
      {
        env,
        fetch: globalThis.fetch,
        now: () => clock,
        open: (url) => {
          opened.push(url.href);
        },
        out: (text) => {
          out.push(text);
        },
        say,
        userAgent: USER_AGENT,
        wait: async (ms) => {
          waited.push(ms);
          pass(ms);
          await Promise.resolve();
        },
      },
      argv,
    );

  const signedIn = async () => {
    await writeHeld(credentialsPath(env), { bearer: BEARER, email: EMAIL, site: SITE });
  };

  return { call, env, opened, out, pass, said, signedIn, waited };
};

describe("signing in", () => {
  it("shows the code, opens the site's page, waits for the person and keeps the sign-in", async () => {
    const { call, env, opened, out, said, waited } = await harness();
    const polls: string[] = [];

    site.use(
      http.post(`${SITE}/api/auth/device/code`, async ({ request }) => {
        const form = new URLSearchParams(await request.text());
        assert.strictEqual(form.get("client_id"), "inteligir-command");

        return HttpResponse.json({
          device_code: "device-1",
          expires_in: 600,
          interval: 5,
          user_code: "ABCDEFGH",
          verification_uri: `${SITE}/connect/device`,
          verification_uri_complete: `${SITE}/connect/device?user_code=ABCDEFGH`,
        });
      }),
      http.post(`${SITE}/api/auth/device/token`, async ({ request }) => {
        assert.strictEqual(request.headers.get("user-agent"), USER_AGENT);
        polls.push(await request.text());

        return polls.length < 3
          ? HttpResponse.json(
              { error: polls.length === 1 ? "authorization_pending" : "slow_down" },
              { status: 400 },
            )
          : HttpResponse.json({ access_token: BEARER, token_type: "Bearer" });
      }),
    );
    sessionAnswers();

    assert.strictEqual(await call("sign-in", "--site", SITE, "--json"), 0);

    assert.ok(said.join("\n").includes("ABCD-EFGH"));
    assert.deepStrictEqual(opened, [`${SITE}/connect/device?user_code=ABCDEFGH`]);
    assert.deepStrictEqual(waited, [5000, 5000, 10_000]);
    assert.deepStrictEqual(JSON.parse(out.join("\n")), { email: EMAIL, site: SITE });
    assert.deepStrictEqual(await readHeld(credentialsPath(env)), {
      bearer: BEARER,
      email: EMAIL,
      site: SITE,
    });
  });

  it("stops when the person turns it down", async () => {
    const { call, env, said } = await harness();

    site.use(
      http.post(`${SITE}/api/auth/device/code`, () =>
        HttpResponse.json({
          device_code: "device-1",
          expires_in: 600,
          interval: 5,
          user_code: "ABCDEFGH",
          verification_uri: `${SITE}/connect/device`,
          verification_uri_complete: `${SITE}/connect/device?user_code=ABCDEFGH`,
        }),
      ),
      http.post(`${SITE}/api/auth/device/token`, () =>
        HttpResponse.json({ error: "access_denied" }, { status: 400 }),
      ),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.ok(said.join("\n").includes("turned down"));
    assert.strictEqual(await readHeld(credentialsPath(env)), null);
  });
});

const askedCode = () =>
  http.post(`${SITE}/api/auth/device/code`, () =>
    HttpResponse.json({
      device_code: "device-1",
      expires_in: 600,
      interval: 5,
      user_code: "ABCDEFGH",
      verification_uri: `${SITE}/connect/device`,
      verification_uri_complete: `${SITE}/connect/device?user_code=ABCDEFGH`,
    }),
  );

describe("a sign-in's wait", () => {
  it("keeps waiting through a site that doesn't answer, at the same pace", async () => {
    const { call, env, waited } = await harness();
    let polls = 0;

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () => {
        polls += 1;

        if (polls === 1) {
          return new HttpResponse("<html>Bad gateway</html>", { status: 502 });
        }

        return polls === 2
          ? HttpResponse.json({ error: "server_error" }, { status: 500 })
          : HttpResponse.json({ access_token: BEARER, token_type: "Bearer" });
      }),
    );
    sessionAnswers();

    assert.strictEqual(await call("sign-in", "--site", SITE), 0);
    assert.deepStrictEqual(waited, [5000, 5000, 5000]);
    const held = await readHeld(credentialsPath(env));
    assert.strictEqual(held?.bearer, BEARER);
  });

  it("keeps waiting, more slowly, when a request never reaches the site", async () => {
    const { call, env, waited } = await harness();
    let polls = 0;

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () => {
        polls += 1;

        return polls === 1
          ? HttpResponse.error()
          : HttpResponse.json({ access_token: BEARER, token_type: "Bearer" });
      }),
    );
    sessionAnswers();

    assert.strictEqual(await call("sign-in", "--site", SITE), 0);
    assert.deepStrictEqual(waited, [5000, 10_000]);
    const held = await readHeld(credentialsPath(env));
    assert.strictEqual(held?.bearer, BEARER);
  });

  it("counts the time a failed request took, never asking once the code has run out", async () => {
    const { call, pass, said, waited } = await harness();
    let polls = 0;

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () => {
        polls += 1;
        pass(300_000);

        return HttpResponse.error();
      }),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.deepStrictEqual(waited, [5000, 10_000]);
    assert.strictEqual(polls, 2);
    assert.ok(said.join("\n").includes("ran out"));
  });

  it("stops at the code's last second, never asking about one that has run out", async () => {
    const { call, said, waited } = await harness();
    let polls = 0;

    site.use(
      http.post(`${SITE}/api/auth/device/code`, () =>
        HttpResponse.json({
          device_code: "device-code",
          expires_in: 12,
          interval: 5,
          user_code: "ABCDEFGH",
          verification_uri: `${SITE}/connect/device`,
          verification_uri_complete: `${SITE}/connect/device?user_code=ABCDEFGH`,
        }),
      ),
      http.post(`${SITE}/api/auth/device/token`, () => {
        polls += 1;

        return HttpResponse.json({ error: "authorization_pending" }, { status: 400 });
      }),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.deepStrictEqual(waited, [5000, 5000]);
    assert.strictEqual(polls, 2);
    assert.ok(said.join("\n").includes("ran out"));
  });

  it("says a code ran out only when the site says so", async () => {
    const { call, said } = await harness();

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () =>
        HttpResponse.json({ error: "expired_token" }, { status: 400 }),
      ),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.ok(said.join("\n").includes("ran out"));
  });

  it("stops at once on a code the site refuses, saying so", async () => {
    const { call, said, waited } = await harness();

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () =>
        HttpResponse.json(
          { error: "invalid_grant", error_description: "Invalid device code" },
          { status: 400 },
        ),
      ),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.deepStrictEqual(waited, [5000]);
    assert.ok(said.join("\n").includes("refused"));
    assert.ok(!said.join("\n").includes("ran out"));
  });

  it("says a code ran out when the site never answered before it did", async () => {
    const { call, said, waited } = await harness();

    site.use(
      http.post(`${SITE}/api/auth/device/code`, () =>
        HttpResponse.json({
          device_code: "device-1",
          expires_in: 10,
          interval: 5,
          user_code: "ABCDEFGH",
          verification_uri: `${SITE}/connect/device`,
          verification_uri_complete: `${SITE}/connect/device?user_code=ABCDEFGH`,
        }),
      ),
      http.post(`${SITE}/api/auth/device/token`, () => new HttpResponse(null, { status: 503 })),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.deepStrictEqual(waited, [5000, 5000]);
    assert.ok(said.join("\n").includes("ran out"));
  });

  it("slows down when the site limits its polls", async () => {
    const { call, waited } = await harness();
    let polls = 0;

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () => {
        polls += 1;

        return polls === 1
          ? new HttpResponse(null, { status: 429 })
          : HttpResponse.json({ access_token: BEARER, token_type: "Bearer" });
      }),
    );
    sessionAnswers();

    assert.strictEqual(await call("sign-in", "--site", SITE), 0);
    assert.deepStrictEqual(waited, [5000, 10_000]);
  });

  it("keeps nothing when the site doesn't take the bearer it granted", async () => {
    const { call, env, said } = await harness();

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () =>
        HttpResponse.json({ access_token: BEARER, token_type: "Bearer" }),
      ),
      http.get(`${SITE}/api/auth/get-session`, () => HttpResponse.json(null)),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 1);
    assert.ok(said.join("\n").includes("doesn't take the sign-in"));
    assert.strictEqual(await readHeld(credentialsPath(env)), null);
  });

  it("keeps the sign-in when the site can't say whose it is yet", async () => {
    const { call, env, said } = await harness();

    site.use(
      askedCode(),
      http.post(`${SITE}/api/auth/device/token`, () =>
        HttpResponse.json({ access_token: BEARER, token_type: "Bearer" }),
      ),
      http.get(`${SITE}/api/auth/get-session`, () => new HttpResponse(null, { status: 503 })),
    );

    assert.strictEqual(await call("sign-in", "--site", SITE), 0);
    assert.ok(said.join("\n").includes("whoami"));
    const held = await readHeld(credentialsPath(env));
    assert.strictEqual(held?.bearer, BEARER);
  });
});

describe("a tool", () => {
  it("calls its row on /v1 as the signed-in session, and prints the answer as JSON", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();
    const asked: { readonly limit?: number; readonly query?: string }[] = [];

    const seen = served({
      workspace: {
        search: os.workspace.search.handler(({ input }) => {
          asked.push(input);

          return { cursor: null, hits: [] };
        }),
      },
    });

    assert.strictEqual(
      await call("search_workspace", "--query", "garden plans", "--limit", "5"),
      0,
    );

    assert.strictEqual(asked.length, 1);
    assert.partialDeepStrictEqual(asked, [{ limit: 5, query: "garden plans" }]);
    assert.strictEqual(seen[0]?.get("authorization"), `Bearer ${BEARER}`);
    assert.strictEqual(seen[0]?.get(CLIENT_BUILD_HEADER), BUILD);
    assert.deepStrictEqual(JSON.parse(out.join("\n")), { cursor: null, hits: [] });
  });

  it("prints one value with --field, a string bare", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();

    served({
      workspace: { guide: os.workspace.guide.handler(() => ({ markdown: "# Notes" })) },
    });

    assert.strictEqual(await call("read_guide", "--field", "markdown"), 0);
    assert.deepStrictEqual(out, ["# Notes"]);
  });

  it("takes every argument as one JSON object, and gives a write its own operation id", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();
    const asked: { readonly markdown?: string; readonly opId?: string }[] = [];

    served({
      workspace: {
        files: {
          createNote: os.workspace.files.createNote.handler(({ errors, input }) => {
            asked.push(input);

            throw errors.QUOTA({ data: { bytesCap: 10, bytesUsed: 10 } });
          }),
        },
      },
    });

    assert.strictEqual(await call("create_note", "--input", '{"markdown":"Plant tulips"}'), 1);
    assert.strictEqual(asked.length, 1);
    assert.strictEqual(asked[0]?.markdown, "Plant tulips");
    assert.notStrictEqual(asked[0]?.opId, undefined);
    assert.ok(said.join("\n").includes("Your workspace is full."));
  });

  it("refuses arguments the tool can't take before calling it", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();

    assert.strictEqual(await call("search_workspace", "--limit", "5"), 2);
    assert.ok(said.join("\n").includes("query"));
  });

  it("says to sign in when nothing is kept, or the site ended the sign-in", async () => {
    const signedOut = await harness();
    assert.strictEqual(await signedOut.call("read_guide"), 2);
    assert.ok(signedOut.said.join("\n").includes("inteligir sign-in"));

    const ended = await harness();
    await ended.signedIn();
    served({
      workspace: {
        guide: os.workspace.guide.handler(({ errors }) => {
          throw errors.UNAUTHORIZED();
        }),
      },
    });
    assert.strictEqual(await ended.call("read_guide"), 2);
    assert.ok(ended.said.join("\n").includes("inteligir sign-in"));
  });

  it("says to update when the site refuses this build", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();
    served({
      workspace: {
        guide: os.workspace.guide.handler(({ errors }) => {
          throw errors.CLIENT_OUTDATED();
        }),
      },
    });

    assert.strictEqual(await call("read_guide"), 2);
    assert.ok(said.join("\n").includes("too old"));
  });
});

describe("the rest", () => {
  it("lists the tools, as JSON too", async () => {
    const { call, out } = await harness();

    assert.strictEqual(await call("tools", "--json"), 0);
    const listed: unknown = JSON.parse(out.join("\n"));
    assert.partialDeepStrictEqual(listed, [{ name: "search_workspace", writes: false }]);
    assert.partialDeepStrictEqual(listed, [{ name: "create_note", writes: true }]);
  });

  it("says who is signed in", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();
    sessionAnswers();

    assert.strictEqual(await call("whoami", "--field", "email"), 0);
    assert.deepStrictEqual(out, [EMAIL]);
  });

  it("ends the sign-in on the site as it forgets it", async () => {
    const { call, env, said, signedIn } = await harness();
    await signedIn();
    const ended: (string | null)[] = [];

    site.use(
      http.post(`${SITE}/api/auth/sign-out`, ({ request }) => {
        ended.push(request.headers.get("authorization"));

        return HttpResponse.json({ success: true });
      }),
    );

    assert.strictEqual(await call("sign-out"), 0);
    assert.deepStrictEqual(ended, [`Bearer ${BEARER}`]);
    assert.ok(!said.join("\n").includes("only this computer"));
    assert.strictEqual(await readHeld(credentialsPath(env)), null);
  });

  it("says only this computer forgets when the site refuses to end the sign-in", async () => {
    const { call, env, said, signedIn } = await harness();
    await signedIn();

    site.use(http.post(`${SITE}/api/auth/sign-out`, () => new HttpResponse(null, { status: 500 })));

    assert.strictEqual(await call("sign-out"), 0);
    assert.ok(said.join("\n").includes("only this computer"));
    assert.strictEqual(await readHeld(credentialsPath(env)), null);
  });

  it("exits 2 on a command it doesn't know, and prints help for a tool", async () => {
    const { call, out } = await harness();

    assert.strictEqual(await call("plant_tulips"), 2);
    assert.strictEqual(await call("search_workspace", "--help"), 0);
    assert.ok(out.join("\n").includes("--query"));
  });
});
