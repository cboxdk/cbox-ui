import { ArrowUpRight, Search, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { initials, parseAppCatalog, rememberAppCatalog, secureIconUrl, signInTarget } from '../app-switcher/catalog';
import { useShell } from './context';

/** One app in the grid (§9). */
export type ShellApp = {
    key: string;
    name: string;
    /** One line: "Identity and sign-in". */
    purpose: string | null;
    /** Fixed per-app hue (0–360); the tile is drawn in it, in light and dark. */
    hue: number;
    iconUrl: string | null;
    iconDarkUrl: string | null;
    /** Where the tile goes: the app, or its admission page when the organization lacks it. */
    url: string;
    /** The organization has this app. False: under "Get more apps", to its admission page. */
    inOrganization: boolean;
};

/** Each app's fixed hue when the catalog sends none. */
export const APP_HUES: Readonly<Record<string, number>> = {
    id: 258,
    billing: 145,
    engage: 25,
    telemetry: 300,
    work: 70,
    brain: 330,
    infra: 200,
    status: 160,
    assistant: 280,
    sites: 110,
    tax: 45,
    signals: 0,
    stache: 230,
    domains: 185,
};

/** A stable hue for an unknown key, so its tile keeps its colour between pages. */
export function hueFor(key: string, given?: unknown): number {
    if (typeof given === 'number' && Number.isFinite(given)) return ((given % 360) + 360) % 360;
    const known = APP_HUES[key];
    if (known !== undefined) return known;
    let hash = 0;
    for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) % 360;
    return hash;
}

export type ShellCatalogState =
    | { status: 'loading' }
    | { status: 'ready'; apps: ShellApp[] }
    | { status: 'signin_required'; href: string | null }
    | { status: 'unavailable' };

/**
 * The catalog answer, with the shell's additions (§9.3): `in_organization` (or `enabled`, default true),
 * `admission_url` for apps the organization does not have, `purpose` (falls back to
 * `description`) and `hue`. Only http(s) links are kept.
 */
export function parseShellCatalog(ok: boolean, body: unknown, here?: { origin: string; pathname: string; search: string }): ShellCatalogState {
    const base = parseAppCatalog(ok, body);
    if (base.status === 'signin_required') return { status: 'signin_required', href: here === undefined ? null : signInTarget(base, here) };
    if (!ok || typeof body !== 'object' || body === null || !Array.isArray((body as { apps?: unknown }).apps)) return { status: 'unavailable' };
    const apps: ShellApp[] = [];
    for (const entry of (body as { apps: unknown[] }).apps) {
        if (typeof entry !== 'object' || entry === null) continue;
        const app = entry as Record<string, unknown>;
        if (typeof app.key !== 'string' || typeof app.name !== 'string') continue;
        // `in_organization` (the shell's name) or `enabled`/`available` (laravel-id-client and the
        // /v1 catalog): false is an app the organization does not have yet.
        const inOrganization = app.in_organization !== false && app.enabled !== false && app.available !== false;
        const launch = typeof app.launch_url === 'string' && /^https?:\/\//i.test(app.launch_url) ? app.launch_url : null;
        const admission = typeof app.admission_url === 'string' && /^https?:\/\//i.test(app.admission_url) ? app.admission_url : null;
        const url = inOrganization ? launch : admission ?? launch;
        if (url === null) continue;
        const purpose = typeof app.purpose === 'string' ? app.purpose : typeof app.description === 'string' ? app.description : null;
        apps.push({
            key: app.key,
            name: app.name,
            purpose,
            hue: hueFor(app.key, app.hue),
            iconUrl: secureIconUrl(app.icon_url),
            iconDarkUrl: secureIconUrl(app.icon_dark_url),
            url,
            inOrganization,
        });
    }
    return { status: 'ready', apps };
}

let kept: { url: string; state: ShellCatalogState; until: number } | null = null;

/** The catalog, loaded when the grid first opens and kept for its `refresh_after`. */
export function useShellCatalog(url: string, enabled: boolean): [ShellCatalogState, () => void] {
    const [state, setState] = useState<ShellCatalogState>(() => (kept !== null && kept.url === url ? kept.state : { status: 'loading' }));
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (!enabled) return;
        if (kept !== null && kept.url === url && kept.until > Date.now() && attempt === 0) {
            setState(kept.state);
            return;
        }
        const controller = new AbortController();
        if (kept === null || kept.url !== url) setState({ status: 'loading' });
        fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: controller.signal })
            .then(async response => {
                let body: unknown = null;
                try {
                    body = await response.json();
                } catch {
                    body = null;
                }
                const next = parseShellCatalog(response.ok, body, window.location);
                const refresh = typeof (body as { refresh_after?: unknown })?.refresh_after === 'number' ? Math.min(60, Math.max(1, (body as { refresh_after: number }).refresh_after)) : 60;
                if (next.status === 'ready') {
                    kept = { url, state: next, until: Date.now() + refresh * 1000 };
                    rememberAppCatalog(next.apps.map(app => ({ key: app.key, name: app.name, launch_url: app.url, icon_url: app.iconUrl, icon_dark_url: app.iconDarkUrl })));
                }
                setState(next);
            })
            .catch((error: unknown) => {
                if ((error as { name?: string })?.name !== 'AbortError') setState({ status: 'unavailable' });
            });
        return () => controller.abort();
    }, [url, enabled, attempt]);
    return [state, useCallback(() => setAttempt(value => value + 1), [])];
}

function AppIcon({ app }: { app: ShellApp }) {
    const [failed, setFailed] = useState(false);
    const style = { '--cbx-hue': String(app.hue) } as Record<string, string>;
    return (
        <span className="cbx-app-tile" style={style} aria-hidden="true">
            {app.iconUrl !== null && !failed ? (
                <>
                    <img src={app.iconUrl} alt="" className={app.iconDarkUrl !== null ? 'cbx-app-icon-light' : ''} onError={() => setFailed(true)} />
                    {app.iconDarkUrl !== null && <img src={app.iconDarkUrl} alt="" className="cbx-app-icon-dark" onError={() => setFailed(true)} />}
                </>
            ) : (
                initials(shortName(app.name))
            )}
        </span>
    );
}

function shortName(name: string): string {
    return name.replace(/^Cbox\s*·?\s*/i, '');
}

/** One of the organization's apps: a link, and beside it (not inside it) the favourite star. */
function AppRow({ app, current, favorite, onStar }: { app: ShellApp; current: boolean; favorite: boolean; onStar: ((app: ShellApp) => void) | null }) {
    const { t } = useShell();
    const name = shortName(app.name);
    return (
        <li className={`cbx-app-row ${current ? 'is-current' : ''}`}>
            <a href={app.url} className="cbx-app" aria-current={current ? 'page' : undefined} data-app={app.key}>
                <AppIcon app={app} />
                <span className="cbx-app-text">
                    <span className="cbx-app-name cbx-truncate">{name}</span>
                    {app.purpose !== null && <span className="cbx-app-purpose cbx-truncate">{app.purpose}</span>}
                </span>
                {current && <span className="cbx-app-here">{t('Here')}</span>}
            </a>
            {onStar !== null && (
                <button
                    type="button"
                    className={`cbx-app-star ${favorite ? 'is-on' : ''}`}
                    aria-pressed={favorite}
                    aria-label={favorite ? t('Remove {app} from favourites', { app: name }) : t('Add {app} to favourites', { app: name })}
                    title={favorite ? t('Remove from favourites') : t('Add to favourites')}
                    onClick={() => onStar(app)}
                >
                    <Star size={15} strokeWidth={1.8} aria-hidden />
                </button>
            )}
        </li>
    );
}

/** An app the organization does not have: its admission page, as an offer. */
function OfferRow({ app }: { app: ShellApp }) {
    const { t } = useShell();
    return (
        <li className="cbx-app-row">
            <a href={app.url} className="cbx-app is-elsewhere" data-app={app.key}>
                <AppIcon app={app} />
                <span className="cbx-app-text">
                    <span className="cbx-app-name">{shortName(app.name)}</span>
                    {app.purpose !== null && <span className="cbx-app-purpose">{app.purpose}</span>}
                </span>
                <span className="cbx-app-try">{t('Try')}</span>
            </a>
        </li>
    );
}

function matches(app: ShellApp, query: string): boolean {
    if (query === '') return true;
    return `${shortName(app.name)} ${app.name} ${app.purpose ?? ''}`.toLowerCase().includes(query);
}

/**
 * ↑ ↓ from the search field through every app link in reading order (favourites, the
 * organization's apps, the apps to get) and on to "All products"; ↑ from the first goes back to
 * the field. Enter in the field opens the first match. Home and End jump.
 */
function listKeys(event: KeyboardEvent<HTMLElement>, container: HTMLElement | null): void {
    if (container === null) return;
    const field = container.querySelector<HTMLInputElement>('.cbx-app-find input');
    const stops = Array.from(container.querySelectorAll<HTMLElement>('.cbx-app, .cbx-apps-all'));
    const active = document.activeElement as HTMLElement | null;
    const onField = active !== null && active === field;
    if (onField && event.key === 'Enter') {
        const first = container.querySelector<HTMLAnchorElement>('.cbx-app');
        if (first !== null) {
            event.preventDefault();
            first.click();
        }
        return;
    }
    const index = active === null ? -1 : stops.indexOf(active);
    if (!onField && index < 0) return;
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = onField ? stops[0] : stops[Math.min(stops.length - 1, index + 1)];
    else if (event.key === 'ArrowUp') next = onField ? undefined : index === 0 ? (field ?? undefined) : stops[index - 1];
    else if (event.key === 'Home' && !onField) next = stops[0];
    else if (event.key === 'End' && !onField) next = stops[stops.length - 1];
    else return;
    event.preventDefault();
    next?.focus();
}

/**
 * The app switcher (§9): a search field over the organization's apps, favourites first, and the
 * apps it can get ("Get more apps", each to its admission page in the same organization). On the
 * desktop the apps to get sit in a column of their own beside the list; in the phone's sheet they
 * follow it. Favourites need the host's `appFavorites`; without it there are no stars.
 */
export function AppGrid({ autoFocus = true }: { autoFocus?: boolean }) {
    const { shell, t, mobile, appFavorites } = useShell();
    const [state, retry] = useShellCatalog(shell.apps.catalogUrl, true);
    const [query, setQuery] = useState('');
    const box = useRef<HTMLDivElement>(null);
    const field = useRef<HTMLInputElement>(null);
    const organization = shell.context.levels[0]?.current.name;

    useEffect(() => {
        if (autoFocus && state.status === 'ready') field.current?.focus();
    }, [state.status, autoFocus]);

    const needle = query.trim().toLowerCase();
    const apps = state.status === 'ready' ? state.apps : [];
    const owned = apps.filter(app => app.inOrganization);
    const favoriteKeys = appFavorites?.keys ?? [];
    const favorites = favoriteKeys.map(key => owned.find(app => app.key === key)).filter((app): app is ShellApp => app !== undefined && matches(app, needle));
    const mine = owned.filter(app => !favoriteKeys.includes(app.key) && matches(app, needle));
    const more = apps.filter(app => !app.inOrganization && matches(app, needle));
    const anyMore = apps.some(app => !app.inOrganization);
    const onStar = appFavorites === undefined ? null : (app: ShellApp) => {
        appFavorites.onChange(favoriteKeys.includes(app.key) ? favoriteKeys.filter(key => key !== app.key) : [...favoriteKeys, app.key]);
    };
    const row = (app: ShellApp) => <AppRow key={app.key} app={app} current={app.key === shell.app.key} favorite={favoriteKeys.includes(app.key)} onStar={onStar} />;
    const yours = organization !== undefined ? t('Your apps in {organization}', { organization }) : t('Your apps');
    const side = !mobile && anyMore;

    const getMore = anyMore && (
        <section className="cbx-apps-more" aria-label={t('Get more apps')}>
            <h3 className="cbx-pane-heading">{t('Get more apps')}</h3>
            {organization !== undefined && <p className="cbx-apps-note">{t('Try them in {organization}.', { organization })}</p>}
            {more.length > 0 ? <ul className="cbx-apps">{more.map(app => <OfferRow key={app.key} app={app} />)}</ul> : <p className="cbx-apps-note">{t('No matches.')}</p>}
        </section>
    );

    return (
        <div className={`cbx-menu cbx-menu-apps ${side ? 'has-side' : ''}`} ref={box} onKeyDown={event => listKeys(event, box.current)}>
            {state.status === 'loading' && <p className="cbx-list-note" aria-live="polite">{t('Loading apps…')}</p>}
            {state.status === 'unavailable' && (
                <p className="cbx-list-note" role="alert">
                    {t('Apps could not be loaded.')} <button type="button" className="cbx-link" onClick={retry}>{t('Try again')}</button>
                </p>
            )}
            {state.status === 'signin_required' && (
                <p className="cbx-list-note" role="alert">
                    {t('Sign in again to see your apps.')} {state.href !== null && <a className="cbx-link" href={state.href}>{t('Sign in')}</a>}
                </p>
            )}
            {state.status === 'ready' && (
                <>
                    <label className="cbx-app-find">
                        <Search size={15} strokeWidth={1.8} aria-hidden />
                        <input ref={field} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Find app')} aria-label={t('Find app')} autoComplete="off" spellCheck={false} />
                    </label>
                    <div className="cbx-apps-body">
                        <div className="cbx-apps-main">
                            {favorites.length > 0 && (
                                <section aria-label={t('Favourites')}>
                                    <h3 className="cbx-pane-heading">{t('Favourites')}</h3>
                                    <ul className="cbx-apps">{favorites.map(row)}</ul>
                                </section>
                            )}
                            {(mine.length > 0 || favorites.length === 0) && (
                                <section aria-label={yours}>
                                    <h3 className="cbx-pane-heading">{yours}</h3>
                                    {mine.length > 0 && <ul className="cbx-apps">{mine.map(row)}</ul>}
                                    {mine.length === 0 && <p className="cbx-list-note">{needle === '' ? t('No apps available') : t('None of your apps match “{query}”.', { query: query.trim() })}</p>}
                                </section>
                            )}
                            {!side && getMore}
                        </div>
                        {side && <div className="cbx-apps-side">{getMore}</div>}
                    </div>
                </>
            )}
            <div className="cbx-pane-foot">
                <a className="cbx-row cbx-row-action cbx-apps-all" href={shell.apps.productsUrl ?? 'https://cbox.dk'} target="_blank" rel="noopener">
                    <span className="cbx-row-name">{t('All products')}</span>
                    <ArrowUpRight className="cbx-row-trail" size={14} strokeWidth={1.8} aria-hidden />
                </a>
            </div>
        </div>
    );
}

/** Forget the kept catalog (tests, sign-out). */
export function forgetShellCatalog(): void {
    kept = null;
}
