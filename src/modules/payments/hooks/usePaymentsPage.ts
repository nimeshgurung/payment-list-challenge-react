import { useQuery } from "@tanstack/react-query";
import type { PaymentSearchParams } from "@shared/types";
import { searchPayments } from "@/api";
import { toPaymentRow } from "../state/selectors";

const firstPage: PaymentSearchParams = { search: "", currency: "", page: 1, pageSize: 5 };

export function usePaymentsPage() {
  const query = useQuery({
    queryKey: ["payments", firstPage],
    queryFn: () => searchPayments(firstPage),
  });

  return {
    isLoading: query.isPending,
    rows: query.data?.payments.map(toPaymentRow) ?? [],
  };
}
