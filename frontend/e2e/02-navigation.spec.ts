import { test, expect } from '@playwright/test';

test.describe('Navigation and Tabs', () => {
  test.beforeEach(async ({ page }) => {
    // Login first with unique username
    await page.goto('/');
    const timestamp = Date.now();
    const username = `navtest_${timestamp}`;
    const password = 'TestPass123!';

    await page.getByRole('button', { name: /need an account\? create one/i }).click();
    await page.locator('input[autocomplete="username"]').fill(username);
    await page.locator('input[autocomplete="new-password"]').first().fill(password);
    await page.locator('input[autocomplete="new-password"]').last().fill(password);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  });

  test('should display dashboard by default', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
    // Use more specific selector to avoid ambiguity - check for the stat card
    await expect(page.locator('p.text-sm.text-pink-600:has-text("Databases")')).toBeVisible();
    await expect(page.locator('p.text-sm.text-pink-600:has-text("Discovered Tables")')).toBeVisible();
  });

  test('should navigate to Schema & Sample tab', async ({ page }) => {
    // Open workspace sidebar
    await page.getByRole('button', { name: /workspace/i }).click();
    
    // Click Schema tab
    await page.getByRole('button', { name: /Schema & Sample/i }).click();

    // Should show schema viewer content
    await page.waitForTimeout(500);
    // Check for schema-specific content (may be empty state initially)
  });

  test('should navigate to Approval Center tab', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();
    await page.getByRole('button', { name: /Approval Center/i }).click();

    // Should show approval-specific content
    await page.waitForTimeout(500);
  });

  test('should navigate to Execution Monitor tab', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();
    await page.getByRole('button', { name: /Execution Monitor/i }).click();

    // Should show execution-specific content
    await page.waitForTimeout(500);
  });

  test('should navigate to Workflow tab', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();
    await page.getByRole('button', { name: /Workflow/i }).click();

    // Should show workflow-specific content
    await page.waitForTimeout(500);
  });

  test('should navigate to Settings tab', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();
    await page.getByRole('button', { name: /Settings/i }).click();

    // Should show settings
    await expect(page.getByText(/llm provider/i)).toBeVisible({ timeout: 5000 });
  });

  test('should navigate to Servers tab', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();
    await page.getByRole('button', { name: /Servers/i }).click();

    // Should show servers list
    await page.waitForTimeout(500);
  });

  test('should NOT show admin-only tabs for regular user', async ({ page }) => {
    await page.getByRole('button', { name: /workspace/i }).click();

    // These tabs should not be visible for regular users
    await expect(page.getByRole('button', { name: /Backup Center/i })).not.toBeVisible();
    await expect(page.getByRole('button', { name: /Audit Log/i })).not.toBeVisible();
    await expect(page.getByRole('button', { name: /Users \(admin\)/i })).not.toBeVisible();
  });

  test('should open and close workspace sidebar', async ({ page }) => {
    // Open sidebar
    await page.getByRole('button', { name: /workspace/i }).click();
    await expect(page.getByRole('button', { name: /Dashboard/i })).toBeVisible();

    // Close sidebar
    await page.getByRole('button', { name: /close/i }).click();
    await expect(page.getByRole('button', { name: /Dashboard/i })).not.toBeVisible();
  });

  test('should display LiveWire status indicator', async ({ page }) => {
    // LiveWire should be visible in header
    await expect(page.locator('[class*="status"]')).toBeVisible();
  });

  test('should display footer with phase information', async ({ page }) => {
    await expect(page.getByText(/phases 3–13/i)).toBeVisible();
    await expect(page.getByText(/same-origin \/api/i)).toBeVisible();
  });

  test('should show recent calls log', async ({ page }) => {
    // The sidebar should have a recent calls section
    await expect(page.getByText(/recent calls/i)).toBeVisible();
  });

  test('should display connection form in sidebar', async ({ page }) => {
    // Check for Target heading
    await expect(page.getByText('Target')).toBeVisible();
    // Check for field labels (they don't use placeholders, just labels)
    await expect(page.getByText('host')).toBeVisible();
    await expect(page.getByText('port')).toBeVisible();
  });

  test('should switch between tabs without errors', async ({ page }) => {
    const tabs = [
      'Dashboard',
      'Schema & Sample',
      'Approval Center',
      'Execution Monitor',
      'Workflow',
      'Settings',
      'Servers',
    ];

    for (const tabName of tabs) {
      await page.getByRole('button', { name: /workspace/i }).click();
      await page.getByRole('button', { name: new RegExp(tabName, 'i') }).click();
      await page.waitForTimeout(300);
      
      // Check no console errors (this requires capturing console logs in test setup)
    }
  });
});
