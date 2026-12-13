import { paymentSearchResponseSchema } from "@shared/schemas";
import type { PaymentSearchParams, PaymentSearchResponse } from "@shared/types";
import { measure } from "@/common/observability";
import { API_URL } from "@/constants";
import { ApiError } from "./ApiError";

function toUrl({ search, currency, page, pageSize }: PaymentSearchParams) {
  const url = new URL(API_URL, window.location.origin);

  url.searchParams.set("page", String(page));
  url.searchParams.set("pageSize", String(pageSize));
  if (search) {
    url.searchParams.set("search", search);
  }
  if (currency) {
    url.searchParams.set("currency", currency);
  }

  return url;
}

async function request(params: PaymentSearchParams): Promise<PaymentSearchResponse> {
  const response = await fetch(toUrl(params));

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return paymentSearchResponseSchema.parse(await response.json());
}

export const searchPayments = measure(
  "payments.search",
  ({ search, currency, page, pageSize }) => ({
    hasSearch: search !== "",
    currency,
    page,
    pageSize,
  }),
  request,
);
