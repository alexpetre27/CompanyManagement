import { test, expect, login, ADMIN } from "./fixtures";

test.describe("mobile layout", () => {
  test("menu opens as a dialog, navigates, closes with Escape, and pages do not overflow", async ({ page }) => {
    await login(page, ADMIN.id, ADMIN.pw);

    const openMenu = page.getByRole("button", { name: "Open menu" });
    const menu = page.getByRole("dialog");
    await expect(menu).toHaveCount(0);

    // Escape closes it and returns focus to the menu button.
    await openMenu.click();
    await expect(menu).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(openMenu).toBeFocused();

    await openMenu.click();
    await menu.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(menu).toHaveCount(0);

    for (const p of ["/", "/projects", "/users", "/settings", "/admin", "/status", "/login"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, `horizontal overflow on ${p} (px)`).toBeLessThanOrEqual(0);
    }
  });
});
