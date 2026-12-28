import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { register, uniqueName, useEnglish } from './helpers';

const host = (page: Page) => page.getByLabel('Host', { exact: true });
const port = (page: Page) => page.getByLabel('Port', { exact: true });
const user = (page: Page) => page.getByLabel('Username', { exact: true });
const pass = (page: Page) => page.getByLabel('Password', { exact: true });
const formDb = (page: Page) => page.getByLabel('Database (optional)');
const pickDb = (page: Page) => page.getByLabel('Database', { exact: true });
const testButton = (page: Page) => page.getByRole('button', { name: 'Test connection' });
const listButton = (page: Page) => page.getByRole('button', { name: 'List databases' });
const discover = (page: Page) => page.getByRole('button', { name: 'Run schema discovery' });
const wire = (page: Page) => page.locator('body > #root > div > div').first();

async function fill(page: Page): Promise<void> {
  await host(page).fill('mssql');
  await user(page).fill('sa');
  await pass(page).fill('Secret123!');
}

/** Paste through the clipboard, as a person would. */
async function paste(page: Page, text: string): Promise<void> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await page.keyboard.press('ControlOrMeta+v');
}

const table = (name: string, schema: string) => ({
  id: name, job_id: 'job-1', schema_name: schema, table_name: name, object_type: 'BASE TABLE',
  columns: [], foreign_keys: [], indexes: [], constraints: [],
});

type Call = { path: string; body: { database?: string | null; connection?: { database: string } } };

async function fakeSqlServer(page: Page): Promise<Call[]> {
  const calls: Call[] = [];
  const replies: Record<string, unknown> = {
    '/discovery/test-connection': { success: true },
    '/discovery/databases': { databases: ['okul', 'arsiv'] },
    '/discovery/schemas': { schemas: ['dbo', 'ogr'] },
    '/schema/discover': { job_id: 'job-1', cached: false, counts: {} },
    '/schema/job/job-1': { job_id: 'job-1', tables: [table('Notlar', 'dbo'), table('Kisiler', 'ogr')] },
  };
  await page.route('**/api/{discovery,schema}/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api', '');
    calls.push({ path, body: route.request().postDataJSON() });
    return route.fulfill({ json: replies[path] });
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await register(page, uniqueName('conn'));
});

test.describe('Connection fields', () => {
  test('start empty and ask the browser not to fill in the app login', async ({ page }) => {
    await expect(wire(page)).toContainText('Connection not set');
    for (const field of [host(page), user(page), pass(page), formDb(page)]) {
      await expect(field).toHaveValue('');
    }
    await expect(pass(page)).toHaveAttribute('autocomplete', 'new-password');
    await expect(testButton(page)).toBeDisabled();
    await expect(page.getByText('To continue, fill in: Host, Username.')).toBeVisible();
  });

  test('only spaces do not count as a host or username', async ({ page }) => {
    await fill(page);
    await expect(testButton(page)).toBeEnabled();
    for (const field of [host(page), user(page)]) {
      const before = await field.inputValue();
      await field.fill('   ');
      await expect(testButton(page)).toBeDisabled();
      await expect(listButton(page)).toBeDisabled();
      await expect(wire(page)).toContainText('Connection not set');
      await field.fill(before);
    }
  });

  for (const value of ['0', '65536', '1434.5', '1,5', '']) {
    test(`port "${value}" is refused and never shown as the target`, async ({ page }) => {
      await fill(page);
      await port(page).fill(value);
      await expect(testButton(page)).toBeDisabled();
      await expect(listButton(page)).toBeDisabled();
      await expect(wire(page)).toContainText('Connection not set');
      await expect(
        page.getByText(value ? /whole number from 1 to 65535/ : 'To continue, fill in: Port.'),
      ).toBeVisible();
    });
  }

  test('a stray letter leaves the port alone, and Ctrl+Z still works', async ({ page }) => {
    await fill(page);
    await port(page).fill('');
    await port(page).pressSequentially('1434e+-x');
    await expect(port(page)).toHaveValue('1434');
    await expect(wire(page)).toContainText('mssql:1434');
    await port(page).press('End');
    await page.keyboard.type('5');
    await expect(port(page)).toHaveValue('14345');
    for (let i = 0; i < 10 && (await port(page).inputValue()) !== '1433'; i += 1) {
      await page.keyboard.press('ControlOrMeta+z');
    }
    await expect(port(page)).toHaveValue('1433');
    await expect(wire(page)).toContainText('mssql:1433');
  });

  test('pasted spaces are removed and a port in the address moves to its field', async ({ page }) => {
    await fill(page);
    await host(page).fill('');
    await host(page).focus();
    await paste(page, '  127.0.0.1  ');
    await expect(host(page)).toHaveValue('127.0.0.1');

    await host(page).fill('');
    await paste(page, ' 127.0.0.1:1434 ');
    await expect(host(page)).toHaveValue('127.0.0.1');
    await expect(port(page)).toHaveValue('1434');

    await host(page).fill('');
    await host(page).pressSequentially('10.0.0.5,1500');
    await expect(wire(page)).toContainText('sa@10.0.0.5:1500/');
    await host(page).blur();
    await expect(host(page)).toHaveValue('10.0.0.5');
    await expect(port(page)).toHaveValue('1500');
  });

  test('an impossible host is explained; IPv6 is accepted', async ({ page }) => {
    await fill(page);
    for (const bad of ['http://db', 'my server', 'mssql:', 'a;UID=x']) {
      await host(page).fill(bad);
      await host(page).blur();
      await expect(page.getByRole('alert')).toContainText('The host is not valid');
      await expect(testButton(page)).toBeDisabled();
    }
    for (const good of ['::1', 'fe80::1', 'db-1.example.com', 'SERVER\\SQLEXPRESS']) {
      await host(page).fill(good);
      await host(page).blur();
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(testButton(page)).toBeEnabled();
    }
  });
});

test.describe('Connecting', () => {
  test('asks for the password instead of sending a request', async ({ page }) => {
    const calls = await fakeSqlServer(page);
    await host(page).fill('mssql');
    await user(page).fill('sa');
    await testButton(page).click();
    await expect(page.getByRole('alert')).toHaveText(
      'Enter the SQL Server password to test the connection.',
    );
    await expect(pass(page)).toBeFocused();
    expect(calls).toEqual([]);
  });

  test('a wrong SQL password is explained and does not sign the user out', async ({ page }) => {
    await page.route('**/api/discovery/test-connection', (route) =>
      route.fulfill({ status: 400, json: { detail: 'x', code: 'sql_login_failed' } }),
    );
    await fill(page);
    await testButton(page).click();
    await expect(page.getByRole('alert')).toContainText('SQL Server rejected');
    await expect(wire(page)).toContainText('Database connection failed');
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });

  test('the status is about the database and follows the form', async ({ page }) => {
    await fakeSqlServer(page);
    await expect(wire(page)).toContainText('No database connection');
    await fill(page);
    await expect(wire(page)).toContainText('Connection not tested yet');
    await testButton(page).click();
    await expect(wire(page)).toContainText('Database connection verified');
    await expect(page.getByText('Connection test', { exact: true })).toBeVisible();
    await pass(page).fill('another');
    await expect(wire(page)).toContainText('Connection not tested yet');
    await pass(page).fill('Secret123!');
    await expect(wire(page)).toContainText('Database connection verified');
  });

  test('requests carry trimmed values and a numeric port', async ({ page }) => {
    const calls = await fakeSqlServer(page);
    await fill(page);
    await formDb(page).fill(' nope ');
    await testButton(page).click();
    await expect(wire(page)).toContainText('verified');
    await listButton(page).click();
    await expect(pickDb(page).locator('option', { hasText: 'okul' })).toBeAttached();
    expect(calls[0].body).toMatchObject({ host: 'mssql', port: 1433, database: 'nope' });
    // A wrong database name must not prevent listing the right ones.
    expect(calls[1].body.database).toBeNull();
  });
});

test.describe('Discovery', () => {
  test('explains why its controls are disabled, step by step', async ({ page }) => {
    await fakeSqlServer(page);
    await expect(pickDb(page)).toBeDisabled();
    await expect(page.getByText('List them first, or type the name above.')).toBeVisible();
    await expect(discover(page)).toBeDisabled();
    await expect(page.getByText('Complete the connection details above first.')).toBeVisible();
    await host(page).fill('mssql');
    await user(page).fill('sa');
    await expect(page.getByText('Enter the SQL Server password first.')).toBeVisible();
    await pass(page).fill('x');
    await expect(page.getByText('Select a database first.')).toBeVisible();
    await listButton(page).click();
    await expect(pickDb(page)).toBeEnabled();
    await pickDb(page).selectOption('okul');
    await expect(discover(page)).toBeEnabled();
  });

  test('both database fields are one choice, shown in the target', async ({ page }) => {
    await fakeSqlServer(page);
    await fill(page);
    await formDb(page).fill('elle_yazilan');
    await expect(wire(page)).toContainText('sa@mssql:1433/elle_yazilan');
    await expect(pickDb(page)).toHaveValue('elle_yazilan');
    await listButton(page).click();
    await pickDb(page).selectOption('arsiv');
    await expect(formDb(page)).toHaveValue('arsiv');
    await expect(wire(page)).toContainText('sa@mssql:1433/arsiv');
  });

  test('works right after typing a name, without leaving the field first', async ({ page }) => {
    const calls = await fakeSqlServer(page);
    await fill(page);
    await formDb(page).fill('okul');
    await discover(page).click();
    await expect(page.getByText('dbo.Notlar')).toBeVisible();
    expect(calls[0].body.connection?.database).toBe('okul');
  });

  test('results of one server or database never appear under another', async ({ page }) => {
    await fakeSqlServer(page);
    await fill(page);
    await listButton(page).click();
    await pickDb(page).selectOption('okul');
    await discover(page).click();
    await expect(page.getByText('dbo.Notlar')).toBeVisible();

    await pickDb(page).selectOption('arsiv');
    await expect(page.getByText('dbo.Notlar')).toHaveCount(0);
    await pickDb(page).selectOption('okul');
    await expect(page.getByText('dbo.Notlar')).toBeVisible();

    await port(page).fill('1500');
    await expect(page.getByText('dbo.Notlar')).toHaveCount(0);
    await expect(pickDb(page).locator('option', { hasText: 'arsiv' })).toHaveCount(0);
    await port(page).fill('1433');
    await expect(page.getByText('dbo.Notlar')).toBeVisible();
  });

  test('a late answer is filed under the server that was asked', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/discovery/databases', async (route) => {
      await held;
      await route.fulfill({ json: { databases: ['from_first'] } });
    });
    await fill(page);
    await listButton(page).click();
    await host(page).fill('second');
    release();
    await expect(listButton(page)).toBeEnabled();
    await expect(wire(page)).toContainText('Connection not tested yet');
    await expect(pickDb(page).locator('option', { hasText: 'from_first' })).toHaveCount(0);
  });

  test('the schema choice filters the tables shown', async ({ page }) => {
    await fakeSqlServer(page);
    await fill(page);
    await formDb(page).fill('okul');
    await discover(page).click();
    await page.getByRole('button', { name: 'List schemas' }).click();
    await page.getByLabel('Schema', { exact: true }).selectOption('ogr');
    await expect(page.getByText('ogr.Kisiler')).toBeVisible();
    await expect(page.getByText('dbo.Notlar')).toHaveCount(0);
  });
});

test.describe('Registered servers', () => {
  const servers = [
    { id: 's1', name: 'Okul', host: '10.0.0.5', port: 1500, auth_type: 'sql', created_at: '', updated_at: '' },
    { id: 's2', name: 'Win', host: 'winsql', port: 1433, auth_type: 'windows', created_at: '', updated_at: '' },
  ];
  const use = (page: Page, name: string) =>
    page.getByRole('row', { name: new RegExp(name) }).getByRole('button', { name: /Use|Active/ });

  test.beforeEach(async ({ page }) => {
    await page.route('**/api/servers', (route) => route.fulfill({ json: servers }));
    await page.goto('/#/servers');
    await expect(use(page, 'Okul')).toBeVisible();
  });

  test('Use fills in the form, stays on the page, and moves the keyboard there', async ({ page }) => {
    await use(page, 'Okul').click();
    await expect(page).toHaveURL(/#\/servers$/);
    await expect(page.getByText('Okul is selected. Enter the password and test the connection.')).toBeVisible();
    await expect(host(page)).toHaveValue('10.0.0.5');
    await expect(port(page)).toHaveValue('1500');
    await expect(user(page)).toBeFocused();
    await expect(page.getByText('To continue, fill in: Username.')).toBeVisible();
    await page.keyboard.type('sa');
    await page.keyboard.press('Tab');
    await expect(pass(page)).toBeFocused();
    await expect(wire(page)).toContainText('Connection not tested yet');
  });

  test('its label follows the form, and Clear empties what it filled in', async ({ page }) => {
    await use(page, 'Okul').click();
    await user(page).fill('sa');
    await pass(page).fill('x');
    await formDb(page).fill('okul');
    const panel = page.locator('#connection-panel');
    await expect(panel.getByText('Okul · 10.0.0.5:1500')).toBeVisible();
    await port(page).fill('1600');
    await expect(panel.getByText('Okul · 10.0.0.5:1600 (changed)')).toBeVisible();
    await expect(wire(page)).toContainText('10.0.0.5:1600');
    await panel.getByRole('button', { name: 'Clear' }).click();
    await expect(host(page)).toHaveValue('');
    await expect(port(page)).toHaveValue('1433');
    await expect(pass(page)).toHaveValue('');
    await expect(formDb(page)).toHaveValue('');
    await expect(host(page)).toBeFocused();
    await expect(wire(page)).toContainText('Connection not set');
  });

  test('a password typed for one server is not kept for the next', async ({ page }) => {
    await use(page, 'Okul').click();
    await user(page).fill('sa');
    await pass(page).fill('first-secret');
    await use(page, 'Win').click();
    await expect(page.getByText(/uses Windows authentication/)).toBeVisible();
    await expect(testButton(page)).toBeEnabled();
    await use(page, 'Okul').click();
    await expect(pass(page)).toHaveValue('');
  });
});
