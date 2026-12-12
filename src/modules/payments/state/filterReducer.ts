export type FilterState = {
  draftSearch: string;
  search: string;
  currency: string;
};

export type FilterAction =
  | { type: "draftChanged"; text: string }
  | { type: "searchSubmitted" }
  | { type: "currencyChanged"; currency: string }
  | { type: "cleared" };

export const initialFilterState: FilterState = {
  draftSearch: "",
  search: "",
  currency: "",
};

export function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case "draftChanged":
      return { ...state, draftSearch: action.text };
    case "searchSubmitted":
      return { ...state, search: state.draftSearch.trim() };
    case "currencyChanged":
      return { ...state, currency: action.currency };
    case "cleared":
      return initialFilterState;
  }
}
