interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <div className="flex min-h-screen items-center justify-center teamspace ts-error-page px-6 text-[#0f172a]">
                <main className="flex items-center gap-4 text-[#64748b]">
                    <span className="border-r border-[#6366f1]/25 pr-4 text-lg font-medium text-[#0f172a]">
                        {error.status}
                    </span>
                    <p className="text-sm">{error.message}</p>
                </main>
            </div>
        </>
    );
}
