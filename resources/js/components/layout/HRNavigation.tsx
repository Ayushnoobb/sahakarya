import { Link, usePage } from '@inertiajs/react';
import {
    CalendarDots,
    CaretDown,
    Clock,
    Files,
    IdentificationBadge,
    Money,
    Sun,
    UsersThree,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import type { TeamPageProps } from '@/types/teams';

type Desk = NonNullable<TeamPageProps['hrDesk']>;

const sections = [
    { id: 'attendance', label: 'Attendance', icon: Clock },
    { id: 'schedule', label: 'Schedule', icon: CalendarDots },
    { id: 'leave', label: 'Leave', icon: Sun },
    { id: 'payroll', label: 'Payroll', icon: Money },
    { id: 'documents', label: 'Documents', icon: Files },
    { id: 'people', label: 'Employees', icon: UsersThree, adminOnly: true },
];

export default function HRNavigation({ desk }: { desk: Desk }) {
    const { url } = usePage();
    const [expanded, setExpanded] = useState(true);
    const [hash, setHash] = useState('');
    const base = `/organizations/${desk.organization_id}/hr`;
    const here = url.split(/[?#]/)[0] === base;
    useEffect(() => {
        const sync = () => setHash(window.location.hash.slice(1));
        sync();
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, [url]);

    if (!desk.enabled && !desk.admin) return null;
    const current = hash || (desk.admin ? 'people' : 'attendance');
    return (
        <div className="ts-project-navigation">
            <button
                type="button"
                className="ts-project-nav-toggle"
                aria-expanded={expanded}
                aria-controls="hr-navigation"
                onClick={() => setExpanded(!expanded)}
            >
                <IdentificationBadge size={18} />
                <span>HR</span>
                <CaretDown size={14} className={expanded ? '' : 'is-collapsed'} />
            </button>
            <ul id="hr-navigation" className="ts-project-nav-children" aria-label="HR" hidden={!expanded}>
                {!desk.enabled && (
                    <li>
                        <Link href={base} className={here ? 'is-active' : ''}>
                            <IdentificationBadge size={15} aria-hidden="true" /> <span>Set up HR</span>
                        </Link>
                    </li>
                )}
                {desk.enabled &&
                    sections
                        .filter((section) => desk.admin || !section.adminOnly)
                        .map((section) => {
                            const active = here && current === section.id;
                            const content = (
                                <>
                                    <section.icon size={15} aria-hidden="true" /> <span>{section.label}</span>
                                </>
                            );
                            const props = {
                                href: `${base}#${section.id}`,
                                className: active ? 'is-active' : '',
                                'aria-current': active ? ('page' as const) : undefined,
                            };
                            return (
                                <li key={section.id}>
                                    {/* On the HR page a plain anchor only changes the hash, which the page listens for. */}
                                    {here ? <a {...props}>{content}</a> : <Link {...props}>{content}</Link>}
                                </li>
                            );
                        })}
            </ul>
        </div>
    );
}
