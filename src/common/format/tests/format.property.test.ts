import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatAmount, formatDate } from "../index";

const anyAmount = fc.double({ min: -1e12, max: 1e12, noNaN: true });
const anyInstant = fc.date({
  min: new Date("1970-01-01T00:00:00Z"),
  max: new Date("2100-01-01T00:00:00Z"),
  noInvalidDate: true,
});
const notADate = fc.string().filter((text) => Number.isNaN(new Date(text).getTime()));

describe("formatAmount", () => {
  it("always shows exactly two decimals", () => {
    fc.assert(
      fc.property(anyAmount, (amount) => {
        expect(formatAmount(amount)).toMatch(/^-?\d+\.\d{2}$/);
      }),
    );
  });

  it("stays within half a cent of the amount", () => {
    fc.assert(
      fc.property(anyAmount, (amount) => {
        expect(Math.abs(Number(formatAmount(amount)) - amount)).toBeLessThanOrEqual(0.005);
      }),
    );
  });
});

describe("formatDate", () => {
  it("shows any valid instant as day/month/year, hours:minutes:seconds", () => {
    fc.assert(
      fc.property(anyInstant, (instant) => {
        expect(formatDate(instant.toISOString())).toMatch(
          /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}$/,
        );
      }),
    );
  });

  it("shows the local wall-clock time of the instant", () => {
    fc.assert(
      fc.property(anyInstant, (instant) => {
        const [day, month, year, hours, minutes, seconds] = formatDate(instant.toISOString())
          .split(/\D+/)
          .map(Number);

        expect([year, month, day, hours, minutes, seconds]).toEqual([
          instant.getFullYear(),
          instant.getMonth() + 1,
          instant.getDate(),
          instant.getHours(),
          instant.getMinutes(),
          instant.getSeconds(),
        ]);
      }),
    );
  });

  it("returns text that is not a date unchanged, without throwing", () => {
    fc.assert(
      fc.property(notADate, (text) => {
        expect(formatDate(text)).toBe(text);
      }),
    );
  });
});
