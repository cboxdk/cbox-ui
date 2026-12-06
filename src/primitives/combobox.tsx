import { useCboxLocalization } from '../context/localization';
import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type AriaAttributes,
    type ComponentType,
    type KeyboardEvent,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { matches } from '../shell/media';
import { revealInList } from '../shell/popover';
import { cn } from '../utils/cn';
import { useFieldControl } from './field';
import { panelContainer, useAnchoredPanel } from './floating';

/**
 * Combobox — the canonical select replacement for the Cbox suite.
 *
 * **Native `<select>` is forbidden.** It can't host avatars, can't
 * be searched, can't be styled into the design system, and on mobile
 * it pops the OS picker which breaks the visual contract. Combobox
 * solves all of that with a single primitive:
 *
 *   - Type-ahead filter on the search input (case-insensitive,
 *     matches label + secondary).
 *   - Keyboard contract: ArrowDown / ArrowUp move highlight, Enter
 *     selects, Escape closes, Home/End jump to bounds, Tab exits.
 *   - Optional avatar per option, optional secondary line.
 *   - Optional grouped sections with mono-tracked headers.
 *   - Optional footer link (eg "+ New environment").
 *   - Optional `onCreate`: a "Create “…”" row when what was typed matches
 *     no option, so a person makes the missing thing without leaving the form.
 *   - Empty-state copy when the filter excludes everything.
 *
 * The panel is portalled (into the Sheet it sits in, else `<body>`) and
 * placed against the trigger: never clipped by an `overflow: hidden`
 * parent, flipped above the trigger near the bottom of the screen, at
 * least 16rem wide so labels and the search field are not cut off.
 * Styled by `tokens/controls.css` (`cbx-ui-combo-*`), no Tailwind scan.
 *
 * Two modes:
 *   - Value mode (default): `value` + `onChange` — Combobox manages
 *     selection state, host treats it like a controlled input.
 *   - Navigation mode: items carry `href` and `LinkComponent` is
 *     supplied — clicking an item is a Link visit, not a state mutation.
 *
 * Both modes are URL/router-friendly. Value mode is for filter
 * controls; navigation mode is for context switchers (the Combobox
 * inside a ContextBar crumb is exactly this).
 */

export type ComboboxOption = {
    /** Stable key. Used as React key and for active-state matching. */
    value: string;
    /** Visible label — primary line. */
    label: string;
    /** Optional secondary line — slug, role, environment, hint. */
    secondary?: string;
    /** Optional leading icon (lucide-style — h-3.5 w-3.5). */
    icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
    /**
     * Optional avatar — image src OR `{initials,accent}` chip. When
     * the option carries an avatar, the trigger renders one too if
     * the option is the active selection.
     */
    avatar?: ComboboxAvatar;
    /** Disable selection of this option. */
    disabled?: boolean;
    /**
     * Hidden text added to the searchable haystack. Useful for
     * synonyms ("United States" should match "USA", "us"). Not
     * displayed.
     */
    keywords?: string[];
    /**
     * Optional href for navigation mode. When set + LinkComponent is
     * supplied, clicking the option navigates instead of mutating
     * value state.
     */
    href?: string;
};

export type ComboboxGroup = {
    /** Group heading — uppercase mono-tracked. Empty string hides the heading. */
    label: string;
    options: ComboboxOption[];
};

export type ComboboxAvatar = {
    initials?: string;
    accent?: string;
    src?: string;
};

type LinkComp = ComponentType<{
    href: string;
    prefetch?: boolean;
    className?: string;
    children: ReactNode;
}>;

type CommonProps = Pick<AriaAttributes, 'aria-describedby' | 'aria-invalid'> & {
    /** Options or grouped options. Pass an array of either shape. */
    items: ComboboxOption[] | ComboboxGroup[];
    /** Placeholder shown in the trigger when no value is selected. */
    placeholder?: string;
    /** Search input placeholder. */
    searchPlaceholder?: string;
    /** Empty-state copy when the filter matches nothing. */
    emptyText?: string;
    /** Optional footer link below the option list ("+ New X"). */
    footerLink?: {
        label: string;
        href: string;
    };
    /**
     * Offer to create what was typed when it matches no option's label
     * (case-insensitive). Called with the trimmed text; the panel closes
     * when it returns. Return a promise to keep the panel open with a
     * spinner until it settles (it stays open when it rejects). The host
     * selects the new item itself (`onChange` / its own state).
     */
    onCreate?: (query: string) => void | Promise<unknown>;
    /** The create row's text. Default "Create “{query}”", through the host's translator. */
    createLabel?: (query: string) => string;
    /**
     * Called with the search text as it is typed (and with "" when the panel closes), so the host
     * can search a list too long to hand over whole, such as on its server, and pass the matches
     * as `items`. The typed text still filters `items` here.
     */
    onQueryChange?: (query: string) => void;
    /** The host is fetching matches for the typed text: the empty state says so instead of `emptyText`. */
    searching?: boolean;
    /** Disable the entire combobox (greyed-out trigger). */
    disabled?: boolean;
    /** Required-field marker on the trigger. */
    required?: boolean;
    /** Aria-label for the trigger. */
    ariaLabel?: string;
    /** Trigger className override. Doesn't change padding/height. */
    triggerClassName?: string;
    /** Dropdown panel className override. */
    panelClassName?: string;
    /** Width policy for the trigger. Defaults to `auto` (intrinsic). */
    triggerWidth?: 'auto' | 'full';
    /**
     * Framework Link adapter for navigation-mode items + footer link.
     * If unset, navigation falls back to plain `<a>`.
     */
    LinkComponent?: LinkComp;
    /** ID for the trigger button (associate with a <Label htmlFor>). */
    id?: string;
    /** className for the outer wrapper. */
    className?: string;
};

type ValueModeProps = CommonProps & {
    /** Selected value or `null` when nothing is selected. */
    value: string | null;
    /** Called with the option's `value` when the user picks one. */
    onChange: (value: string) => void;
};

type NavModeProps = CommonProps & {
    /** Active value for highlight purposes. Optional in nav mode. */
    value?: string | null;
    /**
     * Omitted in nav mode. Items must carry `href`, and a
     * LinkComponent must be supplied for SPA navigation.
     */
    onChange?: never;
};

export type ComboboxProps = ValueModeProps | NavModeProps;

/** The create row's place in the keyboard list. Never a real option's value. */
const CREATE = '\u0000create';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Combobox(props: ComboboxProps) {
    const { t } = useCboxLocalization();
    const field = useFieldControl();
    const {
        items,
        placeholder = t('Select…'),
        searchPlaceholder = t('Search…'),
        emptyText = t('Nothing matches.'),
        footerLink,
        onCreate,
        createLabel,
        onQueryChange,
        searching = false,
        disabled = false,
        required = field.required ?? false,
        ariaLabel,
        triggerClassName,
        panelClassName,
        triggerWidth = 'auto',
        LinkComponent,
        id: idProp,
        className,
        value,
    } = props;

    const groups = useMemo(() => normaliseGroups(items), [items]);
    const flatOptions = useMemo(
        () => groups.flatMap((g) => g.options),
        [groups],
    );
    const activeOption = useMemo(
        () => (value !== null && value !== undefined
            ? flatOptions.find((opt) => opt.value === value)
            : null),
        [flatOptions, value],
    );

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    // Read through a ref so a host passing a fresh function each render does not re-run the effects.
    const onQueryChangeRef = useRef(onQueryChange);
    onQueryChangeRef.current = onQueryChange;
    const typedRef = useRef(false);
    const [highlightIndex, setHighlightIndex] = useState(-1);
    const [creating, setCreating] = useState(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const reactId = useId();
    const id = idProp ?? field.id ?? reactId;
    const listId = `${id}-listbox`;

    useAnchoredPanel(open, triggerRef, panelRef);

    // Filtered groups (preserves group structure for headings).
    const filteredGroups = useMemo(
        () => filterGroups(groups, query),
        [groups, query],
    );
    const filteredFlat = useMemo(
        () => filteredGroups.flatMap((g) => g.options),
        [filteredGroups],
    );

    const typed = query.trim();
    const createOption = useMemo<ComboboxOption | null>(() => {
        if (onCreate === undefined || typed === '') return null;
        const lower = typed.toLowerCase();
        if (flatOptions.some((opt) => opt.label.toLowerCase() === lower)) return null;
        return { value: CREATE, label: createLabel?.(typed) ?? t('Create “{query}”', { query: typed }) };
    }, [onCreate, typed, flatOptions, createLabel, t]);

    // What the arrow keys walk: the matching options, then the create row.
    const navList = useMemo(
        () => (createOption !== null ? [...filteredFlat, createOption] : filteredFlat),
        [filteredFlat, createOption],
    );

    // Reset highlight when filter changes — first non-disabled row.
    useEffect(() => {
        if (! open) return;
        setHighlightIndex(navList.findIndex((opt) => opt.disabled !== true));
    }, [navList, open]);

    // Focus the search input as the panel mounts, before paint, so no typed key is lost. Not on
    // touch: a focused field opens the keyboard over the list; a tap on the field opens it when wanted.
    useIsoLayoutEffect(() => {
        if (open) {
            if (! matches('(pointer: coarse)')) inputRef.current?.focus({ preventScroll: true });
            return;
        }
        setQuery('');
        setCreating(false);
        // Closing ends a search: the host goes back to its first page. Not at mount, when nothing was typed.
        if (typedRef.current) {
            typedRef.current = false;
            onQueryChangeRef.current?.('');
        }
    }, [open]);

    // Click-outside close. The panel is portalled, so it is checked on its own.
    useEffect(() => {
        if (! open) return;

        function onPointerDown(event: PointerEvent): void {
            const target = event.target as Node;
            if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
            setOpen(false);
        }

        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
    }, [open]);

    const runCreate = useCallback(async () => {
        if (onCreate === undefined || creating || typed === '') return;
        const result = onCreate(typed);
        if (result !== undefined && typeof (result as Promise<unknown>).then === 'function') {
            setCreating(true);
            try {
                await result;
            } catch {
                setCreating(false);
                return;
            }
        }
        triggerRef.current?.focus();
        setOpen(false);
    }, [onCreate, creating, typed]);

    const onSelectOption = useCallback(
        (opt: ComboboxOption) => {
            if (opt.disabled === true) return;
            if (opt.value === CREATE) {
                void runCreate();
                return;
            }

            if (
                opt.href !== undefined &&
                LinkComponent !== undefined &&
                props.onChange === undefined
            ) {
                // Navigation mode — Link handles it; just close.
                setOpen(false);
                return;
            }

            if (props.onChange !== undefined) {
                triggerRef.current?.focus();
                props.onChange(opt.value);
            }
            setOpen(false);
        },
        [LinkComponent, props, runCreate],
    );

    const moveTo = useCallback(
        (index: number) => {
            setHighlightIndex(index);
            if (index >= 0) revealInList(`${listId}-${index}`);
        },
        [listId],
    );

    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                moveTo(nextEnabledIndex(navList, highlightIndex, event.key === 'ArrowDown' ? 1 : -1));
                return;
            }
            if (event.key === 'Home') {
                event.preventDefault();
                moveTo(navList.findIndex((o) => o.disabled !== true));
                return;
            }
            if (event.key === 'End') {
                event.preventDefault();
                let last = -1;
                for (let i = 0; i < navList.length; i++) {
                    if (navList[i]?.disabled !== true) last = i;
                }
                moveTo(last);
                return;
            }
            if (event.key === 'Enter') {
                if (highlightIndex >= 0) {
                    event.preventDefault();
                    const opt = navList[highlightIndex];
                    if (opt !== undefined) {
                        onSelectOption(opt);
                    }
                }
                return;
            }
            if (event.key === 'Tab') {
                // Tab leaves from the trigger, so focus goes on to the next field (and a sheet's
                // focus trap sees a focused element it knows).
                triggerRef.current?.focus();
                setOpen(false);
                return;
            }
        },
        [navList, highlightIndex, onSelectOption, moveTo],
    );

    const rowProps = {
        listId,
        flatOptions: filteredFlat,
        highlightIndex,
        activeValue: value ?? null,
        LinkComponent,
        onSelect: onSelectOption,
        onHover: setHighlightIndex,
    };

    const panel = open && typeof document !== 'undefined'
        ? createPortal(
            <div
                ref={panelRef}
                className={cn('cbx-ui-combo-panel', panelClassName)}
                data-cbx-scroll-layer=""
            >
                <div className="cbx-ui-combo-search-row">
                    <SearchIcon />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            typedRef.current = true;
                            onQueryChange?.(e.target.value);
                        }}
                        onKeyDown={onKeyDown}
                        placeholder={searchPlaceholder}
                        className="cbx-ui-combo-search"
                        aria-label={searchPlaceholder}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        aria-activedescendant={
                            highlightIndex >= 0
                                ? `${listId}-${highlightIndex}`
                                : undefined
                        }
                    />
                </div>

                {navList.length === 0 ? (
                    <p className="cbx-ui-combo-empty" role="status">
                        {searching ? t('Searching…') : emptyText}
                    </p>
                ) : null}
                <ul
                    id={listId}
                    role="listbox"
                    aria-label={ariaLabel ?? placeholder}
                    className="cbx-ui-combo-list"
                    hidden={navList.length === 0}
                >
                    {filteredGroups.map((group, groupIndex) => (
                        <OptionGroup
                            key={group.label || `group-${groupIndex}`}
                            group={group}
                            {...rowProps}
                        />
                    ))}
                    {createOption !== null ? (
                        <OptionRow
                            opt={createOption}
                            index={filteredFlat.length}
                            {...rowProps}
                            busy={creating}
                        />
                    ) : null}
                </ul>

                {footerLink !== undefined ? (
                    <FooterLink
                        label={footerLink.label}
                        href={footerLink.href}
                        LinkComponent={LinkComponent}
                        onAfterClick={() => setOpen(false)}
                    />
                ) : null}
            </div>,
            panelContainer(containerRef.current),
        )
        : null;

    return (
        <div
            ref={containerRef}
            className={cn('cbx-ui-combo', triggerWidth === 'full' && 'cbx-ui-combo--full', className)}
            onKeyDown={(event) => {
                if (open && event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                    triggerRef.current?.focus();
                }
            }}
        >
            <button
                ref={triggerRef}
                id={id}
                type="button"
                role="combobox"
                disabled={disabled}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-controls={open ? listId : undefined}
                aria-required={required}
                aria-label={ariaLabel}
                aria-describedby={props['aria-describedby'] ?? field['aria-describedby']}
                aria-invalid={props['aria-invalid'] ?? field['aria-invalid']}
                onClick={() => setOpen((v) => ! v)}
                className={cn('cbx-ui-combo-trigger', triggerClassName)}
            >
                {activeOption?.avatar !== undefined ? (
                    <ComboboxAvatarChip
                        avatar={activeOption.avatar}
                        fallbackLabel={activeOption.label}
                    />
                ) : activeOption?.icon !== undefined ? (
                    <activeOption.icon
                        className="cbx-ui-combo-icon"
                        strokeWidth={1.7}
                    />
                ) : null}
                <span
                    className={cn(
                        'cbx-ui-combo-value',
                        (activeOption === null || activeOption === undefined) && 'is-placeholder',
                    )}
                >
                    {activeOption !== null && activeOption !== undefined
                        ? activeOption.label
                        : placeholder}
                </span>
                <Chevron />
            </button>
            {panel}
        </div>
    );
}

type RowProps = {
    listId: string;
    flatOptions: ComboboxOption[];
    highlightIndex: number;
    activeValue: string | null;
    LinkComponent?: LinkComp | undefined;
    onSelect: (opt: ComboboxOption) => void;
    onHover: (idx: number) => void;
};

/** A group of option rows, under its heading when it has one. Shared with TagInput. */
export function OptionGroup({ group, ...rowProps }: RowProps & { group: ComboboxGroup }) {
    if (group.options.length === 0) return null;
    const rows = group.options.map((opt) => (
        <OptionRow
            key={opt.value}
            opt={opt}
            index={rowProps.flatOptions.indexOf(opt)}
            {...rowProps}
        />
    ));
    if (group.label === '') return <>{rows}</>;
    const headingId = `${rowProps.listId}-g-${rowProps.flatOptions.indexOf(group.options[0]!)}`;
    return (
        <li role="presentation">
            <div id={headingId} className="cbx-ui-combo-group" aria-hidden="true">
                {group.label}
            </div>
            <ul role="group" aria-labelledby={headingId} className="cbx-ui-combo-grouplist">
                {rows}
            </ul>
        </li>
    );
}

/**
 * One row. The `option` role sits on the button or link itself (the list item is presentation),
 * so there is no interactive element nested in an option.
 */
export function OptionRow({
    opt,
    index,
    listId,
    highlightIndex,
    activeValue,
    LinkComponent,
    onSelect,
    onHover,
    busy = false,
}: RowProps & { opt: ComboboxOption; index: number; busy?: boolean }) {
    const isCreate = opt.value === CREATE;
    const isActive = ! isCreate && opt.value === activeValue;
    const common = {
        id: `${listId}-${index}`,
        role: 'option',
        'aria-selected': isActive,
        'aria-disabled': opt.disabled === true || undefined,
        'aria-busy': busy || undefined,
        tabIndex: -1,
        'data-highlighted': index === highlightIndex ? '' : undefined,
        'data-active': isActive ? '' : undefined,
        className: cn('cbx-ui-combo-option', isCreate && 'cbx-ui-combo-create'),
        onMouseEnter: () => onHover(index),
    } as const;

    const inner = (
        <>
            {isCreate ? (
                busy ? <span className="cbx-ui-spinner cbx-ui-combo-icon" aria-hidden="true" /> : <Plus />
            ) : opt.avatar !== undefined ? (
                <ComboboxAvatarChip avatar={opt.avatar} fallbackLabel={opt.label} />
            ) : opt.icon !== undefined ? (
                <opt.icon className="cbx-ui-combo-icon" strokeWidth={1.7} />
            ) : null}
            <span className="cbx-ui-combo-text">
                <span className="cbx-ui-combo-label">{opt.label}</span>
                {opt.secondary !== undefined ? (
                    <span className="cbx-ui-combo-secondary">{opt.secondary}</span>
                ) : null}
            </span>
            {isActive ? <Check /> : null}
        </>
    );

    if (opt.href !== undefined && LinkComponent !== undefined) {
        // A router Link does not pass ARIA through on every framework, so the row wraps it.
        const { tabIndex: _unused, ...row } = common;
        return (
            <li {...row} className={cn(common.className, 'cbx-ui-combo-linkrow')}>
                <LinkComponent href={opt.href} prefetch className="cbx-ui-combo-link">
                    {inner}
                </LinkComponent>
            </li>
        );
    }

    return (
        <li role="presentation">
            <button
                type="button"
                {...common}
                disabled={opt.disabled === true}
                onClick={() => onSelect(opt)}
            >
                {inner}
            </button>
        </li>
    );
}

function FooterLink({
    label,
    href,
    LinkComponent,
    onAfterClick,
}: {
    label: string;
    href: string;
    LinkComponent: LinkComp | undefined;
    onAfterClick: () => void;
}) {
    const className = 'cbx-ui-combo-footer';

    if (LinkComponent !== undefined) {
        return (
            <LinkComponent
                href={href}
                prefetch
                className={className}
            >
                <Plus />
                <span>{label}</span>
            </LinkComponent>
        );
    }

    return (
        <a
            href={href}
            className={className}
            onClick={onAfterClick}
        >
            <Plus />
            <span>{label}</span>
        </a>
    );
}

function ComboboxAvatarChip({
    avatar,
    fallbackLabel,
}: {
    avatar: ComboboxAvatar;
    fallbackLabel: string;
}) {
    const initials = avatar.initials ?? deriveInitials(fallbackLabel);
    const style =
        avatar.src === undefined && avatar.accent !== undefined
            ? { backgroundColor: avatar.accent, color: '#fff' }
            : undefined;

    if (avatar.src !== undefined) {
        return (
            <img
                src={avatar.src}
                alt=""
                className="cbx-ui-combo-avatar"
                loading="lazy"
            />
        );
    }

    return (
        <span
            style={style}
            className={cn('cbx-ui-combo-avatar', avatar.accent === undefined && 'is-initials')}
        >
            {initials}
        </span>
    );
}

function deriveInitials(label: string): string {
    const parts = label.trim().split(/\s+/);
    if (parts.length >= 2) {
        return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
    }
    return (label.slice(0, 2) || '?').toUpperCase();
}

function normaliseGroups(
    items: ComboboxOption[] | ComboboxGroup[],
): ComboboxGroup[] {
    if (items.length === 0) return [];
    const first = items[0];
    if (first !== undefined && 'options' in first) {
        return items as ComboboxGroup[];
    }
    return [{ label: '', options: items as ComboboxOption[] }];
}

function filterGroups(
    groups: ComboboxGroup[],
    query: string,
): ComboboxGroup[] {
    const q = query.trim().toLowerCase();
    if (q === '') return groups;

    return groups
        .map((group) => ({
            label: group.label,
            options: group.options.filter((opt) => matchesQuery(opt, q)),
        }))
        .filter((group) => group.options.length > 0);
}

/** Whether `option` matches the lower-cased, trimmed query `q`. Shared with TagInput. */
export function matchesQuery(option: ComboboxOption, q: string): boolean {
    const haystack = [
        option.label,
        option.secondary ?? '',
        ...(option.keywords ?? []),
    ]
        .join(' ')
        .toLowerCase();

    return haystack.includes(q);
}

/** The next enabled row from `current` in `direction`, wrapping. Shared with TagInput. */
export function nextEnabledIndex(
    options: ComboboxOption[],
    current: number,
    direction: 1 | -1,
): number {
    const total = options.length;
    if (total === 0) return -1;

    let i = current < 0 && direction === -1 ? 0 : current;
    for (let step = 0; step < total; step++) {
        i = (i + direction + total) % total;
        const opt = options[i];
        if (opt !== undefined && opt.disabled !== true) {
            return i;
        }
    }
    return -1;
}

/** The value of the create row in a list built by `OptionRow` (TagInput's "Add “…”"). */
export const CREATE_ROW = CREATE;

function Chevron() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="cbx-ui-combo-chevron"
        >
            <path d="m3.5 5.5 3.5 3.5 3.5-3.5" />
        </svg>
    );
}

function Check() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cbx-ui-combo-check"
            aria-hidden
        >
            <path d="m3 7.5 2.5 2.5L11 4.5" />
        </svg>
    );
}

function Plus() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cbx-ui-combo-icon"
            aria-hidden
        >
            <path d="M6 2v8M2 6h8" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cbx-ui-combo-search-icon"
            aria-hidden
        >
            <circle cx="6" cy="6" r="4.25" />
            <path d="m11.5 11.5-2.5-2.5" />
        </svg>
    );
}
