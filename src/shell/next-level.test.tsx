// @vitest-environment happy-dom
// @vitest-environment-options {"url":"https://app.test/orgs/cbox"}
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderShell, reset } from './testing/harness';
import { makeShell } from './testing/fixture';
import type { Shell } from './types';

afterEach(reset);

/** An organization's own page: no project chosen yet, with the projects offered as `context.next`. */
function organizationPage(): Shell {
    const shell = makeShell();
    const [organization, project] = shell.context.levels;
    const { current: _current, ...next } = project!;
    return { ...shell, context: { ...shell.context, levels: [organization!], next } };
}

const SWITCHED = { method: 'post', data: { select: { organization: 'org_cbox', project: 'prj_status' }, from: '/orgs/cbox' } };

describe('a level the page has not chosen (context.next)', () => {
    it('offers it on a desktop beside the organization as “Choose …”, and switches to the one picked with the organization', async () => {
        const { user, navigate } = renderShell({ shell: organizationPage() });
        await user.click(screen.getByRole('button', { name: 'Choose project' }));
        await user.click(await screen.findByRole('option', { name: /Status page/ }));
        expect(navigate).toHaveBeenCalledWith('/shell/switch', SWITCHED);
    });

    it('names it in the phone’s pill under the organization, and the pill opens its list', async () => {
        const { user, navigate } = renderShell({ shell: organizationPage(), environment: { width: 390, pointer: 'coarse' } });
        const bar = document.querySelector('.cbx-m-bar')!;
        expect(bar.querySelector('.cbx-m-pill-top')!.textContent).toBe('Cbox');
        expect(bar.querySelector('.cbx-m-pill-main')!.textContent).toBe('Choose project');
        await user.click(screen.getByRole('button', { name: 'Where you work: Cbox, Choose project' }));
        await user.click(await screen.findByRole('option', { name: /Status page/ }));
        expect(navigate).toHaveBeenCalledWith('/shell/switch', SWITCHED);
    });

    it('marks no row as picked until the person moves, then ↓ reaches the first', async () => {
        const { user } = renderShell({ shell: organizationPage() });
        await user.click(screen.getByRole('button', { name: 'Choose project' }));
        const first = await screen.findByRole('option', { name: /Webshop/ });
        expect(document.querySelector('.cbx-row.is-active')).toBeNull();
        expect(screen.getByRole('combobox', { name: 'Search projects' }).getAttribute('aria-activedescendant')).toBeNull();
        await user.keyboard('{ArrowDown}');
        expect(first.getAttribute('aria-selected')).toBe('true');
    });

    it('is absent where the app sends none', () => {
        renderShell();
        expect(screen.queryByRole('button', { name: /^Choose/ })).toBeNull();
    });
});

describe('a row’s description in a level menu', () => {
    it('shows as a second line under the name, so two organizations with one name can be told apart', async () => {
        const rows = [{ id: 'org_cbox', name: 'Cbox', description: 'cbox' }, { id: 'org_cbox_2', name: 'Cbox', description: 'cbox-2' }];
        const { user } = renderShell({
            fetch: { answer: ({ url }) => (new URL(url, 'https://app.test').pathname === '/shell/organizations' ? { status: 200, body: { object: 'list', data: rows, has_more: false, next_cursor: null } } : undefined) },
        });
        await user.click(screen.getByRole('button', { name: 'Organization: Cbox' }));
        const second = await screen.findByRole('option', { name: /cbox-2/ });
        expect(second.querySelector('.cbx-row-sub')!.textContent).toBe('cbox-2');
        expect(second.querySelector('.cbx-row-name')!.textContent).toBe('Cbox');
    });
});
