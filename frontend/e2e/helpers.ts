import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const PASSWORD = 'TestPass123!';

let counter = 0;
export function uniqueName(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now()}_${process.pid}_${counter}`;
}

/** Use the English interface; Turkish is the default. */
export async function useEnglish(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('anonymizer.lang', 'en'));
}

export async function register(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.goto('/#/register');
  await page.locator('input[autocomplete="username"]').fill(username);
  await page.locator('input[autocomplete="new-password"]').first().fill(password);
  await page.locator('input[autocomplete="new-password"]').last().fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('header').getByText(username)).toBeVisible({ timeout: 10000 });
}

/** Reload as an administrator; only the role in the reply is changed. */
export async function becomeAdmin(page: Page): Promise<void> {
  await page.route('**/api/auth/refresh', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, user: { ...body.user, role: 'admin' } } });
  });
  const empty: Record<string, unknown> = {
    '**/api/users': [],
    '**/api/audit?*': { items: [], total: 0 },
    '**/api/audit/filters': { event_types: [], outcomes: [] },
  };
  for (const [url, json] of Object.entries(empty)) {
    await page.route(url, (route) => route.fulfill({ json }));
  }
  await page.reload();
  await expect(page.locator('header').getByText(/Administrator|Yönetici/)).toBeVisible();
}
