import { randomInt } from "node:crypto";

import { makeVaultDatabase } from "@repo/db/vault-databases";
import { isSlug, SLUG_MAX } from "@repo/db/vault-url";

const SUFFIX_LENGTH = 4;

const TRIES = 5;

const cut = (slug: string, length: number) => slug.slice(0, length).replace(/-+$/u, "");

/** What an address names somebody, as a slug: "Ada.Lovelace+notes@example.com" is "ada-lovelace". */
export const slugOf = (email: string) => {
  const [name = ""] = email.toLowerCase().split(/[+@]/u);
  const slug = cut(name.replaceAll(/[^\da-z]+/gu, "-").replace(/^-/u, ""), SLUG_MAX);

  return slug === "" ? "vault" : slug;
};

const withSuffix = (slug: string) => {
  const suffix = randomInt(36 ** SUFFIX_LENGTH)
    .toString(36)
    .padStart(SUFFIX_LENGTH, "0");

  return `${cut(slug, SLUG_MAX - SUFFIX_LENGTH - 1)}-${suffix}`;
};

/**
 * Makes a new person's database and answers the slug it is named after, their id from then on. A name
 * that is taken gets a few letters more.
 */
export const makePerson = async (email: string) => {
  const slug = slugOf(email);
  let id = isSlug(slug) ? slug : withSuffix(slug);

  for (let tries = 0; tries < TRIES; tries += 1) {
    // WARNING: a database that was there already is somebody else's, never this person's.
    // oxlint-disable-next-line no-await-in-loop -- one name after another, until one is free
    if (await makeVaultDatabase(id)) {
      return id;
    }

    id = withSuffix(slug);
  }

  throw new Error("No free name was found for a new person's database.");
};
