import { z } from "zod";

const fieldErrorSchema = z.union([
  z.string().transform((message) => ({ message })),
  z.object({ message: z.string() }),
]);

export const toFieldErrors = (errors: readonly unknown[]) =>
  errors.map((error) => {
    const parsed = fieldErrorSchema.safeParse(error);

    return parsed.success ? parsed.data : {};
  });
