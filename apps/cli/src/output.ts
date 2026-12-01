import { z } from "zod";

import { UsageError } from "./tool-args.ts";

export type Answer = z.infer<ReturnType<typeof z.json>>;

const listSchema = z.array(z.json());
const recordSchema = z.record(z.string(), z.json());

const STEP = /\[(?<index>-?\d+)\]|(?<key>[^.[\]]+)/gu;

const stepsOf = (path: string) =>
  [...path.matchAll(STEP)].map(({ groups }) => groups?.index ?? groups?.key ?? "");

type Step = { readonly found: true; readonly value: Answer } | { readonly found: false };

const MISSING: Step = { found: false };

const stepInto = (value: Answer, step: string) => {
  const list = listSchema.safeParse(value);

  if (list.success) {
    const index = Number(step);
    const at = Number.isInteger(index) ? list.data.at(index) : undefined;

    return at === undefined ? MISSING : ({ found: true, value: at } satisfies Step);
  }

  const record = recordSchema.safeParse(value);
  const at = record.success && Object.hasOwn(record.data, step) ? record.data[step] : undefined;

  return at === undefined ? MISSING : ({ found: true, value: at } satisfies Step);
};

const fieldOf = (value: Answer, path: string) => {
  let current = value;

  for (const step of stepsOf(path)) {
    const next = stepInto(current, step);

    if (!next.found) {
      throw new UsageError(`--field ${path} names nothing in the answer.`);
    }

    current = next.value;
  }

  return current;
};

export const printable = (value: Answer, field: string | null) => {
  const shown = field === null ? value : fieldOf(value, field);
  const text = z.string().safeParse(shown);

  return text.success ? text.data : JSON.stringify(shown, null, 2);
};
