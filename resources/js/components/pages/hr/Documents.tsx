import CalendarMonthInput from '@/components/ui/CalendarMonthInput';
import { FilePdf, UploadSimple } from '@phosphor-icons/react';
import { useState } from 'react';
import {
    actions,
    badge,
    card,
    cardEmptyNote,
    EmployeeField,
    Field,
    FormDialog,
    HRForm,
    pill,
    record,
    recordHead,
    records,
    SectionHead,
    who,
    whoDetail,
    type Member,
} from './HRForm';
import { button, buttonPrimary } from '@/lib/ui';
import { cn } from '@/lib/utils';

const documentAction = 'm-0 min-h-9 min-w-[120px] px-[14px] py-[6px]';
import { useHRDates } from './format';

export type Document = {
    id: number;
    member_id: number;
    title: string;
    kind: 'contract' | 'payslip';
    period: string;
    published: boolean;
};

export default function Documents({
    base,
    documents,
    members,
    admin,
    employeeName,
    kinds = ['contract', 'payslip'],
    only,
    query = '',
}: {
    base: string;
    documents: Document[];
    members: Member[];
    admin: boolean;
    employeeName: (id: number) => string;
    kinds?: Document['kind'][];
    /** Fix the section to one employee, and where saves return to. */
    only?: number;
    query?: string;
}) {
    const { formatMonth } = useHRDates();
    return (
        <>
            {kinds.map((kind) => (
                <section key={kind} className={card}>
                    <SectionHead
                        title={kind === 'contract' ? 'Contracts' : 'Payslip files'}
                        hint={
                            admin
                                ? 'Uploads stay private until you share them with the employee.'
                                : 'Files your organization has shared with you.'
                        }
                    >
                        {admin && members.some((member) => member.active) && (
                            <FormDialog
                                trigger={
                                    <>
                                        <UploadSimple size={15} weight="bold" /> Upload {kind}
                                    </>
                                }
                                title={kind === 'contract' ? 'Upload a contract' : 'Upload a payslip'}
                                description="PDF only. The employee sees it after you share it."
                                action={base + '/documents' + query}
                                label="Upload PDF"
                            >
                                <input type="hidden" name="kind" value={kind} />
                                <div className="col-span-full grid gap-3">
                                    <EmployeeField members={members} only={only} />
                                    <Field label="Document title">
                                        <input name="title" maxLength={150} required />
                                    </Field>
                                    {kind === 'payslip' && (
                                        <Field label="Pay period">
                                            <CalendarMonthInput name="period" required />
                                        </Field>
                                    )}
                                    <PDFFileField />
                                </div>
                            </FormDialog>
                        )}
                    </SectionHead>
                    {!documents.some((document) => document.kind === kind) && (
                        <p className={cardEmptyNote}>No {kind === 'contract' ? 'contracts' : 'payslips'} yet.</p>
                    )}
                    <div className={records}>
                        {documents
                            .filter((document) => document.kind === kind)
                            .map((document) => {
                                const action = base + '/documents/' + document.id;
                                return (
                                    <article key={document.id} className={record}>
                                        <header className={recordHead}>
                                            <FilePdf size={22} aria-hidden="true" />
                                            <span className={who}>
                                                <strong>{document.title}</strong>
                                                <small className={whoDetail}>
                                                    {employeeName(document.member_id)}
                                                    {document.period && ' · ' + formatMonth(document.period)}
                                                </small>
                                            </span>
                                            <div className={cn(actions, 'items-center gap-2')}>
                                                <span className={badge(document.published ? 'good' : 'draft')}>
                                                    {document.published ? 'Shared' : 'Not shared'}
                                                </span>
                                                <a href={action} className={cn(button, documentAction)}>
                                                    Download
                                                </a>
                                                {admin && document.kind === 'contract' && (
                                                    <FormDialog
                                                        trigger="Edit contract"
                                                        title="Edit contract"
                                                        description="You can rename the contract or replace its PDF. Share a replacement again when it’s ready."
                                                        action={action + query}
                                                        method="put"
                                                        label="Save contract"
                                                    >
                                                        <div className="col-span-full grid gap-3">
                                                            <Field label="Document title">
                                                                <input
                                                                    name="title"
                                                                    defaultValue={document.title}
                                                                    maxLength={150}
                                                                    required
                                                                />
                                                            </Field>
                                                            <PDFFileField optional />
                                                        </div>
                                                    </FormDialog>
                                                )}
                                                {admin && !document.published && (
                                                    <HRForm
                                                        action={action + query}
                                                        method="patch"
                                                        label="Share with employee"
                                                        // On an employee's profile this is the primary action.
                                                        buttonClassName={
                                                            only ? cn(pill, buttonPrimary, documentAction) : undefined
                                                        }
                                                    />
                                                )}
                                            </div>
                                        </header>
                                    </article>
                                );
                            })}
                    </div>
                </section>
            ))}
        </>
    );
}

function PDFFileField({ optional = false }: { optional?: boolean }) {
    const [filename, setFilename] = useState('');
    return (
        <Field label={optional ? 'Replace PDF (optional)' : 'PDF file'}>
            <span className="relative flex min-h-[42px] min-w-0 cursor-pointer items-center gap-2 rounded-[11px] border border-line bg-surface px-3 py-[9px] focus-within:border-brand focus-within:outline-[3px] focus-within:outline-brand-soft focus-within:outline-solid">
                <input
                    className="pointer-events-none absolute inset-0 opacity-0"
                    name="file"
                    type="file"
                    accept=".pdf,application/pdf"
                    required={!optional}
                    onChange={(event) => setFilename(event.currentTarget.files?.[0]?.name ?? '')}
                />
                <UploadSimple size={17} className="shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{filename || 'Choose PDF'}</span>
                {filename && <span aria-hidden>Change</span>}
            </span>
        </Field>
    );
}
