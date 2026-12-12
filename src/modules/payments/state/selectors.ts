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
  filters.draftSearch !== "" || filters.search !== "";
