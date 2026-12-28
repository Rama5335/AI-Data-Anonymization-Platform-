import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { becomeAdmin, register, uniqueName, useEnglish } from './helpers';

const content = (page: Page) => page.locator('#content');
const button = (page: Page, name: string) => content(page).getByRole('button', { name, exact: true });
const field = (page: Page, name: string) => content(page).getByLabel(name, { exact: true });

/** Answer the next confirm dialogs and remember what they asked. */
function answerDialogs(page: Page, accept: boolean): string[] {
  const asked: string[] = [];
  page.removeAllListeners('dialog');
  page.on('dialog', (dialog) => {
    asked.push(dialog.message());
    return accept ? dialog.accept() : dialog.dismiss();
  });
  return asked;
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await register(page, uniqueName('admin'));
});

test.describe('Servers', () => {
  const okul = { id: 's1', name: 'Okul', host: '10.0.0.5', port: 1500, auth_type: 'sql', created_at: '', updated_at: '' };

  async function open(page: Page, servers: unknown[] = [okul]): Promise<Array<Record<string, unknown>>> {
    const saved: Array<Record<string, unknown>> = [];
    await page.route('**/api/servers**', (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: servers });
      saved.push(route.request().postDataJSON());
      return route.fulfill({ json: { ...okul, ...route.request().postDataJSON() } });
    });
    await page.goto('/#/servers');
    return saved;
  }

  test('an empty list matches what the person can do', async ({ page }) => {
    await open(page, []);
    await expect(page.getByText('No servers yet. An administrator adds servers.')).toBeVisible();
    await expect(content(page).getByRole('columnheader')).toHaveCount(0);
    await expect(button(page, 'New server')).toHaveCount(0);
    await becomeAdmin(page);
    await expect(page.getByText('No servers yet. Click New server to add one.')).toBeVisible();
    await expect(button(page, 'New server')).toBeEnabled();
  });

  test('loading is shown as loading, not as zero', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/servers', async (route) => { await held; await route.fulfill({ json: [okul] }); });
    await page.goto('/#/servers');
    await expect(content(page).getByText('Loading…')).toBeVisible();
    await expect(content(page)).not.toContainText('0 registered');
    release();
    await expect(page.getByText('1 registered servers')).toBeVisible();
  });

  test('Create waits for valid values and explains wrong ones', async ({ page }) => {
    await becomeAdmin(page);
    const saved = await open(page);
    await button(page, 'New server').click();
    await expect(field(page, 'Name')).toBeFocused();
    await expect(button(page, 'Create')).toBeDisabled();
    await field(page, 'Name').fill('   ');
    await field(page, 'Host').fill('   ');
    await field(page, 'Port').focus();
    await expect(content(page).getByText('This field is required.')).toHaveCount(2);
    await expect(button(page, 'Create')).toBeDisabled();
    await field(page, 'Name').fill(' Yeni ');
    await field(page, 'Host').fill(' mssql ');
    for (const bad of ['0', '70000', '14.5']) {
      await field(page, 'Port').fill(bad);
      await expect(content(page).getByText(/whole number from 1 to 65535/)).toBeVisible();
      await expect(button(page, 'Create')).toBeDisabled();
    }
    await field(page, 'Port').fill('');
    await expect(field(page, 'Port')).toHaveValue('');
    await field(page, 'Port').pressSequentially('1434');
    await expect(field(page, 'Port')).toHaveValue('1434');
    await button(page, 'Create').click();
    await expect(page.getByText('Yeni was created.')).toBeVisible();
    expect(saved).toEqual([{ name: 'Yeni', host: 'mssql', port: 1434, auth_type: 'sql' }]);
    await expect(button(page, 'New server')).toBeFocused();
  });

  test('unsaved input is only discarded after asking', async ({ page }) => {
    await becomeAdmin(page);
    await open(page);
    await button(page, 'New server').click();
    await button(page, 'New server').click(); // nothing typed: no question
    await field(page, 'Name').fill('Taslak');

    let asked = answerDialogs(page, false);
    await button(page, 'New server').click();
    await button(page, 'Edit').click();
    await page.getByRole('button', { name: /^Workspace/ }).click();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(field(page, 'Name')).toHaveValue('Taslak');
    await expect(page).toHaveURL(/#\/servers$/);
    expect(asked).toHaveLength(3);

    asked = answerDialogs(page, true);
    await button(page, 'Edit').click();
    await expect(field(page, 'Name')).toHaveValue('Okul');
    expect(asked).toEqual(['Unsaved input will be lost. Continue?']);
  });

  test('the keyboard goes into a form and back to its button', async ({ page }) => {
    await becomeAdmin(page);
    await open(page);
    for (const opener of ['New server', 'Edit']) {
      await button(page, opener).click();
      await expect(field(page, 'Name')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(field(page, 'Host')).toBeFocused();
      await button(page, 'Cancel').click();
      await expect(button(page, opener)).toBeFocused();
    }
    await button(page, 'Probe').click();
    await expect(field(page, 'Username')).toBeFocused();
    await button(page, 'Close').click();
    await expect(button(page, 'Probe')).toBeFocused();
  });
});

test.describe('Users', () => {
  test('a half-filled form is not lost without asking', async ({ page }) => {
    await becomeAdmin(page);
    await page.goto('/#/users');
    await field(page, 'Username').fill('yeni_kisi');

    let asked = answerDialogs(page, false);
    await page.getByRole('button', { name: /^Workspace/ }).click();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.goBack();
    await expect.poll(() => asked.length).toBe(3);
    await expect(field(page, 'Username')).toHaveValue('yeni_kisi');
    await expect(page).toHaveURL(/#\/users$/);

    asked = answerDialogs(page, true);
    await page.getByRole('button', { name: /^Workspace/ }).click();
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page.getByText('AI provider')).toBeVisible();
    expect(asked).toHaveLength(1);
    await page.getByRole('button', { name: /^Workspace/ }).click();
    await page.getByRole('link', { name: 'Servers', exact: true }).click();
    expect(asked).toHaveLength(1);
  });
});

test.describe('Settings', () => {
  test('units, spacing and capitals are right', async ({ page }) => {
    await page.route('**/api/settings', (route) =>
      route.fulfill({ json: { llm_provider: 'ollama', ollama_model: 'q', ollama_base_url: null, backup_dir: null,
        backup_keep: 5, safe_update_batch_size: 500, credential_encryption_key_set: true } }),
    );
    await page.goto('/#/settings');
    await page.getByRole('button', { name: 'Türkçe' }).click();
    const row = (name: string) => content(page).getByRole('row', { name });
    await expect(row('Saklanacak yedek sayısı')).toContainText('Veritabanı başına 5 yedek');
    await expect(row('Güvenli güncelleme parti boyutu')).toContainText('500 satır');
    await expect(row('Şifreleme anahtarı tanımlı')).toContainText('Evet');
    await expect(content(page).getByText('için backend/.env dosyasını düzenleyip')).toBeVisible();
    for (const text of await content(page).getByRole('cell').first().allInnerTexts()) {
      expect(text[0]).toBe(text[0].toLocaleUpperCase('tr'));
    }
  });
});

test.describe('Backup Center', () => {
  async function open(page: Page, keepSetting = 12): Promise<Array<{ keep: number | null }>> {
    const requests: Array<{ keep: number | null }> = [];
    await becomeAdmin(page);
    await page.route('**/api/settings', (route) => route.fulfill({ json: { backup_keep: keepSetting } }));
    await page.route('**/api/backups**', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { backup_dir: '/b', files: [], records: [] } });
      }
      requests.push(route.request().postDataJSON());
      return route.fulfill({ json: { database: 'okul', backup_path: '/b/o.bak', size_bytes: 0, verified: true, created_at: '', kept_after: 1 } });
    });
    await page.getByLabel('Host', { exact: true }).fill('mssql');
    await page.getByLabel('Username', { exact: true }).fill('sa');
    await page.getByLabel('Password', { exact: true }).fill('x');
    await page.getByLabel('Database (optional)').fill('okul');
    await page.goto('/#/backup');
    await expect(page.getByText('No backups yet for okul.')).toBeVisible();
    return requests;
  }

  test('starts from the server setting and does not override it', async ({ page }) => {
    const requests = await open(page);
    await expect(field(page, 'Backups to keep')).toHaveValue('12');
    await button(page, 'Run backup').click();
    await expect(page.getByText(/Last backup/)).toBeVisible();
    expect(requests[0].keep).toBeNull();
    await field(page, 'Backups to keep').fill('3');
    await button(page, 'Run backup').click();
    await expect.poll(() => requests.length).toBe(2);
    expect(requests[1].keep).toBe(3);
  });

  test('accepts only whole numbers from 1 to 1000', async ({ page }) => {
    await open(page);
    const keep = field(page, 'Backups to keep');
    for (const bad of ['', '0', '1,5', '1.5', '1001', '-1', 'abc']) {
      await keep.fill(bad);
      await expect(keep).toHaveValue(bad);
      await expect(content(page).getByRole('alert')).toHaveText('Enter a whole number from 1 to 1000.');
      await expect(button(page, 'Run backup')).toBeDisabled();
      await expect(content(page)).not.toContainText(/newest .* backups/);
    }
    await keep.fill('1000');
    await expect(button(page, 'Run backup')).toBeEnabled();
    await expect(page.getByText(/The newest 1000 backups/)).toBeVisible();
    expect(await keep.evaluate((el: HTMLInputElement) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('its label works and more digits do not move the title or button', async ({ page }) => {
    await page.setViewportSize({ width: 1363, height: 936 });
    await open(page);
    await content(page).getByText('Backups to keep', { exact: true }).click();
    await expect(field(page, 'Backups to keep')).toBeFocused();
    const places = async () => [
      await page.getByRole('heading', { name: 'Backup Center' }).boundingBox(),
      await button(page, 'Run backup').boundingBox(),
    ];
    await field(page, 'Backups to keep').fill('5');
    const before = await places();
    for (const value of ['10', '1000']) {
      await field(page, 'Backups to keep').fill(value);
      expect(await places()).toEqual(before);
    }
  });

  test('Refresh never claims a backup is running; errors are announced', async ({ page }) => {
    await open(page);
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/backups?*', async (route) => { await held; await route.fulfill({ status: 500 }); });
    await button(page, 'Refresh').click();
    await expect(button(page, 'Refreshing…')).toBeVisible();
    await expect(button(page, 'Run backup')).toBeVisible();
    await expect(content(page)).not.toContainText('Backing up');
    release();
    await expect(content(page).getByRole('alert')).toContainText('The backup list could not be loaded.');
    await expect(content(page)).not.toContainText('No backups yet');
  });
});

test.describe('Audit Log', () => {
  const long = 'x'.repeat(400);
  const all = Array.from({ length: 120 }, (_, i) => ({
    id: `a${i}`, occurred_at: new Date(Date.UTC(2026, 11, 28, 6) - i * 3_600_000).toISOString(),
    user_id: 'u', username: 'ayse', job_id: null,
    event_type: i % 3 ? 'auth.login' : 'backup.failed', outcome: i % 3 ? 'success' : 'failure',
    details: { n: i, note: i === 0 ? long : 'short' },
  }));

  async function open(page: Page): Promise<URLSearchParams[]> {
    const asked: URLSearchParams[] = [];
    await becomeAdmin(page);
    await page.route('**/api/audit/filters', (route) =>
      route.fulfill({ json: { event_types: ['auth.login', 'backup.failed'], outcomes: ['failure', 'success'] } }),
    );
    await page.route('**/api/audit?*', (route) => {
      const q = new URL(route.request().url()).searchParams;
      asked.push(q);
      const rows = all.filter((r) => !q.get('event_type') || r.event_type === q.get('event_type'));
      const offset = Number(q.get('offset'));
      return route.fulfill({ json: { items: rows.slice(offset, offset + Number(q.get('limit'))), total: rows.length } });
    });
    await page.goto('/#/audit');
    await expect(page.getByText('1–50 of 120 events')).toBeVisible();
    return asked;
  }

  test('fits the page; the full details of a row can be opened', async ({ page }) => {
    await page.setViewportSize({ width: 1363, height: 936 });
    await open(page);
    const table = content(page).getByRole('table');
    expect(await table.evaluate((el) => el.parentElement!.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
    await expect(page.getByText(long, { exact: true })).toHaveCount(0);
    const show = button(page, 'Show').first();
    await expect(show).toHaveAttribute('aria-expanded', 'false');
    await show.click();
    await expect(page.getByText(long, { exact: true })).toBeVisible();
    await expect(page.getByText('backup.failed', { exact: true })).toBeVisible();
    expect(await table.evaluate((el) => el.parentElement!.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
    await button(page, 'Hide').click();
    await expect(page.getByText(long, { exact: true })).toHaveCount(0);
  });

  test('older events are reached page by page', async ({ page }) => {
    await open(page);
    await expect(button(page, '← Previous')).toBeDisabled();
    await button(page, 'Next →').click();
    await button(page, 'Next →').click();
    await expect(page.getByText('101–120 of 120 events')).toBeVisible();
    await expect(button(page, 'Next →')).toBeDisabled();
    await expect(content(page).getByText(/n: 119/)).toBeAttached();
  });

  test('filters by type, outcome and local dates, back on page one', async ({ page }) => {
    const asked = await open(page);
    await button(page, 'Next →').click();
    await expect(page.getByText('51–100 of 120 events')).toBeVisible();
    await field(page, 'Event').selectOption({ label: 'Backup failed' });
    await expect(page.getByText('1–40 of 40 events')).toBeVisible();
    await field(page, 'Outcome').selectOption({ label: 'Failure' });
    await field(page, 'From date').fill('2026-12-26');
    await field(page, 'To date').fill('2026-12-26');
    const day = await page.evaluate(() => [
      new Date(2026, 11, 26).toISOString(),
      new Date(2026, 11, 27).toISOString(),
    ]);
    await expect.poll(() => asked[asked.length - 1].get('until')).toBe(day[1]);
    const last = asked[asked.length - 1];
    expect([last.get('since'), last.get('outcome'), last.get('offset')]).toEqual([day[0], 'failure', '0']);

    const before = asked.length;
    await field(page, 'From date').fill('2026-12-27');
    await expect(content(page).getByRole('alert')).toHaveText('The from date cannot be after the to date.');
    expect(asked.length).toBe(before);
    await button(page, 'Clear filters').click();
    await expect(page.getByText('1–50 of 120 events')).toBeVisible();
  });

  test('sorts by column header, both ways', async ({ page }) => {
    const asked = await open(page);
    const header = (name: RegExp) => content(page).getByRole('columnheader', { name });
    await expect(header(/Date and time/)).toHaveAttribute('aria-sort', 'descending');
    await header(/Date and time/).getByRole('button').click();
    await expect(header(/Date and time/)).toHaveAttribute('aria-sort', 'ascending');
    await header(/Outcome/).getByRole('button').click();
    await expect(header(/Outcome/)).toHaveAttribute('aria-sort', 'ascending');
    await expect(header(/Date and time/)).not.toHaveAttribute('aria-sort', /.+/);
    expect(asked.slice(-2).map((q) => [q.get('sort'), q.get('order')])).toEqual([
      ['occurred_at', 'asc'],
      ['outcome', 'asc'],
    ]);
  });

  test('names the time zone and keeps the header in view', async ({ page }) => {
    await open(page);
    const header = content(page).getByRole('columnheader', { name: /Date and time \(UTC.*\)/ });
    await expect(header).toBeVisible();
    await button(page, 'Show').last().scrollIntoViewIfNeeded();
    await expect(content(page).getByText(/n: 49/)).toBeInViewport();
    await expect(header).toBeInViewport();
  });

  test('without a job "All" is chosen, also for screen readers', async ({ page }) => {
    await open(page);
    await expect(button(page, 'All')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, 'This job')).toHaveAttribute('aria-pressed', 'false');
    await expect(button(page, 'This job')).toBeDisabled();
  });

  test('loading and failure are not shown as "no events"', async ({ page }) => {
    await becomeAdmin(page);
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/audit?*', async (route) => { await held; await route.fulfill({ status: 500 }); });
    await page.goto('/#/audit');
    await expect(content(page).getByText('Loading…')).toBeVisible();
    await expect(content(page)).not.toContainText('No audit events');
    release();
    await expect(content(page).getByRole('alert')).toBeVisible();
    await expect(content(page)).not.toContainText(/No audit events|0 events/);
  });
});
