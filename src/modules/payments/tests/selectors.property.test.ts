import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Payment } from "@shared/types";
import { I18N } from "@/constants/i18n";
import { toPaymentRow } from "../state/selectors";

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
