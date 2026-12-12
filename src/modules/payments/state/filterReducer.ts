export type FilterState = {
  draftSearch: string;
  search: string;
};

export type FilterAction =
  | { type: "draftChanged"; text: string }
  | { type: "searchSubmitted" }
  | { type: "cleared" };

export const initialFilterState: FilterState = {
  draftSearch: "",
  search: "",
};

export function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case "draftChanged":
      return { ...state, draftSearch: action.text };
    case "searchSubmitted":
      return { ...state, search: state.draftSearch.trim() };
    case "cleared":
      return initialFilterState;
  }
}
