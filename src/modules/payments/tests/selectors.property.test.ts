import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Payment } from "@shared/types";
import { I18N } from "@/constants/i18n";
import { errorMessage, toPagination, toPaymentRow, toPaymentsStatus } from "../state/selectors";

const optionalText = fc.option(fc.string({ minLength: 1 }), { nil: undefined });
const anyPayment: fc.Arbitrary<Payment> = fc.record({
  id: fc.string({ minLength: 1 }),
  amount: fc.double({ min: -1e9, max: 1e9, noNaN: true }),
  date: fc.oneof(
    fc.string(),
    fc.date({ noInvalidDate: true }).map((d) => d.toISOString()),
  ),
  status: fc.string(),
  customerName: fc.oneof(optionalText, fc.constantFrom(null, "")),
  currency: fc.oneof(optionalText, fc.constantFrom(null, "")),
});

describe("toPaymentRow", () => {
  it("fills every cell with text for any payment the contract allows", () => {
    fc.assert(
      fc.property(anyPayment, (payment) => {
        const row = toPaymentRow(payment);

        expect(row.id).toBe(payment.id);
        expect(row.status).toBe(payment.status);
        expect(row.amount).toMatch(/^-?\d+\.\d{2}$/);
        expect(row.customer).not.toBe("");
        expect(row.currency).not.toBe("");
      }),
    );
  });

  it("shows the fallback dash exactly when the customer or currency is missing", () => {
    fc.assert(
      fc.property(anyPayment, (payment) => {
        const row = toPaymentRow(payment);

        expect(row.customer).toBe(payment.customerName || I18N.EMPTY_CUSTOMER);
        expect(row.currency).toBe(payment.currency || I18N.EMPTY_CURRENCY);
      }),
    );
  });
});

const anyStatusCode = fc.option(fc.integer({ min: 100, max: 599 }), { nil: undefined });
const anyQuery = fc.record({
  isPending: fc.boolean(),
  isError: fc.boolean(),
  errorStatus: anyStatusCode,
  rowCount: fc.nat({ max: 5 }),
});

describe("errorMessage", () => {
  it("maps every status to exactly one of the three messages", () => {
    fc.assert(
      fc.property(anyStatusCode, (status) => {
        expect([
          I18N.PAYMENT_NOT_FOUND,
          I18N.INTERNAL_SERVER_ERROR,
          I18N.SOMETHING_WENT_WRONG,
        ]).toContain(errorMessage(status));
      }),
    );
  });

  it("says not found only for 404 and server error only for 5xx", () => {
    fc.assert(
      fc.property(anyStatusCode, (status) => {
        const message = errorMessage(status);

        expect(message === I18N.PAYMENT_NOT_FOUND).toBe(status === 404);
        expect(message === I18N.INTERNAL_SERVER_ERROR).toBe(status !== undefined && status >= 500);
      }),
    );
  });
});

describe("toPaymentsStatus", () => {
  it("puts an error first, then loading, then empty, then ready", () => {
    fc.assert(
      fc.property(anyQuery, (query) => {
        const expected = query.isError
          ? "error"
          : query.isPending
            ? "loading"
            : query.rowCount === 0
              ? "empty"
              : "ready";

        expect(toPaymentsStatus(query).kind).toBe(expected);
      }),
    );
  });

  it("carries a message exactly when there is no table to show", () => {
    fc.assert(
      fc.property(anyQuery, (query) => {
        const status = toPaymentsStatus(query);

        expect("message" in status).toBe(status.kind === "error" || status.kind === "empty");
      }),
    );
  });
});

const anyPageWindow = fc.record({
  page: fc.integer({ min: 1, max: 50 }),
  pageSize: fc.integer({ min: 1, max: 20 }),
  total: fc.nat({ max: 500 }),
});

describe("toPagination", () => {
  it("allows previous on every page but the first", () => {
    fc.assert(
      fc.property(anyPageWindow, (pageWindow) => {
        expect(toPagination(pageWindow).canGoPrevious).toBe(pageWindow.page > 1);
      }),
    );
  });

  it("allows next exactly when a later page holds at least one payment", () => {
    fc.assert(
      fc.property(anyPageWindow, (pageWindow) => {
        const lastPage = Math.max(1, Math.ceil(pageWindow.total / pageWindow.pageSize));

        expect(toPagination(pageWindow).canGoNext).toBe(pageWindow.page < lastPage);
      }),
    );
  });
});
