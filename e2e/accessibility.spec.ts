import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = ['/about-me', '/books', '/recipes', '/admin'];

test.describe('public page accessibility', () => {
  routes.forEach((route) => {
    test(`${route} has no WCAG 2.1 A/AA violations`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.ok()).toBe(true);

      const accessibilityScan = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const violations = accessibilityScan.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        help: violation.help,
        nodes: violation.nodes.map((node) => ({
          target: node.target,
          summary: node.failureSummary,
        })),
      }));

      expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
    });
  });
});

test('mobile navigation skips closed links and restores focus on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto('/recipes');
  expect(response?.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');

  const toggle = page.getByRole('button', { name: 'Toggle menu' });
  const panel = page.locator('#mobile-navigation');
  const navigation = page.getByRole('navigation', { name: 'Mobile navigation' });
  const search = page.getByRole('button', { name: 'Open recipe search' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveAttribute('inert', '');
  await toggle.focus();
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();

  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(navigation.getByRole('link', { name: 'Learning' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await expect(panel).toHaveAttribute('inert', '');
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
});
