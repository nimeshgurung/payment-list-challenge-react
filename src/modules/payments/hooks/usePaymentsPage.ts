import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useReducer } from "react";
import type { PaymentSearchParams } from "@shared/types";
import { ApiError, searchPayments } from "@/api";
import { createTracker } from "@/common/observability";
import { CURRENCIES } from "@/constants";
import { filterReducer, initialFilterState } from "../state/filterReducer";
import { hasActiveFilters, toPagination, toPaymentRow, toPaymentsStatus } from "../state/selectors";

type PaymentEvents = {
  search_submitted: { hasSearch: boolean };
  currency_changed: { currency: string };
  page_changed: { page: number };
  filters_cleared: Record<string, never>;
};

const PAGE_SIZE = 5;

const track = createTracker<PaymentEvents>("payments");

export function usePaymentsPage() {
  const [filters, dispatch] = useReducer(filterReducer, initialFilterState);

  const params: PaymentSearchParams = {
    search: filters.search,
    currency: filters.currency,
    page: filters.page,
    pageSize: PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["payments", params],
    queryFn: () => searchPayments(params),
    placeholderData: keepPreviousData,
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
    table: {
      rows,
      isRefreshing: query.isPlaceholderData,
    },
    pagination: {
      ...toPagination({
        page: filters.page,
        pageSize: PAGE_SIZE,
        total: query.data?.total ?? 0,
      }),
      onPrevious: () => {
        dispatch({ type: "previousPage" });
        track("page_changed", { page: Math.max(1, filters.page - 1) });
      },
      onNext: () => {
        dispatch({ type: "nextPage" });
        track("page_changed", { page: filters.page + 1 });
      },
    },
  };
}
