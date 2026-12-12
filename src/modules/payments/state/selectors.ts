import type { Payment } from "@shared/types";
import { formatAmount, formatDate } from "@/common/format";
import { t } from "@/common/i18n";
import type { FilterState } from "./filterReducer";

export type PaymentRow = {
  id: string;
  date: string;
  amount: string;
  customer: string;
  currency: string;
  status: string;
};

export const toPaymentRow = (payment: Payment): PaymentRow => ({
  id: payment.id,
  date: formatDate(payment.date),
  amount: formatAmount(payment.amount),
  customer: payment.customerName || t("EMPTY_CUSTOMER"),
  currency: payment.currency || t("EMPTY_CURRENCY"),
  status: payment.status,
});

export const hasActiveFilters = (filters: FilterState): boolean =>
  filters.draftSearch !== "" || filters.search !== "" || filters.currency !== "";

type PaymentsStatus =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "empty"; message: string }
  | { kind: "error"; message: string };

type QuerySnapshot = {
  isPending: boolean;
  isError: boolean;
  errorStatus: number | undefined;
  rowCount: number;
};

export function errorMessage(status: number | undefined): string {
  if (status === 404) {
    return t("PAYMENT_NOT_FOUND");
  }
  if (status !== undefined && status >= 500) {
    return t("INTERNAL_SERVER_ERROR");
  }
  return t("SOMETHING_WENT_WRONG");
}

export function toPaymentsStatus(query: QuerySnapshot): PaymentsStatus {
  if (query.isError) {
    return { kind: "error", message: errorMessage(query.errorStatus) };
  }
  if (query.isPending) {
    return { kind: "loading" };
  }
  if (query.rowCount === 0) {
    return { kind: "empty", message: t("NO_PAYMENTS_FOUND") };
  }
  return { kind: "ready" };
}

type PageWindow = {
  page: number;
  pageSize: number;
  total: number;
};

export const toPagination = ({ page, pageSize, total }: PageWindow) => ({
  page,
  canGoPrevious: page > 1,
  canGoNext: page * pageSize < total,
});
