import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Combobox and TagInput where they used to break (Cbox Brain, 0.15.6): a trigger narrower than its
 * labels, a form with `overflow: hidden`, a trigger at the bottom of the screen, and a Sheet.
 */

async function open(page: Page, theme: 'light' | 'dark', query = ''): Promise<void> {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto(`/?theme=${theme}&pickers=1${query}`);
    await page.locator('.fixture-pickers').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.cbx-header, .cbx-m-bar, .cbx-skip-link { visibility: hidden; }' });
}

async function audit(page: Page): Promise<void> {
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).include('.fixture-pickers').include('.cbx-ui-combo-panel').analyze();
    const found = result.violations.map(violation => `${violation.id}: ${violation.help}\n  ${violation.nodes.map(node => node.target.join(' ')).join('\n  ')}`);
    expect(found, found.join('\n')).toEqual([]);
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const panel = (page: Page) => page.locator('.cbx-ui-combo-panel');

for (const theme of ['light', 'dark'] as const) {
    test(`a narrow trigger opens a panel wide enough for its labels (${theme})`, async ({ page, hasTouch }) => {
        await open(page, theme);
        const trigger = page.getByRole('combobox', { name: 'Project' });
        const before = await box(trigger);
        await trigger.click();
        // On touch the search field waits for a tap, so no keyboard covers the list.
        if (hasTouch) await expect(trigger).toBeFocused();
        else await expect(page.getByRole('textbox', { name: 'Search…' })).toBeFocused();
        expect(await box(trigger)).toEqual(before);
        const surface = await box(panel(page));
        expect(surface.width).toBeGreaterThanOrEqual(256);
        expect(surface.width).toBeGreaterThan(before.width);
        // No label is cut: every label fits its row.
        const cut = await page.locator('.cbx-ui-combo-label').evaluateAll(labels => labels.filter(label => label.scrollWidth > label.clientWidth).map(label => label.textContent));
        expect(cut).toEqual([]);
        await audit(page);
        await expect(page).toHaveScreenshot(`${theme}-picker-narrow.png`);
    });
}

test('a panel inside overflow: hidden is not clipped, and offers to create what is missing', async ({ page, hasTouch }) => {
    await open(page, 'light');
    const clip = await box(page.getByTestId('clip'));
    await page.getByRole('combobox', { name: 'Space (inside overflow: hidden)' }).click();
    if (hasTouch) await page.getByRole('textbox', { name: 'Search…' }).tap();
    await page.keyboard.type('Wiki');
    const create = page.getByRole('option', { name: 'Create “Wiki”' });
    await expect(create).toBeVisible();
    // The topmost element at the create row is the row, not whatever the clipping card ends on.
    const row = await box(create);
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role="option"]')?.textContent, [row.x + 20, row.y + row.height / 2]);
    expect(hit).toBe('Create “Wiki”');
    expect(row.y + row.height).toBeLessThanOrEqual(clip.y + clip.height + 400);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox', { name: 'Space (inside overflow: hidden)' })).toHaveText('Wiki');
});

test('a trigger at the bottom of the screen opens upwards, inside the viewport', async ({ page }) => {
    await open(page, 'light');
    const trigger = page.getByRole('combobox', { name: 'Source type' });
    await trigger.click();
    const surface = await box(panel(page));
    const anchor = await box(trigger);
    expect(surface.y + surface.height).toBeLessThanOrEqual(anchor.y);
    expect(surface.y).toBeGreaterThanOrEqual(0);
    await expect(page.getByRole('option', { name: 'Link' })).toBeVisible();
    await expect(page).toHaveScreenshot('light-picker-bottom.png');
});

test('in a Sheet: clickable, Escape closes only the panel, a click outside closes it', async ({ page }) => {
    await open(page, 'light', '&sheet=1');
    const sheet = page.getByRole('dialog', { name: 'Edit memory' });
    await sheet.getByRole('combobox', { name: 'Space' }).click();
    await page.getByRole('option', { name: 'Billing' }).click();
    await expect(sheet.getByRole('combobox', { name: 'Space' })).toHaveText('Billing');
    await sheet.getByRole('combobox', { name: 'Space' }).click();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('combobox', { name: 'Space' })).toBeFocused();
    await sheet.getByRole('combobox', { name: 'Space' }).click();
    // The footer's empty left edge: outside the panel whether it opened down (desktop) or up (phone).
    await sheet.locator('.cbx-ui-sheet-foot').click({ position: { x: 6, y: 6 } });
    await expect(panel(page)).toHaveCount(0);
    await expect(sheet).toBeVisible();
});

test('tags: Enter and comma add chips, validation shows without moving the field', async ({ page }) => {
    await open(page, 'light', '&sheet=1');
    const sheet = page.getByRole('dialog', { name: 'Edit memory' });
    const input = sheet.getByRole('combobox', { name: 'Tags' });
    const field = input.locator('xpath=..');
    const before = await box(field);
    await input.click();
    await page.keyboard.type('Rel');
    await expect(page.getByRole('option', { name: 'release' })).toBeVisible();
    await page.keyboard.press('Enter');
    await page.keyboard.type('ops,');
    await expect(sheet.locator('.cbx-ui-tag-label')).toHaveText(['deploy', 'infra', 'release', 'ops']);
    const grown = await box(field);
    // Typed text is cleaned up into a tag, not refused.
    await page.keyboard.type('No Spaces!');
    await expect(page.getByRole('option', { name: 'Add “no-spaces”' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(sheet.locator('.cbx-ui-tag-label').last()).toHaveText('no-spaces');
    // A tag longer than maxLength is cut to length, not refused; the field does not move while typing.
    const before2 = await box(field);
    await page.keyboard.type('a-tag-that-is-far-too-long-to-keep');
    await expect(page.getByRole('option', { name: 'Add “a-tag-that-is-far-too-lo”' })).toBeVisible();
    await expect(page.locator('.cbx-ui-combo-note')).toHaveCount(0);
    expect(await box(field)).toEqual(before2);
    expect(grown.width).toBe(before.width);
    await audit(page);
    await expect(page).toHaveScreenshot('light-tags-sheet.png');
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(sheet).toBeVisible();
});
