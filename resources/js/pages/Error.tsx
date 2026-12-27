import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from '@phosphor-icons/react';
import Brand from '@/components/ui/Brand';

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
        <div className="teamspace sk-error-page">
            <Head title={`${error.status} · Sahakarya`} />
            <Brand />
            <main>
                <p className="sk-error-code">{error.status}</p>
                <h1>{titles[error.status] ?? 'Something went wrong.'}</h1>
                <p>{error.message}</p>
                <Link href="/dashboard" className="ts-button ts-primary">
                    <ArrowLeft size={16} />
                    Back to your workspace
                </Link>
            </main>
        </div>
    );
}
