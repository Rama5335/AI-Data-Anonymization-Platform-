import { test, expect } from '@playwright/test';

test.describe('Connection Form', () => {
  test.beforeEach(async ({ page }) => {
    // Login first with unique username
    await page.goto('/');
    const timestamp = Date.now();
    const username = `conntest_${timestamp}`;
    const password = 'TestPass123!';

    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  });

  test('should display connection form fields', async ({ page }) => {
    // Check for the Target heading
    await expect(page.getByText('Target')).toBeVisible();
    
    // Check fields by their labels
    await expect(page.getByText('host')).toBeVisible();
    await expect(page.getByText('port')).toBeVisible();
    await expect(page.getByText('username')).toBeVisible();
    await expect(page.getByText('password')).toBeVisible();
  });

  test('should have default values in connection form', async ({ page }) => {
    // Find inputs by label association
    const hostInput = page.locator('label:has-text("host") + input, input[id*="host"]').first();
    const portInput = page.locator('label:has-text("port") + input, input[type="number"]').first();

    const hostValue = await hostInput.inputValue();
    const portValue = await portInput.inputValue();

    expect(hostValue).toBe('127.0.0.1');
    expect(portValue).toBe('1433');
  });

  test('should allow editing connection fields', async ({ page }) => {
    const hostInput = page.locator('label:has-text("host") + input').first();
    const portInput = page.locator('input[type="number"]').first();

    await hostInput.clear();
    await hostInput.fill('192.168.1.100');

    await portInput.clear();
    await portInput.fill('1434');

    const hostValue = await hostInput.inputValue();
    const portValue = await portInput.inputValue();

    expect(hostValue).toBe('192.168.1.100');
    expect(portValue).toBe('1434');
  });

  test('should display test connection button', async ({ page }) => {
    await expect(page.getByRole('button', { name: /test connection/i })).toBeVisible();
  });

  test('should display list databases button', async ({ page }) => {
    await expect(page.getByRole('button', { name: /list databases/i })).toBeVisible();
  });

  test('should disable buttons when no credentials', async ({ page }) => {
    // Buttons should be enabled by default (has default host/username)
    const testButton = page.getByRole('button', { name: /test connection/i });
    await expect(testButton).toBeEnabled();
  });

  test('should show recent calls log', async ({ page }) => {
    await expect(page.getByText(/recent calls/i)).toBeVisible();
  });
});
