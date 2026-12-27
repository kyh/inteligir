import { walkProcedureContractsSync } from "@orpc/server";

import { v1Contract } from "../rpc/v1-contract.ts";

/**
 * Where a way in to the workspace differs from the contract, each difference with a reason that
 * would convince a person who asks for the missing thing.
 */
export interface SurfaceExceptions {
  /** What the surface does that the contract has no procedure for, and why. */
  readonly extras: Readonly<Record<string, string>>;
  /** The contract's procedures the surface leaves out, and why. */
  readonly gaps: Readonly<Record<string, string>>;
}

const capabilities: ReadonlySet<string> = (() => {
  const paths = new Set<string>();

  walkProcedureContractsSync(v1Contract, (_contract, path) => {
    paths.add(path.join("."));
  });

  return paths;
})();

const SHORTEST_REASON = 20;

/**
 * What is wrong with a surface that offers `offered`, one sentence each: a procedure it lacks or a
 * thing it does alone without a reason, and an exception that no longer holds. A surface's own test
 * asserts that there is nothing.
 */
export const parityProblems = ({ extras, gaps }: SurfaceExceptions, offered: Iterable<string>) => {
  const offers = new Set(offered);

  const lacks = [...capabilities].flatMap((name) =>
    offers.has(name) || Object.hasOwn(gaps, name)
      ? []
      : [`${name} is in the contract and not here. Add it, or give the reason in gaps.`],
  );

  const alone = [...offers].flatMap((name) =>
    capabilities.has(name) || Object.hasOwn(extras, name)
      ? []
      : [
          `${name} is here and not in the contract. Declare a procedure for it, or give the reason in extras.`,
        ],
  );

  const closed = Object.keys(gaps).flatMap((name) => {
    if (!capabilities.has(name)) {
      return [`${name} is no longer in the contract. Remove it from gaps.`];
    }

    return offers.has(name) ? [`${name} is here now. Remove it from gaps.`] : [];
  });

  const gone = Object.keys(extras).flatMap((name) =>
    offers.has(name) ? [] : [`${name} is no longer here. Remove it from extras.`],
  );

  const unexplained = Object.entries({ ...extras, ...gaps }).flatMap(([name, reason]) =>
    reason.trim().length < SHORTEST_REASON ? [`${name} needs a real reason.`] : [],
  );

  return [...lacks, ...alone, ...closed, ...gone, ...unexplained];
};

const PATH = /\b(?:account|workspace)(?:\s*\.\s*\w+)+(?=\s*\()/gu;

// how TanStack Query's utils call a procedure; `key` and the like only name what is cached
const CALLERS: ReadonlySet<string> = new Set([
  "infiniteOptions",
  "liveOptions",
  "mutationOptions",
  "queryOptions",
  "streamedOptions",
]);

const AUTH_CALL = /\bauthClient(?<path>(?:\s*\.\s*\w+)+)(?=\s*\()/gu;

const segmentsOf = (path: string) => path.replaceAll(/\s/gu, "").split(".");

/** What a hand-built app's source calls: the contract's procedures, and better-auth's client. */
export const callsIn = (source: string) => [
  ...[...source.matchAll(PATH)].flatMap(([path]) => {
    const segments = segmentsOf(path);
    const last = segments.at(-1) ?? "";
    const name = (CALLERS.has(last) ? segments.slice(0, -1) : segments).join(".");

    return capabilities.has(name) ? [name] : [];
  }),
  ...[...source.matchAll(AUTH_CALL)].map(
    ({ groups }) => `authClient${segmentsOf(groups?.path ?? "").join(".")}`,
  ),
];
