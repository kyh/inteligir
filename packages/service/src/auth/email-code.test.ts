import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { describe, it } from "node:test";

import { ADA, authPost } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { sendCode } from "./email-code.ts";

const PORT = 39_798;

describe("the code that signs somebody in", () => {
  startFromEmptyDatabase();

  it("is in the site's logs when nothing sends email, and signs them in", async ({ mock }) => {
    const log = mock.method(console, "log", () => {});

    const sent = await authPost("/email-otp/send-verification-otp", {
      email: ADA,
      type: "sign-in",
    });

    assert.strictEqual(sent.status, 200);

    const line = String(log.mock.calls[0]?.arguments[0]);
    assert.match(line, /ada@example\.com/u);
    const otp = /\d{8}/u.exec(line)?.[0] ?? "";
    const signedIn = await authPost("/sign-in/email-otp", { email: ADA, otp, username: "ada" });
    assert.strictEqual(signedIn.status, 200);
  });

  it("is emailed through Resend when it is set up", async () => {
    let status = 200;

    const asked: { authorization: string | undefined; body: Awaited<ReturnType<typeof json>> }[] =
      [];

    const resend = createServer((request, response) => {
      const take = async () => {
        asked.push({ authorization: request.headers.authorization, body: await json(request) });
        response.writeHead(status).end("{}");
      };

      void take();
    });

    resend.listen(PORT, "127.0.0.1");
    await once(resend, "listening");
    const from = "Inteligir <hello@example.com>";
    const service = { from, key: "a key", url: `http://127.0.0.1:${String(PORT)}/emails` };

    try {
      await sendCode(ADA, "12345678", service);
      status = 403;
      await assert.rejects(sendCode(ADA, "12345678", service), /Resend answered 403/u);
    } finally {
      resend.closeAllConnections();
      resend.close();
    }

    assert.partialDeepStrictEqual(asked[0], {
      authorization: "Bearer a key",
      body: { from, subject: "12345678 is your Inteligir code", to: ADA },
    });
  });
});
