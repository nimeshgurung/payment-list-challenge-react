import { z } from "zod";
import { paymentSchema } from "./payment.schema";

export const paymentSearchResponseSchema = z.object({
  payments: z.array(paymentSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});
