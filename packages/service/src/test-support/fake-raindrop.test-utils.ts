import { once } from "node:events";
import { createServer } from "node:http";

export const RAINDROP_TOKEN = "a test token";

interface FakeRaindrop {
  readonly id: number;
  readonly link: string;
  readonly note: string;
  readonly tags: readonly string[];
  readonly title: string;
}

/**
 * Stands in for Raindrop, over HTTP: one account, what it saved, and the one token that opens it.
 * After `refuse` the token opens nothing any more.
 */
export const startFakeRaindrop = async ({ port = 0 }: { port?: number } = {}) => {
  let items: readonly FakeRaindrop[] = [];
  let isRefusing = false;

  const answerTo = (url: string) => {
    const { pathname, searchParams } = new URL(url, "http://raindrop.invalid");

    if (pathname === "/rest/v1/user") {
      return { result: true, user: { fullName: "Ada Lovelace" } };
    }

    const size = Number(searchParams.get("perpage"));
    const from = Number(searchParams.get("page")) * size;

    return {
      items: items.slice(from, from + size).map(({ id, ...item }) => ({
        ...item,
        _id: id,
        created: new Date(Date.UTC(2026, 0, id)).toISOString(),
        excerpt: "",
      })),
      result: true,
    };
  };

  const server = createServer((request, response) => {
    const isLetIn = !isRefusing && request.headers.authorization === `Bearer ${RAINDROP_TOKEN}`;
    response.writeHead(isLetIn ? 200 : 401, { "content-type": "application/json" });
    response.end(JSON.stringify(isLetIn ? answerTo(request.url ?? "/") : { result: false }));
  });

  server.listen(port, "127.0.0.1");
  await once(server, "listening");

  return {
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
    refuse: () => {
      isRefusing = true;
    },
    setItems: (next: readonly FakeRaindrop[]) => {
      items = next;
    },
  };
};
