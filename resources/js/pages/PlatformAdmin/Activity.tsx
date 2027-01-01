import { AdminShell, EventList, Pager, type Listing, type PlatformEvent } from '@/components/pages/platformadmin/admin';
import { panel } from '@/lib/ui';
import { cn } from '@/lib/utils';

export default function PlatformActivity({ events }: { events: Listing<PlatformEvent> }) {
    return (
        <AdminShell title="Activity">
            <p className="mb-4 max-w-[70ch] text-sm text-ink-3">
                Every plan change, suspension and deletion made by a platform administrator, newest first.
            </p>
            <section className={cn(panel, 'pb-3')}>
                <EventList events={events.data} />
            </section>
            <Pager listing={events} />
        </AdminShell>
    );
}
