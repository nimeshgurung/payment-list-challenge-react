import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { paymentSchema } from "../index";

const requiredKeys = ["id", "amount", "date", "status"] as const;
const optionalText = fc.oneof(fc.string(), fc.constant(null), fc.constant(undefined));

const payment = fc.record(
  {
    id: fc.string(),
    amount: fc.double({ noNaN: true, noDefaultInfinity: true }),
    date: fc.string(),
    status: fc.string(),
    customerName: optionalText,
    currency: optionalText,
    customerAddress: optionalText,
    description: optionalText,
    clientId: optionalText,
  },
  { requiredKeys: [...requiredKeys] },
);

const unknownFields = fc.dictionary(
  fc.string().filter((key) => !(key in paymentSchema.shape)),
  fc.jsonValue(),
);

describe("payment schema properties", () => {
  it("accepts any payment whose optional fields are text, null or absent", () => {
    fc.assert(
      fc.property(payment, (candidate) => {
        expect(paymentSchema.safeParse(candidate).success).toBe(true);
      }),
    );
  });

  it("rejects any payment that lacks a required field", () => {
    fc.assert(
      fc.property(payment, fc.constantFrom(...requiredKeys), (candidate, missing) => {
        const { [missing]: _removed, ...incomplete } = candidate;

        expect(paymentSchema.safeParse(incomplete).success).toBe(false);
      }),
    );
  });

  it("keeps accepting a payment when the backend adds fields", () => {
    fc.assert(
      fc.property(payment, unknownFields, (candidate, extras) => {
        expect(paymentSchema.safeParse({ ...extras, ...candidate }).success).toBe(true);
      }),
    );
  });
});
