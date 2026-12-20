import { z } from "zod";

export const fullPageSchema = z.strictObject({ html: z.string().min(1) });
