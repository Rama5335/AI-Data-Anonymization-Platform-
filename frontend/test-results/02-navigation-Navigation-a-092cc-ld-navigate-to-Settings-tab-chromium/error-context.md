# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-navigation.spec.ts >> Navigation and Tabs >> should navigate to Settings tab
- Location: e2e\02-navigation.spec.ts:62:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /Settings/i })

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e5]:
    - generic [ref=e7]: wire
    - generic [ref=e8]: ·
    - generic [ref=e9]: "target: sa@127.0.0.1:1433/—"
    - generic [ref=e10]: ·
    - generic [ref=e11]:
      - text: "last query:"
      - generic [ref=e12]: — (—)
    - generic [ref=e13]: idle
  - banner [ref=e14]:
    - generic [ref=e15]:
      - heading "AI Data Anonymization Platform" [level=1] [ref=e16]
      - paragraph [ref=e17]: discovery · schema · sampling · classification · approval · backup · update · audit
      - generic [ref=e18]:
        - generic [ref=e19]: user
        - generic [ref=e20]: navtest_1795372639981
        - generic [ref=e21]: user
        - button "Sign out" [ref=e22] [cursor=pointer]
  - main [ref=e23]:
    - generic [ref=e24]:
      - navigation [ref=e25]:
        - paragraph [ref=e26]: Workspace
        - button "☰ Workspace Open" [active] [ref=e28] [cursor=pointer]:
          - generic [ref=e29]:
            - generic [ref=e30]: ☰
            - generic [ref=e31]: Workspace
          - generic [ref=e32]: Open
      - generic [ref=e33]:
        - complementary [ref=e34]:
          - generic [ref=e35]:
            - generic [ref=e36]:
              - generic [ref=e37]:
                - paragraph [ref=e38]: Target
                - paragraph [ref=e39]: Connect to a disposable MSSQL Server. Credentials are sent per request and never persisted.
              - generic [ref=e40]:
                - generic [ref=e41]:
                  - generic [ref=e42]: host
                  - textbox "host" [ref=e43]: 127.0.0.1
                - generic [ref=e44]:
                  - generic [ref=e45]: port
                  - spinbutton "port" [ref=e46]: "1433"
              - generic [ref=e47]:
                - generic [ref=e48]:
                  - generic [ref=e49]: username
                  - textbox "username" [ref=e50]: sa
                - generic [ref=e51]:
                  - generic [ref=e52]: password
                  - textbox "password" [ref=e53]
              - generic [ref=e54]:
                - generic [ref=e55]: database (optional)
                - textbox "database (optional)" [ref=e56]:
                  - /placeholder: leave empty to list on the server
                  - text: anonymizer_app
              - generic [ref=e57]:
                - button "Test connection" [ref=e58] [cursor=pointer]
                - button "List databases" [ref=e59] [cursor=pointer]
            - separator [ref=e60]
            - generic [ref=e61]:
              - generic [ref=e62]:
                - paragraph [ref=e63]: Discovery
                - paragraph [ref=e64]: Browse databases and schemas, then run a read-only schema discovery.
              - generic [ref=e65]:
                - generic [ref=e66]: database
                - combobox "database" [ref=e67]:
                  - option "— pick one —" [selected]
              - generic [ref=e68]:
                - generic [ref=e69]: schema
                - combobox "schema" [disabled] [ref=e70]:
                  - option "— all user schemas —" [selected]
              - generic [ref=e71]:
                - button "List schemas" [disabled] [ref=e72]
                - button "Run schema discovery" [disabled] [ref=e73]
          - generic [ref=e74]:
            - paragraph [ref=e75]: recent calls
            - list [ref=e76]:
              - listitem [ref=e77]: — no calls yet —
        - generic [ref=e79]:
          - generic [ref=e80]:
            - paragraph [ref=e81]: Welcome to your workspace
            - heading "Dashboard" [level=2] [ref=e82]
            - paragraph [ref=e83]: Discover, review, and anonymize sensitive database information in one secure workspace.
          - generic [ref=e84]:
            - generic [ref=e85]:
              - paragraph [ref=e86]: Databases
              - paragraph [ref=e87]: "0"
              - paragraph [ref=e88]: Databases found on the connected server
            - generic [ref=e89]:
              - paragraph [ref=e90]: Discovered Tables
              - paragraph [ref=e91]: "0"
              - paragraph [ref=e92]: Tables and views currently loaded
            - generic [ref=e93]:
              - paragraph [ref=e94]: Pending Approvals
              - paragraph [ref=e95]: —
              - paragraph [ref=e96]: Run a discovery to create a review queue
              - button "Open Approval Center →" [ref=e97] [cursor=pointer]
            - generic [ref=e98]:
              - paragraph [ref=e99]: Anonymization
              - paragraph [ref=e100]: —
              - paragraph [ref=e101]: Check execution status and history
              - button "Open Execution Monitor →" [ref=e102] [cursor=pointer]
          - generic [ref=e103]:
            - heading "Anonymization Workflow" [level=3] [ref=e104]
            - paragraph [ref=e105]: Follow these steps to process your database safely.
            - generic [ref=e106]:
              - generic [ref=e107]: 01 · Connect
              - generic [ref=e108]: 02 · Discover
              - generic [ref=e109]: 03 · Classify
              - generic [ref=e110]: 04 · Approve
              - generic [ref=e111]: 05 · Backup
              - generic [ref=e112]: 06 · Anonymize
            - button "View Full Workflow →" [ref=e113] [cursor=pointer]
  - contentinfo [ref=e114]:
    - generic [ref=e115]:
      - generic [ref=e116]: phases 3–13 · read-only + approval + backup + masking + update · audit
      - generic [ref=e117]: ·
      - generic [ref=e118]: no DDL by default · parameterized UPDATEs · FK-referential integrity
      - generic [ref=e119]: same-origin /api · local Ollama inference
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
> 64  |     await page.getByRole('button', { name: /Settings/i }).click();
      |                                                           ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  99  |     await expect(page.locator('[class*="status"]')).toBeVisible();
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