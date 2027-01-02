import type { App } from "obsidian";
import { z } from "zod";

const connectionSchema = z.object({
  attachments: z.boolean().default(false),
  device: z.string(),
  id: z.uuid(),
  site: z.url(),
});

export type Connection = z.infer<typeof connectionSchema>;

const STORED = "inteligir-connection";

const secretOf = (id: string) => `inteligir-${id}`;

const LOCAL = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/u;

/** What the dashboard's link brings, or what the person pasted. */
export const offerSchema = z.object({
  key: z.string().trim().startsWith("sync_"),
  site: z
    .string()
    .trim()
    .transform((site) => URL.parse(site)?.origin ?? "")
    .refine((site) => site.startsWith("https://") || LOCAL.test(site)),
});

export type Offer = z.infer<typeof offerSchema>;

// WARNING: never keep this in the plugin's data.json: another sync would carry it to other devices.
/** What this device is connected to. Kept for this vault on this device alone. */
export const readConnection = (app: App) => {
  const stored = connectionSchema.safeParse(app.loadLocalStorage(STORED));

  return stored.success ? stored.data : null;
};

export const readKey = (app: App, { id }: Connection) =>
  app.secretStorage.getSecret(secretOf(id)) ?? "";

export const keepConnection = (app: App, connection: Connection) => {
  app.saveLocalStorage(STORED, connection);
};

export const saveConnection = (app: App, { key, site }: Offer, device: string) => {
  // WARNING: a new id each time: what an earlier connection remembered would pass for this one's.
  const connection = { attachments: true, device, id: crypto.randomUUID(), site };
  app.secretStorage.setSecret(secretOf(connection.id), key);
  keepConnection(app, connection);

  return connection;
};

export const forgetConnection = (app: App, { id }: Connection) => {
  app.saveLocalStorage(STORED, null);
  app.secretStorage.setSecret(secretOf(id), "");
};
