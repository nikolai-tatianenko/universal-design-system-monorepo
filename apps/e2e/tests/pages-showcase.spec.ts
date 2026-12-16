import { expect, test } from '@playwright/test';
import { WEB_TARGETS } from './targets';

const url = process.env.E2E_SHOWCASE_URL ?? WEB_TARGETS[0].url;

for (const width of [390, 1280]) {
  test(`Pages showcase: edit, cancel and save at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);

    await expect(page.getByRole('link', { name: 'Browse components' })).toHaveAttribute(
      'href',
      './storybook/',
    );
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('link', { name: 'Try the live demo' }).click();
    await expect(page).toHaveURL(/#workspace-demo$/);
    const workspace = page.getByTestId('workspace-demo');
    const trigger = workspace.getByRole('button', { name: 'Edit workspace' });
    await expect(trigger).toBeInViewport();
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: 'Edit workspace' });
    const field = dialog.getByRole('textbox', { name: 'Workspace name' });
    const save = dialog.getByRole('button', { name: 'Save changes' });
    await expect(field).toHaveValue('Studio North');
    await field.fill('   ');
    await expect(save).toBeDisabled();
    await field.fill('Discard this');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(field).toHaveValue('Studio North');

    await field.fill('Design Lab');
    await dialog.getByRole('switch', { name: 'Release notifications' }).click();
    await save.click();
    await expect(dialog).toBeHidden();
    await expect(workspace.getByText('Design Lab')).toBeVisible();
    await expect(workspace.getByText('Off', { exact: true })).toBeVisible();
    await expect(page.getByText('Workspace updated')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    expect(errors).toEqual([]);
  });
}
