import { z } from "zod";

export const apiErrorBodySchema = z.object({
  message: z.string(),
});
