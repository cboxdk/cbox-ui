// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CboxLocalizationProvider, interpolate } from '../../src/context/localization';
import { Field } from '../../src/primitives/field';
import { DateTimePicker, TimePicker, parseTime, type TimePickerProps } from '../../src/primitives/time-picker';

afterEach(cleanup);

describe('parseTime', () => {
    it.each([
        ['9', '09:00'], ['930', '09:30'], ['0930', '09:30'], ['9:30', '09:30'], ['9.30', '09:30'], ['21h05', '21:05'],
        ['21 30', '21:30'], ['9pm', '21:00'], ['9:30 am', '09:30'], ['12am', '00:00'], ['12 pm', '12:00'], ['0:00', '00:00'],
    ])('%s is %s', (text, time) => expect(parseTime(text)).toBe(time));

    it.each(['24:00', '9:60', '13pm', '0am', 'noon', '', '12345'])('%s is not a time', (text) => expect(parseTime(text)).toBeNull());
});

function Digest({ locale = 'en-GB', onPick, ...props }: Partial<TimePickerProps> & { locale?: string; onPick?: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(props.value ?? null);
    return (
        <CboxLocalizationProvider locale={locale} translate={interpolate}>
            <Field label="Digest at">
                <TimePicker {...props} value={value} onChange={(next) => { setValue(next); onPick?.(next); }} />
            </Field>
        </CboxLocalizationProvider>
    );
}

describe('TimePicker', () => {
    it('takes a typed time off the step, and shows it in the locale', async () => {
        const user = userEvent.setup();
        const onPick = vi.fn();
        render(<Digest locale="en-US" onPick={onPick} />);
        await user.click(screen.getByRole('button', { name: 'Digest at' }));
        await user.type(screen.getByRole('textbox', { name: 'Type a time' }), '9:07pm{Enter}');
        expect(onPick).toHaveBeenLastCalledWith('21:07');
        expect(screen.getByRole('button', { name: 'Digest at' }).textContent).toBe('21:07');
    });

    it('shows AM/PM only when asked for h12', async () => {
        const user = userEvent.setup();
        render(<Digest locale="en-US" hourCycle="h12" />);
        await user.click(screen.getByRole('button', { name: 'Digest at' }));
        await user.type(screen.getByRole('textbox', { name: 'Type a time' }), '21:07{Enter}');
        expect(screen.getByRole('button', { name: 'Digest at' }).textContent).toMatch(/9:07\s?PM/);
    });

    it('picks from the list at the step, and refuses a time outside min and max', async () => {
        const user = userEvent.setup();
        const onPick = vi.fn();
        render(<Digest step={30} min="08:00" max="18:00" onPick={onPick} />);
        await user.click(screen.getByRole('button', { name: 'Digest at' }));
        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(48);
        expect(options[15]?.getAttribute('aria-disabled')).toBe('true');
        await user.click(options[17]!);
        expect(onPick).toHaveBeenLastCalledWith('08:30');
        await user.click(screen.getByRole('button', { name: 'Digest at' }));
        await user.type(screen.getByRole('textbox', { name: 'Type a time' }), '7{Enter}');
        expect(screen.getByRole('status').textContent).toBe('Outside the times allowed here.');
        expect(onPick).toHaveBeenCalledTimes(1);
    });
});

describe('DateTimePicker', () => {
    it('a day picked first gets the default time; a later time keeps the day', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        function Window() {
            const [value, setValue] = useState<string | null>(null);
            return <DateTimePicker value={value} onChange={(next) => { setValue(next); onChange(next); }} defaultTime="10:00" />;
        }
        render(<Window />);
        await user.click(screen.getByRole('button', { name: 'Date' }));
        const day = document.querySelector<HTMLButtonElement>('[data-day$="-15"]:not([data-outside])');
        await user.click(day!);
        const picked = day!.dataset.day;
        expect(onChange).toHaveBeenLastCalledWith(`${picked}T10:00`);
        await user.click(screen.getByRole('button', { name: /^Time/ }));
        await user.type(screen.getByRole('textbox', { name: 'Type a time' }), '1415{Enter}');
        expect(onChange).toHaveBeenLastCalledWith(`${picked}T14:15`);
    });
});
