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
