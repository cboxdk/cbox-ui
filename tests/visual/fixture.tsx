/**
 * The fixture page the visual snapshots render: the real `CboxShell` on the fixture `shell` prop,
 * a stand-in Deployments page, and the tokens and shell CSS as published. Query parameters:
 * `theme=light|dark`, `sandbox=1` (the current environment has test data), `help=1` (Help was
 * left open), `page=releases` (another page of the Deploy area), `nav=settings` (the Settings
 * area with group headings, a count and a locked page), `banners=1` (an app banner beside the
 * sandbox strip), `locked=1` (an Analytics area whose pages are all locked), `charts=1` (the page
 * shows the bar, stacked-bar and waterfall charts instead of the deployments), `long=1` (40
 * deployments: a page several screens tall). `fixture=billing` renders the Billing-shaped shell
 * of the V6 mockup instead, with `area=`, `pg=` (a page label) and `env=` (an environment id).
 * `controls=1` shows the form controls (Button, Field, Input, Checkbox, RadioGroup, Switch) in
 * every state; `dialog=1` opens the Dialog over them. With `fixture=billing`, `lang=da|de|fi`
 * translates Help's footer (the words that run longest in other languages) and `portal=0` leaves
 * the support portal out, as for an app without one. `pickers=1` shows Combobox and TagInput where
 * they used to break: a narrow trigger, inside `overflow: hidden`, at the bottom of the screen and in
 * a Sheet (`pickers=1&sheet=1` opens it).
 */
import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart, WaterfallChart } from '../../src/charts';
import { CboxShell, applyTheme } from '../../src/shell';
import { CboxLocalizationProvider, interpolate } from '../../src/context/localization';
import { ENVIRONMENTS, makeShell } from '../../src/shell/testing/fixture';
import { makeBillingShell } from '../../src/shell/testing/billing';
import { renderBillingCreate } from '../../src/shell/testing/billing-forms';
import { Button } from '../../src/primitives/button';
import { Checkbox } from '../../src/primitives/checkbox';
import { Dialog, DialogClose } from '../../src/primitives/sheet';
import { Field } from '../../src/primitives/field';
import { Input, Textarea } from '../../src/primitives/input';
import { RadioGroup } from '../../src/primitives/radio-group';
import { Slider } from '../../src/primitives/slider';
import { Switch } from '../../src/primitives/switch';
import { Combobox, type ComboboxOption } from '../../src/primitives/combobox';
import { TagInput } from '../../src/primitives/tag-input';

const params = new URLSearchParams(window.location.search);
const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
applyTheme(theme);

const shell = makeShell({
    banner: { kind: 'sandbox', text: 'Sandbox: test data only. Nothing is charged and no mail is sent.', action: { label: 'Go to Production', url: '#production' } },
});
shell.preferences.theme = theme;
shell.preferences.helpOpen = params.get('help') === '1';
if (params.get('page') === 'releases') {
    shell.page = { title: 'Releases', route: 'releases.index' };
    shell.nav.activePage = 'releases';
}
if (params.get('nav') === 'settings') {
    shell.page = { title: 'Members', route: 'settings.members' };
    shell.nav.activeArea = 'settings';
    shell.nav.activePage = 'settings.members';
    shell.nav.areas = shell.nav.areas.map(area =>
        area.key !== 'settings'
            ? area
            : {
                  ...area,
                  pages: [
                      { key: 'settings.general', label: 'General', url: '/orgs/cbox/settings', group: 'Organization' },
                      { key: 'settings.members', label: 'Members', url: '/orgs/cbox/settings/members', group: 'Organization', count: 4 },
                      { key: 'settings.sso', label: 'Single sign-on', url: '/orgs/cbox/upgrade?feature=sso', group: 'Organization', locked: true },
                      { key: 'settings.project', label: 'General', url: '/orgs/cbox/projects/webshop/settings', group: 'Project' },
                      { key: 'settings.keys', label: 'API keys', url: '/orgs/cbox/projects/webshop/environments/production/keys', group: 'Environment', count: 12 },
                  ],
              },
    );
}
if (params.get('sandbox') === '1') shell.context.levels[2]!.current = ENVIRONMENTS.prj_webshop![1]!;
if (params.get('banners') === '1') {
    shell.banners = [
        shell.banner!,
        { kind: 'notice', text: 'Invoices are on hold. Cbox Tax is not answering, so tax cannot be calculated.', action: { label: 'See what is held', url: '#tax' } },
    ];
}
if (params.get('locked') === '1') {
    shell.nav.areas = [
        ...shell.nav.areas,
        {
            key: 'analytics',
            label: 'Analytics',
            url: '/orgs/cbox/upgrade?feature=analytics',
            icon: 'bar-chart',
            pages: [
                { key: 'analytics.mrr', label: 'MRR', url: '/orgs/cbox/upgrade?feature=analytics', locked: true },
                { key: 'analytics.churn', label: 'Churn', url: '/orgs/cbox/upgrade?feature=analytics', locked: true },
            ],
        },
    ];
}
// `<cbox-support>` stands in for the Assistant SDK: the snapshots never load a real chat.
shell.help.scriptUrl = '/support-stub.js';

const recent = [
    ['main · 3f9c21a', 'Fix the checkout total on a coupon', 'Live', '2 min ago'],
    ['main · a81be04', 'Upgrade the payment client', 'Superseded', '1 h ago'],
    ['main · 77d0c3e', 'Cache product images at the edge', 'Superseded', 'Yesterday'],
    ['main · 52e9a11', 'Add the order export', 'Failed', '2 days ago'],
];
// `long=1`: a page several screens tall, for the document scroll.
const rows = params.get('long') === '1'
    ? Array.from({ length: 40 }, (_, index) => [`main · ${(0x10000 + index * 7919).toString(16)}`, `Deployment number ${40 - index}`, index === 0 ? 'Live' : 'Superseded', `${index + 1} days ago`])
    : recent;

const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const money = (value: number) => (value >= 1000 || value <= -1000 ? `${value / 1000}k` : String(value));

function Charts() {
    return (
        <div className="fixture-page">
            <h1 className="fixture-title">Analytics</h1>
            <p className="fixture-desc">Bar, stacked bar and waterfall, in the chart tokens.</p>
            <div className="fixture-charts">
                <div className="fixture-card fixture-chart">
                    <BarChart
                        label="New and churned customers per month"
                        categories={MONTHS}
                        series={[
                            { key: 'new', label: 'New', values: [42, 38, 51, 47, 63, 58], tone: 1 },
                            { key: 'churned', label: 'Churned', values: [-12, -9, -15, -11, -8, null], tone: 3 },
                        ]}
                        formatValue={money}
                        height={220}
                    />
                </div>
                <div className="fixture-card fixture-chart">
                    <BarChart
                        label="Revenue by plan per month, in EUR"
                        categories={MONTHS}
                        stacked
                        series={[
                            { key: 'starter', label: 'Starter', values: [4200, 4600, 5100, 5400, 6000, 6300] },
                            { key: 'pro', label: 'Pro', values: [8800, 9400, 9900, 11200, 12100, 12800] },
                            { key: 'enterprise', label: 'Enterprise', values: [6000, 6000, 9000, 9000, 9000, 12000] },
                        ]}
                        formatValue={money}
                        unit="EUR"
                        height={220}
                    />
                </div>
                <div className="fixture-card fixture-chart">
                    <WaterfallChart
                        label="MRR movement in November, in EUR"
                        steps={[
                            { key: 'start', label: 'Start', value: 27300, total: true },
                            { key: 'new', label: 'New', value: 4100 },
                            { key: 'expansion', label: 'Expansion', value: 2300 },
                            { key: 'contraction', label: 'Contraction', value: -900 },
                            { key: 'churn', label: 'Churn', value: -1700 },
                            { key: 'end', label: 'End', value: 31100, total: true },
                        ]}
                        formatValue={money}
                        unit="EUR"
                        height={220}
                    />
                </div>
                <div className="fixture-card fixture-chart">
                    <BarChart label="Customers by country" categories={['Denmark', 'Germany', 'Sweden', 'Norway']} horizontal series={[{ key: 'customers', label: 'Customers', values: [412, 186, 97, 64] }]} formatValue={money} height={220} />
                </div>
            </div>
        </div>
    );
}

const plus = (
    <svg viewBox="0 0 16 16" fill="none">
        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

function Controls() {
    const [dialog, setDialog] = useState(params.get('dialog') === '1');
    const [summary, setSummary] = useState(true);
    const [region, setRegion] = useState<string>('hel1');
    const [live, setLive] = useState(true);
    const [brightness, setBrightness] = useState(30);
    return (
        <div className="fixture-controls">
            <h1 className="fixture-title">Controls</h1>
            <div className="fixture-buttons">
                <Button variant="primary" icon={plus} onClick={() => setDialog(true)}>
                    New project
                </Button>
                <Button variant="secondary">Invite</Button>
                <Button>Cancel</Button>
                <Button variant="danger">Delete</Button>
                <Button variant="primary" loading>
                    Save
                </Button>
                <Button disabled>Disabled</Button>
            </div>
            <div className="fixture-buttons">
                <Button variant="primary" size="sm">
                    Small
                </Button>
                <Button size="sm">Small</Button>
                <Button variant="primary" size="lg">
                    Large
                </Button>
                <Button asChild variant="secondary" size="lg">
                    <a href="#docs">A link</a>
                </Button>
            </div>
            <div className="fixture-form">
                <Field label="Project name" hint="Lower case, shown in URLs." required>
                    <Input defaultValue="webshop" />
                </Field>
                <Field label="Email" error="Enter an email address.">
                    <Input defaultValue="ada@" />
                </Field>
                <Field label="Description" optional>
                    <Textarea placeholder="What runs here" rows={3} />
                </Field>
                <Field label="Password" labelAction={<a href="#forgot">Forgot password?</a>}>
                    <Input type="password" scale="lg" defaultValue="secret" />
                </Field>
                <Checkbox checked={summary} onCheckedChange={setSummary} label="Send me the weekly summary" hint="Every Monday at 08:00." />
                <Checkbox checked="indeterminate" onCheckedChange={() => undefined} label="Some environments" />
                <Checkbox checked={false} onCheckedChange={() => undefined} label="Unavailable" disabled />
                <RadioGroup
                    label="Region"
                    value={region}
                    onValueChange={setRegion}
                    options={[
                        { value: 'hel1', label: 'Helsinki' },
                        { value: 'fra1', label: 'Frankfurt', hint: 'Closest to most of Europe.' },
                        { value: 'nyc1', label: 'New York', disabled: true },
                    ]}
                />
                <Field label="Maintenance mode">
                    <Switch checked={live} onCheckedChange={setLive} />
                </Field>
                <Field label="Brightness">
                    <Slider value={brightness} min={-100} max={100} onValueChange={setBrightness} />
                </Field>
                <Field label="Blur">
                    <Slider value={0} onValueChange={() => undefined} disabled />
                </Field>
            </div>
            {params.get('stacked') === '1' && <Stacked />}
            <Dialog
                open={dialog}
                onOpenChange={setDialog}
                title="Delete project"
                description="This removes webshop and its three environments. It cannot be undone."
                footer={
                    <>
                        <DialogClose>Cancel</DialogClose>
                        <Button variant="danger">Delete project</Button>
                    </>
                }
            >
                {params.get('confirmation') !== '1' ? (
                    <Field label="Type the project name to confirm" hint="webshop">
                        <Input />
                    </Field>
                ) : null}
            </Dialog>
        </div>
    );
}

const PROJECTS: ComboboxOption[] = ['Shared', 'Personal', 'Assistant', 'atlas', 'Baseimages', 'Billing', 'Brain', 'Cbox', 'Cbox Telemetry', 'Infrastructure'].map(label => ({ value: label.toLowerCase().replace(/\s+/g, '-'), label }));
const TAGS: ComboboxOption[] = ['deploy', 'billing', 'infra', 'release', 'security', 'telemetry'].map(tag => ({ value: tag, label: tag }));

function Pickers() {
    const [project, setProject] = useState<string | null>(null);
    const [projects, setProjects] = useState(PROJECTS);
    const [tags, setTags] = useState<string[]>(['deploy', 'infra']);
    const [sheet, setSheet] = useState(params.get('sheet') === '1');
    const create = (name: string) => {
        const option = { value: name.toLowerCase(), label: name };
        setProjects(list => [...list, option]);
        setProject(option.value);
    };
    // Housekeeping is ours: whatever is typed becomes a clean tag ("No Spaces!" is no-spaces), never an error.
    const lower = (tag: string) => tag.trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
    return (
        <div className="fixture-controls fixture-pickers">
            <h1 className="fixture-title">Pickers</h1>
            <div className="fixture-buttons">
                <Combobox ariaLabel="Project" placeholder="Project" items={projects} value={project} onChange={setProject} onCreate={create} />
                <span className="fixture-mono">All memories</span>
                <Button onClick={() => setSheet(true)}>Edit memory</Button>
            </div>
            <div className="fixture-form" style={{ overflow: 'hidden' }} data-testid="clip">
                <Field label="Space (inside overflow: hidden)">
                    <Combobox items={projects} value={project} onChange={setProject} onCreate={create} triggerWidth="full" />
                </Field>
                <Field label="Tags" hint="Enter or a comma adds one.">
                    <TagInput value={tags} onChange={setTags} suggestions={TAGS} normalize={lower} maxLength={24} />
                </Field>
            </div>
            <div className="fixture-bottom" style={{ position: 'fixed', right: 24, bottom: 'calc(16px + var(--fixture-tabbar, 0px))' }}>
                <Combobox ariaLabel="Source type" placeholder="Source type" items={['Conversation', 'Repository', 'File', 'Link'].map(label => ({ value: label, label }))} value="Conversation" onChange={() => undefined} />
            </div>
            <Dialog
                open={sheet}
                onOpenChange={setSheet}
                title="Edit memory"
                footer={
                    <>
                        <DialogClose>Cancel</DialogClose>
                        <Button variant="primary">Save</Button>
                    </>
                }
            >
                <div style={{ display: 'grid', gap: 18 }}>
                    <Field label="Space">
                        <Combobox items={projects} value={project} onChange={setProject} onCreate={create} triggerWidth="full" />
                    </Field>
                    <Field label="Tags" hint="Enter or a comma adds one.">
                        <TagInput value={tags} onChange={setTags} suggestions={TAGS} normalize={lower} maxLength={24} />
                    </Field>
                </div>
            </Dialog>
        </div>
    );
}

/** A wide sheet with a second one opened on top of it afterwards, as a person would. */
function Stacked() {
    const [top, setTop] = useState(false);
    useEffect(() => setTop(true), []);
    return (
        <Dialog open size="xl" onOpenChange={() => undefined} title="Transform" description="The wide sheet underneath.">
            <p>Preview and controls.</p>
            <Dialog open={top} onOpenChange={setTop} title="Focal point" description="Stacked on top.">
                <p>The point.</p>
            </Dialog>
        </Dialog>
    );
}

function Page() {
    if (params.get('charts') === '1') return <Charts />;
    if (params.get('controls') === '1') return <Controls />;
    if (params.get('pickers') === '1') return <Pickers />;
    return (
        <div className="fixture-page">
            <p className="fixture-eyebrow">Webshop · {shell.context.levels[2]!.current.name}</p>
            <h1 className="fixture-title">{shell.page?.title ?? 'Deployments'}</h1>
            <p className="fixture-desc">Every push to main is built and deployed to this environment.</p>
            <div className="fixture-card">
                {rows.map(([commit, message, status, when]) => (
                    <div key={commit} className="fixture-row">
                        <span className="fixture-mono">{commit}</span>
                        <span>{message}</span>
                        <span className={`fixture-pill is-${status!.toLowerCase()}`}>{status}</span>
                        <span className="fixture-when">{when}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

const INVOICES = [
    ['INV-2026-0142', 'Hubhus ApS', '12.500 DKK', 'Overdue'],
    ['INV-2026-0141', 'Fjord Studio', '4.900 DKK', 'Open'],
    ['INV-2026-0140', 'Nordic Logistics', '28.000 DKK', 'Paid'],
    ['INV-2026-0139', 'Staldplan ApS', '3.200 DKK', 'Paid'],
    ['INV-2026-0138', 'Hverdag', '1.250 DKK', 'Paid'],
];

function BillingPage({ title }: { title: string }) {
    return (
        <div className="fixture-page">
            <h1 className="fixture-eyebrow">{title}</h1>
            <div className="fixture-card">
                {INVOICES.map(([number, customer, amount, status]) => (
                    <div key={number} className="fixture-row">
                        <span className="fixture-mono">{number}</span>
                        <span>{customer}</span>
                        <span className={`fixture-pill is-${status!.toLowerCase() === 'paid' ? 'live' : status!.toLowerCase() === 'overdue' ? 'failed' : 'open'}`}>{status}</span>
                        <span className="fixture-when">{amount}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Help's footer in the languages whose words run longest; English when `lang` names none. */
const FOOTER: Record<string, Record<string, string>> = {
    da: { 'Talk to a person': 'Tal med et menneske', 'Support portal': 'Supportportal', 'Support portal (opens in a new tab)': 'Supportportal (åbner i en ny fane)' },
    de: { 'Talk to a person': 'Mit einem Menschen sprechen', 'Support portal': 'Support-Portal', 'Support portal (opens in a new tab)': 'Support-Portal (öffnet in einem neuen Tab)' },
    fi: { 'Talk to a person': 'Keskustele ihmisen kanssa', 'Support portal': 'Tukiportaali', 'Support portal (opens in a new tab)': 'Tukiportaali (avautuu uuteen välilehteen)' },
};

function Translated({ children }: { children: ReactNode }) {
    const lang = params.get('lang') ?? '';
    const catalog = FOOTER[lang];
    if (catalog === undefined) return <>{children}</>;
    return (
        <CboxLocalizationProvider locale={lang} translate={(message, values) => interpolate(catalog[message] ?? message, values)}>
            {children}
        </CboxLocalizationProvider>
    );
}

const navigateLog = (url: string, options?: unknown) => console.info('navigate', url, JSON.stringify(options ?? {}));

if (params.get('fixture') === 'billing') {
    const billing = makeBillingShell({ area: params.get('area') ?? 'billing', page: params.get('pg') ?? 'Invoices', environment: params.get('env') ?? 'env_production' });
    billing.preferences.theme = theme;
    billing.help.scriptUrl = '/support-stub.js';
    // Names longer than the phone's context pill has room for, on both of its lines.
    if (params.get('pill') === 'long') {
        billing.context.levels[0]!.current = { ...billing.context.levels[0]!.current, name: 'Northwind Trading Company International' };
        billing.context.levels[2]!.current = { ...billing.context.levels[2]!.current, name: 'Production for the Nordic region' };
    }
    if (params.get('portal') === '0') delete billing.help.portalUrl;
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <Translated>
            <CboxShell shell={billing} navigate={navigateLog} onPreferenceChange={() => undefined} renderCreate={renderBillingCreate}>
                <BillingPage title={billing.page!.title} />
            </CboxShell>
            </Translated>
        </StrictMode>,
    );
} else {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <FixtureShell />
        </StrictMode>,
    );
}

/** The default fixture, with the switcher's favourites kept in state as a host keeps them. */
function FixtureShell() {
    const [favorites, setFavorites] = useState<string[]>(['telemetry']);
    return (
        <CboxShell shell={shell} navigate={navigateLog} onPreferenceChange={() => undefined} appFavorites={{ keys: favorites, onChange: setFavorites }}>
            <Page />
        </CboxShell>
    );
}
