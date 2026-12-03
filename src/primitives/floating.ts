import { useEffect, useLayoutEffect, type RefObject } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Space between the anchor and the panel, and the least room the panel keeps from the viewport's edge. */
const GAP = 4;
const MARGIN = 8;
/** The panel is at least as wide as its anchor and at least 16rem, so its search field and labels fit. */
const MIN_WIDTH = 256;
/** Content may widen it up to 22rem (or the anchor's width, when that is wider). */
const MAX_WIDTH = 352;

/**
 * Where a portalled panel goes: into the dialog layer the anchor sits in (so a Sheet's focus trap,
 * `inert` and scroll lock treat it as part of the sheet), else into `<body>`.
 */
export function panelContainer(anchor: HTMLElement | null): HTMLElement {
    return anchor?.closest<HTMLElement>('[data-cbx-dialog-layer], .cbx-overlay') ?? document.body;
}

/**
 * Places a `position: fixed` panel against its anchor before the first paint: below it, or above it
 * when the panel does not fit below and there is more room above; shifted left to stay in the
 * viewport. Width is measured once per open (and on resize), from its content, then held, so the
 * panel does not change width while the person types and the list filters. Follows the anchor when
 * anything scrolls. `remeasure` re-runs the measurement when it changes (the anchor grew a row);
 * `ownWidth` sizes the panel to its content alone (a calendar), whatever the anchor's width.
 */
export function useAnchoredPanel(open: boolean, anchor: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, remeasure?: unknown, ownWidth = false): void {
    useIsoLayoutEffect(() => {
        const element = panel.current;
        const target = anchor.current;
        if (!open || element === null || target === null) return;
        let width = 0;
        let natural = 0;

        const measure = () => {
            const box = target.getBoundingClientRect();
            const room = document.documentElement.clientWidth - 2 * MARGIN;
            // `ownWidth` (a calendar): as wide as its content, never stretched to a full-width trigger.
            element.style.minWidth = ownWidth ? '0' : `${Math.min(Math.max(box.width, MIN_WIDTH), room)}px`;
            element.style.maxWidth = ownWidth ? `${room}px` : `${Math.min(Math.max(box.width, MAX_WIDTH), room)}px`;
            element.style.width = 'max-content';
            element.style.maxHeight = 'none';
            width = element.offsetWidth;
            natural = element.offsetHeight;
            element.style.width = `${width}px`;
        };

        const place = () => {
            const box = target.getBoundingClientRect();
            const viewportWidth = document.documentElement.clientWidth;
            const viewportHeight = window.innerHeight;
            const below = viewportHeight - box.bottom - GAP - MARGIN;
            const above = box.top - GAP - MARGIN;
            const down = natural <= below || below >= above;
            const left = Math.max(MARGIN, Math.min(box.left, viewportWidth - MARGIN - width));
            element.style.left = `${left}px`;
            if (down) {
                element.style.top = `${box.bottom + GAP}px`;
                element.style.bottom = 'auto';
                element.style.maxHeight = `${Math.max(below, 0)}px`;
            } else {
                element.style.top = 'auto';
                element.style.bottom = `${viewportHeight - box.top + GAP}px`;
                element.style.maxHeight = `${Math.max(above, 0)}px`;
            }
            element.dataset.side = down ? 'bottom' : 'top';
        };

        const resize = () => {
            measure();
            place();
        };
        resize();
        window.addEventListener('resize', resize);
        // Capture: a scroll inside a sheet's body or any other scroller moves the anchor too.
        window.addEventListener('scroll', place, true);
        return () => {
            window.removeEventListener('resize', resize);
            window.removeEventListener('scroll', place, true);
        };
    }, [open, anchor, panel, remeasure, ownWidth]);
}
