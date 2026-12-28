import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PASSWORD, register, uniqueName } from './helpers';

// Turkish is the default language, so these tests read the Turkish texts.
const userField = (page: Page) => page.getByRole('textbox', { name: 'Kullanıcı adı' });
const passField = (page: Page) => page.getByLabel('Şifre', { exact: true });
const confirmField = (page: Page) => page.getByLabel('Şifre (tekrar)', { exact: true });
const loginTitle = (page: Page) => page.getByRole('heading', { name: 'Giriş yap' });
const registerTitle = (page: Page) => page.getByRole('heading', { name: 'Hesap oluştur' });
const toRegister = (page: Page) => page.getByRole('button', { name: /Hesap oluşturun/ });
const submit = (page: Page) => page.locator('button[type="submit"]');

test.describe('Sign in', () => {
  test('is Turkish by default and does not send people to an administrator', async ({ page }) => {
    await page.goto('/');
    await expect(loginTitle(page)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    await expect(page).toHaveTitle('Giriş yap · Yapay Zeka Veri Anonimleştirme Platformu');
    await expect(page.locator('form')).not.toContainText(/yönetici/i);
  });

  test('language switch translates, keeps typed text and is remembered', async ({ page }) => {
    await page.goto('/');
    await userField(page).fill('alice');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByLabel('Username')).toHaveValue('alice');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('explains wrong credentials and marks empty fields', async ({ page }) => {
    await page.goto('/');
    await submit(page).click();
    await expect(userField(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(passField(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(userField(page)).toBeFocused();
    await userField(page).fill('nonexistent_user');
    await passField(page).fill('wrong_password');
    await submit(page).click();
    await expect(page.getByRole('alert')).toHaveText('Kullanıcı adı veya şifre hatalı.');
    await expect(submit(page)).toBeEnabled();
  });

  test('offers help for a forgotten password', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('button', { name: 'Şifremi unuttum' });
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(/yöneticiniz sıfırlayabilir/)).toBeVisible();
  });

  test('links are large enough to read and tap', async ({ page }) => {
    await page.goto('/');
    const box = await toRegister(page).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    const size = await toRegister(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(14);
  });
});

test.describe('Register', () => {
  test('shows the rules and required marks before anything is typed', async ({ page }) => {
    await page.goto('/#/register');
    await expect(page.getByText(/3–128 karakter/)).toBeVisible();
    await expect(page.getByText('8–256 karakter.')).toBeVisible();
    await expect(page.getByText('* işaretli alanlar zorunludur.')).toBeVisible();
    for (const field of [userField(page), passField(page), confirmField(page)]) {
      await expect(field).toHaveAttribute('aria-required', 'true');
    }
  });

  test('passwords can be shown and hidden', async ({ page }) => {
    await page.goto('/#/register');
    await passField(page).fill(PASSWORD);
    await expect(passField(page)).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Şifreyi göster: Şifre', exact: true }).click();
    await expect(passField(page)).toHaveAttribute('type', 'text');
    await expect(confirmField(page)).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Şifreyi gizle: Şifre', exact: true }).click();
    await expect(passField(page)).toHaveAttribute('type', 'password');
  });

  for (const [title, value, message] of [
    ['three spaces', '   ', 'Kullanıcı adını girin.'],
    ['two letters and a space', 'ab ', 'Kullanıcı adı en az 3 karakter olmalı.'],
    ['composed Öz', '\u00d6z', 'Kullanıcı adı en az 3 karakter olmalı.'],
    ['decomposed Öz', 'O\u0308z', 'Kullanıcı adı en az 3 karakter olmalı.'],
  ] as const) {
    test(`rejects ${title} as a username`, async ({ page }) => {
      await page.goto('/#/register');
      await userField(page).fill(value);
      await passField(page).fill(PASSWORD);
      await confirmField(page).fill(PASSWORD);
      await submit(page).click();
      await expect(page.getByText(message)).toBeVisible();
      await expect(userField(page)).toBeFocused();
      await expect(registerTitle(page)).toBeVisible();
    });
  }

  test('warns about a username over 128 characters without cutting it', async ({ page }) => {
    await page.goto('/#/register');
    await userField(page).fill('x'.repeat(140));
    await expect(userField(page)).toHaveValue('x'.repeat(140));
    await expect(page.getByText('Kullanıcı adı en fazla 128 karakter olabilir.')).toBeVisible();
    await userField(page).fill('x'.repeat(128));
    await expect(page.getByText('Kullanıcı adı en fazla 128 karakter olabilir.')).toBeHidden();
  });

  test('keeps every invalid field marked until it is corrected', async ({ page }) => {
    await page.goto('/#/register');
    await submit(page).click();
    for (const field of [userField(page), passField(page), confirmField(page)]) {
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toHaveCSS('border-color', 'rgb(190, 18, 60)');
    }
    await page.mouse.click(5, 5);
    await expect(passField(page)).toHaveAttribute('aria-invalid', 'true');
    await passField(page).fill('weak');
    await expect(page.getByText('Şifre en az 8 karakter olmalı.')).toBeVisible();
    await passField(page).fill(PASSWORD);
    await expect(passField(page)).not.toHaveAttribute('aria-invalid', 'true');
    await confirmField(page).fill('different');
    await expect(page.getByText('Şifreler aynı değil.')).toBeVisible();
  });

  test('page survives reload, Back and Forward; name and focus move along', async ({ page }) => {
    await page.goto('/');
    await expect(userField(page)).toBeFocused();
    await userField(page).fill('ayse');
    await toRegister(page).click();
    await expect(registerTitle(page)).toBeVisible();
    await expect(userField(page)).toHaveValue('ayse');
    await expect(userField(page)).toBeFocused();
    await page.goBack();
    await expect(loginTitle(page)).toBeVisible();
    await expect(userField(page)).toHaveValue('ayse');
    await page.goForward();
    await expect(registerTitle(page)).toBeVisible();
    await page.reload();
    await expect(registerTitle(page)).toBeVisible();
  });

  test('reports a taken username on the field', async ({ page }) => {
    const name = uniqueName('taken');
    await register(page, name);
    await page.getByRole('button', { name: 'Çıkış yap' }).click();
    await page.goto('/#/register');
    await userField(page).fill(name);
    await passField(page).fill(PASSWORD);
    await confirmField(page).fill(PASSWORD);
    await submit(page).click();
    await expect(page.getByText('Bu kullanıcı adı zaten kullanılıyor.')).toBeVisible();
    await expect(userField(page)).toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('Session', () => {
  test('survives a reload and ends on sign-out', async ({ page }) => {
    const name = uniqueName('session');
    await register(page, name);
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('header').getByText('Kullanıcı', { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.locator('header').getByText(name)).toBeVisible();

    await page.getByRole('button', { name: 'Çıkış yap' }).click();
    await expect(loginTitle(page)).toBeVisible();
    await page.reload();
    await expect(loginTitle(page)).toBeVisible();

    await userField(page).fill(` ${name} `);
    await passField(page).fill(PASSWORD);
    await submit(page).click();
    await expect(page.locator('header').getByText(name)).toBeVisible();
  });

  test('another account in a second tab never continues on this screen', async ({ page, context }) => {
    await register(page, uniqueName('first'));
    const other = await context.newPage();
    await other.goto('/');
    await other.getByRole('button', { name: 'Çıkış yap' }).click();
    await register(other, uniqueName('second'));

    // Make the first tab renew: its next request is answered with 401 once.
    let refused = false;
    await page.route('**/api/settings', (route) => {
      if (refused) return route.continue();
      refused = true;
      return route.fulfill({ status: 401, json: { detail: 'Token expired.' } });
    });
    await page.getByRole('button', { name: /Çalışma alanı/ }).click();
    await page.getByRole('link', { name: 'Ayarlar' }).click();
    await expect(page.getByText(/Oturumunuzun süresi doldu/)).toBeVisible();
  });
});
