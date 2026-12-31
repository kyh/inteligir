import { z } from "zod";

/** A sign-in's answer where an assistant started it: the auth client is on its way there already. */
export const handedOffSchema = z.object({ redirect: z.literal(true), url: z.string() });

export const goOn = async (nextPath: Promise<string>) => {
  // WARNING: a client navigation would follow the redirect to this page that Next kept from before the sign-in.
  window.location.replace(await nextPath);
};
