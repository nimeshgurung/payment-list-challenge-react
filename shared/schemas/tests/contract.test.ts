import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { API_URL } from "@/constants";
import * as mockData from "@/mocks/mockPaymentsData";
import { server } from "@/mocks/node";
import { apiErrorBodySchema, paymentSchema, paymentSearchResponseSchema } from "../index";

const endpoint = `http://localhost${API_URL}`;

beforeAll(() => server.listen());
afterAll(() => server.close());

describe("payments contract", () => {
  it("accepts every payment the stand-in backend holds", () => {
    const payments = Object.values(mockData).flat();
    const result = z.array(paymentSchema).safeParse(payments);

    expect(payments.length).toBeGreaterThan(0);
    expect(result.error?.issues).toBeUndefined();
  });

  it("accepts a successful search response", async () => {
    const response = await fetch(`${endpoint}?page=1&pageSize=5`);
    const result = paymentSearchResponseSchema.safeParse(await response.json());

    expect(response.status).toBe(200);
    expect(result.error?.issues).toBeUndefined();
  });

  it.each([
    ["pay_404", 404],
    ["pay_500", 500],
  ])("accepts the error body for %s", async (search, status) => {
    const response = await fetch(`${endpoint}?search=${search}`);
    const result = apiErrorBodySchema.safeParse(await response.json());

    expect(response.status).toBe(status);
    expect(result.error?.issues).toBeUndefined();
  });
});
