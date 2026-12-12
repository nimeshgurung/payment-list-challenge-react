import { z } from "zod";

export const paymentSchema = z.object({
  id: z.string(),
  amount: z.number(),
  date: z.string(),
  status: z.string(),
  customerName: z.string().nullish(),
  currency: z.string().nullish(),
  customerAddress: z.string().nullish(),
  description: z.string().nullish(),
  clientId: z.string().nullish(),
});
