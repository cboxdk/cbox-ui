// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'lucide-react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sheet } from '../../src/primitives/sheet';
import { TagInput, type TagInputProps } from '../../src/primitives/tag-input';
import { Combobox } from '../../src/primitives/combobox';
import { Field } from '../../src/primitives/field';
import { SectionHeader } from '../../src/primitives/data-panel';
import { KeyValue } from '../../src/primitives/key-value';
import { StatTile } from '../../src/primitives/stat-tile';
import { StatusPill } from '../../src/primitives/status-pill';

afterEach(cleanup);

describe('contrast (tokens checked in tests/tokens/contrast.test.ts)', () => {
    it.each(['success', 'info', 'warning', 'destructive'] as const)('a %s pill writes in the tone text token', tone => {
        render(<StatusPill tone={tone}>Label</StatusPill>);
        expect(screen.getByText('Label').className).toContain(`text-${tone}-text`);
    });

    it('a stat tile caption is full muted text, not a faded one', () => {
        render(<StatTile label="MRR" value="31k" suffix="EUR, this month" icon={Activity} tone="warning" />);
        const caption = screen.getByText('EUR, this month');
        expect(caption.className).toContain('text-muted-foreground');
        expect(caption.className).not.toContain('text-muted-foreground/');
    });
});

describe('KeyValue', () => {
    it('wraps prose between words and lets only a mono value break anywhere', () => {
        render(
            <dl>
                <KeyValue label="Workflow" mono={false}>Copenhagen warehouse</KeyValue>
                <KeyValue label="Id">flw_oE3iK68pYHVjWSjvPzKHoA</KeyValue>
            </dl>,
        );
        const prose = screen.getByText('Copenhagen warehouse');
        const mono = screen.getByText('flw_oE3iK68pYHVjWSjvPzKHoA');
        expect(prose.className).not.toContain('break-all');
        expect(prose.className).toContain('break-words');
        expect(mono.className).toContain('break-all');
    });

    it('puts the label above the value on a phone', () => {
        render(<KeyValue label="Status">On</KeyValue>);
        expect(screen.getByText('Status').parentElement?.className).toContain('max-[560px]:grid-cols-1');
    });
});

describe('StatTile', () => {
    it('wraps a long label and caption instead of cutting them off with an ellipsis', () => {
        render(<StatTile label="Handed to humans this month" value="10" suffix="live in this organization" icon={Activity} />);
        for (const text of ['Handed to humans this month', 'live in this organization']) {
            expect(screen.getByText(text).className.split(' ')).not.toContain('truncate');
            expect(screen.getByText(text).className.split(' ')).toContain('break-words');
        }
    });
});

describe('SectionHeader', () => {
    it('keeps the actions in the title row and lets them wrap under it when there is no room', () => {
        render(<SectionHeader title="Invoices" actions={<a href="#all">View all</a>} />);
        const header = screen.getByRole('banner');
        expect(header.className).toContain('flex-wrap');
        expect(header.className).not.toContain('flex-col');
        const actions = screen.getByRole('link', { name: 'View all' }).parentElement!;
        expect(actions.className).toContain('flex-wrap');
        expect(screen.getByRole('heading', { name: 'Invoices' }).parentElement!.className).toContain('min-w-0');
    });
});

describe('Combobox on a phone', () => {
    it('renders its search field at 16px below 768px, so iOS does not zoom into it', () => {
        render(<Combobox items={[{ value: 'a', label: 'Alpha' }]} value={null} onChange={() => undefined} ariaLabel="Customer" />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Customer' }));
        const field = screen.getByRole('textbox');
        expect(field.className).toBe('cbx-ui-combo-search');
        const css = readFileSync(join(process.cwd(), 'tokens/controls.css'), 'utf8');
        expect(css).toMatch(/@media \(max-width: 767px\) \{[^}]*\.cbx-ui-combo-search[^}]*font-size: 16px/);
    });
});

describe('Combobox field and focus', () => {
    it('leaves its search field alone on touch, so no keyboard covers the list', () => {
        vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }));
        try {
            render(<Combobox items={[{ value: 'a', label: 'Alpha' }]} value={null} onChange={() => undefined} ariaLabel="Customer" />);
            const trigger = screen.getByRole('combobox', { name: 'Customer' });
            trigger.focus();
            fireEvent.click(trigger);
            expect(screen.getByRole('option', { name: 'Alpha' })).toBeTruthy();
            expect(document.activeElement).toBe(trigger);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('focuses its search field on a computer, so typing filters at once', () => {
        render(<Combobox items={[{ value: 'a', label: 'Alpha' }]} value={null} onChange={() => undefined} ariaLabel="Customer" />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Customer' }));
        expect(document.activeElement).toBe(screen.getByRole('textbox'));
    });

    it('tells the host what is typed, so it can search a long list itself and hand back the matches', async () => {
        const user = userEvent.setup();
        const all = [{ value: 'a', label: 'Concerts / 2026 / Posters' }, { value: 'b', label: 'Press / Old posters' }, { value: 'c', label: 'Logos' }];
        const seen: string[] = [];
        function Host() {
            const [items, setItems] = useState(all.slice(2));
            const [searching, setSearching] = useState(false);
            return (
                <Combobox
                    ariaLabel="Folder"
                    items={items}
                    value={null}
                    onChange={() => undefined}
                    searching={searching}
                    onQueryChange={(q) => {
                        seen.push(q);
                        // The host answers later, like a server: first searching, then the matches.
                        setSearching(q !== '');
                        if (q === 'poster') {
                            setItems(all.filter((i) => i.label.toLowerCase().includes(q)));
                            setSearching(false);
                        }
                    }}
                />
            );
        }
        render(<Host />);
        await user.click(screen.getByRole('combobox', { name: 'Folder' }));
        await user.type(screen.getByRole('textbox'), 'post');
        // The host is still fetching and nothing it gave matches: say so, not "Nothing matches".
        expect(screen.getByRole('status').textContent).toBe('Searching…');
        await user.type(screen.getByRole('textbox'), 'er');
        expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Concerts / 2026 / Posters', 'Press / Old posters']);
        await user.keyboard('{Escape}');
        expect(seen.slice(0, 6)).toEqual(['p', 'po', 'pos', 'post', 'poste', 'poster']);
        expect(seen[seen.length - 1]).toBe('');
    });

    it('inherits its label, description and validation state from Field', () => {
        const { rerender } = render(<Field label="Customer" required hint="Choose the account" error="Customer is required"><Combobox items={[]} value={null} onChange={() => undefined} /></Field>);
        const trigger = screen.getByRole('combobox', { name: 'Customer (required)' });
        expect(trigger.getAttribute('aria-required')).toBe('true');
        expect(trigger.getAttribute('aria-invalid')).toBe('true');
        const descriptions = trigger.getAttribute('aria-describedby')!.split(' ').map(id => document.getElementById(id)?.textContent);
        expect(descriptions).toEqual(['Choose the account', 'Customer is required']);
        rerender(<Field label="Customer" error="Inherited error"><Combobox id="explicit" ariaLabel="Account" aria-describedby="external-hint" aria-invalid={false} required={false} items={[]} value={null} onChange={() => undefined} /></Field>);
        const overridden = screen.getByRole('combobox', { name: 'Account' });
        expect(overridden.id).toBe('explicit');
        expect(overridden.getAttribute('aria-describedby')).toBe('external-hint');
        expect(overridden.getAttribute('aria-invalid')).toBe('false');
        expect(overridden.getAttribute('aria-required')).toBe('false');
    });

    it('returns focus on Escape and selection, but not when clicking away', async () => {
        const user = userEvent.setup();
        render(<><Combobox items={[{ value: 'a', label: 'Alpha' }]} value={null} onChange={() => undefined} ariaLabel="Customer" /><button>Next</button></>);
        const trigger = screen.getByRole('combobox', { name: 'Customer' });
        await user.click(trigger);
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(document.activeElement).toBe(trigger);
        await user.click(trigger);
        await user.click(screen.getByRole('option', { name: 'Alpha' }));
        expect(document.activeElement).toBe(trigger);
        await user.click(trigger);
        screen.getByRole('option', { name: 'Alpha' }).focus();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(document.activeElement).toBe(trigger);
        await user.click(trigger);
        await user.click(screen.getByRole('button', { name: 'Next' }));
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
    });
});

describe('Combobox panel and create', () => {
    const items = [{ value: 'assistant', label: 'Assistant' }, { value: 'billing', label: 'Billing' }];

    it('portals the panel out of a clipping parent, into the sheet it sits in', async () => {
        const user = userEvent.setup();
        render(
            <Sheet open onOpenChange={() => undefined} title="Edit">
                <div style={{ overflow: 'hidden' }} data-testid="clip">
                    <Combobox items={items} value={null} onChange={() => undefined} ariaLabel="Project" />
                </div>
            </Sheet>,
        );
        await user.click(screen.getByRole('combobox', { name: 'Project' }));
        const list = screen.getByRole('listbox');
        expect(screen.getByTestId('clip').contains(list)).toBe(false);
        expect(list.closest('[data-cbx-dialog-layer]')).not.toBeNull();
        // Escape closes the panel only; the sheet stays.
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Edit' })).toBeTruthy();
    });

    it('offers to create what was typed when nothing matches it exactly, by keyboard', async () => {
        const user = userEvent.setup();
        const onCreate = vi.fn();
        render(<Combobox items={items} value={null} onChange={() => undefined} onCreate={onCreate} ariaLabel="Project" />);
        await user.click(screen.getByRole('combobox', { name: 'Project' }));
        await user.keyboard('billing');
        expect(screen.queryByRole('option', { name: /Create/ })).toBeNull();
        await user.clear(screen.getByRole('textbox'));
        await user.keyboard('Assist');
        // A partial match is listed first; the create row comes after it.
        expect(screen.getByRole('option', { name: 'Create “Assist”' })).toBeTruthy();
        await user.keyboard('{ArrowDown}{Enter}');
        expect(onCreate).toHaveBeenCalledWith('Assist');
        expect(screen.queryByRole('listbox')).toBeNull();
    });
});

function Tags(props: Partial<TagInputProps>) {
    const [value, setValue] = useState<string[]>(props.value ?? []);
    return (
        <Field label="Tags" hint="Lower case">
            <TagInput {...props} value={value} onChange={setValue} />
        </Field>
    );
}

describe('TagInput', () => {
    const chips = () => Array.from(document.querySelectorAll('.cbx-ui-tag-label')).map(el => el.textContent);

    it('adds a tag on Enter and on a comma, removes the last on Backspace and by its ×', async () => {
        const user = userEvent.setup();
        render(<Tags />);
        const input = screen.getByRole('combobox', { name: 'Tags' });
        await user.type(input, 'deploy{Enter}infra,release,');
        expect(chips()).toEqual(['deploy', 'infra', 'release']);
        expect((input as HTMLInputElement).value).toBe('');
        await user.keyboard('{Backspace}');
        expect(chips()).toEqual(['deploy', 'infra']);
        await user.click(screen.getByRole('button', { name: 'Remove deploy' }));
        expect(chips()).toEqual(['infra']);
    });

    it('pasting a list adds each part', async () => {
        const user = userEvent.setup();
        render(<Tags />);
        await user.click(screen.getByRole('combobox', { name: 'Tags' }));
        await user.paste('a, b, c');
        expect(chips()).toEqual(['a', 'b']);
        expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('c');
    });

    it('normalizes, refuses a duplicate with a visible message, and cuts a too long tag to length', async () => {
        const user = userEvent.setup();
        render(<Tags value={['infra']} normalize={tag => tag.trim().toLowerCase()} maxLength={5} />);
        const input = screen.getByRole('combobox', { name: 'Tags' });
        await user.type(input, 'INFRA');
        expect(screen.getAllByText('“infra” is already added.').length).toBeGreaterThan(0);
        expect(input.getAttribute('aria-invalid')).toBe('true');
        await user.keyboard('{Enter}');
        expect(chips()).toEqual(['infra']);
        await user.clear(input);
        await user.type(input, 'TooLong');
        expect(screen.getByRole('option', { name: 'Add “toolo”' })).toBeTruthy();
        expect(input.getAttribute('aria-invalid')).not.toBe('true');
        await user.keyboard('{Enter}');
        expect(chips()).toEqual(['infra', 'toolo']);
        await user.type(input, 'Ops{Enter}');
        expect(chips()).toEqual(['infra', 'toolo', 'ops']);
    });

    it('filters suggestions as it types and picks one with the arrows', async () => {
        const user = userEvent.setup();
        render(<Tags suggestions={[{ value: 'billing', label: 'Billing' }, { value: 'brain', label: 'Brain' }, { value: 'id', label: 'ID' }]} creatable={false} />);
        await user.type(screen.getByRole('combobox', { name: 'Tags' }), 'b');
        expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Billing', 'Brain']);
        await user.keyboard('{ArrowDown}{Enter}');
        expect(chips()).toEqual(['Brain']);
        await user.type(screen.getByRole('combobox'), 'zz{Enter}');
        expect(chips()).toEqual(['Brain']);
        expect(screen.getByText('Nothing matches.')).toBeTruthy();
    });

    it('Escape in a sheet closes the suggestions only', async () => {
        const user = userEvent.setup();
        render(
            <Sheet open onOpenChange={() => undefined} title="Edit">
                <TagInput value={[]} onChange={() => undefined} suggestions={[{ value: 'a', label: 'Alpha' }]} ariaLabel="Tags" />
            </Sheet>,
        );
        await user.type(screen.getByRole('combobox', { name: 'Tags' }), 'al');
        expect(screen.getByRole('listbox')).toBeTruthy();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Edit' })).toBeTruthy();
    });
});
