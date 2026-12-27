import { useState } from 'react';
import { Check, Copy, LinkSimple, ShareNetwork } from '@phosphor-icons/react';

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
        <section className="sk-join">
            <div className="sk-join-intro">
                <span className="sk-join-icon">
                    <LinkSimple size={20} weight="bold" />
                </span>
                <div>
                    <h2>Invite with a link</h2>
                    <p>
                        Anyone who opens this link joins {teamName}. New people create an account first and land
                        straight in the team; existing members of Sahakarya join in one click.
                    </p>
                </div>
            </div>
            <div className="sk-join-link">
                <input
                    readOnly
                    value={joinLink}
                    aria-label="Team join link"
                    onFocus={(event) => event.currentTarget.select()}
                />
                {canShare && (
                    <button type="button" className="ts-button" onClick={share}>
                        <ShareNetwork size={16} />
                        Share
                    </button>
                )}
                <button type="button" className="ts-button ts-primary" onClick={() => copy('link')}>
                    {copied === 'link' ? <Check size={16} /> : <Copy size={16} />}
                    {copied === 'link' ? 'Copied' : 'Copy link'}
                </button>
            </div>
            <div className="sk-join-code">
                <span>Or share the team code</span>
                <div className="ts-code-control">
                    <code>{teamCode}</code>
                    <button onClick={() => copy('code')} aria-label="Copy team code" className="ts-icon-button">
                        {copied === 'code' ? <Check size={17} /> : <Copy size={17} />}
                    </button>
                </div>
            </div>
            <p className="sk-join-note">Share privately — anyone with the link or the code can join.</p>
        </section>
    );
}
