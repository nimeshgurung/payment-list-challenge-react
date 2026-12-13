import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/constants";
import { filterReducer, initialFilterState } from "../state/filterReducer";
import type { FilterAction } from "../state/filterReducer";
import type { FilterState } from "../types";
import { hasActiveFilters } from "../state/selectors";

const anyCurrency = fc.constantFrom("", ...CURRENCIES);
const anyAction: fc.Arbitrary<FilterAction> = fc.oneof(
  fc.record({ type: fc.constant("draftChanged" as const), text: fc.string() }),
  fc.constant({ type: "searchSubmitted" as const }),
  fc.record({ type: fc.constant("currencyChanged" as const), currency: anyCurrency }),
  fc.constant({ type: "cleared" as const }),
);
const anyHistory = fc.array(anyAction, { maxLength: 30 });

const replay = (history: FilterAction[]): FilterState =>
  history.reduce(filterReducer, initialFilterState);

describe("filterReducer", () => {
  it("applies the trimmed draft on submit and leaves the draft as typed", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const before = replay(history);
        const after = filterReducer(before, { type: "searchSubmitted" });

        expect(after.search).toBe(before.draftSearch.trim());
        expect(after.draftSearch).toBe(before.draftSearch);
      }),
    );
  });

  it("changes only the draft while the user types", () => {
    fc.assert(
      fc.property(anyHistory, fc.string(), (history, text) => {
        const before = replay(history);
        const after = filterReducer(before, { type: "draftChanged", text });

        expect(after).toEqual({ ...before, draftSearch: text });
      }),
    );
  });

  it("changes only the currency when a currency is picked", () => {
    fc.assert(
      fc.property(anyHistory, anyCurrency, (history, currency) => {
        const before = replay(history);
        const after = filterReducer(before, { type: "currencyChanged", currency });

        expect(after).toEqual({ ...before, currency });
      }),
    );
  });

  it("returns to the initial state on clear, whatever came before", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        expect(filterReducer(replay(history), { type: "cleared" })).toEqual(initialFilterState);
      }),
    );
  });

  it("never applies a search with surrounding whitespace", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const { search } = replay(history);

        expect(search).toBe(search.trim());
      }),
    );
  });
});

describe("hasActiveFilters", () => {
  it("is false exactly when there is nothing to clear", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const state = replay(history);

        expect(hasActiveFilters(state)).toBe(
          state.draftSearch !== "" || state.search !== "" || state.currency !== "",
        );
        expect(hasActiveFilters(filterReducer(state, { type: "cleared" }))).toBe(false);
      }),
    );
  });
});
