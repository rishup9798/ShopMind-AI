/** Captures desktop and phone screenshots of key screens. Runs only when SHOTS=<directory> is set. */
import { test, type Page } from '@playwright/test';

const dir = process.env.SHOTS;
test.skip(!dir, 'set SHOTS=<directory> to capture screenshots');

const login = async (page: Page, email: string, password: string) => {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
};

const sizes = { desktop: { width: 1366, height: 800 }, mobile: { width: 390, height: 800 } } as const;

for (const [name, size] of Object.entries(sizes)) {
  test(`screenshots ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    const shot = async (file: string, fullPage = true) => {
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500); // let chart animations finish
      await page.screenshot({ path: `${dir}/${name}-${file}.png`, fullPage });
    };
    await page.goto('/'); await shot('01-home');
    await page.goto('/shop'); await shot('02-shop');
    await page.getByRole('link').filter({ has: page.locator('img, [role=img]') }).first().click();
    await shot('03-product');
    await page.getByRole('button', { name: 'Add to Cart' }).click();
    await page.goto('/login'); await shot('04-login');

    await login(page, 'customer1@test.com', 'password123');
    await page.goto('/cart'); await shot('05-cart');
    await page.goto('/checkout'); await shot('06-checkout');
    await page.goto('/account/orders'); await shot('07-my-orders');
    await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click();

    await login(page, 'admin@shopmind.ai', 'admin123');
    for (const [file, path] of [
      ['08-admin-dashboard', '/admin'], ['09-admin-products', '/admin/products'], ['10-admin-inventory', '/admin/inventory'],
      ['11-admin-orders', '/admin/orders'], ['12-admin-analytics', '/admin/analytics'], ['13-admin-intelligence', '/admin/intelligence'],
      ['14-admin-pricing', '/admin/pricing'], ['15-admin-competitors', '/admin/competitors'], ['16-admin-marketing', '/admin/marketing'],
      ['17-admin-approvals', '/admin/approvals'], ['18-admin-agent-runs', '/admin/agents'],
    ]) { await page.goto(path); await shot(file); }
  });
}
