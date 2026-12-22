import {
  deviceCode,
  inviteCode,
  rateLimit,
  session,
  user,
  verification,
} from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { eq, inArray, like, or } from "drizzle-orm";

import { getSignUpAuth } from "./auth/auth.ts";
import { mintSignInCode } from "./auth/sign-in-code.ts";
import { env } from "./env.ts";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

const USAGE = "node src/prove-account.ts <open|close> <run: lowercase letters and digits>";

const [verb = "", run = ""] = process.argv.slice(2);

const EMAILS = `prove-${run}-`;
const EMAIL = `${EMAILS}main@inteligir.local`;
const NEW_EMAIL = `${EMAILS}new@inteligir.local`;
const INVITE = `PROVE-${run}`;

// the benchmarking range (RFC 2544), so no real caller shares an address with a run
const NETWORK = `198.18.${String(Number.parseInt(run, 36) % 256)}.`;

/** An account of the run's own, and an invite for the one its sign-up flow makes. */
const open = async () => {
  await db.insert(inviteCode).values({ code: INVITE });

  await getSignUpAuth().api.signInEmailOTP({
    body: { email: EMAIL, name: "Prove", otp: await mintSignInCode(EMAIL) },
  });
};

/** Everything `open` and the run made, however the run ended: an account's rows cascade. */
const close = async () => {
  const sessions = await db
    .select({ id: session.id })
    .from(session)
    .innerJoin(user, eq(user.id, session.userId))
    .where(like(user.email, `${EMAILS}%@inteligir.local`));

  const gone = await db
    .delete(user)
    .where(like(user.email, `${EMAILS}%@inteligir.local`))
    .returning({ email: user.email });

  await db.delete(verification).where(like(verification.identifier, `%${EMAILS}%`));
  await db.delete(deviceCode).where(like(deviceCode.scope, `${EMAILS}%`));
  await db.delete(rateLimit).where(
    or(
      like(rateLimit.key, `${NETWORK}%`),
      like(rateLimit.key, `%:${NETWORK}%`),
      inArray(
        rateLimit.key,
        sessions.map(({ id }) => `rpc-call:${id}`),
      ),
    ),
  );
  await db.delete(inviteCode).where(eq(inviteCode.code, INVITE));

  return gone.length;
};

const main = async () => {
  if (!/^[a-z0-9]{6,20}$/u.test(run)) {
    throw new Error(USAGE);
  }

  // WARNING: it makes and deletes accounts, so it takes no database but this machine's
  if (env.POSTGRES_URL === undefined || !LOOPBACK.has(new URL(env.POSTGRES_URL).hostname)) {
    throw new Error("POSTGRES_URL isn't this machine's: pnpm prove runs on a local Postgres only.");
  }

  switch (verb) {
    case "open": {
      await open();
      console.log(
        JSON.stringify({ email: EMAIL, invite: INVITE, network: NETWORK, newEmail: NEW_EMAIL }),
      );

      return;
    }

    case "close": {
      console.log(`Deleted the run's ${String(await close())} accounts and its invite.`);

      return;
    }

    default: {
      throw new Error(USAGE);
    }
  }
};

try {
  await main();
} finally {
  await db.$client.end();
}
