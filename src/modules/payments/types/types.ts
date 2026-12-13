import type { Payment, PaymentSearchParams } from "@shared/types";

export type PaymentRow = {
  id: Payment["id"];
  date: string;
  amount: string;
  customer: string;
  currency: string;
  status: Payment["status"];
};

export type FilterState = Pick<PaymentSearchParams, "search"> & {
  draftSearch: string;
};
