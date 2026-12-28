import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { becomeAdmin, register, uniqueName, useEnglish } from './helpers';

const STEPS = ['Connect', 'Discover', 'Classify', 'Approve', 'Backup', 'Anonymize'];
const content = (page: Page) => page.locator('#content');
const step = (page: Page, name: string) =>
  content(page).getByRole('listitem').filter({ hasText: new RegExp(`^\\d\\. ${name}`) });

const BASE = {
  job_id: 'job-1', database: 'okul', requested_by: 'ayse', created_at: '2026-12-28T06:00:00Z',
  tables: 1, columns: 4, classified: 0, pending: 0, approved: 0, backup_ready: false,
  result: 'none', result_at: null as string | null, rows_updated: null as number | null,
};

/** Discover a database; the job's progress can be changed afterwards. */
async function discover(page: Page): Promise<{ progress: typeof BASE }> {
  const state = { progress: { ...BASE } };
  await page.route('**/api/schema/**', (route) =>
    route.fulfill({
      json: route.request().url().includes('/discover')
        ? { job_id: 'job-1', cached: false }
        : {
            job_id: 'job-1',
            tables: [{ id: 't', job_id: 'job-1', schema_name: 'dbo', table_name: 'Notlar',
              object_type: 'BASE TABLE', columns: [], foreign_keys: [], indexes: [], constraints: [] }],
          },
    }),
  );
  await page.route('**/api/workflow/jobs/job-1/progress', (route) =>
    route.fulfill({ json: state.progress }),
  );
  await page.route('**/api/workflow/jobs/job-1', (route) =>
    route.fulfill({
      json: { job_id: 'job-1', phase: 'pending', updated_at: BASE.created_at,
        started_at: BASE.created_at, is_stale: false, notes: null },
    }),
  );
  await page.getByLabel('Host', { exact: true }).fill('mssql');
  await page.getByLabel('Username', { exact: true }).fill('sa');
  await page.getByLabel('Password', { exact: true }).fill('x');
  await page.getByLabel('Database (optional)').fill('okul');
  await page.getByRole('button', { name: 'Run schema discovery' }).click();
  await expect(page.getByText('dbo.Notlar')).toBeVisible();
  return state;
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await register(page, uniqueName('flow'));
});

test.describe('Dashboard', () => {
  test('shows "not looked up yet" instead of zero', async ({ page }) => {
    for (const [card, note] of [
      ['Databases', 'Not listed yet'],
      ['Discovered tables and views', 'No discovery yet'],
      ['Pending approvals', 'Run discovery and classification to create a review queue'],
    ]) {
      const box = page.getByRole('heading', { name: card }).locator('..');
      await expect(box).toContainText('—');
      await expect(box).toContainText(note);
    }
  });

  test('a failed progress lookup is unknown, not zero', async ({ page }) => {
    await discover(page);
    await page.route('**/api/workflow/jobs/job-1/progress', (r) => r.fulfill({ status: 500 }));
    await page.goto('/#/settings');
    await page.goto('/#/');
    await expect(page.getByRole('heading', { name: 'Pending approvals' }).locator('..')).toContainText('—');
  });

  test('View full workflow opens the steps even before a discovery', async ({ page }) => {
    await page.getByRole('link', { name: /View full workflow/ }).click();
    await expect(page).toHaveURL(/#\/workflow$/);
    await expect(content(page).getByRole('listitem')).toHaveCount(6);
    await expect(step(page, 'Classify')).toContainText('Use Classify all to find the sensitive columns.');
  });
});

for (const [name, path] of [['dashboard', ''], ['Workflow page', 'workflow']]) {
  test.describe(`Steps on the ${name}`, () => {
    test.beforeEach(({ page }) => page.goto(`/#/${path}`));

    test('are the same six, each naming and opening its place', async ({ page }) => {
      await expect(content(page).getByRole('listitem')).toHaveCount(6);
      for (const [i, title] of STEPS.entries()) {
        await expect(content(page).getByRole('listitem').nth(i)).toContainText(`${i + 1}. ${title}`);
      }
      await expect(step(page, 'Classify')).toContainText('Where: Schema & Samples');
      await step(page, 'Connect').getByRole('button').click();
      await expect(page.getByLabel('Host', { exact: true })).toBeFocused();
      await step(page, 'Classify').getByRole('link').click();
      await expect(page).toHaveURL(/#\/schema$/);
    });

    test('an ordinary user sees who does the backup, without a dead link', async ({ page }) => {
      for (const title of ['Backup', 'Anonymize']) {
        await expect(step(page, title)).toContainText('Done by an administrator');
      }
      await expect(step(page, 'Backup').getByRole('link')).toHaveCount(0);
    });

    test('an administrator can open the backup step', async ({ page }) => {
      await becomeAdmin(page);
      await expect(step(page, 'Backup')).toContainText('Where: Backup Center');
      await step(page, 'Backup').getByRole('link').click();
      await expect(page).toHaveURL(/#\/backup$/);
    });
  });
}

test('steps follow what was really done, not a hand-set phase', async ({ page }) => {
  const state = await discover(page);
  const expectNext = async (title: string | null) => {
    await page.goto('/#/settings');
    await page.goto('/#/workflow');
    await expect(step(page, 'Discover')).toContainText('Done');
    const next = content(page).locator('li[aria-current="step"]');
    if (title) await expect(next).toContainText(title);
    else await expect(next).toHaveCount(0);
  };
  await expectNext('Classify');
  state.progress = { ...BASE, classified: 3, pending: 2, approved: 1 };
  await expectNext('Approve');
  await expect(step(page, 'Classify')).toContainText('3 of 4 columns classified');
  await expect(step(page, 'Approve')).toContainText('Approved: 1, pending: 2');
  state.progress = { ...BASE, classified: 3, approved: 3 };
  await expectNext('Backup');
  state.progress = { ...BASE, classified: 3, approved: 3, backup_ready: true };
  await expectNext('Anonymize');
  state.progress = { ...state.progress, result: 'applied', rows_updated: 1200 };
  await expectNext(null);
  await expect(step(page, 'Anonymize')).toContainText('rows affected: 1200');

  // The manual phase says "Pending" all along and is labelled as a note.
  await page.getByText('Manually kept phase').click();
  await expect(page.getByText(/Changing the phase starts nothing/)).toBeVisible();
  await page.goto('/#/');
  await expect(page.getByRole('heading', { name: 'Anonymization', exact: true }).locator('..')).toContainText('Anonymized');
});

test.describe('History', () => {
  test('is available without a connection or any earlier step', async ({ page }) => {
    await page.route('**/api/workflow/jobs', (route) =>
      route.fulfill({
        json: [
          { ...BASE, job_id: 'b', database: 'arsiv' },
          { ...BASE, approved: 3, result: 'applied', result_at: BASE.created_at, rows_updated: 1200 },
          { ...BASE, job_id: 'c', result: 'failed', result_at: BASE.created_at },
          { ...BASE, job_id: 'd', result: 'restored', result_at: BASE.created_at },
        ],
      }),
    );
    await page.getByRole('link', { name: /Open execution status and history/ }).click();
    const history = page.getByRole('region', { name: 'History' });
    await expect(history.getByRole('row')).toHaveCount(5);
    await expect(history.getByRole('row').nth(1)).toContainText('Not applied');
    await expect(history.getByRole('row').nth(2)).toContainText('Anonymized');
    await expect(history.getByRole('row').nth(2)).toContainText('1200');
    await expect(history.getByRole('row').nth(3)).toContainText('Failed');
    await expect(history.getByRole('row').nth(4)).toContainText('Restored from backup');
    await expect(history.getByRole('button')).toHaveCount(0);
  });

  test('tells an empty list from one that could not be loaded', async ({ page }) => {
    await page.goto('/#/execution');
    await expect(page.getByText(/No jobs yet/)).toBeVisible();
    await page.route('**/api/workflow/jobs', (route) => route.fulfill({ status: 500 }));
    await page.reload();
    await expect(page.getByRole('region', { name: 'History' }).getByRole('alert')).toBeVisible();
    await expect(page.getByText(/No jobs yet/)).toHaveCount(0);
  });
});
