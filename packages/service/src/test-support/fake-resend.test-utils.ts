import { once } from "node:events";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

import { z } from "zod";

const emailSchema = z.object({ subject: z.string(), text: z.string(), to: z.string() });

/** Stands in for Resend, over HTTP: takes any email, and says which code it last
 * sent an address, once. */
export const startFakeResend = async (port: number) => {
  const codes = new Map<string, string>();

  const server = createServer((request, response) => {
    const take = async () => {
      const { subject, to } = emailSchema.parse(await json(request));
      codes.set(to, /\d{8}/u.exec(subject)?.[0] ?? "");
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ id: "an-email" }));
    };

    void take();
  });

  server.listen(port, "127.0.0.1");
  await once(server, "listening");

  return {
    close: async () => {
      server.closeAllConnections();
      server.close();
      await once(server, "close");
    },
    takeCode: (to: string) => {
      const code = codes.get(to) ?? null;
      codes.delete(to);

      return code;
    },
  };
};
