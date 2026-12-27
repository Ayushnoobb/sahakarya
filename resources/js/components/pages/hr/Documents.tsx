import { FilePdf, UploadSimple } from '@phosphor-icons/react';
import { EmployeeField, Field, FormDialog, HRForm, SectionHead, type Member } from './HRForm';
import { formatMonth } from './format';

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
}: {
    base: string;
    documents: Document[];
    members: Member[];
    admin: boolean;
    employeeName: (id: number) => string;
}) {
    return (
        <>
            {(['contract', 'payslip'] as const).map((kind) => (
                <section key={kind} className="ts-onboarding-form">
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
                                action={base + '/documents'}
                                label="Upload PDF"
                            >
                                <input type="hidden" name="kind" value={kind} />
                                <EmployeeField members={members} />
                                <Field label="Document title">
                                    <input name="title" maxLength={150} required />
                                </Field>
                                {kind === 'payslip' && (
                                    <Field label="Pay period">
                                        <input name="period" type="month" required />
                                    </Field>
                                )}
                                <Field label="PDF file">
                                    <input name="file" type="file" accept="application/pdf" required />
                                </Field>
                            </FormDialog>
                        )}
                    </SectionHead>
                    {!documents.some((document) => document.kind === kind) && (
                        <p className="sk-hr-empty">No {kind === 'contract' ? 'contracts' : 'payslips'} yet.</p>
                    )}
                    <div className="sk-hr-records">
                        {documents
                            .filter((document) => document.kind === kind)
                            .map((document) => {
                                const action = base + '/documents/' + document.id;
                                return (
                                    <article key={document.id} className="sk-hr-record">
                                        <header>
                                            <FilePdf size={22} aria-hidden="true" />
                                            <span className="sk-roster-who">
                                                <strong>{document.title}</strong>
                                                <small>
                                                    {employeeName(document.member_id)}
                                                    {document.period && ' · ' + formatMonth(document.period)}
                                                </small>
                                            </span>
                                            <span
                                                className={`sk-hr-badge${document.published ? ' is-good' : ' is-draft'}`}
                                            >
                                                {document.published ? 'Shared' : 'Not shared'}
                                            </span>
                                            <div className="sk-hr-actions">
                                                <a href={action} className="ts-button">
                                                    Download
                                                </a>
                                                {admin && !document.published && (
                                                    <HRForm
                                                        action={action}
                                                        method="patch"
                                                        label="Share with employee"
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
