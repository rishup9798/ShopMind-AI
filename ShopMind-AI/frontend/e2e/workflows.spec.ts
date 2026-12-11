/** The seven business workflows, driven through the UI against the real API and database. */
import { test, expect, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

const stamp = Date.now().toString().slice(-6);
const customer = { name: 'Eve Tester', email: `eve${stamp}@example.com`, password: 'e2e-password-1' };
const productName = `Workflow Lamp ${stamp}`;

let problems: string[] = [];
test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => {
    if (r.url().includes('/api/') && r.status() >= 500) problems.push(`${r.status()} ${r.url()}`);
  });
  page.on('dialog', (d) => d.accept());
});
test.afterEach(() => expect(problems, 'page errors and server errors').toEqual([]));

async function login(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
const asAdmin = (page: Page) => login(page, 'admin@shopmind.ai', 'admin123');
const asCustomer = (page: Page) => login(page, customer.email, customer.password);

async function openProduct(page: Page) {
  await page.goto('/admin/products');
  await page.getByLabel('Search products').fill(productName);
  await page.getByRole('button', { name: `Edit ${productName}` }).click();
  await expect(page.getByRole('heading', { name: `Edit: ${productName}` })).toBeVisible();
}

test('admin creates a product and approves agent-drafted content (workflow 2)', async ({ page }) => {
  await asAdmin(page);
  await page.goto('/admin/products/new');
  await page.getByLabel('Product Title').fill(productName);
  await page.getByLabel('SKU').fill(`E2E-${stamp}`);
  await page.getByLabel('Retail Price').fill('100');
  await page.getByLabel('Cost Price').fill('40');
  await page.getByLabel('Opening stock').fill('20');
  await page.getByRole('button', { name: 'Save Product' }).click();
  await expect(page.getByText('Product created')).toBeVisible();

  await page.getByRole('button', { name: 'Draft content with agent' }).click();
  await expect(page.getByText('Demo output, not AI')).toBeVisible();
  const review = page.getByRole('article').filter({ hasText: productName });
  await review.getByRole('button', { name: 'Approve' }).click();
  await expect(review).toHaveCount(0);
  await page.reload(); // proves the approved text was stored
  await expect(page.getByLabel('Description', { exact: true })).not.toHaveValue('');
});

test('customer registers, shops, pays and the admin sees the order (workflow 1)', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full Name').fill(customer.name);
  await page.getByLabel('Email Address').fill(customer.email);
  await page.getByLabel('Password').fill(customer.password);
  await page.getByRole('button', { name: /create account|register|sign up/i }).click();
  await expect(page.getByRole('link', { name: 'My account' })).toBeVisible();

  await page.goto('/shop');
  await page.getByLabel('Search within catalog...').fill(productName);
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: productName }).last().click();
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await expect(page.getByRole('link', { name: 'Shopping cart, 1 items' })).toBeVisible();
  await page.getByRole('button', { name: 'Save to wishlist' }).click();
  await expect(page.getByRole('button', { name: 'Remove from wishlist' })).toBeVisible();
  await page.goto('/account/wishlist');
  await expect(page.getByRole('link', { name: productName })).toBeVisible();

  await page.goto('/checkout');
  await page.getByLabel('Phone Number').fill('555-0100');
  await page.getByLabel('Street Address').fill('1 Test Street');
  await page.getByLabel('City').fill('Testville');
  await page.getByLabel('State / Region').fill('TS');
  await page.getByLabel('Postal Code').fill('12345');

  // Declined first: the cart survives and the payment can be retried
  await page.getByText('payment is declined').click();
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.getByText('The simulated payment was declined')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Shopping cart, 1 items' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry simulated payment' }).click();
  await expect(page.getByText('payment paid')).toBeVisible();
  await page.reload(); // signed-in pages survive a reload
  await expect(page.getByText('payment paid')).toBeVisible();
  const orderNumber = (await page.getByRole('heading', { name: /^#/ }).innerText()).slice(1);

  await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click();
  await asAdmin(page);
  await page.goto('/admin/orders');
  await page.getByText(`#${orderNumber}`).click();
  await expect(page.getByText(customer.email)).toBeVisible();
  await page.getByRole('button', { name: 'Mark as shipped' }).click();
  await expect(page.getByRole('button', { name: 'Mark as delivered' })).toBeVisible();
});

test('customer review reaches the sentiment dashboard (workflow 4)', async ({ page }) => {
  await asCustomer(page);
  await page.goto(`/shop?search=${encodeURIComponent(productName)}`);
  await page.getByRole('link', { name: productName }).last().click();
  await page.getByRole('button', { name: '2 stars' }).click();
  await page.getByLabel('Review', { exact: true }).fill('The switch stopped working and the base is wobbly.');
  await page.getByRole('button', { name: 'Submit Review' }).click();
  await expect(page.getByText('your review was posted')).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click();

  await asAdmin(page);
  await page.goto('/admin/reviews');
  await page.getByLabel('Product', { exact: true }).selectOption({ label: productName });
  await page.getByRole('button', { name: 'Analyze sentiment' }).click();
  await expect(page.getByText('1 reviews · average 2')).toBeVisible();
});

test('admin records competitor data and sees a sourced comparison (workflow 5)', async ({ page }) => {
  await asAdmin(page);
  await page.goto('/admin/competitors');
  await page.getByLabel('Competitor name').fill(`Rival ${stamp}`);
  await page.getByRole('button', { name: 'Add competitor' }).click();
  await expect(page.getByLabel('Competitor', { exact: true })).not.toHaveValue('');
  await page.getByLabel('Our product').selectOption({ label: productName });
  await page.getByLabel('Their product name').fill('Rival Lamp');
  await page.getByLabel('Their price').fill('80');
  await page.getByLabel('Data source').fill('Checked by hand in store');
  await page.getByRole('button', { name: 'Record price' }).click();
  await expect(page.getByText('Price recorded.')).toBeVisible();
  await page.getByRole('button', { name: 'Run competitor analysis' }).click();
  await expect(page.getByText('Above market')).toBeVisible();
  await expect(page.getByRole('cell', { name: /Checked by hand in store/ }).first()).toBeVisible();
});

test('approved pricing recommendation changes the price with history (workflow 3)', async ({ page }) => {
  await asAdmin(page);
  await page.goto('/admin/pricing');
  await page.getByLabel('Product', { exact: true }).selectOption({ label: productName });
  await page.getByRole('button', { name: 'Run pricing analysis' }).click();
  const request = page.getByRole('article').filter({ hasText: productName });
  await request.getByRole('button', { name: 'Edit' }).click();
  await request.getByLabel('recommended price').fill('88');
  await request.getByRole('button', { name: 'Save changes' }).click();
  await expect(request.getByText('88', { exact: true })).toBeVisible();
  await request.getByRole('button', { name: 'Approve' }).click();
  await expect(request).toHaveCount(0);
  await expect(page.getByText(/\$100\.00 → \$88\.00/)).toBeVisible();
  await openProduct(page);
  await expect(page.getByLabel('Retail Price')).toHaveValue('88');
});

test('campaign is generated, edited and approved (workflow 6)', async ({ page }) => {
  const name = `Launch ${stamp}`;
  await asAdmin(page);
  await page.goto('/admin/marketing');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.getByLabel('Campaign name').fill(name);
  await page.getByLabel('Objective').fill('Introduce the lamp');
  await page.getByRole('button', { name: 'Create campaign' }).click();
  const card = page.getByRole('article', { name, exact: true });
  await card.getByRole('button', { name: 'Generate content' }).click();
  await expect(card.getByText('pending approval')).toBeVisible();
  await card.getByRole('button', { name: 'Edit' }).click();
  await card.getByLabel('Email subject').fill('Edited by the admin');
  await card.getByRole('button', { name: 'Save changes' }).click();
  await expect(card.getByText('Edited by the admin')).toBeVisible();
  const request = page.getByRole('article', { name: `Review campaign: ${name}` });
  await request.getByRole('button', { name: 'Approve' }).click();
  await expect(card.getByText('approved', { exact: true })).toBeVisible();
  await expect(card.getByText('Edited by the admin')).toBeVisible();
});

test('low stock leads to a reviewed reorder (workflow 7)', async ({ page }) => {
  await asAdmin(page);
  await page.goto('/admin/inventory');
  const row = page.getByRole('row').filter({ hasText: productName });
  await row.getByRole('button', { name: `Manage ${productName}` }).click();
  await page.getByLabel('Units on hand').fill('2');
  await page.getByRole('button', { name: 'Save stock settings' }).click();
  await expect(row.getByText('Low stock')).toBeVisible();
  await page.getByRole('button', { name: 'Run operations agent' }).click();
  const request = page.getByRole('article').filter({ hasText: productName });
  await request.getByRole('button', { name: 'Approve' }).click();
  await expect(request).toHaveCount(0);
  const incoming = row.getByRole('cell').nth(4);
  await expect(incoming).not.toHaveText('0');
});

test('the six agents run from the studio and runs are logged', async ({ page }) => {
  await asAdmin(page);
  await page.goto('/admin/intelligence');
  await page.getByLabel('Target product').selectOption({ label: productName });
  for (const button of ['Draft product content', 'Run pricing analysis', 'Analyze reviews', 'Compare competitors', 'Generate campaign draft', 'Review inventory']) {
    const region = page.getByRole('region').filter({ has: page.getByRole('button', { name: button }) });
    await region.getByRole('button', { name: button }).click();
    await expect(region.getByRole('status').first()).toBeVisible();
    await expect(region.getByText('Saved ')).toBeVisible();
  }
  await page.goto('/admin/agents');
  await expect(page.getByText('Completed').first()).toBeVisible();
});

test('customers cannot open the admin console', async ({ page }) => {
  await asCustomer(page);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/$/);
});

test('pages fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const check = async (path: string) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  };
  for (const path of ['/', '/shop', '/about', '/login']) await check(path);
  await asAdmin(page);
  for (const path of ['/admin', '/admin/products', '/admin/inventory', '/admin/orders', '/admin/intelligence', '/admin/pricing', '/admin/reviews', '/admin/competitors', '/admin/marketing', '/admin/approvals', '/admin/agents', '/admin/analytics', '/admin/customers', '/admin/settings']) {
    await check(path);
  }
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('link', { name: 'Approvals Workflow' })).toBeInViewport();
});
