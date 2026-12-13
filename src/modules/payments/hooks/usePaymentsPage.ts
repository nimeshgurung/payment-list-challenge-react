import { useQuery } from "@tanstack/react-query";
import { useReducer } from "react";
import type { PaymentSearchParams } from "@shared/types";
import { ApiError, searchPayments } from "@/api";
import { createTracker } from "@/common/observability";
import { CURRENCIES } from "@/constants";
import { filterReducer, initialFilterState } from "../state/filterReducer";
import { hasActiveFilters, toPaymentRow, toPaymentsStatus } from "../state/selectors";

type PaymentEvents = {
  search_submitted: { hasSearch: boolean };
  currency_changed: { currency: string };
  filters_cleared: Record<string, never>;
};

const PAGE_SIZE = 5;

const track = createTracker<PaymentEvents>("payments");

export function usePaymentsPage() {
  const [filters, dispatch] = useReducer(filterReducer, initialFilterState);

  const params: PaymentSearchParams = {
    search: filters.search,
    currency: filters.currency,
    page: 1,
    pageSize: PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["payments", params],
    queryFn: () => searchPayments(params),
  });

  const rows = query.data?.payments.map(toPaymentRow) ?? [];

  return {
    search: {
      draft: filters.draftSearch,
      currency: filters.currency,
      currencies: CURRENCIES,
      canClear: hasActiveFilters(filters),
      onDraftChange: (text: string) => dispatch({ type: "draftChanged", text }),
      onSubmit: () => {
        dispatch({ type: "searchSubmitted" });
        track("search_submitted", { hasSearch: filters.draftSearch.trim() !== "" });
      },
      onCurrencyChange: (currency: string) => {
        dispatch({ type: "currencyChanged", currency });
        track("currency_changed", { currency });
      },
      onClear: () => {
        dispatch({ type: "cleared" });
        track("filters_cleared", {});
      },
    },
    status: toPaymentsStatus({
      isPending: query.isPending,
      isError: query.isError,
      errorStatus: query.error instanceof ApiError ? query.error.status : undefined,
      rowCount: rows.length,
    }),
    rows,
  };
}
