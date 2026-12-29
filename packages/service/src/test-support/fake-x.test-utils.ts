import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { text } from "node:stream/consumers";

import type { z } from "zod";

export const FAKE_X_APP = { clientId: "an-app", clientSecret: "right secret" };

interface FakePost {
  readonly id: string;
  readonly text: string;
}

type Json = z.infer<ReturnType<typeof z.json>>;

const json = (body: Json, status = 200) => ({ body, location: "", status });

/**
 * Stands in for X, over HTTP: an app's sign-in with its code challenge, tokens that are each renewed
 * once, and one account's bookmarks. An app named `refused` is turned down by its owner. After
 * `failWith`, every call past sign-in answers that status, until it is given null.
 */
export const startFakeX = async ({ port = 0 }: { port?: number } = {}) => {
  const asked: string[] = [];
  const codes = new Map<string, string>();
  const accessTokens = new Set<string>();
  const refreshTokens = new Set<string>();
  let bookmarks: readonly FakePost[] = [];
  let failure: number | null = null;

  const makeTokens = () => {
    const tokens = { access_token: randomUUID(), refresh_token: randomUUID() };
    accessTokens.add(tokens.access_token);
    refreshTokens.add(tokens.refresh_token);

    return json({ ...tokens, expires_in: 7200, token_type: "bearer" });
  };

  const authorize = (query: URLSearchParams) => {
    const back = new URL(query.get("redirect_uri") ?? "");
    back.searchParams.set("state", query.get("state") ?? "");

    if (query.get("client_id") === "refused") {
      back.searchParams.set("error", "access_denied");
    } else {
      const code = randomUUID();
      codes.set(code, query.get("code_challenge") ?? "");
      back.searchParams.set("code", code);
    }

    return { body: null, location: back.href, status: 302 };
  };

  const token = async (request: IncomingMessage) => {
    const form = new URLSearchParams(await text(request));
    const basic = (request.headers.authorization ?? "").replace("Basic ", "");
    const [, secret = ""] = Buffer.from(basic, "base64").toString().split(":");

    if (decodeURIComponent(secret.replaceAll("+", " ")) !== FAKE_X_APP.clientSecret) {
      return json({ error: "unauthorized_client" }, 401);
    }

    if (form.get("grant_type") === "refresh_token") {
      return refreshTokens.delete(form.get("refresh_token") ?? "")
        ? makeTokens()
        : json({ error: "invalid_request" }, 400);
    }

    const challenge = createHash("sha256")
      .update(form.get("code_verifier") ?? "")
      .digest("base64url");

    return codes.get(form.get("code") ?? "") === challenge
      ? makeTokens()
      : json({ error: "invalid_request" }, 400);
  };

  const bookmarksPage = (query: URLSearchParams) => {
    const from = Number(query.get("pagination_token") ?? 0);
    const to = from + Number(query.get("max_results"));

    return json({
      data: bookmarks.slice(from, to).map(({ id, text: words }) => ({ id, text: words })),
      meta: bookmarks.length > to ? { next_token: String(to) } : {},
    });
  };

  const answer = async (request: IncomingMessage) => {
    const { pathname, searchParams } = new URL(request.url ?? "/", "http://x.invalid");
    asked.push(`${pathname}?${searchParams.toString()}`);

    if (pathname === "/i/oauth2/authorize") {
      return authorize(searchParams);
    }

    if (pathname === "/2/oauth2/token") {
      return await token(request);
    }

    if (failure !== null) {
      return json({ title: "Refused" }, failure);
    }

    if (!accessTokens.has((request.headers.authorization ?? "").replace("Bearer ", ""))) {
      return json({ title: "Unauthorized" }, 401);
    }

    return pathname === "/2/users/me"
      ? json({ data: { id: "42", name: "Ada", username: "ada" } })
      : bookmarksPage(searchParams);
  };

  const server = createServer((request, response) => {
    void (async () => {
      const { body, location, status } = await answer(request);

      if (location !== "") {
        response.setHeader("location", location);
      }

      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    })();
  });

  server.listen(port, "127.0.0.1");
  await once(server, "listening");

  return {
    asked,
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
    failWith: (status: number | null) => {
      failure = status;
    },
    forgetAccess: () => {
      accessTokens.clear();
    },
    setBookmarks: (posts: readonly FakePost[]) => {
      bookmarks = posts;
    },
  };
};
