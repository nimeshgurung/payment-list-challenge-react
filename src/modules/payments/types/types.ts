import type { Payment } from "@shared/types";

export type PaymentRow = {
  id: Payment["id"];
  date: string;
  amount: string;
  customer: string;
  currency: string;
  status: Payment["status"];
};
