// Fumaça (F0-T09): o app abre no emulador, sem o aviso de ambiente, e mostra o login.
import { expect, test } from '@playwright/test';

test('sem usuário, o app abre na tela de login conectado ao emulador @SHELL-02', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Crodiloja' })).toBeVisible();
  await expect(page.getByPlaceholder('seu.email@exemplo.com')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
  // O aviso de ambiente (emulador fora do ar ou configuração proibida) não pode aparecer.
  await expect(page.getByRole('alert')).toHaveCount(0);
});
