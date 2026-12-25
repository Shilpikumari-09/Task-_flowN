import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }),
  args: ['--no-sandbox'],
});
const base = process.env.APP_URL || 'http://localhost:3000';
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.getByRole('heading', { name: 'Good to see you, Alex!' }).waitFor();
  await page.getByRole('heading', { name: 'Recent tasks' }).waitFor();
  if (process.env.DESKTOP_SCREENSHOT) await page.screenshot({ path: process.env.DESKTOP_SCREENSHOT, fullPage: true });
  await page.getByRole('button', { name: 'New task', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Task title').fill('Verify dashboard interactions');
  await dialog.getByLabel('Description').fill('Created by the browser smoke test.');
  await dialog.getByLabel('Due date and time').fill('2030-03-02T13:30');
  await dialog.getByLabel('Priority').selectOption('High');
  await dialog.getByRole('button', { name: 'Create task' }).click();
  await page.getByText('Task created.', { exact: true }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: 'Verify dashboard interactions', exact: true }).waitFor();
  await page.getByRole('searchbox').fill('verify dashboard');
  assert.equal(await page.locator('tbody tr').count(), 1);
  await page.getByLabel('Filter by priority').selectOption('Low');
  await page.getByText('No matching tasks').waitFor();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('link', { name: 'My Tasks' }).click();
  await page.getByLabel('Sort tasks').selectOption('oldest');
  assert.match(await page.locator('tbody tr').first().innerText(), /Set up shared workspace/);
  await page.getByLabel('Filter by due date').selectOption('specific');
  await page.getByLabel('Specific due date').fill('2030-03-02');
  await page.getByRole('button', { name: 'Verify dashboard interactions', exact: true }).click();
  await dialog.getByLabel('Task title').fill('Verified dashboard interactions');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('checkbox', { name: 'Complete Verified dashboard interactions' }).click();
  await page.getByText('Task completed.', { exact: true }).waitFor();
  assert.equal(await page.getByRole('checkbox', { name: 'Reopen Verified dashboard interactions' }).isChecked(), true);
  await page.getByRole('link', { name: 'Completed' }).click();
  await page.getByRole('button', { name: 'Actions for Verified dashboard interactions' }).click();
  await page.getByRole('button', { name: 'Delete task', exact: true }).click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Verified dashboard interactions', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Actions for Verified dashboard interactions' }).click();
  await page.getByRole('button', { name: 'Delete task', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete task', exact: true }).click();
  await page.getByText('Task deleted.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Switch to light mode' }).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor();
  await page.goto(base + '/tasks');
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor();
  await page.getByRole('button', { name: 'New to TaskFlow? Create an account' }).click();
  await page.getByLabel('Full name').fill('Smoke Test');
  const email = 'smoke-' + Date.now() + '@example.com';
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('TaskFlow-smoke-test-42!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('heading', { name: 'Dashboard', exact: true }).waitFor();
  await page.getByText('No tasks yet').waitFor();
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('TaskFlow-smoke-test-42!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('heading', { name: 'Dashboard', exact: true }).waitFor();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(base);
  await mobile.getByRole('heading', { name: 'Recent tasks' }).waitFor();
  if (process.env.MOBILE_SCREENSHOT) await mobile.screenshot({ path: process.env.MOBILE_SCREENSHOT, fullPage: true });
  for (const width of [320, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  await mobile.getByRole('button', { name: 'New task', exact: true }).click();
  await mobile.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await mobile.getByRole('button', { name: 'Open navigation' }).click();
  await mobile.getByRole('link', { name: 'Settings' }).click();
  await mobile.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  await mobile.getByRole('button', { name: 'Dark', exact: true }).click();
  assert.equal(await mobile.locator('html').getAttribute('data-theme'), 'dark');
  assert.deepEqual(errors, []);
  console.log('Desktop and mobile browser smoke checks passed.');
} finally {
  await browser.close();
}
