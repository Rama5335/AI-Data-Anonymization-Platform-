import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { becomeAdmin, register, uniqueName, useEnglish } from './helpers';

const menuButton = (page: Page) => page.getByRole('button', { name: /^Workspace/ });
const menuLink = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const content = (page: Page) => page.locator('#content');

async function openPage(page: Page, name: string): Promise<void> {
  await menuButton(page).click();
  await menuLink(page, name).click();
}

const USER_PAGES = [
  ['Schema & Samples', 'schema'],
  ['Approval Center', 'approval'],
  ['Execution Monitor', 'execution'],
  ['Workflow', 'workflow'],
  ['Settings', 'settings'],
  ['Servers', 'servers'],
  ['Dashboard', ''],
] as const;

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await register(page, uniqueName('nav'));
});

test.describe('Pages and links', () => {
  test('every page has its own address and browser title', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const [name, path] of USER_PAGES) {
      await openPage(page, name);
      await expect(page).toHaveURL(new RegExp(`#/${path}$`));
      await expect(page).toHaveTitle(`${name} · AI Data Anonymization Platform`);
      await expect(content(page)).toHaveAccessibleName(name);
    }
    expect(errors).toEqual([]);
  });

  test('a page survives reload, Back, Forward and signing in again', async ({ page, context }) => {
    await openPage(page, 'Settings');
    await expect(page.getByText('AI provider')).toBeVisible();
    await page.reload();
    await expect(page.getByText('AI provider')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.goForward();
    await expect(page.getByText('AI provider')).toBeVisible();

    const second = await context.newPage();
    await useEnglish(second);
    await second.goto('/#/servers');
    await expect(second.locator('#content')).toHaveAccessibleName('Servers');
  });

  test('admin pages are hidden and refused for an ordinary user', async ({ page }) => {
    await menuButton(page).click();
    await expect(menuLink(page, 'Settings')).toBeVisible();
    for (const name of ['Backup Center', 'Audit Log', 'Users']) {
      await expect(menuLink(page, name)).toHaveCount(0);
    }
    await page.goto('/#/audit');
    await expect(page.getByRole('heading', { name: 'This page is for administrators' })).toBeVisible();
    await expect(page.getByRole('banner')).not.toContainText(/audit/i);
  });

  test('an unknown address says so and leads back', async ({ page }) => {
    await page.goto('/#/nope');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to Dashboard' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('signing out returns the next person to the first page', async ({ page }) => {
    await openPage(page, 'Settings');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });
});

test.describe('Menu', () => {
  test('starts closed and does not move the page when opened', async ({ page }) => {
    const heading = page.getByRole('heading', { name: 'Dashboard' });
    await expect(menuLink(page, 'Settings')).toBeHidden();
    const before = await heading.boundingBox();
    await menuButton(page).click();
    await expect(menuLink(page, 'Settings')).toBeVisible();
    expect(await heading.boundingBox()).toEqual(before);
  });

  test('Escape closes it and returns the focus; a click elsewhere closes it', async ({ page }) => {
    await menuButton(page).click();
    await page.keyboard.press('Tab');
    await expect(menuLink(page, 'Dashboard')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menuLink(page, 'Settings')).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
    await menuButton(page).click();
    await page.locator('footer').click();
    await expect(menuLink(page, 'Settings')).toBeHidden();
  });

  test('exactly one entry is current, for eyes and for screen readers', async ({ page }) => {
    await openPage(page, 'Execution Monitor');
    await menuButton(page).click();
    const current = page.locator('nav a[aria-current="page"]');
    await expect(current).toHaveText('Execution Monitor');
    const background = (name: string) =>
      menuLink(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
    const active = await background('Execution Monitor');
    await menuLink(page, 'Settings').hover();
    expect(await background('Settings')).not.toBe(active);
  });
});

test.describe('Keyboard', () => {
  test('after choosing a page, Tab continues inside its content', async ({ page }) => {
    await openPage(page, 'Servers');
    await expect(content(page)).toBeFocused();
    await expect(content(page).getByRole('button', { name: 'Refresh' })).toBeEnabled();
    await page.keyboard.press('Tab');
    expect(await content(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
  });

  test('the first Tab stop skips to the content', async ({ page }) => {
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('button', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(content(page)).toBeFocused();
  });
});

test.describe('Pages that need earlier steps', () => {
  test('each names itself and leads to the connection form', async ({ page }) => {
    const texts = new Set<string>();
    for (const name of ['Schema & Samples', 'Approval Center', 'Execution Monitor']) {
      await openPage(page, name);
      await expect(content(page).getByRole('heading', { name })).toBeVisible();
      texts.add(await content(page).innerText());
      await page.getByRole('button', { name: 'Go to connection and discovery' }).click();
      await expect(page.getByLabel('Host', { exact: true })).toBeFocused();
    }
    expect(texts.size).toBe(3);
  });

  test('the link goes to the first field that is still empty', async ({ page }) => {
    await page.getByLabel('Host', { exact: true }).fill('mssql');
    await page.getByLabel('Username', { exact: true }).fill('sa');
    await openPage(page, 'Approval Center');
    await page.getByRole('button', { name: 'Go to connection and discovery' }).click();
    await expect(page.getByLabel('Password', { exact: true })).toBeFocused();
  });
});

/** Texts whose contrast with their real background is below WCAG AA. */
function lowContrast(): string[] {
  type Rgba = [number, number, number, number];
  const parse = (c: string): Rgba => {
    const n = c.match(/[\d.]+/g)!.map(Number);
    return [n[0], n[1], n[2], n[3] ?? 1];
  };
  const over = (top: Rgba, under: Rgba): Rgba => [
    ...([0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])) as [number, number, number]),
    1,
  ];
  const luminance = (c: Rgba) => {
    const [r, g, b] = c.slice(0, 3).map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const failures: string[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
    const text = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent!.trim())
      .join('');
    if (!text || !el.checkVisibility() || el.closest(':disabled')) continue;
    const layers: Rgba[] = [];
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
      const style = getComputedStyle(e);
      // For a gradient, use its lightest colour: most text on one is white
      // or sits on a near-white tint.
      const stops = style.backgroundImage.match(/rgba?\([^)]+\)/g)?.map(parse) ?? [];
      const solid = stops.filter((s) => s[3] === 1).sort((a, b) => luminance(b) - luminance(a));
      if (solid.length) {
        layers.push(solid[0]);
        break;
      }
      layers.push(parse(style.backgroundColor));
      if (layers[layers.length - 1][3] === 1) break;
    }
    const back = layers.reduceRight<Rgba>((under, top) => over(top, under), [255, 247, 251, 1]);
    const style = getComputedStyle(el);
    const front = over(parse(style.color), back);
    const [hi, lo] = [luminance(front), luminance(back)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) failures.push(`${text.slice(0, 40)} (${ratio.toFixed(2)})`);
  }
  return failures;
}

test.describe('Layout', () => {
  test('the contrast check itself finds a pale text', async ({ page }) => {
    await page.evaluate(() => {
      const p = document.createElement('p');
      p.textContent = 'pale sample';
      p.style.color = '#c084fc';
      document.querySelector('#content')!.append(p);
    });
    expect(await page.evaluate(lowContrast)).toEqual([expect.stringContaining('pale sample')]);
  });

  const ALL = ['', ...USER_PAGES.map(([, p]) => p).filter(Boolean), 'backup', 'audit', 'users'];

  for (const lang of ['tr', 'en'] as const) {
    test(`${lang}: nothing overflows or is hard to read on any page`, async ({ page }) => {
      test.setTimeout(90_000);
      await becomeAdmin(page);
      if (lang === 'tr') await page.getByRole('button', { name: 'Türkçe' }).click();
      const problems: string[] = [];
      for (const [width, height] of [
        [1363, 936],
        [1024, 768],
        [768, 1024],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        for (const path of ALL) {
          await page.goto(`/#/${path}`);
          await expect(content(page)).toBeFocused({ timeout: 3000 }).catch(() => undefined);
          await expect(page.getByText(/^(Loading|Yükleniyor)…$/)).toHaveCount(0);
          const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (wide > 0) problems.push(`${width} /${path}: ${wide}px too wide`);
          for (const text of await page.evaluate(lowContrast)) {
            problems.push(`${width} /${path}: ${text}`);
          }
        }
      }
      expect(problems).toEqual([]);
    });
  }

  test('1363 x 936, menu open: header is one line, title and form stay in view', async ({ page }) => {
    await becomeAdmin(page);
    await page.setViewportSize({ width: 1363, height: 936 });
    await page.getByRole('button', { name: 'Türkçe' }).click();
    await page.getByRole('button', { name: /^Çalışma alanı/ }).click();
    await expect(page.getByRole('heading', { name: 'Kontrol Paneli' })).toBeInViewport({ ratio: 1 });
    // In view and not covered by the menu: a click on it reaches the title.
    await page.getByRole('heading', { name: 'Kontrol Paneli' }).click({ trial: true, position: { x: 4, y: 8 } });
    expect((await page.locator('header').first().boundingBox())!.height).toBeLessThan(90);
    await page.keyboard.press('Escape');
    const panel = (await page.locator('#connection-panel').boundingBox())!;
    expect(panel.y + panel.height).toBeLessThanOrEqual(936);
  });

  test('the port label stays on one line on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const label = page.getByText('Port', { exact: true }).first();
    expect((await label.boundingBox())!.height).toBeLessThan(20);
  });
});

test('switching to Turkish keeps the page and typed values', async ({ page }) => {
  await openPage(page, 'Settings');
  await page.getByLabel('Host', { exact: true }).fill('10.0.0.5');
  await page.getByRole('button', { name: 'Türkçe' }).click();
  await expect(page).toHaveTitle('Ayarlar · Yapay Zeka Veri Anonimleştirme Platformu');
  await expect(page.getByLabel('Sunucu', { exact: true })).toHaveValue('10.0.0.5');
});
