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
  fc.constant({ type: "nextPage" as const }),
  fc.constant({ type: "previousPage" as const }),
  fc.constant({ type: "cleared" as const }),
);
const anyHistory = fc.array(anyAction, { maxLength: 30 });

const replay = (history: FilterAction[]): FilterState =>
  history.reduce(filterReducer, initialFilterState);

describe("filterReducer: filters", () => {
  it("applies the trimmed draft on submit and goes back to page 1", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const before = replay(history);
        const after = filterReducer(before, { type: "searchSubmitted" });

        expect(after).toEqual({ ...before, search: before.draftSearch.trim(), page: 1 });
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

  it("applies a picked currency and goes back to page 1", () => {
    fc.assert(
      fc.property(anyHistory, anyCurrency, (history, currency) => {
        const before = replay(history);
        const after = filterReducer(before, { type: "currencyChanged", currency });

        expect(after).toEqual({ ...before, currency, page: 1 });
      }),
    );
  });
});

describe("filterReducer: pages", () => {
  it("moves one page forward on next and one page back on previous", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const before = replay(history);

        expect(filterReducer(before, { type: "nextPage" })).toEqual({
          ...before,
          page: before.page + 1,
        });
        expect(filterReducer(before, { type: "previousPage" })).toEqual({
          ...before,
          page: Math.max(1, before.page - 1),
        });
      }),
    );
  });

  it("never leaves the first page behind it, whatever the order of actions", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const { page } = replay(history);

        expect(Number.isInteger(page)).toBe(true);
        expect(page).toBeGreaterThanOrEqual(1);
      }),
    );
  });

  it("is on page 1 right after any change of filter", () => {
    fc.assert(
      fc.property(anyHistory, (history) => {
        const lastAction = history.at(-1)?.type;
        const changedFilter =
          lastAction === "searchSubmitted" ||
          lastAction === "currencyChanged" ||
          lastAction === "cleared";

        fc.pre(changedFilter);

        expect(replay(history).page).toBe(1);
      }),
    );
  });
});

describe("filterReducer: clear and trimming", () => {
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
