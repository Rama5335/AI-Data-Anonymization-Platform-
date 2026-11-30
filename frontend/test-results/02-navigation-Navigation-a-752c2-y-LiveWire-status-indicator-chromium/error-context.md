# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-navigation.spec.ts >> Navigation and Tabs >> should display LiveWire status indicator
- Location: e2e\02-navigation.spec.ts:97:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[class*="status"]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('[class*="status"]') with timeout 5000ms
  - waiting for locator('[class*="status"]')

```

```yaml
- text: "wire · target: sa@127.0.0.1:1433/— · last query: — (—) idle"
- banner:
  - heading "AI Data Anonymization Platform" [level=1]
  - paragraph: discovery · schema · sampling · classification · approval · backup · update · audit
  - text: user navtest_1795372641752 user
  - button "Sign out"
- main:
  - navigation:
    - paragraph: Workspace
    - button "✕ Workspace Close" [expanded]
    - button "Dashboard"
    - button "Schema & Sample"
    - button "Approval Center"
    - button "Execution Monitor"
    - button "Workflow"
    - button "Settings"
    - button "Servers"
  - complementary:
    - paragraph: Target
    - paragraph: Connect to a disposable MSSQL Server. Credentials are sent per request and never persisted.
    - text: host
    - textbox "host": 127.0.0.1
    - text: port
    - spinbutton "port": "1433"
    - text: username
    - textbox "username": sa
    - text: password
    - textbox "password"
    - text: database (optional)
    - textbox "database (optional)":
      - /placeholder: leave empty to list on the server
      - text: anonymizer_app
    - button "Test connection"
    - button "List databases"
    - separator
    - paragraph: Discovery
    - paragraph: Browse databases and schemas, then run a read-only schema discovery.
    - text: database
    - combobox "database":
      - option "— pick one —" [selected]
    - text: schema
    - combobox "schema" [disabled]:
      - option "— all user schemas —" [selected]
    - button "List schemas" [disabled]
    - button "Run schema discovery" [disabled]
    - paragraph: recent calls
    - list:
      - listitem: — no calls yet —
  - paragraph: Welcome to your workspace
  - heading "Dashboard" [level=2]
  - paragraph: Discover, review, and anonymize sensitive database information in one secure workspace.
  - paragraph: Databases
  - paragraph: "0"
  - paragraph: Databases found on the connected server
  - paragraph: Discovered Tables
  - paragraph: "0"
  - paragraph: Tables and views currently loaded
  - paragraph: Pending Approvals
  - paragraph: —
  - paragraph: Run a discovery to create a review queue
  - button "Open Approval Center →"
  - paragraph: Anonymization
  - paragraph: —
  - paragraph: Check execution status and history
  - button "Open Execution Monitor →"
  - heading "Anonymization Workflow" [level=3]
  - paragraph: Follow these steps to process your database safely.
  - text: 01 · Connect 02 · Discover 03 · Classify 04 · Approve 05 · Backup 06 · Anonymize
  - button "View Full Workflow →"
- contentinfo: phases 3–13 · read-only + approval + backup + masking + update · audit · no DDL by default · parameterized UPDATEs · FK-referential integrity same-origin /api · local Ollama inference
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | test.describe('Navigation and Tabs', () => {
  4   |   test.beforeEach(async ({ page }) => {
  5   |     // Login first with unique username
  6   |     await page.goto('/');
  7   |     const timestamp = Date.now();
  8   |     const username = `navtest_${timestamp}`;
  9   |     const password = 'TestPass123!';
  10  | 
  11  |     await page.getByRole('button', { name: /need an account\? create one/i }).click();
  12  |     await page.locator('input[autocomplete="username"]').fill(username);
  13  |     await page.locator('input[autocomplete="new-password"]').first().fill(password);
  14  |     await page.locator('input[autocomplete="new-password"]').last().fill(password);
  15  |     await page.getByRole('button', { name: /create account/i }).click();
  16  | 
  17  |     await expect(page.getByText(username)).toBeVisible({ timeout: 10000 });
  18  |   });
  19  | 
  20  |   test('should display dashboard by default', async ({ page }) => {
  21  |     await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
  22  |     await expect(page.getByText(/databases/i)).toBeVisible();
  23  |     await expect(page.getByText(/discovered tables/i)).toBeVisible();
  24  |   });
  25  | 
  26  |   test('should navigate to Schema & Sample tab', async ({ page }) => {
  27  |     // Open workspace sidebar
  28  |     await page.getByRole('button', { name: /workspace/i }).click();
  29  |     
  30  |     // Click Schema tab
  31  |     await page.getByRole('button', { name: /Schema & Sample/i }).click();
  32  | 
  33  |     // Should show schema viewer content
  34  |     await page.waitForTimeout(500);
  35  |     // Check for schema-specific content (may be empty state initially)
  36  |   });
  37  | 
  38  |   test('should navigate to Approval Center tab', async ({ page }) => {
  39  |     await page.getByRole('button', { name: /workspace/i }).click();
  40  |     await page.getByRole('button', { name: /Approval Center/i }).click();
  41  | 
  42  |     // Should show approval-specific content
  43  |     await page.waitForTimeout(500);
  44  |   });
  45  | 
  46  |   test('should navigate to Execution Monitor tab', async ({ page }) => {
  47  |     await page.getByRole('button', { name: /workspace/i }).click();
  48  |     await page.getByRole('button', { name: /Execution Monitor/i }).click();
  49  | 
  50  |     // Should show execution-specific content
  51  |     await page.waitForTimeout(500);
  52  |   });
  53  | 
  54  |   test('should navigate to Workflow tab', async ({ page }) => {
  55  |     await page.getByRole('button', { name: /workspace/i }).click();
  56  |     await page.getByRole('button', { name: /Workflow/i }).click();
  57  | 
  58  |     // Should show workflow-specific content
  59  |     await page.waitForTimeout(500);
  60  |   });
  61  | 
  62  |   test('should navigate to Settings tab', async ({ page }) => {
  63  |     await page.getByRole('button', { name: /workspace/i }).click();
  64  |     await page.getByRole('button', { name: /Settings/i }).click();
  65  | 
  66  |     // Should show settings
  67  |     await expect(page.getByText(/llm provider/i)).toBeVisible({ timeout: 5000 });
  68  |   });
  69  | 
  70  |   test('should navigate to Servers tab', async ({ page }) => {
  71  |     await page.getByRole('button', { name: /workspace/i }).click();
  72  |     await page.getByRole('button', { name: /Servers/i }).click();
  73  | 
  74  |     // Should show servers list
  75  |     await page.waitForTimeout(500);
  76  |   });
  77  | 
  78  |   test('should NOT show admin-only tabs for regular user', async ({ page }) => {
  79  |     await page.getByRole('button', { name: /workspace/i }).click();
  80  | 
  81  |     // These tabs should not be visible for regular users
  82  |     await expect(page.getByRole('button', { name: /Backup Center/i })).not.toBeVisible();
  83  |     await expect(page.getByRole('button', { name: /Audit Log/i })).not.toBeVisible();
  84  |     await expect(page.getByRole('button', { name: /Users \(admin\)/i })).not.toBeVisible();
  85  |   });
  86  | 
  87  |   test('should open and close workspace sidebar', async ({ page }) => {
  88  |     // Open sidebar
  89  |     await page.getByRole('button', { name: /workspace/i }).click();
  90  |     await expect(page.getByRole('button', { name: /Dashboard/i })).toBeVisible();
  91  | 
  92  |     // Close sidebar
  93  |     await page.getByRole('button', { name: /close/i }).click();
  94  |     await expect(page.getByRole('button', { name: /Dashboard/i })).not.toBeVisible();
  95  |   });
  96  | 
  97  |   test('should display LiveWire status indicator', async ({ page }) => {
  98  |     // LiveWire should be visible in header
> 99  |     await expect(page.locator('[class*="status"]')).toBeVisible();
      |                                                     ^ Error: expect(locator).toBeVisible() failed
  100 |   });
  101 | 
  102 |   test('should display footer with phase information', async ({ page }) => {
  103 |     await expect(page.getByText(/phases 3–13/i)).toBeVisible();
  104 |     await expect(page.getByText(/same-origin \/api/i)).toBeVisible();
  105 |   });
  106 | 
  107 |   test('should show recent calls log', async ({ page }) => {
  108 |     // The sidebar should have a recent calls section
  109 |     await expect(page.getByText(/recent calls/i)).toBeVisible();
  110 |   });
  111 | 
  112 |   test('should display connection form in sidebar', async ({ page }) => {
  113 |     // Check for Target heading
  114 |     await expect(page.getByText('Target')).toBeVisible();
  115 |     // Check for field labels (they don't use placeholders, just labels)
  116 |     await expect(page.getByText('host')).toBeVisible();
  117 |     await expect(page.getByText('port')).toBeVisible();
  118 |   });
  119 | 
  120 |   test('should switch between tabs without errors', async ({ page }) => {
  121 |     const tabs = [
  122 |       'Dashboard',
  123 |       'Schema & Sample',
  124 |       'Approval Center',
  125 |       'Execution Monitor',
  126 |       'Workflow',
  127 |       'Settings',
  128 |       'Servers',
  129 |     ];
  130 | 
  131 |     for (const tabName of tabs) {
  132 |       await page.getByRole('button', { name: /workspace/i }).click();
  133 |       await page.getByRole('button', { name: new RegExp(tabName, 'i') }).click();
  134 |       await page.waitForTimeout(300);
  135 |       
  136 |       // Check no console errors (this requires capturing console logs in test setup)
  137 |     }
  138 |   });
  139 | });
  140 | 
```