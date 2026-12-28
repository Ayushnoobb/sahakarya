import { Form } from '@inertiajs/react';
import { CalendarBlank } from '@phosphor-icons/react';
import type { calendarScope } from '@/lib/calendar';

export default function CalendarSwitcher({
    scope,
    label = 'Workspace calendar',
}: {
    scope: ReturnType<typeof calendarScope>;
    label?: string;
}) {
    if (!scope.endpoint) {
        return (
            <span title={label} className="text-xs font-semibold text-ink-3">
                {scope.mode}
            </span>
        );
    }

    return (
        <Form action={scope.endpoint} method="patch" options={{ preserveScroll: true }}>
            {({ submit, processing, errors }) => (
                <div className="relative">
                    <CalendarBlank
                        size={14}
                        aria-hidden
                        className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-ink-3 max-[640px]:hidden"
                    />
                    <select
                        key={scope.endpoint + scope.configured}
                        name="calendar_mode"
                        defaultValue={scope.configured}
                        aria-label={label}
                        title={label}
                        disabled={processing}
                        onChange={() => submit()}
                        className="h-9 max-w-[9rem] rounded-full border border-line bg-surface pl-7 pr-2 text-xs font-semibold text-ink max-[640px]:pl-2"
                    >
                        {scope.canInherit && (
                            <option value="">Default ({scope.configured ? 'organization' : scope.mode})</option>
                        )}
                        <option value="AD">AD</option>
                        <option value="BS">BS</option>
                    </select>
                    {errors.calendar_mode && (
                        <p
                            role="alert"
                            className="absolute right-0 top-full z-20 w-48 rounded-lg border border-line bg-surface p-2 text-xs text-danger-ink"
                        >
                            {errors.calendar_mode}
                        </p>
                    )}
                </div>
            )}
        </Form>
    );
}
