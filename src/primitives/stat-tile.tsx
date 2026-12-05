import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

type Tone = 'info' | 'success' | 'warning' | 'destructive' | 'neutral';

const toneStyles: Record<Tone, { bg: string; fg: string }> = {
    info: { bg: 'bg-info-soft', fg: 'text-info-text' },
    success: { bg: 'bg-success-soft', fg: 'text-success-text' },
    warning: { bg: 'bg-warning-soft', fg: 'text-warning-text' },
    destructive: { bg: 'bg-destructive-soft', fg: 'text-destructive-text' },
    neutral: { bg: 'bg-secondary', fg: 'text-foreground' },
};

type StatTileProps = {
    label: string;
    value: ReactNode;
    /** Small caption under the value. */
    suffix?: ReactNode;
    icon: LucideIcon;
    tone?: Tone;
    className?: string;
};

/**
 * Cortex-style metric tile. Coloured square icon block on the left,
 * label + value on the right, optional caption below the value.
 * The label and caption wrap rather than end in an ellipsis: in a grid of tiles the caption is the
 * explanation ("live in this organization"). In a narrow tile (two across on a phone) the icon goes
 * above the value, so the label and caption keep the tile's whole width instead of wrapping word by word.
 */
export function StatTile({
    label,
    value,
    suffix,
    icon: Icon,
    tone = 'info',
    className,
}: StatTileProps) {
    const styles = toneStyles[tone];

    return (
        <div className="@container/stat min-w-0">
        <div
            className={cn(
                'flex flex-col items-start gap-2 @min-[13rem]/stat:flex-row @min-[13rem]/stat:items-center @min-[13rem]/stat:gap-3 h-full rounded-lg border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors hover:border-border-strong',
                className,
            )}
        >
            <div
                className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-md',
                    styles.bg,
                )}
            >
                <Icon className={cn('h-5 w-5', styles.fg)} strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
                <p className="tabular text-2xl leading-none font-semibold tracking-tight text-foreground">
                    {value}
                </p>
                <p className="text-xs text-pretty break-words text-muted-foreground">
                    {label}
                </p>
                {suffix ? (
                    <p className="text-mono text-[10px] text-pretty break-words text-muted-foreground">
                        {suffix}
                    </p>
                ) : null}
            </div>
        </div>
        </div>
    );
}
