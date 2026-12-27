import { Head, Link } from '@inertiajs/react';
import { Buildings, CalendarDots, Clock, Money, Sun } from '@phosphor-icons/react';
import { HRForm, pill } from '@/components/pages/hr/HRForm';
import TeamLayout from '@/layouts/TeamLayout';
import { button, buttonPrimary } from '@/lib/ui';
import { cn } from '@/lib/utils';

const action = 'm-0 min-h-11 px-[22px] py-[10px]';

const perks = [
    { icon: CalendarDots, text: 'See the shifts you are scheduled for' },
    { icon: Clock, text: 'Punch in and out, and take breaks' },
    { icon: Sun, text: 'Request leave and check your balance' },
    { icon: Money, text: 'Download your payslips and contracts' },
];

export default function AcceptInvitation({ organizationName, token }: { organizationName: string; token: string }) {
    return (
        <TeamLayout>
            <Head title={`Join ${organizationName} · Sahakarya`} />
            <div className="mx-auto mt-[4vh] mb-0 grid max-w-[560px] justify-items-center gap-[10px] rounded-[28px] border border-line bg-surface px-8 py-10 text-center shadow-(--shadow-sm)">
                <span
                    className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[17px] bg-[linear-gradient(135deg,#7b6ef9,#1fb6d7)] text-[22px] font-bold text-white"
                    aria-hidden="true"
                >
                    <Buildings size={26} />
                </span>
                <p className="text-[12px] leading-[1.55] font-[650] tracking-[0.08em] text-ink-3 uppercase">
                    Organization invitation
                </p>
                <h1 className="text-[26px] font-[650] tracking-[-0.03em]">Join {organizationName}</h1>
                <p className="text-[14.5px] leading-[1.55] text-ink-2">
                    You have been invited to its HR workspace. Once you accept, you can:
                </p>
                <ul className="mx-0 my-2 grid w-full list-none gap-2 p-0 text-left">
                    {perks.map((perk) => (
                        <li
                            key={perk.text}
                            className="flex items-center gap-3 rounded-[14px] bg-surface-2 px-[14px] py-3 text-[14px]"
                        >
                            <perk.icon size={18} aria-hidden="true" />
                            {perk.text}
                        </li>
                    ))}
                </ul>
                <div className="mt-[6px] flex flex-wrap items-center justify-center gap-[10px]">
                    <HRForm
                        action={'/organization-invitations/' + token}
                        label="Accept invitation"
                        className="grid gap-[6px]"
                        buttonClassName={cn(pill, buttonPrimary, action)}
                    />
                    <Link href="/dashboard" className={cn(button, action)}>
                        Not now
                    </Link>
                </div>
            </div>
        </TeamLayout>
    );
}
