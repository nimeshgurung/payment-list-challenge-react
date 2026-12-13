import type { z } from "zod";
import type {
  apiErrorBodySchema,
  paymentSchema,
  paymentSearchResponseSchema,
} from "@shared/schemas";

export type Payment = z.infer<typeof paymentSchema>;

export type PaymentSearchResponse = z.infer<typeof paymentSearchResponseSchema>;

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export type PaymentSearchParams = {
  search: string;
  currency: string;
  page: number;
  pageSize: number;
};
