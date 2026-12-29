import { browser } from "wxt/browser";
import { z } from "zod";

const CONNECTION_KEY = "connection";

const connectionSchema = z.object({
  key: z.string().min(1),
  site: z.url(),
});

export type Connection = z.infer<typeof connectionSchema>;

export const readConnection = async () => {
  const stored = await browser.storage.local.get(CONNECTION_KEY);
  const parsed = connectionSchema.safeParse(stored[CONNECTION_KEY]);

  return parsed.success ? parsed.data : null;
};

export const keepConnection = async (connection: Connection) => {
  await browser.storage.local.set({ [CONNECTION_KEY]: connection });
};
