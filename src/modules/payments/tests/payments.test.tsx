import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { API_URL, CURRENCIES } from "@/constants";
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

const getSearchInput = () => screen.getByRole("searchbox", { name: I18N.SEARCH_LABEL });
const getSearchButton = () => screen.getByRole("button", { name: I18N.SEARCH_BUTTON });
const getCurrencySelect = () => screen.getByRole("combobox", { name: I18N.CURRENCY_FILTER_LABEL });
const getPreviousButton = () => screen.getByRole("button", { name: I18N.PREVIOUS_BUTTON });
const getNextButton = () => screen.getByRole("button", { name: I18N.NEXT_BUTTON });
const pageLabel = (page: number) => `${I18N.PAGE_LABEL} ${page}`;
const queryClearButton = () => screen.queryByRole("button", { name: I18N.CLEAR_FILTERS });

function search(text: string) {
  fireEvent.change(getSearchInput(), { target: { value: text } });
  fireEvent.click(getSearchButton());
}

function pickCurrency(currency: string) {
  fireEvent.change(getCurrencySelect(), { target: { value: currency } });
}

async function findColumn(index: number) {
  return (await findBodyRows()).map((row) => cellTexts(row)[index]);
}

function recordRequests() {
  const requested: URLSearchParams[] = [];

  server.events.on("request:start", ({ request }) => {
    requested.push(new URL(request.url).searchParams);
  });

  return requested;
}

const cellTexts = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
});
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

describe("payments page: search and clear", () => {
  it("labels the search box and shows its placeholder", () => {
    renderPage();

    expect(getSearchInput()).toHaveAttribute("placeholder", I18N.SEARCH_PLACEHOLDER);
    expect(getSearchInput()).toHaveValue("");
  });

  it("shows only the matching payment after a search", async () => {
    renderPage();
    await findBodyRows();

    search("pay_134_1");

    await waitFor(async () => expect(await findBodyRows()).toHaveLength(1));
    expect(cellTexts((await findBodyRows())[0]!)[0]).toBe("pay_134_1");
  });

  it("searches when the form is submitted from the keyboard", async () => {
    renderPage();
    await findBodyRows();

    fireEvent.change(getSearchInput(), { target: { value: "pay_134_5" } });
    fireEvent.submit(getSearchInput().closest("form")!);

    await waitFor(async () => expect(await findBodyRows()).toHaveLength(1));
  });

  it("does not search while the user is still typing", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();

    fireEvent.change(getSearchInput(), { target: { value: "pay_134_1" } });

    expect(await findBodyRows()).toHaveLength(5);
    expect(requested).toHaveLength(1);
  });

  it("sends the search without surrounding spaces", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();

    search("  pay_134_1  ");

    await waitFor(() => expect(requested).toHaveLength(2));
    expect(requested[1]?.get("search")).toBe("pay_134_1");
  });

  it("offers Clear Filters only when there is something to clear", async () => {
    renderPage();
    await findBodyRows();
    expect(queryClearButton()).not.toBeInTheDocument();

    fireEvent.change(getSearchInput(), { target: { value: "pay" } });

    expect(queryClearButton()).toBeInTheDocument();
  });

  it("empties the search box, hides the button and restores the list on clear", async () => {
    renderPage();
    await findBodyRows();
    search("pay_134_1");
    await waitFor(async () => expect(await findBodyRows()).toHaveLength(1));

    fireEvent.click(queryClearButton()!);

    expect(getSearchInput()).toHaveValue("");
    expect(queryClearButton()).not.toBeInTheDocument();
    await waitFor(async () => expect(await findBodyRows()).toHaveLength(5));
  });
});

describe("payments page: error and empty states", () => {
  it.each([
    ["pay_404", I18N.PAYMENT_NOT_FOUND],
    ["pay_500", I18N.INTERNAL_SERVER_ERROR],
    ["401", I18N.SOMETHING_WENT_WRONG],
    ["no_such_payment", I18N.PAYMENT_NOT_FOUND],
  ])("announces the right message for a search for %s", async (text, message) => {
    renderPage();
    await findBodyRows();

    search(text);

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows the generic message when the response breaks the contract", async () => {
    server.use(http.get(`*${API_URL}`, () => HttpResponse.json({ payments: "none" })));
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(I18N.SOMETHING_WENT_WRONG);
  });

  it("says no payments were found when a page comes back empty", async () => {
    server.use(
      http.get(`*${API_URL}`, () =>
        HttpResponse.json({ payments: [], total: 0, page: 1, pageSize: 5 }),
      ),
    );
    renderPage();

    expect(await screen.findByRole("status")).toHaveTextContent(I18N.NO_PAYMENTS_FOUND);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("recovers to the list when the filters are cleared after an error", async () => {
    renderPage();
    await findBodyRows();
    search("pay_500");
    await screen.findByRole("alert");

    fireEvent.click(queryClearButton()!);

    expect(await findBodyRows()).toHaveLength(5);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("payments page: currency filter", () => {
  it("offers every currency after the default option", () => {
    renderPage();

    const options = within(getCurrencySelect()).getAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      I18N.CURRENCIES_OPTION,
      ...CURRENCIES,
    ]);
    expect(getCurrencySelect()).toHaveValue("");
  });

  it("filters as soon as a currency is picked, without pressing Search", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();

    pickCurrency("ZAR");

    await waitFor(async () => expect(await findColumn(4)).toEqual(["ZAR", "ZAR", "ZAR", "ZAR"]));
    expect(requested[1]?.get("currency")).toBe("ZAR");
    expect(requested[1]?.has("search")).toBe(false);
  });

  it("combines the applied search with the picked currency", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();

    search("pay_134");
    pickCurrency("USD");

    await waitFor(() => expect(requested.at(-1)?.get("currency")).toBe("USD"));
    expect(requested.at(-1)?.get("search")).toBe("pay_134");
    await waitFor(async () => expect(new Set(await findColumn(4))).toEqual(new Set(["USD"])));
    expect((await findColumn(0)).every((id) => id?.startsWith("pay_134"))).toBe(true);
  });

  it("does not apply text that was typed but not searched for", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();

    fireEvent.change(getSearchInput(), { target: { value: "pay_134" } });
    pickCurrency("EUR");

    await waitFor(() => expect(requested.at(-1)?.get("currency")).toBe("EUR"));
    expect(requested.at(-1)?.has("search")).toBe(false);
  });

  it("resets the currency and the list on clear", async () => {
    renderPage();
    await findBodyRows();
    pickCurrency("CZK");
    await waitFor(async () => expect(await findBodyRows()).toHaveLength(1));

    fireEvent.click(queryClearButton()!);

    expect(getCurrencySelect()).toHaveValue("");
    expect(queryClearButton()).not.toBeInTheDocument();
    await waitFor(async () => expect(await findBodyRows()).toHaveLength(5));
  });
});

describe("payments page: pagination", () => {
  it("starts on page 1 with Previous disabled and Next enabled", async () => {
    renderPage();
    await findBodyRows();

    expect(screen.getByText(pageLabel(1))).toBeInTheDocument();
    expect(getPreviousButton()).toBeDisabled();
    expect(getNextButton()).toBeEnabled();
  });

  it("shows the next five payments on Next and the first five again on Previous", async () => {
    const requested = recordRequests();
    renderPage();
    const firstPageIds = await findColumn(0);

    fireEvent.click(getNextButton());

    expect(await screen.findByText(pageLabel(2))).toBeInTheDocument();
    await waitFor(async () => expect(await findColumn(0)).not.toEqual(firstPageIds));
    expect(requested.at(-1)?.get("page")).toBe("2");
    expect(requested.at(-1)?.get("pageSize")).toBe("5");
    expect(getPreviousButton()).toBeEnabled();

    fireEvent.click(getPreviousButton());

    await waitFor(async () => expect(await findColumn(0)).toEqual(firstPageIds));
    expect(getPreviousButton()).toBeDisabled();
  });

  it("keeps the current rows on screen, marked busy, while the next page loads", async () => {
    renderPage();
    await findBodyRows();

    fireEvent.click(getNextButton());

    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(await findBodyRows()).toHaveLength(5);
    await waitFor(() => expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "false"));
  });

  it("disables Next on the last page of results", async () => {
    renderPage();
    await findBodyRows();

    pickCurrency("JPY");
    await waitFor(async () => expect(new Set(await findColumn(4))).toEqual(new Set(["JPY"])));
    expect(getNextButton()).toBeEnabled();

    fireEvent.click(getNextButton());

    await waitFor(async () => expect(await findBodyRows()).toHaveLength(1));
    expect(getNextButton()).toBeDisabled();
  });

  it("goes back to page 1 when a filter changes on a later page", async () => {
    const requested = recordRequests();
    renderPage();
    await findBodyRows();
    fireEvent.click(getNextButton());
    await screen.findByText(pageLabel(2));

    pickCurrency("ZAR");

    expect(await screen.findByText(pageLabel(1))).toBeInTheDocument();
    await waitFor(() => expect(requested.at(-1)?.get("currency")).toBe("ZAR"));
    expect(requested.at(-1)?.get("page")).toBe("1");
    await waitFor(async () => expect(await findColumn(4)).toEqual(["ZAR", "ZAR", "ZAR", "ZAR"]));
  });

  it("hides the pagination when there is no table to page through", async () => {
    renderPage();
    await findBodyRows();

    search("pay_404");
    await screen.findByRole("alert");

    expect(screen.queryByRole("button", { name: I18N.NEXT_BUTTON })).not.toBeInTheDocument();
  });
});
