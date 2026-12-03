import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type AriaAttributes, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useCboxLocalization } from '../context/localization';
import { revealInList } from '../shell/popover';
import { cn } from '../utils/cn';
import { DatePicker } from './date-picker';
import { useFieldControl } from './field';
import { panelContainer, useAnchoredPanel } from './floating';

/**
 * TimePicker — a time of day as `HH:MM` (24-hour, or `null`), in place of `<input type="time">`.
 * The Combobox's trigger and a panel with a field to type in and the times at `step` minutes to
 * pick from. Typing understands how people write a time ("930", "9.30", "21:30", "9pm", "9:30 am");
 * Enter takes what was typed even off the step, and the list follows it. Shown on a 24-hour clock
 * unless `hourCycle="h12"` asks for AM/PM; always stored in 24-hour.
 */
export type TimePickerProps = Pick<AriaAttributes, 'aria-describedby' | 'aria-invalid'> & {
    /** The time as `HH:MM`, or `null`. */
    value: string | null;
    onChange: (value: string | null) => void;
    /** Minutes between the times in the list. Default 15. */
    step?: number;
    /** `h23` shows 21:30 (default), `h12` shows 9:30 PM. Typing understands both either way. */
    hourCycle?: HourCycle;
    /** The earliest time, `HH:MM`. */
    min?: string;
    /** The latest time, `HH:MM`. */
    max?: string;
    /** Shown in the trigger without a value. Default "Pick a time". */
    placeholder?: string;
    /** Offer "Clear" in the panel. Default true; ignored when `required`. */
    clearable?: boolean;
    disabled?: boolean;
    required?: boolean;
    ariaLabel?: string;
    triggerWidth?: 'auto' | 'full';
    id?: string;
    className?: string;
};

export type HourCycle = 'h23' | 'h12';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function TimePicker(props: TimePickerProps) {
    const { locale, t } = useCboxLocalization();
    const field = useFieldControl();
    const {
        value,
        onChange,
        step = 15,
        hourCycle = 'h23',
        min,
        max,
        placeholder = t('Pick a time'),
        clearable = true,
        disabled = false,
        required = field.required ?? false,
        ariaLabel,
        triggerWidth = 'auto',
        className,
    } = props;

    const reactId = useId();
    const id = props.id ?? field.id ?? reactId;
    const listId = `${id}-times`;
    const picked = parseTime(value ?? '');
    const format = useMemo(() => timeFormat(locale, hourCycle), [locale, hourCycle]);

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlight, setHighlight] = useState(-1);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const typedFocus = useRef(false);

    useAnchoredPanel(open, triggerRef, panelRef, undefined, true);

    const times = useMemo(() => {
        const every = Math.max(1, Math.min(720, Math.round(step)));
        return Array.from({ length: Math.ceil(1440 / every) }, (_, i) => fromMinutes(i * every));
    }, [step]);
    const allowed = useCallback((time: string) => (min === undefined || time >= min) && (max === undefined || time <= max), [min, max]);

    const typed = query.trim() === '' ? null : parseTime(query);
    const refused = query.trim() !== '' && (typed === null || !allowed(typed));
    /** Where the list points: what was typed (the first time at or after it), else the picked time. */
    const anchor = typed ?? picked;

    useEffect(() => {
        if (!open) return;
        const at = anchor === null ? times.findIndex(allowed) : times.findIndex((time) => time >= anchor && allowed(time));
        setHighlight(at);
        if (at >= 0) requestAnimationFrame(() => centerInList(`${listId}-${at}`));
    }, [open, anchor, times, allowed, listId]);

    useIsoLayoutEffect(() => {
        if (open) {
            if (typedFocus.current || finePointer()) inputRef.current?.focus({ preventScroll: true });
            return;
        }
        setQuery('');
    }, [open]);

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

    const choose = useCallback((time: string | null) => {
        onChange(time);
        setOpen(false);
        triggerRef.current?.focus();
    }, [onChange]);

    const move = (to: number) => {
        setHighlight(to);
        if (to >= 0) revealInList(`${listId}-${to}`);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            let next = highlight;
            do next += direction; while (next >= 0 && next < times.length && !allowed(times[next] ?? ''));
            if (next >= 0 && next < times.length) move(next);
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            if (typed !== null && allowed(typed)) choose(typed);
            else if (query.trim() === '' && highlight >= 0 && times[highlight] !== undefined) choose(times[highlight] ?? null);
            return;
        }
        if (event.key === 'Tab') {
            triggerRef.current?.focus();
            setOpen(false);
        }
    };

    const panel = open && typeof document !== 'undefined'
        ? createPortal(
            <div ref={panelRef} className="cbx-ui-combo-panel cbx-ui-time-panel" data-cbx-scroll-layer="">
                <div className="cbx-ui-combo-search-row">
                    <ClockIcon className="cbx-ui-combo-search-icon" />
                    <input
                        ref={inputRef}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={onKeyDown}
                        placeholder={t('Type a time')}
                        aria-label={t('Type a time')}
                        aria-invalid={refused || undefined}
                        aria-controls={listId}
                        aria-activedescendant={highlight >= 0 && query.trim() === '' ? `${listId}-${highlight}` : undefined}
                        className="cbx-ui-combo-search"
                    />
                </div>
                {refused ? (
                    <p className="cbx-ui-combo-note" role="status">
                        {typed === null ? t('Not a time. Try 9:30 or 21:30.') : t('Outside the times allowed here.')}
                    </p>
                ) : typed !== null ? (
                    <button type="button" className="cbx-ui-time-typed" onClick={() => choose(typed)}>
                        {t('Use {time}', { time: format.format(asDate(typed)) })}
                        <kbd>↵</kbd>
                    </button>
                ) : null}
                <ul id={listId} role="listbox" aria-label={ariaLabel ?? placeholder} className="cbx-ui-combo-list cbx-ui-time-list">
                    {times.map((time, index) => (
                        <li
                            key={time}
                            id={`${listId}-${index}`}
                            role="option"
                            tabIndex={-1}
                            aria-selected={time === picked}
                            aria-disabled={!allowed(time) || undefined}
                            data-highlighted={index === highlight ? '' : undefined}
                            data-active={time === picked ? '' : undefined}
                            className="cbx-ui-combo-option"
                            onMouseEnter={() => setHighlight(index)}
                            onClick={() => allowed(time) && choose(time)}
                        >
                            <span className="cbx-ui-combo-label">{format.format(asDate(time))}</span>
                        </li>
                    ))}
                </ul>
                {clearable && !required && picked !== null && (
                    <div className="cbx-ui-date-foot">
                        <button type="button" className="cbx-ui-date-chip cbx-ui-date-clear" onClick={() => choose(null)}>{t('Clear')}</button>
                    </div>
                )}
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
                disabled={disabled}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-required={required}
                aria-label={ariaLabel !== undefined ? (picked !== null ? `${ariaLabel}: ${format.format(asDate(picked))}` : ariaLabel) : undefined}
                aria-describedby={props['aria-describedby'] ?? field['aria-describedby']}
                aria-invalid={props['aria-invalid'] ?? field['aria-invalid']}
                className="cbx-ui-combo-trigger cbx-ui-time-trigger"
                onClick={(event) => {
                    typedFocus.current = event.detail === 0;
                    setOpen((was) => !was);
                }}
                onKeyDown={(event) => {
                    if (!open && event.key === 'ArrowDown') {
                        event.preventDefault();
                        typedFocus.current = true;
                        setOpen(true);
                    }
                }}
            >
                <ClockIcon className="cbx-ui-combo-icon" />
                <span className={cn('cbx-ui-combo-value', picked === null && 'is-placeholder')}>
                    {picked !== null ? format.format(asDate(picked)) : placeholder}
                </span>
            </button>
            {panel}
        </div>
    );
}

/**
 * DateTimePicker — a day and a time as `YYYY-MM-DDTHH:MM` in the reader's own clock (the value of
 * `<input type="datetime-local">`, so a form swaps one for the other), or `null`. A DatePicker and a
 * TimePicker side by side: a day picked first gets `defaultTime`, a time picked first gets today.
 */
export type DateTimePickerProps = Pick<AriaAttributes, 'aria-describedby' | 'aria-invalid'> & {
    value: string | null;
    onChange: (value: string | null) => void;
    /** The earliest moment, `YYYY-MM-DDTHH:MM`. Days before it cannot be picked. */
    min?: string;
    /** The latest moment, `YYYY-MM-DDTHH:MM`. Days after it cannot be picked. */
    max?: string;
    /** The time a day gets when it is picked first. Default `09:00`. */
    defaultTime?: string;
    /** Minutes between the times in the list. Default 15. */
    step?: number;
    /** `h23` (default) or `h12`, as on TimePicker. */
    hourCycle?: HourCycle;
    clearable?: boolean;
    disabled?: boolean;
    required?: boolean;
    ariaLabel?: string;
    id?: string;
    className?: string;
};

export function DateTimePicker({ value, onChange, min, max, defaultTime = '09:00', step, hourCycle, clearable = true, disabled, required, ariaLabel, id, className, ...aria }: DateTimePickerProps) {
    const { t } = useCboxLocalization();
    const [day, time] = splitMoment(value);
    const minDay = min?.slice(0, 10);
    const maxDay = max?.slice(0, 10);
    const minTime = min !== undefined && day !== null && day === minDay ? min.slice(11, 16) : undefined;
    const maxTime = max !== undefined && day !== null && day === maxDay ? max.slice(11, 16) : undefined;

    return (
        <div className={cn('cbx-ui-datetime', className)} role="group" aria-label={ariaLabel}>
            <DatePicker
                {...aria}
                {...(id !== undefined ? { id } : {})}
                {...(minDay !== undefined ? { min: minDay } : {})}
                {...(maxDay !== undefined ? { max: maxDay } : {})}
                value={day}
                ariaLabel={t('Date')}
                clearable={clearable}
                {...(disabled !== undefined ? { disabled } : {})}
                {...(required !== undefined ? { required } : {})}
                onChange={(next) => onChange(next === null ? null : `${next}T${time ?? defaultTime}`)}
            />
            <TimePicker
                {...aria}
                {...(minTime !== undefined ? { min: minTime } : {})}
                {...(maxTime !== undefined ? { max: maxTime } : {})}
                {...(step !== undefined ? { step } : {})}
                {...(hourCycle !== undefined ? { hourCycle } : {})}
                value={time}
                ariaLabel={t('Time')}
                clearable={false}
                {...(disabled !== undefined ? { disabled } : {})}
                onChange={(next) => next !== null && onChange(`${day ?? today()}T${next}`)}
            />
        </div>
    );
}

/** `HH:MM` from how people write a time: "9", "930", "0930", "9:30", "9.30", "9h30", "21 30", "9pm", "9:30 am". */
export function parseTime(text: string): string | null {
    const match = /^\s*(\d{1,2})(?:\s*[:.h\s]\s*(\d{2})|(\d{2}))?\s*([ap])?\.?\s*m?\.?\s*$/i.exec(text);
    if (match === null) return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2] ?? match[3] ?? '0');
    const half = match[4]?.toLowerCase();
    if (half !== undefined) {
        if (hours < 1 || hours > 12) return null;
        hours = (hours % 12) + (half === 'p' ? 12 : 0);
    }
    if (hours > 23 || minutes > 59) return null;
    return fromMinutes(hours * 60 + minutes);
}

function fromMinutes(total: number): string {
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function asDate(time: string): Date {
    return new Date(`1970-01-01T${time}:00Z`);
}

function splitMoment(value: string | null): [string | null, string | null] {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value ?? '');
    return match === null ? [null, null] : [match[1] ?? null, match[2] ?? null];
}

function today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function timeFormat(locale: string, hourCycle: HourCycle): Intl.DateTimeFormat {
    const options: Intl.DateTimeFormatOptions = hourCycle === 'h23' ? { hour: '2-digit', minute: '2-digit', hourCycle, timeZone: 'UTC' } : { hour: 'numeric', minute: '2-digit', hourCycle, timeZone: 'UTC' };
    try {
        return new Intl.DateTimeFormat(locale.replace('_', '-') || undefined, options);
    } catch {
        return new Intl.DateTimeFormat(undefined, options);
    }
}

/** Opening puts the picked time in the middle of the list, not at its edge. */
function centerInList(id: string): void {
    const option = typeof document === 'undefined' ? null : document.getElementById(id);
    const list = option?.closest<HTMLElement>('[role="listbox"]');
    if (option == null || list == null) return;
    list.scrollTop = option.offsetTop - list.clientHeight / 2 + option.offsetHeight / 2;
}

function finePointer(): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches === true;
}

function ClockIcon({ className }: { className: string }) {
    return (
        <svg className={className} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="8" cy="8" r="5.75" />
            <path d="M8 4.75V8l2.25 1.5" />
        </svg>
    );
}
