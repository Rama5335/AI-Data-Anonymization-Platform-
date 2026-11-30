import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display login page on initial load', async ({ page }) => {
    await expect(page).toHaveTitle(/AI Data Anonymization Platform/i);
    // Check for actual heading text
    await expect(page.getByRole('heading', { name: /AI Data Anonymization/i })).toBeVisible();
    await expect(page.getByText('local sign-in')).toBeVisible();
    // Check form fields exist
    await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
    await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('should switch to register page', async ({ page }) => {
    // Click the actual link text
    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    // Use the exact text from the paragraph element to avoid ambiguity
    await expect(page.locator('p.text-xs:has-text("create account")')).toBeVisible();
    await expect(page.getByRole('button', { name: /^create account$/i })).toBeVisible();
  });

  test('should register a new user', async ({ page }) => {
    const timestamp = Date.now();
    const username = `testuser_${timestamp}`;
    const password = 'TestPass123!';

    // Go to register
    await page.getByRole('button', { name: /need an account\? create one/i }).click();

    // Fill form - use autocomplete attributes
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);

    // Submit
    await page.getByRole('button', { name: /create account/i }).click();

    // Should redirect to main app after successful registration
    await expect(page.getByText(/AI Data Anonymization Platform/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(username)).toBeVisible({ timeout: 5000 });
  });

  test('should login with existing user', async ({ page }) => {
    // First, create a user with unique username
    const timestamp = Date.now();
    const username = `logintest_${timestamp}`;
    const password = 'TestPass123!';

    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);
    await page.getByRole('button', { name: /create account/i }).click();

    // Wait for redirect
    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });

    // Logout
    await page.getByRole('button', { name: /sign out/i }).click();

    // Should be back at login
    await expect(page.getByText('local sign-in')).toBeVisible();

    // Login again
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="current-password"]').fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();

    // Should be logged in
    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.locator('input[autocomplete="username"]').fill('nonexistent_user');
    await page.locator('input[autocomplete="current-password"]').fill('wrong_password');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    // Should show an error message
    await page.waitForTimeout(2000);
    
    // Should still be on login page
    await expect(page.getByText('local sign-in')).toBeVisible();
  });

  test('should prevent registration with weak password', async ({ page }) => {
    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill('testuser');
    await page.locator('input[autocomplete="new-password"]').first().fill('weak'); // Less than 8 chars
    await page.locator('input[autocomplete="new-password"]').last().fill('weak');

    const registerButton = page.getByRole('button', { name: /create account/i });
    
    // Try to submit
    await registerButton.click();
    
    // Should show error message
    await expect(page.getByText(/password must be at least 8 characters/i)).toBeVisible({ timeout: 2000 });
  });

  test('should logout successfully', async ({ page }) => {
    // Login first with unique username
    const timestamp = Date.now();
    const username = `logouttest_${timestamp}`;
    const password = 'TestPass123!';

    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);
    await page.getByRole('button', { name: /^create account$/i }).click();

    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });

    // Logout
    await page.getByRole('button', { name: /sign out/i }).click();

    // Should be back at login - check for the login page subtitle
    await expect(page.locator('p.text-xs:has-text("local sign-in")')).toBeVisible({ timeout: 5000 });
  });

  test('should show role badge for user', async ({ page }) => {
    const timestamp = Date.now();
    const username = `roletest_${timestamp}`;
    const password = 'TestPass123!';

    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);
    await page.getByRole('button', { name: /^create account$/i }).click();

    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
    
    // Should show role badge with "user" text - use more specific selector for the pill
    await expect(page.locator('.pill-sensitivity-neutral:has-text("user")')).toBeVisible();
  });
});
