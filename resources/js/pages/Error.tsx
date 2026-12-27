import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from '@phosphor-icons/react';
import Brand from '@/components/ui/Brand';
import { button, buttonPrimary } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

const titles: Record<number, string> = {
    403: 'This isn’t yours to open.',
    404: 'We couldn’t find that page.',
    419: 'This page expired.',
    429: 'Slow down for a moment.',
    500: 'Something went wrong on our side.',
    503: 'We’ll be right back.',
};

export default function Error({ error }: Props) {
    return (
        <div className="teamspace flex flex-col items-center min-h-dvh py-8 px-5 bg-bg bg-[radial-gradient(40%_50%_at_12%_0%,color-mix(in_srgb,#06b6d4_16%,transparent),transparent_70%),radial-gradient(45%_55%_at_100%_100%,color-mix(in_srgb,#f97316_14%,transparent),transparent_70%),radial-gradient(50%_60%_at_60%_30%,color-mix(in_srgb,#6d3df5_12%,transparent),transparent_70%)]">
            <Head title={`${error.status} · Sahakarya`} />
            <Brand />
            <main className="flex flex-col items-center max-w-[460px] m-auto text-center">
                <p className="font-sans text-[length:clamp(110px,22vw,190px)] font-[650] leading-[0.9] tracking-[-0.04em] bg-[image:var(--brand-gradient)] bg-clip-text text-transparent">
                    {error.status}
                </p>
                <h1 className="m-0 mt-[14px] font-sans text-[30px] font-[650] tracking-[-0.035em] leading-[1.15] [overflow-wrap:anywhere]">
                    {titles[error.status] ?? 'Something went wrong.'}
                </h1>
                <p className="mt-3 mx-0 mb-[26px] text-ink-3 text-[15px]">{error.message}</p>
                <Link href="/dashboard" className={cn(button, buttonPrimary)}>
                    <ArrowLeft size={16} />
                    Back to your workspace
                </Link>
            </main>
        </div>
    );
}
