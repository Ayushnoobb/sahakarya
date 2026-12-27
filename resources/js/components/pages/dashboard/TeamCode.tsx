import { useState } from 'react';
import { Check, Copy, LinkSimple, ShareNetwork } from '@phosphor-icons/react';
import { button, buttonPrimary, iconButton } from '@/lib/ui';
import { cn } from '@/lib/utils';

type Props = { teamName: string; teamCode?: string; joinLink?: string };

export default function TeamCode({ teamName, teamCode = '', joinLink = '' }: Props) {
    const [copied, setCopied] = useState<'link' | 'code' | null>(null);
    const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    async function copy(kind: 'link' | 'code') {
        try {
            await navigator.clipboard.writeText(kind === 'link' ? joinLink : teamCode);
            setCopied(kind);
            window.setTimeout(() => setCopied(null), 2000);
        } catch {
            setCopied(null);
        }
    }

    function share() {
        void navigator
            .share({ title: `Join ${teamName} on Sahakarya`, text: `Join ${teamName} on Sahakarya`, url: joinLink })
            .catch(() => undefined);
    }

    return (
        <section className="mt-7 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-x-10 gap-y-[18px] rounded-[24px] border border-line bg-surface px-7 py-[26px] shadow-(--shadow-sm) max-[980px]:grid-cols-[1fr]">
            <div className="flex gap-3.5 self-start [grid-row:span_2]">
                <span className="grid size-[42px] shrink-0 place-items-center rounded-[14px] bg-[#dff3a9] text-[#121316]">
                    <LinkSimple size={20} weight="bold" />
                </span>
                <div>
                    <h2 className="m-0 text-[16px] font-[650] tracking-[-0.01em]">Invite with a link</h2>
                    <p className="mt-[5px] max-w-[46ch] text-[13.5px] leading-[1.5] text-ink-3">
                        Anyone who opens this link joins {teamName}. New people create an account first and land
                        straight in the team; existing members of Sahakarya join in one click.
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface-2 p-1.5 max-[980px]:flex-wrap max-[980px]:rounded-[20px]">
                <input
                    readOnly
                    className="min-w-0 flex-1 border-0 bg-transparent py-1.5 pr-1 pl-3.5 font-mono text-[13px] text-ellipsis text-ink max-[980px]:basis-full"
                    value={joinLink}
                    aria-label="Team join link"
                    onFocus={(event) => event.currentTarget.select()}
                />
                {canShare && (
                    <button type="button" className={cn(button, 'shrink-0')} onClick={share}>
                        <ShareNetwork size={16} />
                        Share
                    </button>
                )}
                <button type="button" className={cn(button, buttonPrimary, 'shrink-0')} onClick={() => copy('link')}>
                    {copied === 'link' ? <Check size={16} /> : <Copy size={16} />}
                    {copied === 'link' ? 'Copied' : 'Copy link'}
                </button>
            </div>
            <div className="flex items-center justify-between gap-3.5 text-[13px] text-ink-3 max-[980px]:flex-wrap">
                <span>Or share the team code</span>
                <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface-2 py-1.5 pr-1.5 pl-4">
                    <code className="font-mono text-[13px] tracking-[0.12em] [overflow-wrap:anywhere] text-ink select-all">
                        {teamCode}
                    </code>
                    <button onClick={() => copy('code')} aria-label="Copy team code" className={iconButton}>
                        {copied === 'code' ? <Check size={17} /> : <Copy size={17} />}
                    </button>
                </div>
            </div>
            <p className="border-t border-line pt-3.5 text-[12.5px] text-ink-4 [grid-column:1/-1]">
                Share privately — anyone with the link or the code can join.
            </p>
        </section>
    );
}
