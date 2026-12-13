import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { PaymentSearchParams } from "@shared/types";
import { API_URL } from "@/constants";
import { server } from "@/mocks/node";
import { searchPayments } from "../index";

const firstPage: PaymentSearchParams = { search: "", currency: "", page: 1, pageSize: 5 };

function captureRequestedUrl() {
  const requested: URL[] = [];

  server.use(
    http.get(`*${API_URL}`, ({ request }) => {
      requested.push(new URL(request.url));
      return HttpResponse.json({ payments: [], total: 0, page: 1, pageSize: 5 });
    }),
  );

  return requested;
}

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("payments client", () => {
  it("returns one page of payments and the total", async () => {
    const result = await searchPayments(firstPage);

    expect(result.payments).toHaveLength(5);
    expect(result.payments[0]?.id).toBe("pay_134_1");
    expect(result).toMatchObject({ total: 77, page: 1, pageSize: 5 });
  });

  it("always sends the page and page size, and leaves empty filters out", async () => {
    const requested = captureRequestedUrl();

    await searchPayments(firstPage);

    expect(requested[0]?.pathname).toBe(API_URL);
    expect(requested[0]?.search).toBe("?page=1&pageSize=5");
  });

  it("sends the search and currency filters when they are set", async () => {
    const requested = captureRequestedUrl();

    await searchPayments({ search: "pay_134", currency: "USD", page: 2, pageSize: 5 });

    expect(Object.fromEntries(requested[0]?.searchParams ?? [])).toEqual({
      page: "2",
      pageSize: "5",
      search: "pay_134",
      currency: "USD",
    });
  });

  it.each([
    ["pay_404", 404],
    ["pay_500", 500],
    ["401", 401],
  ])("rejects a search for %s with the response status", async (search, status) => {
    await expect(searchPayments({ ...firstPage, search })).rejects.toMatchObject({
      name: "ApiError",
      status,
    });
  });

  it("rejects a response that breaks the contract", async () => {
    server.use(http.get(`*${API_URL}`, () => HttpResponse.json({ payments: "none" })));

    await expect(searchPayments(firstPage)).rejects.toMatchObject({ name: "ZodError" });
  });
});
