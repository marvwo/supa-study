import { expect, test } from '@playwright/test';

test('Deck anlegen, Vokabeln eingeben, nach Neuladen noch da', async ({ page }) => {
  await page.goto('/decks');
  await page.getByRole('button', { name: /^Neu/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Neues Deck' });
  await dialog.getByLabel('Name').fill('Unit 1');
  await dialog.getByRole('button', { name: 'Anlegen' }).click();
  await page.getByRole('link', { name: /Unit 1/ }).click();

  await page.getByRole('link', { name: 'Schnelleingabe' }).first().click();
  const term = page.getByLabel('Englisch');
  for (const [en, de] of [
    ['dog', 'Hund'],
    ['cat', 'Katze'],
    ['big', 'groß, dick'],
  ] as const) {
    await term.fill(en);
    await term.press('Enter');
    await page.getByLabel('Deutsch').fill(de);
    await page.getByLabel('Deutsch').press('Enter');
    await expect(term).toHaveValue('');
  }
  await expect(page.getByText('3 Vokabeln hinzugefügt')).toBeVisible();

  await page.reload();
  await page.getByRole('link', { name: 'Zurück' }).click();
  await expect(page.getByText('3 Vokabeln', { exact: true })).toBeVisible();
  await expect(page.getByText('groß, dick')).toBeVisible();
});

test('Papierkorb: Deck löschen und wiederherstellen', async ({ page }) => {
  await page.goto('/decks');
  await page.getByRole('button', { name: /^Neu/ }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Wegwerf-Deck');
  await page.getByRole('dialog').getByRole('button', { name: 'Anlegen' }).click();

  await page.getByRole('button', { name: 'Aktionen für Wegwerf-Deck' }).click();
  await page.getByRole('menuitem', { name: 'In den Papierkorb' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect(page.getByRole('link', { name: /Wegwerf-Deck/ })).toHaveCount(0);

  await page.goto('/trash');
  await page.getByRole('button', { name: '„Wegwerf-Deck“ wiederherstellen' }).click();
  await expect(page.getByText('„Wegwerf-Deck“ ist wiederhergestellt.')).toBeVisible();
  await expect(page.getByText('Der Papierkorb ist leer')).toBeVisible();
  await page.getByRole('link', { name: 'Decks' }).last().click();
  await expect(page.getByRole('link', { name: /Wegwerf-Deck/ })).toBeVisible();
});

test('funktioniert offline nach dem ersten Laden', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.active?.state;
  });
  // Warten, bis der Service Worker die Seite kontrolliert.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);

  await page.getByRole('button', { name: 'Schulbuch-Vorlage' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('heading', { name: /Englisch Klasse/ })).toBeVisible();

  await context.setOffline(true);
  await page.goto('/decks');
  await expect(page.getByRole('link', { name: /Englisch Klasse/ })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  await context.setOffline(false);
});

test('Tastaturbedienung: Sprunglink und Fokus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Zum Inhalt springen' })).toBeFocused();
});

test('Schnelleingabe verliert bei schnellem Tippen nichts', async ({ page }) => {
  await page.goto('/decks');
  await page.getByRole('button', { name: /^Neu/ }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Schnell');
  await page.getByRole('dialog').getByRole('button', { name: 'Anlegen' }).click();
  await page.getByRole('link', { name: /Schnell/ }).click();
  await page.getByRole('link', { name: 'Schnelleingabe' }).first().click();
  const words = Array.from({ length: 10 }, (_, i) => [`word${i}`, `Wort${i}`] as const);
  for (const [en, de] of words) {
    await page.getByLabel('Englisch').pressSequentially(en);
    await page.keyboard.press('Enter');
    await page.keyboard.type(de);
    await page.keyboard.press('Enter');
  }
  await expect(page.getByText('10 Vokabeln hinzugefügt')).toBeVisible();
});
