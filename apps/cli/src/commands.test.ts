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
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { run } from "./commands.ts";
import { credentialsPath, readHeld, writeHeld } from "./credentials.ts";
import { BUILD } from "./product.ts";

const SITE = "http://localhost:5174";
const BEARER = "session-token.signature";
const EMAIL = "kai@example.test";
const USER_AGENT = "inteligir-command/0.7.0 (Linux)";

const site = setupServer();

beforeAll(() => {
  site.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  site.resetHandlers();
});

afterAll(() => {
  site.close();
});

const os = implement(v1Contract);

const served = (router: AnyRouter) => {
  const handler = new RPCHandler(router, { errorStatusMap: V1_ERROR_STATUS_MAP });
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
          await Promise.resolve();
        },
      },
      argv,
    );

  const signedIn = async () => {
    await writeHeld(credentialsPath(env), { bearer: BEARER, email: EMAIL, site: SITE });
  };

  return { call, env, opened, out, said, signedIn, waited };
};

describe("signing in", () => {
  it("shows the code, opens the site's page, waits for the person and keeps the sign-in", async () => {
    const { call, env, opened, out, said, waited } = await harness();
    const polls: string[] = [];

    site.use(
      http.post(`${SITE}/api/auth/device/code`, async ({ request }) => {
        const form = new URLSearchParams(await request.text());
        expect(form.get("client_id")).toBe("inteligir-command");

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
        expect(request.headers.get("user-agent")).toBe(USER_AGENT);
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

    expect(await call("sign-in", "--site", SITE, "--json")).toBe(0);

    expect(said.join("\n")).toContain("ABCD-EFGH");
    expect(opened).toStrictEqual([`${SITE}/connect/device?user_code=ABCDEFGH`]);
    expect(waited).toStrictEqual([5000, 5000, 10_000]);
    expect(JSON.parse(out.join("\n"))).toStrictEqual({ email: EMAIL, site: SITE });
    await expect(readHeld(credentialsPath(env))).resolves.toStrictEqual({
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

    expect(await call("sign-in", "--site", SITE)).toBe(1);
    expect(said.join("\n")).toContain("turned down");
    await expect(readHeld(credentialsPath(env))).resolves.toBeNull();
  });
});

describe("a tool", () => {
  it("calls its row on /v1 as the signed-in session, and prints the answer as JSON", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();
    const asked: unknown[] = [];

    const seen = served({
      library: {
        search: os.library.search.handler(({ input }) => {
          asked.push(input);

          return { cursor: null, hits: [] };
        }),
      },
    });

    expect(await call("search_library", "--query", "garden plans", "--limit", "5")).toBe(0);

    expect(asked).toStrictEqual([expect.objectContaining({ limit: 5, query: "garden plans" })]);
    expect(seen[0]?.get("authorization")).toBe(`Bearer ${BEARER}`);
    expect(seen[0]?.get(CLIENT_BUILD_HEADER)).toBe(BUILD);
    expect(JSON.parse(out.join("\n"))).toStrictEqual({ cursor: null, hits: [] });
  });

  it("prints one value with --field, a string bare", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();

    served({
      library: { guide: os.library.guide.handler(() => ({ markdown: "# Notes" })) },
    });

    expect(await call("read_guide", "--field", "markdown")).toBe(0);
    expect(out).toStrictEqual(["# Notes"]);
  });

  it("takes every argument as one JSON object, and gives a write its own operation id", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();
    const asked: unknown[] = [];

    served({
      library: {
        items: {
          createNote: os.library.items.createNote.handler(({ errors, input }) => {
            asked.push(input);

            throw errors.QUOTA({ data: { bytesCap: 10, bytesUsed: 10 } });
          }),
        },
      },
    });

    expect(await call("create_note", "--input", '{"markdown":"Plant tulips"}')).toBe(1);
    expect(asked).toStrictEqual([
      expect.objectContaining({ markdown: "Plant tulips", opId: expect.any(String) }),
    ]);
    expect(said.join("\n")).toContain("Your library is full.");
  });

  it("refuses arguments the tool can't take before calling it", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();

    expect(await call("search_library", "--limit", "5")).toBe(2);
    expect(said.join("\n")).toContain("query");
  });

  it("says to sign in when nothing is kept, or the site ended the sign-in", async () => {
    const signedOut = await harness();
    expect(await signedOut.call("read_guide")).toBe(2);
    expect(signedOut.said.join("\n")).toContain("inteligir sign-in");

    const ended = await harness();
    await ended.signedIn();
    served({
      library: {
        guide: os.library.guide.handler(({ errors }) => {
          throw errors.UNAUTHORIZED();
        }),
      },
    });
    expect(await ended.call("read_guide")).toBe(2);
    expect(ended.said.join("\n")).toContain("inteligir sign-in");
  });

  it("says to update when the site refuses this build", async () => {
    const { call, said, signedIn } = await harness();
    await signedIn();
    served({
      library: {
        guide: os.library.guide.handler(({ errors }) => {
          throw errors.CLIENT_OUTDATED();
        }),
      },
    });

    expect(await call("read_guide")).toBe(2);
    expect(said.join("\n")).toContain("too old");
  });
});

describe("the rest", () => {
  it("lists the tools, as JSON too", async () => {
    const { call, out } = await harness();

    expect(await call("tools", "--json")).toBe(0);
    const listed: unknown = JSON.parse(out.join("\n"));
    expect(listed).toContainEqual(
      expect.objectContaining({ name: "search_library", writes: false }),
    );
    expect(listed).toContainEqual(expect.objectContaining({ name: "create_note", writes: true }));
  });

  it("says who is signed in", async () => {
    const { call, out, signedIn } = await harness();
    await signedIn();
    sessionAnswers();

    expect(await call("whoami", "--field", "email")).toBe(0);
    expect(out).toStrictEqual([EMAIL]);
  });

  it("ends the sign-in on the site as it forgets it", async () => {
    const { call, env, signedIn } = await harness();
    await signedIn();
    const ended: (string | null)[] = [];

    site.use(
      http.post(`${SITE}/api/auth/sign-out`, ({ request }) => {
        ended.push(request.headers.get("authorization"));

        return HttpResponse.json({ success: true });
      }),
    );

    expect(await call("sign-out")).toBe(0);
    expect(ended).toStrictEqual([`Bearer ${BEARER}`]);
    await expect(readHeld(credentialsPath(env))).resolves.toBeNull();
  });

  it("exits 2 on a command it doesn't know, and prints help for a tool", async () => {
    const { call, out } = await harness();

    expect(await call("plant_tulips")).toBe(2);
    expect(await call("search_library", "--help")).toBe(0);
    expect(out.join("\n")).toContain("--query");
  });
});
