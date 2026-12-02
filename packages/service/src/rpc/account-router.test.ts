import { session } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import {
  authFetch,
  authPost,
  mintSignInCode,
  sessionOf,
  signInPhone,
  signUpUser,
  userIdOf,
} from "../test-support/auth-requests.test-utils.ts";
import { pageHeaders, phoneHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";

const DAY_MS = 86_400_000;

const signedUp = async (email: string) => {
  const { cookie } = await signUpUser(email);
  const phoneCookie = await signInPhone(email);

  return { cookie, phone: v1Link(phoneHeaders(phoneCookie)), phoneCookie };
};

dbSuite("the account's devices", () => {
  it("lists each by the device it signed in from, and refuses one signed out", async () => {
    const { cookie, phone, phoneCookie } = await signedUp("rows-list@example.test");
    const { devices } = await phone.account.devices.list();
    assert.deepStrictEqual(
      devices.map((row) => [row.name, row.current]),
      [
        ["Chrome on Mac", false],
        ["iPhone", true],
      ],
    );

    const signedOut = await authPost("/sign-out", phoneHeaders(phoneCookie));
    assert.strictEqual(signedOut.status, 200);
    assert.partialDeepStrictEqual(await phone.refusalOf(phone.account.devices.list()), {
      code: "UNAUTHORIZED",
      status: 401,
    });
    assert.partialDeepStrictEqual(await v1Link(pageHeaders(cookie)).account.devices.list(), {
      devices: [{ current: true, name: "Chrome on Mac" }],
    });
  });

  it("ends one of the account's own sessions by its id, and no other account's", async () => {
    const mine = await signedUp("rows-revoke@example.test");
    const theirs = await signedUp("rows-revoke-other@example.test");
    const tab = v1Link(pageHeaders(mine.cookie));
    const { devices } = await tab.account.devices.list();
    const phoneId = devices.find((device) => !device.current)?.id ?? "";
    const listed = await theirs.phone.account.devices.list();
    const theirPhone = listed.devices.find((device) => device.current);

    assert.partialDeepStrictEqual(
      await tab.refusalOf(tab.account.devices.revoke({ id: theirPhone?.id ?? "" })),
      { code: "NOT_FOUND", status: 404 },
    );
    assert.partialDeepStrictEqual(await theirs.phone.account.devices.list(), {
      devices: [{}, {}],
    });

    assert.deepStrictEqual(await tab.account.devices.revoke({ id: phoneId }), {
      revoked: true,
    });
    assert.partialDeepStrictEqual(await mine.phone.refusalOf(mine.phone.account.devices.list()), {
      code: "UNAUTHORIZED",
      status: 401,
    });
    assert.partialDeepStrictEqual(
      await tab.refusalOf(tab.account.devices.revoke({ id: phoneId })),
      { code: "NOT_FOUND", status: 404 },
    );
  });

  it("slides a session only on Better Auth's own read, whose cookie follows it", async () => {
    const { cookie } = await signUpUser("rows-slide@example.test");
    const accountId = await userIdOf(cookie);

    const expiresAt = async () => {
      const [row] = await db
        .select({ expiresAt: session.expiresAt })
        .from(session)
        .where(eq(session.userId, accountId));

      return row?.expiresAt.getTime();
    };

    const due = new Date(Date.now() + 5 * DAY_MS);
    await db.update(session).set({ expiresAt: due }).where(eq(session.userId, accountId));

    await v1Link(pageHeaders(cookie)).account.devices.list();
    assert.strictEqual(await expiresAt(), due.getTime());

    const read = await authFetch("/get-session", { headers: { cookie } });
    assert.ok(read.headers.getSetCookie().join("\n").includes("session_token"));
    assert.ok(((await expiresAt()) ?? 0) > due.getTime());
  });
});

dbSuite("deleting the account", () => {
  it("deletes it with a code mailed to it, and every device is signed out", async () => {
    const email = "rows-delete@example.test";
    const { cookie, phone, phoneCookie } = await signedUp(email);
    const code = await mintSignInCode(email);
    assert.deepStrictEqual(await phone.account.delete({ code }), {
      deleted: true,
    });

    for (const signedIn of [cookie, phoneCookie]) {
      assert.strictEqual(await sessionOf({ cookie: signedIn }), null);
    }

    assert.partialDeepStrictEqual(await phone.refusalOf(phone.account.devices.list()), {
      code: "UNAUTHORIZED",
      status: 401,
    });
  });

  it("refuses a wrong code, and a session past its minute's guesses", async () => {
    const email = "rows-delete-guesses@example.test";
    const { phone, phoneCookie } = await signedUp(email);
    const refusals = [];

    for (let guess = 0; guess < 6; guess += 1) {
      const code = `${String(guess)}00000`;
      refusals.push(await phone.refusalOf(phone.account.delete({ code })));
    }

    assert.deepStrictEqual(
      refusals.map((refusal) => [refusal.code, refusal.status]),
      [
        ...Array.from({ length: 5 }, () => ["INVALID_CREDENTIALS", 401]),
        ["TOO_MANY_REQUESTS", 429],
      ],
    );
    assert.partialDeepStrictEqual(
      await phone.refusalOf(phone.account.delete({ code: await mintSignInCode(email) })),
      { code: "TOO_MANY_REQUESTS", defined: true },
    );
    assert.notStrictEqual(await sessionOf({ cookie: phoneCookie }), null);
  });
});
