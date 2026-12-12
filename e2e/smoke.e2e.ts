import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { I18N } from "../src/constants/i18n";

test("the app loads with no accessibility violations", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: I18N.APP_TITLE })).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations).toEqual([]);
});
