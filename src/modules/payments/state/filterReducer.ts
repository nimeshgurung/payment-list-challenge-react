export type FilterState = {
  draftSearch: string;
  search: string;
  currency: string;
  page: number;
};

export type FilterAction =
  | { type: "draftChanged"; text: string }
  | { type: "searchSubmitted" }
  | { type: "currencyChanged"; currency: string }
  | { type: "nextPage" }
  | { type: "previousPage" }
  | { type: "cleared" };

const FIRST_PAGE = 1;

export const initialFilterState: FilterState = {
  draftSearch: "",
  search: "",
  currency: "",
  page: FIRST_PAGE,
};

export function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case "draftChanged":
      return { ...state, draftSearch: action.text };
    case "searchSubmitted":
      return { ...state, search: state.draftSearch.trim(), page: FIRST_PAGE };
    case "currencyChanged":
      return { ...state, currency: action.currency, page: FIRST_PAGE };
    case "nextPage":
      return { ...state, page: state.page + 1 };
    case "previousPage":
      return { ...state, page: Math.max(FIRST_PAGE, state.page - 1) };
    case "cleared":
      return initialFilterState;
  }
}
