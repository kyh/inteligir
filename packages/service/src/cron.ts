import { timingSafeEqual } from "node:crypto";

import { errorFields } from "./log.ts";

// WARNING: never answer a cron call without CRON_SECRET as its bearer; with none set, every call is refused
const isCronCall = (authorization: string | null, secret: string | undefined) => {
  if (secret === undefined || secret === "" || authorization === null) {
    return false;
  }

  const given = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);

  return given.length === expected.length && timingSafeEqual(given, expected);
};

const refused = () =>
  Response.json({ error: "Only the scheduled job may call this." }, { status: 401 });

export const serveCron = async (
  request: Request,
  secret: string | undefined,
  run: () => Promise<object>,
) =>
  isCronCall(request.headers.get("authorization"), secret) ? Response.json(await run()) : refused();

export interface CronStep {
  readonly name: string;
  readonly run: () => Promise<number>;
}

type StepOutcome = { readonly ok: true; readonly count: number } | { readonly ok: false };

const settled = async ({ name, run }: CronStep) => {
  try {
    return { count: await run(), ok: true } satisfies StepOutcome;
  } catch (error) {
    console.error({ event: "cron-step-failed", step: name, ...errorFields(error) });

    return { ok: false } satisfies StepOutcome;
  }
};

export const serveCronSteps = async (
  request: Request,
  secret: string | undefined,
  steps: readonly CronStep[],
) => {
  if (!isCronCall(request.headers.get("authorization"), secret)) {
    return refused();
  }

  const outcomes: Record<string, StepOutcome> = {};

  for (const step of steps) {
    outcomes[step.name] = await settled(step);
  }

  const failed = Object.values(outcomes).some((outcome) => !outcome.ok);

  return Response.json(outcomes, { status: failed ? 500 : 200 });
};
