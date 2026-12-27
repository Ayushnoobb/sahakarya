import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export type LegalDocument = {
    title: string;
    summary: string;
    sections: { id: string; heading: string; body: ReactNode }[];
};

export const updated = 'December 27, 2026';

const contact = <Link href="/contact">contact page</Link>;

export const documents: Record<string, LegalDocument> = {
    privacy: {
        title: 'Privacy policy',
        summary:
            'What Sahakarya collects when you use it, why, who can see it, and how to get it corrected or removed.',
        sections: [
            {
                id: 'collect',
                heading: 'What we collect',
                body: (
                    <>
                        <p>We collect only what the product needs in order to work.</p>
                        <ul>
                            <li>
                                <b>Account details.</b> Your name, email address and password. The password is stored as
                                a one-way hash; nobody at Sahakarya can read it.
                            </li>
                            <li>
                                <b>Workspace content.</b> Whatever you and your teammates put in: projects, tasks,
                                comments, mentions, chat messages, attached files and images, and the activity history
                                of tasks.
                            </li>
                            <li>
                                <b>People operations records.</b> If your organization turns on the HR workspace:
                                shifts, attendance punches and breaks, adjustment requests, leave requests and balances,
                                payroll figures, payments, and uploaded contracts and payslips.
                            </li>
                            <li>
                                <b>Network address.</b> Your IP address is read when you sign in and, if your
                                organization restricts attendance to its office network, when you punch in or out.
                            </li>
                            <li>
                                <b>Messages to us.</b> The name, email address and message you send through the{' '}
                                {contact}.
                            </li>
                        </ul>
                        <p>We do not run advertising or analytics trackers, and we do not buy data about you.</p>
                    </>
                ),
            },
            {
                id: 'use',
                heading: 'How we use it',
                body: (
                    <ul>
                        <li>To sign you in and keep your session secure.</li>
                        <li>To show your workspaces to you and the people you share them with.</li>
                        <li>
                            To send service email: sign-up verification codes, password resets, invitations, task and
                            mention notifications, HR notices, and the digest if you leave it switched on.
                        </li>
                        <li>To answer you when you write to us.</li>
                        <li>To find and fix faults and to prevent abuse, such as repeated failed sign-ins.</li>
                    </ul>
                ),
            },
            {
                id: 'visibility',
                heading: 'Who can see your information',
                body: (
                    <>
                        <ul>
                            <li>
                                <b>Your teammates.</b> Members of a workspace see its tasks, comments, files and chat,
                                along with your name and email address.
                            </li>
                            <li>
                                <b>Your organization’s owner and HR admins.</b> They see the HR records of employees in
                                their organization, including attendance, leave and payroll. Other employees see only
                                their own.
                            </li>
                            <li>
                                <b>Service providers.</b> The hosting, storage and email delivery services that run
                                Sahakarya process data on our behalf, only to provide that service.
                            </li>
                        </ul>
                        <p>
                            We do not sell personal information. We disclose it to authorities only when the law
                            requires it.
                        </p>
                    </>
                ),
            },
            {
                id: 'employers',
                heading: 'When your employer uses Sahakarya',
                body: (
                    <p>
                        If you joined through an organization, that organization decides what HR records are kept about
                        you and is responsible for them. Questions about your attendance, leave or pay records are best
                        sent to your organization’s HR admin first; we will help them respond.
                    </p>
                ),
            },
            {
                id: 'retention',
                heading: 'How long we keep it',
                body: (
                    <ul>
                        <li>Account and workspace data are kept while the account or workspace exists.</li>
                        <li>Sign-up verification codes expire after ten minutes.</li>
                        <li>Password reset links and invitations expire and cannot be reused.</li>
                        <li>
                            When you ask us to delete an account, we remove it and its personal data, except records
                            that an organization must keep by law, such as payroll.
                        </li>
                    </ul>
                ),
            },
            {
                id: 'rights',
                heading: 'Your choices',
                body: (
                    <>
                        <ul>
                            <li>Change your name and email address from your profile.</li>
                            <li>Switch the email digest off from your profile.</li>
                            <li>Ask for a copy of your data, a correction, or deletion of your account.</li>
                        </ul>
                        <p>Send those requests through the {contact}. We reply to the address on the account.</p>
                    </>
                ),
            },
            {
                id: 'security',
                heading: 'Security',
                body: (
                    <p>
                        Passwords and verification codes are hashed, sessions are tied to a signed cookie, forms are
                        protected against cross-site request forgery, and sign-in and sign-up attempts are rate limited.
                        No system is perfectly secure; if you think your account has been accessed by someone else,
                        reset your password and tell us.
                    </p>
                ),
            },
            {
                id: 'changes',
                heading: 'Changes to this policy',
                body: (
                    <p>
                        When this policy changes we update the date at the top of the page. If a change materially
                        affects how your information is used, we will tell account holders by email before it takes
                        effect.
                    </p>
                ),
            },
        ],
    },
    terms: {
        title: 'Terms of use',
        summary: 'The agreement between you and Sahakarya when you create an account or use a workspace.',
        sections: [
            {
                id: 'agreement',
                heading: 'Agreeing to these terms',
                body: (
                    <p>
                        By creating an account or using Sahakarya you agree to these terms and to the{' '}
                        <Link href="/legal/privacy">privacy policy</Link>. If you use Sahakarya on behalf of a company,
                        you confirm that you are allowed to accept these terms for it.
                    </p>
                ),
            },
            {
                id: 'account',
                heading: 'Your account',
                body: (
                    <ul>
                        <li>Give a real email address; we verify it before the account is created.</li>
                        <li>
                            Keep your password to yourself. You are responsible for what happens under your account.
                        </li>
                        <li>One person per account. Invite teammates instead of sharing a login.</li>
                        <li>Tell us promptly if you believe someone else has used your account.</li>
                    </ul>
                ),
            },
            {
                id: 'workspaces',
                heading: 'Workspaces and organizations',
                body: (
                    <>
                        <p>
                            The person who creates a workspace or organization administers it. Admins decide who is
                            invited, what role each person has, and can remove people or content.
                        </p>
                        <p>
                            An organization that enables the HR workspace is responsible for the records it keeps there
                            — including attendance, leave and payroll — and for having the right to keep them under the
                            employment and data protection law that applies to it.
                        </p>
                    </>
                ),
            },
            {
                id: 'content',
                heading: 'Your content',
                body: (
                    <p>
                        What you put into Sahakarya stays yours. You give us permission to store, process and display it
                        only as needed to run the service for you and the people you share it with. You are responsible
                        for having the right to upload it.
                    </p>
                ),
            },
            {
                id: 'conduct',
                heading: 'Acceptable use',
                body: (
                    <>
                        <p>Do not use Sahakarya to:</p>
                        <ul>
                            <li>break the law or infringe someone else’s rights;</li>
                            <li>upload malware, or content that is unlawful, abusive or harassing;</li>
                            <li>access workspaces or data you have not been given access to;</li>
                            <li>probe, overload or disrupt the service, or get around its limits;</li>
                            <li>send unsolicited bulk invitations or messages.</li>
                        </ul>
                        <p>We may suspend an account that does any of these.</p>
                    </>
                ),
            },
            {
                id: 'payroll',
                heading: 'Payroll and HR figures',
                body: (
                    <p>
                        Payroll, leave and attendance calculations are produced from the numbers and rules your
                        organization enters. They are a working tool, not tax, legal or accounting advice. Your
                        organization is responsible for checking the results before paying or filing anything.
                    </p>
                ),
            },
            {
                id: 'availability',
                heading: 'Availability and changes',
                body: (
                    <p>
                        We work to keep Sahakarya available but do not promise it will be uninterrupted or free of
                        errors. Features may be added, changed or withdrawn. We will give reasonable notice before
                        removing something you rely on.
                    </p>
                ),
            },
            {
                id: 'ending',
                heading: 'Ending your use',
                body: (
                    <p>
                        You may stop using Sahakarya at any time and ask us to delete your account through the {contact}
                        . We may suspend or close an account that breaks these terms. Where we can, we will warn you
                        first and give you a chance to export your content.
                    </p>
                ),
            },
            {
                id: 'liability',
                heading: 'Warranty and liability',
                body: (
                    <p>
                        Sahakarya is provided “as is”. To the extent the law allows, we give no warranties beyond those
                        stated here and are not liable for indirect or consequential loss, lost profit, or lost data
                        arising from use of the service. Nothing in these terms limits liability that cannot be limited
                        by law.
                    </p>
                ),
            },
            {
                id: 'changes',
                heading: 'Changes to these terms',
                body: (
                    <p>
                        We may update these terms. The date at the top shows the current version, and we will email
                        account holders before a material change takes effect. Continuing to use Sahakarya after that
                        date means you accept the new terms.
                    </p>
                ),
            },
        ],
    },
    cookies: {
        title: 'Cookie policy',
        summary:
            'Sahakarya sets only the cookies it needs to sign you in and keep forms safe. There are no advertising or analytics cookies.',
        sections: [
            {
                id: 'what',
                heading: 'What we store in your browser',
                body: (
                    <>
                        <div
                            className="overflow-x-auto rounded-[12px] border border-[color:var(--rule)] [&_:is(th,td)]:px-4 [&_:is(th,td)]:py-3 [&_:is(th,td)]:text-left [&_:is(th,td)]:align-top [&_td]:border-t [&_td]:border-[color:var(--hair)] [&_td]:text-[color:var(--pen-2)] [&_td:first-child]:font-semibold [&_td:first-child]:whitespace-nowrap [&_td:first-child]:text-[color:var(--pen)] [&_th]:font-mono [&_th]:text-[11.5px] [&_th]:font-medium [&_th]:tracking-[0.08em] [&_th]:text-[color:var(--pen-3)] [&_th]:uppercase"
                            role="region"
                            aria-label="Browser storage"
                            tabIndex={0}
                        >
                            <table className="w-full min-w-[560px] border-collapse text-[14.5px] leading-[1.5]">
                                <thead>
                                    <tr>
                                        <th scope="col">Name</th>
                                        <th scope="col">Kind</th>
                                        <th scope="col">Purpose</th>
                                        <th scope="col">Lasts</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>Session cookie</td>
                                        <td>Cookie, essential</td>
                                        <td>Keeps you signed in and remembers which workspace you have open.</td>
                                        <td>Until you log out or the session expires through inactivity</td>
                                    </tr>
                                    <tr>
                                        <td>
                                            <code>XSRF-TOKEN</code>
                                        </td>
                                        <td>Cookie, essential</td>
                                        <td>
                                            Proves that a form or action was sent from Sahakarya itself, not from
                                            another site.
                                        </td>
                                        <td>Same as the session</td>
                                    </tr>
                                    <tr>
                                        <td>
                                            <code>sahakarya-theme</code>
                                        </td>
                                        <td>Local storage, preference</td>
                                        <td>Remembers a light or dark theme if you choose one. Never sent to us.</td>
                                        <td>Until you switch back to “system” or clear site data</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p>
                            Because these are strictly necessary for the service you asked for, we do not show a cookie
                            consent banner.
                        </p>
                    </>
                ),
            },
            {
                id: 'not',
                heading: 'What we do not use',
                body: (
                    <ul>
                        <li>No advertising cookies.</li>
                        <li>No analytics or behaviour tracking cookies.</li>
                        <li>No social media pixels or embedded trackers.</li>
                    </ul>
                ),
            },
            {
                id: 'third-parties',
                heading: 'Third parties',
                body: (
                    <p>
                        The typefaces on this site are loaded from Bunny Fonts. Your browser contacts their servers to
                        fetch the font files, which reveals your IP address to them as with any web request; they set no
                        cookies.
                    </p>
                ),
            },
            {
                id: 'control',
                heading: 'Controlling cookies',
                body: (
                    <p>
                        You can block or delete cookies in your browser settings. If you block the session cookie you
                        will not be able to sign in. Logging out removes your session.
                    </p>
                ),
            },
            {
                id: 'changes',
                heading: 'Changes',
                body: (
                    <p>
                        If we start using any other cookie we will list it here first, and ask for consent where the law
                        requires it. See the <Link href="/legal/privacy">privacy policy</Link> for how we handle
                        personal information generally.
                    </p>
                ),
            },
        ],
    },
};
