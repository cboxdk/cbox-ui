import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type AriaAttributes, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useCboxLocalization } from '../context/localization';
import { cn } from '../utils/cn';
import { useFieldControl } from './field';
import { panelContainer, useAnchoredPanel } from './floating';

/**
 * DatePicker — the Cbox date field. The browser's `<input type="date">` looks different in every
 * browser, cannot be styled to the tokens and on a phone opens an OS wheel; this is a 36px trigger
 * like the Combobox and a month calendar in a portalled panel placed by `floating.ts`.
 *
 * The value is a calendar day as `YYYY-MM-DD` (or `null`), never a timestamp, so no time zone can
 * move it. Month and weekday names, the trigger's format and the first day of the week come from
 * the host's locale (`CboxLocalizationProvider`); the few words go through its translator.
 *
 * Keyboard (the WAI-ARIA date picker dialog): the arrows move a day or a week, Page Up/Down a
 * month (with Shift a year), Home/End the start or end of the week, Enter or Space picks the day,
 * Escape closes and returns focus to the trigger. Focus moves into the calendar only with a fine
 * pointer or the keyboard, so a phone does not jump.
 */
export type DatePickerProps = Pick<AriaAttributes, 'aria-describedby' | 'aria-invalid'> & {
    /** The picked day as `YYYY-MM-DD`, or `null`. */
    value: string | null;
    /** Called with the picked day, or `null` when cleared. */
    onChange: (value: string | null) => void;
    /** The earliest day that can be picked, `YYYY-MM-DD`. */
    min?: string;
    /** The latest day that can be picked, `YYYY-MM-DD`. */
    max?: string;
    /** Shown in the trigger without a value. Default "Pick a date". */
    placeholder?: string;
    /** Offer "Clear" in the panel. Default true; ignored when `required`. */
    clearable?: boolean;
    /** Quick picks under the calendar, such as "Tomorrow" or "In a week". */
    presets?: { label: string; value: string }[];
    disabled?: boolean;
    required?: boolean;
    ariaLabel?: string;
    /** Width policy for the trigger. Defaults to `auto` (intrinsic). */
    triggerWidth?: 'auto' | 'full';
    id?: string;
    className?: string;
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function DatePicker(props: DatePickerProps) {
    const { locale, t } = useCboxLocalization();
    const field = useFieldControl();
    const {
        value,
        onChange,
        min,
        max,
        placeholder = t('Pick a date'),
        clearable = true,
        presets = [],
        disabled = false,
        required = field.required ?? false,
        ariaLabel,
        triggerWidth = 'auto',
        className,
    } = props;

    const reactId = useId();
    const id = props.id ?? field.id ?? reactId;
    const gridLabelId = `${id}-month`;
    const picked = isDay(value) ? value : null;

    const [open, setOpen] = useState(false);
    const [focused, setFocused] = useState<string>(() => clampDay(picked ?? today(), min, max));
    /** Whether focus belongs in the grid: opened from the keyboard or with a mouse, never by a tap. */
    const moveFocus = useRef(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const gridRef = useRef<HTMLTableElement | null>(null);

    useAnchoredPanel(open, triggerRef, panelRef, undefined, true);

    const formats = useMemo(() => formatsFor(locale), [locale]);
    const firstDay = useMemo(() => firstDayOfWeek(locale), [locale]);
    const month = focused.slice(0, 7);
    const weeks = useMemo(() => monthGrid(month, firstDay), [month, firstDay]);

    const openPanel = useCallback((viaKeyboard: boolean) => {
        setFocused(clampDay(picked ?? today(), min, max));
        moveFocus.current = viaKeyboard || finePointer();
        setOpen(true);
    }, [picked, min, max]);

    const close = useCallback((refocus: boolean) => {
        setOpen(false);
        if (refocus) triggerRef.current?.focus();
    }, []);

    // Keep the focused day's button focused as it moves, when focus belongs in the grid.
    useIsoLayoutEffect(() => {
        if (!open || !moveFocus.current) return;
        gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)?.focus({ preventScroll: true });
    }, [open, focused]);

    // Click-outside close. The panel is portalled, so it is checked on its own.
    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: PointerEvent): void {
            const target = event.target as Node;
            if (containerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
            setOpen(false);
        }
        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
    }, [open]);

    const choose = useCallback((day: string | null) => {
        onChange(day);
        close(true);
    }, [onChange, close]);

    const move = useCallback((day: string) => {
        moveFocus.current = true;
        setFocused(clampDay(day, min, max));
    }, [min, max]);

    const onGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
        const keys: Record<string, () => string> = {
            ArrowLeft: () => addDays(focused, -1),
            ArrowRight: () => addDays(focused, 1),
            ArrowUp: () => addDays(focused, -7),
            ArrowDown: () => addDays(focused, 7),
            PageUp: () => addMonths(focused, event.shiftKey ? -12 : -1),
            PageDown: () => addMonths(focused, event.shiftKey ? 12 : 1),
            Home: () => addDays(focused, -((weekday(focused) - firstDay + 7) % 7)),
            End: () => addDays(focused, 6 - ((weekday(focused) - firstDay + 7) % 7)),
        };
        const next = keys[event.key];
        if (next !== undefined) {
            event.preventDefault();
            move(next());
        }
    };

    const canPick = (day: string) => (min === undefined || day >= min) && (max === undefined || day <= max);
    const prevMonth = addMonths(`${month}-01`, -1);
    const nextMonth = addMonths(`${month}-01`, 1);
    const canPrev = min === undefined || lastOfMonth(prevMonth) >= min;
    const canNext = max === undefined || `${nextMonth.slice(0, 7)}-01` <= max;
    const todayDay = today();

    const panel = open && typeof document !== 'undefined'
        ? createPortal(
            <div
                ref={panelRef}
                className="cbx-ui-combo-panel cbx-ui-date-panel"
                role="dialog"
                aria-modal="false"
                aria-labelledby={gridLabelId}
                data-cbx-scroll-layer=""
                onBlur={(event) => {
                    // Tab out of the panel closes it, like the Combobox.
                    const next = event.relatedTarget as Node | null;
                    if (next !== null && !panelRef.current?.contains(next) && !containerRef.current?.contains(next)) setOpen(false);
                }}
            >
                <div className="cbx-ui-date-head">
                    <button type="button" className="cbx-ui-date-nav" aria-label={t('Previous month')} disabled={!canPrev}
                        onClick={() => setFocused(clampDay(addMonths(focused, -1), min, max))}>
                        <Arrow direction="left" />
                    </button>
                    <span id={gridLabelId} className="cbx-ui-date-month" aria-live="polite">{formats.month.format(toDate(`${month}-01`))}</span>
                    <button type="button" className="cbx-ui-date-nav" aria-label={t('Next month')} disabled={!canNext}
                        onClick={() => setFocused(clampDay(addMonths(focused, 1), min, max))}>
                        <Arrow direction="right" />
                    </button>
                </div>
                <table ref={gridRef} role="grid" className="cbx-ui-date-grid" aria-labelledby={gridLabelId} onKeyDown={onGridKeyDown}>
                    <thead>
                        <tr>
                            {weeks[0]?.map((day) => (
                                <th key={day} scope="col" abbr={formats.weekdayLong.format(toDate(day))}>
                                    {formats.weekday.format(toDate(day))}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {weeks.map((week) => (
                            <tr key={week[0]}>
                                {week.map((day) => {
                                    const outside = day.slice(0, 7) !== month;
                                    const selected = day === picked;
                                    return (
                                        <td key={day} role="gridcell" aria-selected={selected || undefined}>
                                            <button
                                                type="button"
                                                className="cbx-ui-date-day"
                                                data-day={day}
                                                data-outside={outside || undefined}
                                                data-today={day === todayDay || undefined}
                                                data-selected={selected || undefined}
                                                tabIndex={day === focused ? 0 : -1}
                                                disabled={!canPick(day)}
                                                aria-label={formats.full.format(toDate(day))}
                                                aria-current={day === todayDay ? 'date' : undefined}
                                                onClick={() => choose(day)}
                                            >
                                                {Number(day.slice(8))}
                                            </button>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="cbx-ui-date-foot">
                    {canPick(todayDay) && <button type="button" className="cbx-ui-date-chip" onClick={() => choose(todayDay)}>{t('Today')}</button>}
                    {presets.filter((preset) => isDay(preset.value) && canPick(preset.value)).map((preset) => (
                        <button key={preset.label} type="button" className="cbx-ui-date-chip" onClick={() => choose(preset.value)}>{preset.label}</button>
                    ))}
                    {clearable && !required && picked !== null && (
                        <button type="button" className="cbx-ui-date-chip cbx-ui-date-clear" onClick={() => choose(null)}>{t('Clear')}</button>
                    )}
                </div>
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
                    close(true);
                }
            }}
        >
            <button
                ref={triggerRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-required={required}
                aria-label={ariaLabel !== undefined ? (picked !== null ? `${ariaLabel}: ${formats.full.format(toDate(picked))}` : ariaLabel) : undefined}
                aria-describedby={props['aria-describedby'] ?? field['aria-describedby']}
                aria-invalid={props['aria-invalid'] ?? field['aria-invalid']}
                className="cbx-ui-combo-trigger cbx-ui-date-trigger"
                onClick={(event) => (open ? close(false) : openPanel(event.detail === 0))}
                onKeyDown={(event) => {
                    if (!open && event.key === 'ArrowDown') {
                        event.preventDefault();
                        openPanel(true);
                    }
                }}
            >
                <CalendarIcon />
                <span className={cn('cbx-ui-combo-value', picked === null && 'is-placeholder')}>
                    {picked !== null ? formats.short.format(toDate(picked)) : placeholder}
                </span>
            </button>
            {panel}
        </div>
    );
}

/* ── Days as `YYYY-MM-DD`, computed in UTC so no zone or daylight saving moves them. ── */

function isDay(value: string | null | undefined): value is string {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toDate(value).getTime());
}

function toDate(day: string): Date {
    return new Date(`${day}T00:00:00Z`);
}

function fromDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

/** Today in the viewer's own zone. */
function today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function addDays(day: string, days: number): string {
    const date = toDate(day);
    date.setUTCDate(date.getUTCDate() + days);
    return fromDate(date);
}

/** The same day in another month, held to that month's last day (31 January + 1 month is 28 or 29 February). */
function addMonths(day: string, months: number): string {
    const date = toDate(day);
    const wanted = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(wanted, last));
    return fromDate(date);
}

function lastOfMonth(day: string): string {
    const date = toDate(day);
    return fromDate(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)));
}

/** 0 is Sunday, as `Date#getUTCDay`. */
function weekday(day: string): number {
    return toDate(day).getUTCDay();
}

function clampDay(day: string, min?: string, max?: string): string {
    if (min !== undefined && isDay(min) && day < min) return min;
    if (max !== undefined && isDay(max) && day > max) return max;
    return day;
}

/** Six weeks starting on the locale's first day, so the panel never changes height between months. */
function monthGrid(month: string, firstDay: number): string[][] {
    const first = `${month}-01`;
    const start = addDays(first, -((weekday(first) - firstDay + 7) % 7));
    return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
}

/**
 * The locale's first day of the week (0 Sunday … 6 Saturday). A bare language such as `en` names
 * no country, and `Intl` would fill in the United States and start on Sunday; it gets the ISO week,
 * Monday. A locale with a region follows `Intl.Locale` week info where the engine has it.
 */
export function firstDayOfWeek(locale: string): number {
    try {
        const tag = new Intl.Locale(locale.replace('_', '-')) as Intl.Locale & {
            getWeekInfo?: () => { firstDay: number };
            weekInfo?: { firstDay: number };
        };
        if (tag.region === undefined) return 1;
        const info = tag.getWeekInfo?.() ?? tag.weekInfo;
        if (info !== undefined) return info.firstDay % 7;
        const region = tag.maximize().region;
        return region !== undefined && SUNDAY_FIRST.has(region) ? 0 : 1;
    } catch {
        return 1;
    }
}

/** Regions whose week starts on Sunday, for engines without week info. */
const SUNDAY_FIRST = new Set(['US', 'CA', 'MX', 'BR', 'JP', 'KR', 'TW', 'HK', 'IL', 'PH', 'AU', 'ZA', 'IN', 'SA']);

function formatsFor(locale: string) {
    const make = (options: Intl.DateTimeFormatOptions) => {
        try {
            return new Intl.DateTimeFormat(locale.replace('_', '-') || undefined, { ...options, timeZone: 'UTC' });
        } catch {
            return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' });
        }
    };
    return {
        short: make({ day: 'numeric', month: 'short', year: 'numeric' }),
        full: make({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        month: make({ month: 'long', year: 'numeric' }),
        weekday: make({ weekday: 'narrow' }),
        weekdayLong: make({ weekday: 'long' }),
    };
}

function finePointer(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches === true;
}

function CalendarIcon() {
    return (
        <svg className="cbx-ui-combo-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
            <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
        </svg>
    );
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
    return (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={direction === 'left' ? 'M8.5 3.5 5 7l3.5 3.5' : 'M5.5 3.5 9 7l-3.5 3.5'} />
        </svg>
    );
}
