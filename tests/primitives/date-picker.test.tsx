// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CboxLocalizationProvider, interpolate } from '../../src/context/localization';
import { DatePicker, firstDayOfWeek, type DatePickerProps } from '../../src/primitives/date-picker';
import { Field } from '../../src/primitives/field';

afterEach(cleanup);

function Due({ locale = 'en-GB', onPick, ...props }: Partial<DatePickerProps> & { locale?: string; onPick?: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(props.value ?? null);
    return (
        <CboxLocalizationProvider locale={locale} translate={interpolate}>
            <Field label="Due">
                <DatePicker {...props} value={value} onChange={(next) => { setValue(next); onPick?.(next); }} />
            </Field>
        </CboxLocalizationProvider>
    );
}

const focusedDay = () => (document.activeElement as HTMLElement | null)?.dataset.day;

describe('DatePicker', () => {
    it('opens on the picked day; Page Down keeps to the last day of a shorter month; Enter picks it', async () => {
        const user = userEvent.setup();
        const onPick = vi.fn();
        render(<Due value="2026-01-31" onPick={onPick} />);
        await user.click(screen.getByRole('button', { name: 'Due' }));
        screen.getByRole('button', { name: /31 January 2026/ }).focus();
        expect(focusedDay()).toBe('2026-01-31');
        await user.keyboard('{PageDown}');
        expect(focusedDay()).toBe('2026-02-28');
        await user.keyboard('{ArrowRight}{ArrowDown}');
        expect(focusedDay()).toBe('2026-03-08');
        await user.keyboard('{Enter}');
        expect(onPick).toHaveBeenLastCalledWith('2026-03-08');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('button', { name: 'Due' }).textContent).toContain('8 Mar 2026');
    });

    it('starts the week on the locale’s first day', async () => {
        expect(firstDayOfWeek('da')).toBe(1);
        // A bare language names no country: the ISO week, not the United States' Sunday.
        expect(firstDayOfWeek('en')).toBe(1);
        expect(firstDayOfWeek('en-GB')).toBe(1);
        expect(firstDayOfWeek('en-US')).toBe(0);
        expect(firstDayOfWeek('en_US')).toBe(0);
        const user = userEvent.setup();
        render(<Due locale="da" value="2026-02-10" />);
        await user.click(screen.getByRole('button', { name: 'Due' }));
        // February 2026 starts on a Sunday: a Monday-first grid begins on Monday 26 January.
        const days = Array.from(document.querySelectorAll<HTMLElement>('[data-day]')).map((el) => el.dataset.day);
        expect(days[0]).toBe('2026-01-26');
        expect(days).toHaveLength(42);
        cleanup();
        render(<Due locale="en-US" value="2026-02-10" />);
        await user.click(screen.getByRole('button', { name: 'Due' }));
        expect(document.querySelector<HTMLElement>('[data-day]')?.dataset.day).toBe('2026-02-01');
    });

    it('refuses days outside min and max, and Clear empties the value', async () => {
        const user = userEvent.setup();
        const onPick = vi.fn();
        render(<Due value="2026-05-15" min="2026-05-10" max="2026-05-20" onPick={onPick} />);
        await user.click(screen.getByRole('button', { name: 'Due' }));
        expect((document.querySelector('[data-day="2026-05-09"]') as HTMLButtonElement).disabled).toBe(true);
        expect((document.querySelector('[data-day="2026-05-10"]') as HTMLButtonElement).disabled).toBe(false);
        expect((document.querySelector('[data-day="2026-05-21"]') as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByRole('button', { name: 'Previous month' })).toHaveProperty('disabled', true);
        await user.click(screen.getByRole('button', { name: 'Clear' }));
        expect(onPick).toHaveBeenLastCalledWith(null);
        expect(screen.getByRole('button', { name: 'Due' }).textContent).toContain('Pick a date');
    });

    it('Escape closes and gives focus back to the trigger', async () => {
        const user = userEvent.setup();
        render(<Due />);
        const trigger = screen.getByRole('button', { name: 'Due' });
        await user.click(trigger);
        expect(screen.getByRole('dialog')).toBeTruthy();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(trigger);
    });
});
