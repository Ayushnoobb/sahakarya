export function BrandMark({ size = 30 }: { size?: number }) {
    return (
        <svg className="shrink-0" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
            <defs>
                <linearGradient id="sk-mark-a" x1="10" y1="27" x2="36" y2="9" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#06b6d4" />
                    <stop offset="0.55" stopColor="#3f62f6" />
                    <stop offset="1" stopColor="#6a2cf6" />
                </linearGradient>
                <linearGradient id="sk-mark-b" x1="12" y1="40" x2="38" y2="22" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#5b24f6" />
                    <stop offset="0.5" stopColor="#d9506a" />
                    <stop offset="1" stopColor="#ff7a00" />
                </linearGradient>
            </defs>
            <path d="M12.5 23.5 34 10.8" stroke="url(#sk-mark-a)" strokeWidth="12.5" strokeLinecap="round" />
            <path d="M14 37.2 35.5 24.5" stroke="url(#sk-mark-b)" strokeWidth="12.5" strokeLinecap="round" />
        </svg>
    );
}

export default function Brand({ size }: { size?: number }) {
    return (
        <span className="sk-brand inline-flex items-center gap-[9px] text-ink text-[19px] font-bold tracking-[-0.6px] leading-none">
            <BrandMark size={size} />
            <span>Sahakarya</span>
        </span>
    );
}
