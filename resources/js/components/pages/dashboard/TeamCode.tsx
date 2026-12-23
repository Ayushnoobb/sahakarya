import { useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react';

export default function TeamCode({ teamName, teamCode }: { teamName: string; teamCode?: string }) {
    const [copyStatus, setCopyStatus] = useState('');
    async function copyCode() {
        try {
            await navigator.clipboard.writeText(teamCode ?? '');
            setCopyStatus('Copied to clipboard');
        } catch {
            setCopyStatus('Select the code to copy it manually.');
        }
    }
    return (
        <section className="ts-code-section">
            <div className="ts-code-description">
                <h2>Join with a team code</h2>
                <p>Share this code privately. Anyone who has it can join {teamName}.</p>
            </div>
            <div>
                <div className="ts-code-control">
                    <code>{teamCode}</code>
                    <button onClick={copyCode} aria-label="Copy team code" className="ts-icon-button">
                        {copyStatus === 'Copied to clipboard' ? <Check size={17} /> : <Copy size={17} />}
                    </button>
                </div>
            </div>
        </section>
    );
}
