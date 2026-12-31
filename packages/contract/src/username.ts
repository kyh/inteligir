import { z } from "zod";

const MIN = 3;

const MAX = 16;

// WARNING: a username can't change later, so these stay free for what the site serves or says itself.
const RESERVED: ReadonlySet<string> = new Set([
  "about",
  "account",
  "admin",
  "api",
  "auth",
  "blog",
  "connect",
  "dashboard",
  "docs",
  "help",
  "inteligir",
  "journal",
  "login",
  "mcp",
  "privacy",
  "root",
  "settings",
  "share",
  "shm",
  "signup",
  "status",
  "support",
  "template",
  "terms",
  "vault",
  "wal",
  "www",
]);

/** What somebody with an account is called. It names their database, so it is safe in an address. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(MIN, `Use ${String(MIN)} characters or more`)
  .max(MAX, `Use ${String(MAX)} characters or fewer`)
  .regex(/^[\da-z]+(?:-[\da-z]+)*$/u, "Use letters, numbers and single hyphens between them")
  .refine((name) => !RESERVED.has(name), "That username is taken");
