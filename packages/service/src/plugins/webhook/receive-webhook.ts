import { z } from "zod";

import { isLogFull, recordEvent } from "../../events/event-log.ts";
import { errorFields } from "../../log.ts";
import { spendAccessKey } from "../../vault/access-keys.ts";

const BODY_MAX_BYTES = 100_000;

const TITLE_MAX = 200;

const said = z.string().trim().min(1);

const titledSchema = z.union([
  z.object({ title: said }).transform(({ title }) => title),
  z.object({ subject: said }).transform(({ subject }) => subject),
  z.object({ name: said }).transform(({ name }) => name),
  z.object({ text: said }).transform(({ text }) => text),
  z.object({ message: said }).transform(({ message }) => message),
]);

const answer = (status: number, body: { error: string } | { received: true }) =>
  Response.json(body, { headers: { "cache-control": "no-store" }, status });

const titleOf = (body: string, name: string) => {
  try {
    const titled = titledSchema.safeParse(JSON.parse(body));

    return titled.success ? titled.data.slice(0, TITLE_MAX) : name;
  } catch {
    return name;
  }
};

/** Takes whatever another app sends to a webhook's address, and keeps it as an event. */
export const receiveWebhook = async (request: Request, key: string) => {
  const hook = await spendAccessKey("hook", key);

  if (hook === null) {
    return answer(404, { error: "There is no webhook at this address." });
  }

  const sent = await request.arrayBuffer();

  if (sent.byteLength > BODY_MAX_BYTES) {
    return answer(413, { error: "A webhook takes 100 KB at most." });
  }

  const body = new TextDecoder().decode(sent).replaceAll("\0", "");

  try {
    if (await isLogFull(hook.userId)) {
      return answer(429, { error: "Too much happened today. Try again tomorrow." });
    }

    await recordEvent(hook.userId, {
      body,
      origin: hook.id,
      source: "webhook",
      title: titleOf(body, hook.name),
    });

    return answer(202, { received: true });
  } catch (error) {
    console.error({ event: "webhook-failed", ...errorFields(error) });

    return answer(500, { error: "That couldn't be kept. Try again in a minute." });
  }
};
