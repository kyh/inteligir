import { ProcedureContract } from "@orpc/contract";
import type { RouterContract } from "@orpc/contract";

/**
 * Where a way in to the product differs from a contract, each difference with a reason that would
 * convince a person who asks for the missing thing.
 */
export interface SurfaceExceptions {
  /** What the surface does that the contract has no procedure for, and why. */
  readonly extras: Readonly<Record<string, string>>;
  /** The contract's procedures the surface leaves out, and why. */
  readonly gaps: Readonly<Record<string, string>>;
}

const proceduresOf = (router: RouterContract, path: readonly string[] = []): readonly string[] =>
  router instanceof ProcedureContract
    ? [path.join(".")]
    : Object.entries(router).flatMap(([name, inner]) => proceduresOf(inner, [...path, name]));

const SHORTEST_REASON = 20;

/**
 * What is wrong with a surface that offers `offered`, one sentence each: a procedure it lacks or a
 * thing it does alone without a reason, and an exception that no longer holds. A surface's own test
 * asserts that there is nothing.
 */
export const parityProblems = (
  { extras, gaps }: SurfaceExceptions,
  contract: RouterContract,
  offered: Iterable<string>,
) => {
  const offers = new Set(offered);
  const known = new Set(proceduresOf(contract));

  const lacks = [...known].flatMap((name) =>
    offers.has(name) || Object.hasOwn(gaps, name)
      ? []
      : [`${name} is in the contract and not here. Add it, or give the reason in gaps.`],
  );

  const alone = [...offers].flatMap((name) =>
    known.has(name) || Object.hasOwn(extras, name)
      ? []
      : [
          `${name} is here and not in the contract. Declare a procedure for it, or give the reason in extras.`,
        ],
  );

  const closed = Object.keys(gaps).flatMap((name) => {
    if (!known.has(name)) {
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

const PROCEDURE =
  /\borpc\.(?<path>\w+(?:\.\w+)+?)\.(?:queryOptions|mutationOptions|infiniteOptions|call)\(/gu;

const AUTH_CALL = /\bauthClient\s*\.(?:\$fetch\(\s*"(?<route>[^"]+)"|(?<path>\w+(?:\.\w+)*)\()/gu;

/** What the site's own pages call: procedures, and better-auth's client. */
export const callsIn = (source: string) => [
  ...[...source.matchAll(PROCEDURE)].map(({ groups }) => groups?.path ?? ""),
  ...[...source.matchAll(AUTH_CALL)].map(
    ({ groups }) => `authClient ${groups?.route ?? groups?.path ?? ""}`,
  ),
];
