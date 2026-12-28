import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server.js";

import { proxy } from "./proxy.ts";

const APP_ORIGIN = "http://localhost:3000";

test("sends a signed-out dashboard request to login, keeping its destination", () => {
  const response = proxy(new NextRequest(`${APP_ORIGIN}/dashboard?tab=a`));

  assert.equal(response.status, 307);
  assert.equal(
    response.headers.get("location"),
    `${APP_ORIGIN}/auth/login?nextPath=%2Fdashboard%3Ftab%3Da`,
  );
});

test("lets a request with a session cookie through", () => {
  const response = proxy(
    new NextRequest(`${APP_ORIGIN}/dashboard`, {
      headers: { cookie: "better-auth.session_token=any" },
    }),
  );

  assert.equal(response.headers.get("x-middleware-next"), "1");
});
