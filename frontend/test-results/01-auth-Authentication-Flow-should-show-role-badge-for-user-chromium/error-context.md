# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-auth.spec.ts >> Authentication Flow >> should show role badge for user
- Location: e2e\01-auth.spec.ts:125:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=user')
Expected: visible
Error: strict mode violation: locator('text=user') resolved to 4 elements:
    1) <span class="text-mute">user</span> aka getByText('user').first()
    2) <span class="pill-sensitivity-neutral">user</span> aka getByText('user').nth(1)
    3) <label for=":r7:" class="block text-[10px] font-mono uppercase tracking-wider text-mute mb-1">username</label> aka getByText('username')
    4) <option value="">— all user schemas —</option> aka getByLabel('schema')

Call log:
  - Expect "toBeVisible" locator('text=user') with timeout 5000ms
  - waiting for locator('text=user')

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
        - generic [ref=e20]: roletest_1795372638322
        - generic [ref=e21]: user
        - button "Sign out" [ref=e22] [cursor=pointer]
  - main [ref=e23]:
    - generic [ref=e24]:
      - navigation [ref=e25]:
        - paragraph [ref=e26]: Workspace
        - generic [ref=e27]:
          - button "✕ Workspace Close" [expanded] [ref=e28] [cursor=pointer]:
            - generic [ref=e29]:
              - generic [ref=e30]: ✕
              - generic [ref=e31]: Workspace
            - generic [ref=e32]: Close
          - generic [ref=e33]:
            - button "Dashboard" [ref=e34] [cursor=pointer]
            - button "Schema & Sample" [ref=e35] [cursor=pointer]
            - button "Approval Center" [ref=e36] [cursor=pointer]
            - button "Execution Monitor" [ref=e37] [cursor=pointer]
            - button "Workflow" [ref=e38] [cursor=pointer]
            - button "Settings" [ref=e39] [cursor=pointer]
            - button "Servers" [ref=e40] [cursor=pointer]
      - generic [ref=e41]:
        - complementary [ref=e42]:
          - generic [ref=e43]:
            - generic [ref=e44]:
              - generic [ref=e45]:
                - paragraph [ref=e46]: Target
                - paragraph [ref=e47]: Connect to a disposable MSSQL Server. Credentials are sent per request and never persisted.
              - generic [ref=e48]:
                - generic [ref=e49]:
                  - generic [ref=e50]: host
                  - textbox "host" [ref=e51]: 127.0.0.1
                - generic [ref=e52]:
                  - generic [ref=e53]: port
                  - spinbutton "port" [ref=e54]: "1433"
              - generic [ref=e55]:
                - generic [ref=e56]:
                  - generic [ref=e57]: username
                  - textbox "username" [ref=e58]: sa
                - generic [ref=e59]:
                  - generic [ref=e60]: password
                  - textbox "password" [ref=e61]
              - generic [ref=e62]:
                - generic [ref=e63]: database (optional)
                - textbox "database (optional)" [ref=e64]:
                  - /placeholder: leave empty to list on the server
                  - text: anonymizer_app
              - generic [ref=e65]:
                - button "Test connection" [ref=e66] [cursor=pointer]
                - button "List databases" [ref=e67] [cursor=pointer]
            - separator [ref=e68]
            - generic [ref=e69]:
              - generic [ref=e70]:
                - paragraph [ref=e71]: Discovery
                - paragraph [ref=e72]: Browse databases and schemas, then run a read-only schema discovery.
              - generic [ref=e73]:
                - generic [ref=e74]: database
                - combobox "database" [ref=e75]:
                  - option "— pick one —" [selected]
              - generic [ref=e76]:
                - generic [ref=e77]: schema
                - combobox "schema" [disabled] [ref=e78]:
                  - option "— all user schemas —" [selected]
              - generic [ref=e79]:
                - button "List schemas" [disabled] [ref=e80]
                - button "Run schema discovery" [disabled] [ref=e81]
          - generic [ref=e82]:
            - paragraph [ref=e83]: recent calls
            - list [ref=e84]:
              - listitem [ref=e85]: — no calls yet —
        - generic [ref=e87]:
          - generic [ref=e88]:
            - paragraph [ref=e89]: Welcome to your workspace
            - heading "Dashboard" [level=2] [ref=e90]
            - paragraph [ref=e91]: Discover, review, and anonymize sensitive database information in one secure workspace.
          - generic [ref=e92]:
            - generic [ref=e93]:
              - paragraph [ref=e94]: Databases
              - paragraph [ref=e95]: "0"
              - paragraph [ref=e96]: Databases found on the connected server
            - generic [ref=e97]:
              - paragraph [ref=e98]: Discovered Tables
              - paragraph [ref=e99]: "0"
              - paragraph [ref=e100]: Tables and views currently loaded
            - generic [ref=e101]:
              - paragraph [ref=e102]: Pending Approvals
              - paragraph [ref=e103]: —
              - paragraph [ref=e104]: Run a discovery to create a review queue
              - button "Open Approval Center →" [ref=e105] [cursor=pointer]
            - generic [ref=e106]:
              - paragraph [ref=e107]: Anonymization
              - paragraph [ref=e108]: —
              - paragraph [ref=e109]: Check execution status and history
              - button "Open Execution Monitor →" [ref=e110] [cursor=pointer]
          - generic [ref=e111]:
            - heading "Anonymization Workflow" [level=3] [ref=e112]
            - paragraph [ref=e113]: Follow these steps to process your database safely.
            - generic [ref=e114]:
              - generic [ref=e115]: 01 · Connect
              - generic [ref=e116]: 02 · Discover
              - generic [ref=e117]: 03 · Classify
              - generic [ref=e118]: 04 · Approve
              - generic [ref=e119]: 05 · Backup
              - generic [ref=e120]: 06 · Anonymize
            - button "View Full Workflow →" [ref=e121] [cursor=pointer]
  - contentinfo [ref=e122]:
    - generic [ref=e123]:
      - generic [ref=e124]: phases 3–13 · read-only + approval + backup + masking + update · audit
      - generic [ref=e125]: ·
      - generic [ref=e126]: no DDL by default · parameterized UPDATEs · FK-referential integrity
      - generic [ref=e127]: same-origin /api · local Ollama inference
```

# Test source

```ts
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
  101 |     await expect(page.getByText(/password must be at least 8 characters/i)).toBeVisible({ timeout: 2000 });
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
> 139 |     await expect(page.locator('text=user')).toBeVisible();
      |                                             ^ Error: expect(locator).toBeVisible() failed
  140 |   });
  141 | });
  142 | 
```