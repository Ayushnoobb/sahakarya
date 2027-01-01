import { Head, Link, router } from '@inertiajs/react';
import Brand from '@/components/ui/Brand';
import { button, buttonPrimary } from '@/lib/ui';
import { cn } from '@/lib/utils';

const modules: Record<string, string> = {
    chat: 'Chat',
    calendar: 'The calendar',
    hr: 'HR',
    payroll: 'Payroll',
    leads: 'Leads',
    expenses: 'Expenses',
};

export default function Blocked({
    reason,
    organization,
    module,
    plan,
}: {
    reason: 'account' | 'organization' | 'module';
    organization?: string;
    module?: string;
    plan?: string;
}) {
    const title =
        reason === 'module'
            ? `${modules[module ?? ''] ?? 'This'} is not part of your plan`
            : reason === 'organization'
              ? `${organization} is suspended`
              : 'Your account is suspended';
    const detail =
        reason === 'module'
            ? `This workspace is on the ${plan} plan, which does not include it. Contact Sahakarya to move to a plan that does.`
            : 'Nothing has been deleted. Contact Sahakarya to have access restored.';
    return (
        <div className="teamspace flex min-h-dvh flex-col items-center bg-bg px-5 py-8">
            <Head title={title} />
            <Brand />
            <main className="m-auto flex max-w-[480px] flex-col items-center text-center">
                <h1 className="m-0 text-[30px] leading-[1.15] font-[650] tracking-[-0.035em] [overflow-wrap:anywhere]">
                    {title}
                </h1>
                <p className="mx-0 mt-3 mb-[26px] text-[15px] text-ink-3">{detail}</p>
                <div className="flex flex-wrap justify-center gap-[10px]">
                    <Link href="/contact" className={cn(button, buttonPrimary)}>
                        Contact Sahakarya
                    </Link>
                    {reason === 'account' ? (
                        <button type="button" className={button} onClick={() => router.post('/logout')}>
                            Log out
                        </button>
                    ) : (
                        <Link href="/dashboard" className={button}>
                            Back to your workspace
                        </Link>
                    )}
                </div>
            </main>
        </div>
    );
}
