import { createHash, timingSafeEqual } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";

import { VAULT_BY_HEADER, vaultEngineContract } from "@repo/contract/rpc/vault-contract";
import { implement } from "@orpc/server";
import { RPCHandler } from "@orpc/server/node";
import { RequestLimitHandlerPlugin } from "@orpc/server/plugins";
import { z } from "zod";

import { engineRouter } from "./engine-router.ts";
import type { SyncedVault } from "./synced-vault.ts";

/** A saved page with its images, in base64. */
const BODY_MAX_BYTES = 16 * 1024 * 1024;

const boundSchema = z.object({ port: z.number() });

const digest = (text: string) => createHash("sha256").update(text).digest();

/** A header sent once, or nothing. */
const headerOf = (request: IncomingMessage, name: string) =>
  request.headersDistinct[name]?.[0] ?? "";

/**
 * The engine's one door. It listens before the vault is opened, so of two engines started for one
 * disk the second finds the port taken and ends without touching it.
 *
 * With nothing asked of it for a while the vault rests, ready for the machine to stop. The next
 * call wakes it.
 */
export const serveEngine = async ({
  build,
  idleMs,
  onStopped,
  open,
  port,
  token,
}: {
  build: string;
  idleMs: number;
  onStopped: () => void;
  open: () => Promise<SyncedVault>;
  port: number;
  token: string;
}) => {
  const expected = digest(`Bearer ${token}`);
  let opening: Promise<SyncedVault> | null = null;
  let turning: Promise<null> = Promise.resolve(null);
  let awake = false;
  let stopping = false;
  let active = 0;
  let usedAt = Date.now();

  /** Waking and resting never overlap, whoever asks. */
  const turn = async (to: "awake" | "resting") => {
    const before = turning;
    const { promise, resolve } = Promise.withResolvers<null>();
    turning = promise;

    try {
      await before;

      if (to === "awake" && !awake && !stopping) {
        opening ??= open();
        const vault = await opening;
        await vault.wake();
        awake = true;
      }

      if (to === "resting" && awake && (active === 0 || stopping)) {
        const vault = await opening;
        await vault?.rest();
        awake = false;
      }
    } catch (error) {
      // An open that failed is tried again by the next call.
      if (!awake) {
        opening = null;
      }

      throw error;
    } finally {
      resolve(null);
    }
  };

  const wakeVault = async () => {
    await turn("awake");

    if (opening === null || stopping) {
      throw new Error("The engine is stopping.");
    }

    return await opening;
  };

  const stop = async () => {
    if (stopping) {
      return;
    }

    stopping = true;
    clearInterval(watch);

    try {
      await turn("resting");
    } finally {
      server.close();
      server.closeAllConnections();
      onStopped();
    }
  };

  const os = implement(vaultEngineContract);

  const handler = new RPCHandler(
    {
      ...engineRouter,
      engine: {
        health: os.engine.health.handler(() => ({ build })),
        stop: os.engine.stop.handler(async () => {
          // Answered first: stopping ends every connection, this one included.
          setImmediate(() => {
            void stop();
          });

          return await Promise.resolve({ done: true } as const);
        }),
      },
    },
    {
      interceptors: [
        async (options) => {
          try {
            return await options.next();
          } catch (error) {
            // A message may quote a note or its name, so the log gets only the class.
            console.error("[engine] a call failed", {
              name: error instanceof Error ? error.name : "",
            });

            throw error;
          }
        },
      ],
      plugins: [new RequestLimitHandlerPlugin({ maxBodySize: BODY_MAX_BYTES })],
    },
  );

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    if (!timingSafeEqual(digest(headerOf(request, "authorization")), expected)) {
      response.writeHead(401).end();

      return;
    }

    active += 1;

    try {
      const { matched } = await handler.handle(request, response, {
        context: { by: decodeURIComponent(headerOf(request, VAULT_BY_HEADER)), open: wakeVault },
      });

      if (!matched) {
        response.writeHead(404).end();
      }
    } finally {
      active -= 1;
    }
  };

  const server = createServer((request, response) => {
    answer(request, response).catch(() => {
      response.destroy();
    });
  });

  const restWhenIdle = async () => {
    if (!awake || active > 0 || Date.now() - usedAt <= idleMs) {
      return;
    }

    try {
      const vault = await opening;

      if (vault?.idle() === true) {
        await turn("resting");
      }
    } catch (error) {
      console.error("[engine] resting failed", {
        name: error instanceof Error ? error.name : "",
      });
    }
  };

  const watch = setInterval(
    () => {
      if (active > 0) {
        usedAt = Date.now();
      }

      void restWhenIdle();
    },
    Math.min(idleMs / 4, 5000),
  );

  server.listen(port);

  try {
    await once(server, "listening");
  } catch (error) {
    clearInterval(watch);
    throw error;
  }

  return { port: boundSchema.parse(server.address()).port, stop };
};
