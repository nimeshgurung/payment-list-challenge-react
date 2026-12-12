import { http, HttpResponse } from "msw";
import type { DefaultBodyType, PathParams } from "msw";
import type { ApiErrorBody, Payment, PaymentSearchResponse } from "@shared/types";
import {
  mockPayments123,
  mockPayments000,
  mockPayments134,
  mockPayments205,
  mockPayments456,
  mockPayments789,
} from "./mockPaymentsData";
import { API_URL } from "../constants";

const allPayments: Payment[] = [
  ...mockPayments134,
  ...mockPayments456,
  ...mockPayments789,
  ...mockPayments205,
  ...mockPayments123,
  ...mockPayments000,
];

type PaymentsResponseBody = PaymentSearchResponse | ApiErrorBody;

const errorResponse = (message: string, status: number, statusText: string) =>
  HttpResponse.json<PaymentsResponseBody>({ message }, { status, statusText });

export const handlers = [
  http.get<PathParams, DefaultBodyType, PaymentsResponseBody>(
    `*${API_URL}`,
    async ({ request }) => {
      const url = new URL(request.url);
      const search = url.searchParams.get("search")?.toLowerCase() || "";
      const currency = url.searchParams.get("currency") || "";
      const page = parseInt(url.searchParams.get("page") || "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") || "10", 10);

      if (search === "pay_404") {
        return errorResponse("Payment not found", 404, "Not Found");
      }

      if (search === "401") {
        return errorResponse("Unauthorized access", 401, "Unauthorized");
      }

      if (search === "pay_500") {
        return errorResponse("Internal Server Error", 500, "Internal Server Error");
      }

      const filteredPayments = allPayments.filter((pay) => {
        const matchesSearch =
          !search ||
          pay.id.toLowerCase().includes(search) ||
          pay.status.toLowerCase().includes(search) ||
          pay.currency?.toLowerCase().includes(search);

        const matchesCurrency = !currency || pay.currency === currency;

        return matchesSearch && matchesCurrency;
      });

      if (filteredPayments.length === 0) {
        return errorResponse("Payment not found", 404, "Not Found");
      }

      const start = (page - 1) * pageSize;

      return HttpResponse.json<PaymentsResponseBody>({
        payments: filteredPayments.slice(start, start + pageSize),
        total: filteredPayments.length,
        page,
        pageSize,
      });
    },
  ),
];
