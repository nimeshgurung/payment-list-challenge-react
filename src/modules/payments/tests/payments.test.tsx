import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { API_URL } from "@/constants";
import { I18N } from "@/constants/i18n";
import { server } from "@/mocks/node";
import { PaymentsPage } from "../index";

const DATE_TIME = /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}$/;

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <PaymentsPage />
    </QueryClientProvider>,
  );
}

async function findBodyRows() {
  const table = await screen.findByRole("table", { name: I18N.PAGE_TITLE });

  return within(table).getAllByRole("row").slice(1);
}

const cellTexts = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("payments page: list", () => {
  it("shows the page title", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 2, name: I18N.PAGE_TITLE })).toBeInTheDocument();
  });

  it("shows the first five payments under the six column headers", async () => {
    renderPage();

    const rows = await findBodyRows();

    expect(rows).toHaveLength(5);
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      I18N.TABLE_HEADER_PAYMENT_ID,
      I18N.TABLE_HEADER_DATE,
      I18N.TABLE_HEADER_AMOUNT,
      I18N.TABLE_HEADER_CUSTOMER,
      I18N.TABLE_HEADER_CURRENCY,
      I18N.TABLE_HEADER_STATUS,
    ]);
  });

  it("formats the date and the amount of each payment", async () => {
    renderPage();

    const [id, date, amount, customer, currency, status] = cellTexts((await findBodyRows())[0]!);

    expect([id, amount, customer, currency, status]).toEqual([
      "pay_134_1",
      "250.00",
      "Alice Green",
      "USD",
      "completed",
    ]);
    expect(date).toMatch(DATE_TIME);
  });

  it("shows a dash when a payment has no customer or currency", async () => {
    server.use(
      http.get(`*${API_URL}`, () =>
        HttpResponse.json({
          payments: [
            { id: "pay_bare", amount: 12, date: "2024-04-15T10:00:00Z", status: "pending" },
          ],
          total: 1,
          page: 1,
          pageSize: 5,
        }),
      ),
    );
    renderPage();

    const [, , amount, customer, currency] = cellTexts((await findBodyRows())[0]!);

    expect([amount, customer, currency]).toEqual([
      "12.00",
      I18N.EMPTY_CUSTOMER,
      I18N.EMPTY_CURRENCY,
    ]);
  });
});
