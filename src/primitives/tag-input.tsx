import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type AriaAttributes,
    type ChangeEvent,
    type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useCboxLocalization } from '../context/localization';
import { revealInList } from '../shell/popover';
import { cn } from '../utils/cn';
import { CREATE_ROW, matchesQuery, nextEnabledIndex, OptionRow, type ComboboxOption } from './combobox';
import { useFieldControl } from './field';
import { panelContainer, useAnchoredPanel } from './floating';

export type TagInputProps = Pick<AriaAttributes, 'aria-describedby' | 'aria-invalid'> & {
    /** The tags, in the order they were added. */
    value: string[];
    onChange: (value: string[]) => void;
    /** Tags to offer as the person types. An option's `value` is the tag; its `label` is shown. */
    suggestions?: ComboboxOption[];
    /** Accept a tag that is not among the suggestions (default). `false` allows suggestions only. */
    creatable?: boolean;
    /** Turns typed text into a tag before it is checked and added. Default: trimmed. Pass `(tag) => tag.trim().toLowerCase()` for lower-case tags. */
    normalize?: (tag: string) => string;
    /** A message when `tag` (normalized) is not allowed, else nothing. Shown under the field as the person types. */
    validate?: (tag: string) => string | null | undefined;
    /** The most characters a tag may have. A longer one is cut to length (the "Add “…”" row shows the cut tag), never refused. */
    maxLength?: number;
    /** The most tags. */
    maxTags?: number;
    /** Shown in the empty input. Default "Add a tag…". */
    placeholder?: string;
    /** When nothing among `suggestions` matches and new tags are not allowed. */
    emptyText?: string;
    disabled?: boolean;
    required?: boolean;
    /** The input's id. Inside a `Field` it comes from the Field. */
    id?: string;
    ariaLabel?: string;
    className?: string;
};

const trimmed = (tag: string) => tag.trim();

/**
 * Tags as chips in one field. Enter adds the highlighted suggestion, else what was typed; a comma
 * always adds what was typed (pasting "a, b, c" adds three),
 * Backspace in the empty input removes the last chip, a chip's × removes it. With `suggestions` a
 * list filters as the person types; arrows and Enter pick from it, and "Add “…”" adds what was
 * typed when no suggestion matches it exactly. Problems (a duplicate, too long, `validate`) are
 * shown in the list's place as the person types and announced; the chip row does not move.
 *
 * Inside a `<Field>` it takes the Field's label, hint, error and required state. Its words go
 * through the host's translator.
 */
export function TagInput(props: TagInputProps) {
    const { t } = useCboxLocalization();
    const field = useFieldControl();
    const {
        value,
        onChange,
        suggestions = [],
        creatable = true,
        normalize = trimmed,
        validate,
        maxLength,
        maxTags,
        placeholder = t('Add a tag…'),
        emptyText = t('Nothing matches.'),
        disabled = false,
        required = field.required ?? false,
        id: idProp,
        ariaLabel,
        className,
    } = props;

    const [query, setQuery] = useState('');
    const [focused, setFocused] = useState(false);
    // Escape hides the list until the person types or presses an arrow again.
    const [dismissed, setDismissed] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(-1);

    const boxRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const reactId = useId();
    const id = idProp ?? field.id ?? reactId;
    const listId = `${id}-listbox`;

    const labelOf = (tag: string) => suggestions.find((option) => option.value === tag)?.label ?? tag;

    const problemWith = (tag: string, current: string[]): string | null => {
        if (current.includes(tag)) return t('“{tag}” is already added.', { tag: labelOf(tag) });
        if (maxTags !== undefined && current.length >= maxTags) return t('Up to {count} tags.', { count: maxTags });
        if (! creatable && ! suggestions.some((option) => option.value === tag)) return t('Choose one of the suggestions.');
        return validate?.(tag) ?? null;
    };

    /** `normalize`, then cut to `maxLength` (and normalized again, so a cut never ends in a dash or a space). */
    const clean = (text: string): string => {
        const tag = normalize(text);
        const chars = Array.from(tag);
        return maxLength !== undefined && chars.length > maxLength ? normalize(chars.slice(0, maxLength).join('')) : tag;
    };

    const typed = query.trim();
    const candidate = typed === '' ? '' : clean(query);
    const lower = typed.toLowerCase();
    const full = maxTags !== undefined && value.length >= maxTags;

    const matches = useMemo(
        () => (full ? [] : suggestions.filter((option) => ! value.includes(option.value) && (lower === '' || matchesQuery(option, lower)))),
        [full, suggestions, value, lower],
    );
    const exact = typed === ''
        ? undefined
        : matches.find((option) => option.value === candidate || option.label.toLowerCase() === lower);
    // Checked as the person types, so the message is there before Enter. Suggestions-only fields
    // say "Nothing matches." instead.
    const problem = candidate === '' || exact !== undefined || (! creatable && ! full) ? null : problemWith(candidate, value);
    const createOption: ComboboxOption | null = creatable && ! full && candidate !== '' && exact === undefined
        ? { value: CREATE_ROW, label: t('Add “{tag}”', { tag: candidate }), disabled: problem !== null }
        : null;
    const rows = createOption !== null ? [...matches, createOption] : matches;

    const showEmpty = typed !== '' && rows.length === 0 && problem === null;
    const open = focused && ! dismissed && ! disabled && (rows.length > 0 || problem !== null || showEmpty);

    useAnchoredPanel(open, boxRef, panelRef, value.length);

    // Typed text highlights its exact suggestion, else the first match (as Combobox does), else the
    // add row; Enter takes it. The arrows reach the add row; a comma always adds the text as typed.
    const canAdd = createOption !== null && createOption.disabled !== true;
    useEffect(() => {
        if (typed === '') setHighlightIndex(-1);
        else if (exact !== undefined) setHighlightIndex(matches.indexOf(exact));
        else if (matches.length > 0) setHighlightIndex(0);
        else setHighlightIndex(canAdd ? 0 : -1);
    }, [typed, matches, exact, canAdd]);

    const add = (tags: string[]) => {
        if (tags.length > 0) onChange([...value, ...tags]);
    };

    /** Adds every valid part; the first one that is not allowed stays in the input, with its message. */
    const commit = (parts: string[], rest = '') => {
        const next = [...value];
        let left: string | null = null;
        for (const part of parts) {
            if (part.trim() === '') continue;
            const tag = clean(part);
            const known = suggestions.find((option) => option.value === tag || option.label.toLowerCase() === part.trim().toLowerCase());
            const resolved = known?.value ?? tag;
            if (problemWith(resolved, next) === null) next.push(resolved);
            else left ??= part.trim();
        }
        add(next.slice(value.length));
        setQuery(left ?? rest.trimStart());
        setDismissed(false);
    };

    const remove = (tag: string) => onChange(value.filter((existing) => existing !== tag));

    const onInput = (event: ChangeEvent<HTMLInputElement>) => {
        const text = event.target.value;
        setDismissed(false);
        if (/[,\n]/.test(text)) {
            const parts = text.split(/[,\n]/);
            const rest = parts.pop() ?? '';
            commit(parts, rest);
            return;
        }
        setQuery(text);
    };

    const pick = (option: ComboboxOption) => {
        if (option.disabled === true) return;
        if (option.value === CREATE_ROW) commit([query]);
        else {
            add([option.value]);
            setQuery('');
        }
        inputRef.current?.focus();
    };

    const moveTo = (index: number) => {
        setDismissed(false);
        setHighlightIndex(index);
        if (index >= 0) revealInList(`${listId}-${index}`);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
            const row = open ? rows[highlightIndex] : undefined;
            if (row !== undefined) {
                event.preventDefault();
                pick(row);
            } else if (typed !== '') {
                // Never submits the form while a tag is being typed.
                event.preventDefault();
                commit([query]);
            }
            return;
        }
        if (event.key === 'Backspace' && query === '' && value.length > 0) {
            event.preventDefault();
            remove(value[value.length - 1]!);
            return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            moveTo(nextEnabledIndex(rows, highlightIndex, event.key === 'ArrowDown' ? 1 : -1));
            return;
        }
        if (event.key === 'Escape' && open) {
            // Closes only the list; a Sheet around it stays open.
            event.preventDefault();
            event.stopPropagation();
            setDismissed(true);
        }
    };

    const invalid = problem !== null ? true : (props['aria-invalid'] ?? field['aria-invalid']);

    const panel = open && typeof document !== 'undefined'
        ? createPortal(
            <div
                ref={panelRef}
                className="cbx-ui-combo-panel cbx-ui-tags-panel"
                data-cbx-scroll-layer=""
                // Keep focus in the input: a press in the list must not blur it.
                onMouseDown={(event) => event.preventDefault()}
            >
                {problem !== null ? (
                    <p className="cbx-ui-combo-note" aria-hidden="true">
                        <WarnIcon />
                        <span>{problem}</span>
                    </p>
                ) : null}
                {showEmpty ? <p className="cbx-ui-combo-empty">{emptyText}</p> : null}
                <ul id={listId} role="listbox" aria-label={ariaLabel ?? placeholder} className="cbx-ui-combo-list" hidden={rows.length === 0}>
                    {rows.map((option, index) => (
                        <OptionRow
                            key={option.value}
                            opt={option}
                            index={index}
                            listId={listId}
                            flatOptions={rows}
                            highlightIndex={highlightIndex}
                            activeValue={null}
                            onSelect={pick}
                            onHover={setHighlightIndex}
                        />
                    ))}
                </ul>
            </div>,
            panelContainer(boxRef.current),
        )
        : null;

    return (
        <div
            ref={boxRef}
            className={cn('cbx-ui-tags', className)}
            data-invalid={invalid === true || invalid === 'true' ? '' : undefined}
            data-disabled={disabled ? '' : undefined}
            onMouseDown={(event) => {
                // A press on the box's padding focuses the input instead of nothing.
                if (event.target === event.currentTarget) {
                    event.preventDefault();
                    inputRef.current?.focus();
                }
            }}
        >
            <TagIcon />
            {value.map((tag) => {
                const label = labelOf(tag);
                return (
                    <span key={tag} className="cbx-ui-tag">
                        <span className="cbx-ui-tag-label">{label}</span>
                        {! disabled ? (
                            <button
                                type="button"
                                tabIndex={-1}
                                className="cbx-ui-tag-remove"
                                aria-label={t('Remove {tag}', { tag: label })}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => {
                                    remove(tag);
                                    inputRef.current?.focus();
                                }}
                            >
                                <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
                                    <path d="M3.5 3.5l5 5M8.5 3.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                </svg>
                            </button>
                        ) : null}
                    </span>
                );
            })}
            <input
                ref={inputRef}
                id={id}
                type="text"
                role="combobox"
                className="cbx-ui-tags-input"
                value={query}
                disabled={disabled}
                placeholder={value.length === 0 ? placeholder : undefined}
                autoComplete="off"
                enterKeyHint="enter"
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                aria-autocomplete="list"
                aria-activedescendant={open && highlightIndex >= 0 ? `${listId}-${highlightIndex}` : undefined}
                aria-required={required}
                aria-invalid={invalid}
                aria-describedby={props['aria-describedby'] ?? field['aria-describedby']}
                onChange={onInput}
                onKeyDown={onKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => {
                    setFocused(false);
                    setDismissed(false);
                    // What was typed and is allowed becomes a tag, so it is not lost on Save.
                    if (typed !== '' && problem === null && (creatable || exact !== undefined)) commit([query]);
                }}
            />
            {/* Always present, so a message is announced when it appears. */}
            <span className="cbx-ui-sr-only" aria-live="polite">
                {focused ? problem ?? '' : ''}
            </span>
            {panel}
        </div>
    );
}

/** Marks the box as tags before any chip is in it, so an empty one does not read as a text field. */
function TagIcon() {
    return (
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true" className="cbx-ui-tags-icon">
            <path d="M2.75 2.75h4.6l5.9 5.9a1.3 1.3 0 0 1 0 1.84l-2.76 2.76a1.3 1.3 0 0 1-1.84 0l-5.9-5.9v-4.6Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="5.6" cy="5.6" r="1" fill="currentColor" />
        </svg>
    );
}

function WarnIcon() {
    return (
        <svg viewBox="0 0 14 14" width="14" height="14" fill="none" aria-hidden="true" className="cbx-ui-combo-icon">
            <circle cx="7" cy="7" r="5.75" stroke="currentColor" strokeWidth="1.4" />
            <path d="M7 4.25v3.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="7" cy="9.75" r="0.85" fill="currentColor" />
        </svg>
    );
}
