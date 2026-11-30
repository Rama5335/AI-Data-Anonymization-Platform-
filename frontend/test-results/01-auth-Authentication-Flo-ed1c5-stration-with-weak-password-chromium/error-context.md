# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-auth.spec.ts >> Authentication Flow >> should prevent registration with weak password
- Location: e2e\01-auth.spec.ts:89:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/password must be at least 8 characters/i)
Expected: visible
Timeout: 2000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/password must be at least 8 characters/i) with timeout 2000ms
  - waiting for getByText(/password must be at least 8 characters/i)

```

```yaml
- heading "AI Data Anonymization" [level=1]
- paragraph: create account
- text: username
- textbox "username": testuser
- text: password
- textbox "password": weak
- text: confirm password
- textbox "confirm password": weak
- button "Create account"
- button "Already have an account? Sign in"
- paragraph: token is kept in memory only · you will be assigned user role
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | test.describe('Authentication Flow', () => {
  4   |   test.beforeEach(async ({ page }) => {
  5   |     await page.goto('/');
  6   |   });
  7   | 
  8   |   test('should display login page on initial load', async ({ page }) => {
  9   |     await expect(page).toHaveTitle(/AI Data Anonymization Platform/i);
  10  |     // Check for actual heading text
  11  |     await expect(page.getByRole('heading', { name: /AI Data Anonymization/i })).toBeVisible();
  12  |     await expect(page.getByText('local sign-in')).toBeVisible();
  13  |     // Check form fields exist
  14  |     await expect(page.locator('input[autocomplete="username"]')).toBeVisible();
  15  |     await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible();
  16  |     await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  17  |   });
  18  | 
  19  |   test('should switch to register page', async ({ page }) => {
  20  |     // Click the actual link text
  21  |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  22  |     await expect(page.getByText('create account')).toBeVisible();
  23  |     await expect(page.getByRole('button', { name: /create account/i })).toBeVisible();
  24  |   });
  25  | 
  26  |   test('should register a new user', async ({ page }) => {
  27  |     const timestamp = Date.now();
  28  |     const username = `testuser_${timestamp}`;
  29  |     const password = 'TestPass123!';
  30  | 
  31  |     // Go to register
  32  |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  33  | 
  34  |     // Fill form - use autocomplete attributes
  35  |     await page.locator('input[autocomplete="username"]').fill(username);
  36  |     await page.locator('input[autocomplete="new-password"]').first().fill(password);
  37  |     await page.locator('input[autocomplete="new-password"]').last().fill(password);
  38  | 
  39  |     // Submit
  40  |     await page.getByRole('button', { name: /create account/i }).click();
  41  | 
  42  |     // Should redirect to main app after successful registration
  43  |     await expect(page.getByText(/AI Data Anonymization Platform/i)).toBeVisible({ timeout: 10000 });
  44  |     await expect(page.getByText(username)).toBeVisible({ timeout: 5000 });
  45  |   });
  46  | 
  47  |   test('should login with existing user', async ({ page }) => {
  48  |     // First, create a user with unique username
  49  |     const timestamp = Date.now();
  50  |     const username = `logintest_${timestamp}`;
  51  |     const password = 'TestPass123!';
  52  | 
  53  |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  54  |     await page.locator('input[autocomplete="username"]').fill(username);
  55  |     await page.locator('input[autocomplete="new-password"]').first().fill(password);
  56  |     await page.locator('input[autocomplete="new-password"]').last().fill(password);
  57  |     await page.getByRole('button', { name: /create account/i }).click();
  58  | 
  59  |     // Wait for redirect
  60  |     await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  61  | 
  62  |     // Logout
  63  |     await page.getByRole('button', { name: /sign out/i }).click();
  64  | 
  65  |     // Should be back at login
  66  |     await expect(page.getByText('local sign-in')).toBeVisible();
  67  | 
  68  |     // Login again
  69  |     await page.locator('input[autocomplete="username"]').fill(username);
  70  |     await page.locator('input[autocomplete="current-password"]').fill(password);
  71  |     await page.getByRole('button', { name: /^sign in$/i }).click();
  72  | 
  73  |     // Should be logged in
  74  |     await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  75  |   });
  76  | 
  77  |   test('should show error for invalid credentials', async ({ page }) => {
  78  |     await page.locator('input[autocomplete="username"]').fill('nonexistent_user');
  79  |     await page.locator('input[autocomplete="current-password"]').fill('wrong_password');
  80  |     await page.getByRole('button', { name: /^sign in$/i }).click();
  81  | 
  82  |     // Should show an error message
  83  |     await page.waitForTimeout(2000);
  84  |     
  85  |     // Should still be on login page
  86  |     await expect(page.getByText('local sign-in')).toBeVisible();
  87  |   });
  88  | 
  89  |   test('should prevent registration with weak password', async ({ page }) => {
  90  |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  91  |     await page.locator('input[autocomplete="username"]').fill('testuser');
  92  |     await page.locator('input[autocomplete="new-password"]').first().fill('weak'); // Less than 8 chars
  93  |     await page.locator('input[autocomplete="new-password"]').last().fill('weak');
  94  | 
  95  |     const registerButton = page.getByRole('button', { name: /create account/i });
  96  |     
  97  |     // Try to submit
  98  |     await registerButton.click();
  99  |     
  100 |     // Should show error message
> 101 |     await expect(page.getByText(/password must be at least 8 characters/i)).toBeVisible({ timeout: 2000 });
      |                                                                             ^ Error: expect(locator).toBeVisible() failed
  102 |   });
  103 | 
  104 |   test('should logout successfully', async ({ page }) => {
  105 |     // Login first with unique username
  106 |     const timestamp = Date.now();
  107 |     const username = `logouttest_${timestamp}`;
  108 |     const password = 'TestPass123!';
  109 | 
  110 |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  111 |     await page.locator('input[autocomplete="username"]').fill(username);
  112 |     await page.locator('input[autocomplete="new-password"]').first().fill(password);
  113 |     await page.locator('input[autocomplete="new-password"]').last().fill(password);
  114 |     await page.getByRole('button', { name: /create account/i }).click();
  115 | 
  116 |     await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  117 | 
  118 |     // Logout
  119 |     await page.getByRole('button', { name: /sign out/i }).click();
  120 | 
  121 |     // Should be back at login
  122 |     await expect(page.getByText('local sign-in')).toBeVisible();
  123 |   });
  124 | 
  125 |   test('should show role badge for user', async ({ page }) => {
  126 |     const timestamp = Date.now();
  127 |     const username = `roletest_${timestamp}`;
  128 |     const password = 'TestPass123!';
  129 | 
  130 |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  131 |     await page.locator('input[autocomplete="username"]').fill(username);
  132 |     await page.locator('input[autocomplete="new-password"]').first().fill(password);
  133 |     await page.locator('input[autocomplete="new-password"]').last().fill(password);
  134 |     await page.getByRole('button', { name: /create account/i }).click();
  135 | 
  136 |     await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  137 |     
  138 |     // Should show role badge with "user" text
  139 |     await expect(page.locator('text=user')).toBeVisible();
  140 |   });
  141 | });
  142 | 
```