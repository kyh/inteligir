import { CLIENT_BUILD_HEADER } from "@repo/contract/client-build";
import { PHONE_ORIGIN } from "@repo/contract/origin";
import { rateLimit } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { holderRateKey, RATE_WINDOWS } from "../rate-limit.ts";
import {
  sessionOf,
  sessionTokenOf,
  signInPhone,
  signUpUser,
} from "../test-support/auth-requests.test-utils.ts";
import {
  buildHeaders,
  extensionHeaders,
  FLOOR_VERSION,
  pageHeaders,
  phoneHeaders,
  v1Link,
  v1Post,
} from "../test-support/v1-link.test-utils.ts";

const OUTDATED = { code: "CLIENT_OUTDATED", defined: true, status: 426 };
const SIGNED_OUT = { code: "UNAUTHORIZED", defined: true, status: 401 };
const TOO_MANY = { code: "TOO_MANY_REQUESTS", defined: true, status: 429 };

const versionAround = (majorStep: number, minorStep: number) => {
  const [major = "0", minor = "0"] = FLOOR_VERSION.split(".");

  return `${String(Number(major) + majorStep)}.${String(Number(minor) + minorStep)}.99`;
};

const asBuild = (phone: string, build: string | null) => {
  const headers = { cookie: phone, "expo-origin": PHONE_ORIGIN };

  return (build === null ? headers : { ...headers, [CLIENT_BUILD_HEADER]: build }) satisfies Record<
    string,
    string
  >;
};

const signedIn = async (email: string) => {
  const { cookie } = await signUpUser(email);

  return { cookie, phone: await signInPhone(email) } satisfies { cookie: string; phone: string };
};

const refusalOfList = async (headers: Record<string, string>) => {
  const link = v1Link(headers);

  return await link.refusalOf(link.account.devices.list());
};

dbSuite("the build floor", () => {
  it("refuses a call that names no build, or one it cannot read", async () => {
    const { phone } = await signedIn("floor-missing@example.test");

    for (const build of [null, "", FLOOR_VERSION, "latest+desktop"]) {
      assert.deepStrictEqual(await refusalOfList(asBuild(phone, build)), OUTDATED, String(build));
    }
  });

  it("refuses a build below the floor, and its prerelease, before it judges the session", async () => {
    const { phone } = await signedIn("floor-below@example.test");
    const below = `${versionAround(0, -1)}+desktop`;

    for (const build of [below, `${FLOOR_VERSION}-beta.1+mobile`]) {
      assert.deepStrictEqual(await refusalOfList(asBuild(phone, build)), OUTDATED, build);
    }

    assert.deepStrictEqual(await refusalOfList({ [CLIENT_BUILD_HEADER]: below }), OUTDATED);
    assert.notStrictEqual(await sessionOf({ cookie: phone }), null);
  });

  it("answers a build at or above the floor, whatever platform it names", async () => {
    const { phone } = await signedIn("floor-at@example.test");

    for (const headers of [phoneHeaders(phone), asBuild(phone, `${versionAround(1, 0)}+android`)]) {
      const { devices } = await v1Link(headers).account.devices.list();
      assert.deepStrictEqual(
        devices.map((row) => row.name),
        ["Chrome on Mac", "iPhone"],
      );
    }
  });

  it("answers the site's own pages, which ship in the same deployment and name no build", async () => {
    const { cookie } = await signedIn("floor-page@example.test");
    const { devices } = await v1Link(pageHeaders(cookie)).account.devices.list();
    assert.strictEqual(devices.filter((device) => device.current).length, 1);
    assert.deepStrictEqual(
      await refusalOfList({ ...pageHeaders(cookie), "sec-fetch-site": "cross-site" }),
      OUTDATED,
    );
    assert.deepStrictEqual(
      await refusalOfList({ ...pageHeaders(cookie), authorization: "Bearer any" }),
      OUTDATED,
    );
  });
});

dbSuite("the door a session comes through", () => {
  it("refuses a call with no session before it reads its path or body", async () => {
    for (const row of ["account/devices/revoke", "account/no-such-row", "workspace/files/read"]) {
      const answer = await v1Post(row, buildHeaders(), JSON.stringify({ json: { id: 7 } }));
      assert.strictEqual(answer.status, 401, row);
      assert.partialDeepStrictEqual(
        await answer.json(),
        {
          json: { code: "UNAUTHORIZED", defined: true },
        },
        row,
      );
    }
  });

  it("reads the phone's cookie under its app scheme alone", async () => {
    const { phone } = await signedIn("door-phone@example.test");
    assert.partialDeepStrictEqual(await v1Link(phoneHeaders(phone)).account.devices.list(), {
      devices: [{ name: "Chrome on Mac" }, { name: "iPhone" }],
    });

    for (const headers of [
      { ...buildHeaders(), cookie: phone },
      { ...buildHeaders(), cookie: phone, "expo-origin": "exp://192.168.1.2:8081" },
      { ...buildHeaders(), cookie: phone, "sec-fetch-site": "cross-site" },
    ]) {
      assert.deepStrictEqual(await refusalOfList(headers), SIGNED_OUT);
    }
  });

  it("reads the site's own tab on its cookie, and no other page riding it", async () => {
    const { cookie } = await signedIn("door-page@example.test");
    assert.partialDeepStrictEqual(await v1Link(pageHeaders(cookie)).account.devices.list(), {
      devices: [{ current: true }, { current: false }],
    });
    assert.deepStrictEqual(
      await refusalOfList({ ...buildHeaders(), cookie, "sec-fetch-site": "cross-site" }),
      SIGNED_OUT,
    );
  });
});

dbSuite("the extension's bearer", () => {
  it("reads the browser's own signed session cookie", async () => {
    const { cookie } = await signedIn("door-extension@example.test");
    const { devices } = await v1Link(extensionHeaders(cookie)).account.devices.list();
    assert.strictEqual(devices.find((device) => device.current)?.name, "Chrome on Mac");
  });

  it("refuses a bearer no session signed, and never reads the cookie beside it", async () => {
    const { cookie } = await signedIn("door-bad-bearer@example.test");
    const [token = "", signature = ""] = decodeURIComponent(sessionTokenOf(cookie)).split(".");

    for (const bearer of [
      "not-a-session",
      token,
      `${token}.${signature.split("").toReversed().join("")}`,
    ]) {
      assert.deepStrictEqual(
        await refusalOfList({ ...phoneHeaders(cookie), authorization: `Bearer ${bearer}` }),
        SIGNED_OUT,
        bearer,
      );
    }
  });
});

dbSuite("the session's minute", () => {
  it("answers a session's calls up to the minute's max and refuses the next until its window opens, its session live and its account's others answered", async () => {
    const { cookie, phone } = await signedIn("minute-spent@example.test");
    const phoneSession = await sessionOf({ cookie: phone });

    if (phoneSession === null) {
      throw new Error("the phone signed in with no session");
    }

    await db.insert(rateLimit).values({
      count: RATE_WINDOWS.rpcCall.max - 1,
      id: crypto.randomUUID(),
      key: holderRateKey("rpcCall", phoneSession.session.id),
      lastRequest: Date.now(),
    });

    assert.partialDeepStrictEqual(await v1Link(phoneHeaders(phone)).account.devices.list(), {
      devices: [{ current: false }, { current: true }],
    });
    assert.deepStrictEqual(await refusalOfList(phoneHeaders(phone)), TOO_MANY);
    const refused = await v1Post("account/devices/list", phoneHeaders(phone));
    assert.strictEqual(refused.status, 429);
    assert.ok(Number(refused.headers.get("retry-after")) >= 59);
    assert.ok(Number(refused.headers.get("retry-after")) <= 61);

    assert.notStrictEqual(await sessionOf({ cookie: phone }), null);
    assert.partialDeepStrictEqual(await v1Link(pageHeaders(cookie)).account.devices.list(), {
      devices: [{ current: true }, { current: false }],
    });
  });

  it("is spent only by a signed call, so a refused one leaves it whole", async () => {
    const { phone } = await signedIn("minute-unsigned@example.test");
    const phoneSession = await sessionOf({ cookie: phone });

    if (phoneSession === null) {
      throw new Error("the phone signed in with no session");
    }

    await refusalOfList(asBuild(phone, null));
    await refusalOfList({ ...buildHeaders(), cookie: phone });

    const minute = holderRateKey("rpcCall", phoneSession.session.id);
    assert.deepStrictEqual(await db.select().from(rateLimit).where(eq(rateLimit.key, minute)), []);
  });
});
