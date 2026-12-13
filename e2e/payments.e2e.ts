import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { I18N } from "../src/constants/i18n";

async function expectNoAccessibilityViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations).toEqual([]);
}

test("the payments table loads with no accessibility violations", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: I18N.APP_TITLE })).toBeVisible();
  await expect(page.getByRole("table", { name: I18N.PAGE_TITLE }).getByRole("row")).toHaveCount(6);

  await expectNoAccessibilityViolations(page);
});

test("a payment can be searched for and cleared with the keyboard alone", async ({ page }) => {
  const rows = page.getByRole("table", { name: I18N.PAGE_TITLE }).getByRole("row");

  await page.goto("/");
  await expect(rows).toHaveCount(6);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("searchbox", { name: I18N.SEARCH_LABEL })).toBeFocused();
  await page.keyboard.type("pay_134_1");
  await page.keyboard.press("Enter");

  await expect(rows).toHaveCount(2);
  await expectNoAccessibilityViolations(page);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("combobox", { name: I18N.CURRENCY_FILTER_LABEL })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: I18N.SEARCH_BUTTON })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: I18N.CLEAR_FILTERS })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("searchbox", { name: I18N.SEARCH_LABEL })).toHaveValue("");
  await expect(rows).toHaveCount(6);
});

test("a missing payment shows an error with no accessibility violations", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("searchbox", { name: I18N.SEARCH_LABEL }).fill("pay_404");
  await page.getByRole("button", { name: I18N.SEARCH_BUTTON }).click();

  await expect(page.getByRole("alert")).toHaveText(I18N.PAYMENT_NOT_FOUND);
  await expectNoAccessibilityViolations(page);
});

test("payments can be filtered by currency with no accessibility violations", async ({ page }) => {
  const table = page.getByRole("table", { name: I18N.PAGE_TITLE });

  await page.goto("/");
  await page.getByRole("combobox", { name: I18N.CURRENCY_FILTER_LABEL }).selectOption("ZAR");

  await expect(table.getByRole("row")).toHaveCount(5);
  await expect(table.getByRole("cell", { name: "ZAR", exact: true })).toHaveCount(4);
  await expectNoAccessibilityViolations(page);
});
