import type { Team } from '@/types/teams';

// A stage (Lead, Opportunity, Customer…) has its own board; its steps are the columns.
export type LeadStep = { id: number; lead_stage_id: number; name: string; color: string; position: number };
export type LeadStage = { id: number; name: string; position: number; steps: LeadStep[] | null };
export type LeadDocument = {
    id: number;
    name: string;
    size: number;
    created_at: string;
    user?: { id: number; name: string };
};
export type LeadFieldKind =
    | 'text'
    | 'long_text'
    | 'number'
    | 'date'
    | 'email'
    | 'phone'
    | 'link'
    | 'select'
    | 'multi_select'
    | 'checkbox';
// A property the workspace gave its own leads. A lead keeps its value under `f<id>`.
export type LeadField = {
    id: number;
    name: string;
    kind: LeadFieldKind;
    options: string[] | null;
    creatable: boolean;
    required: boolean;
    position: number;
};
export const fieldKinds: { value: LeadFieldKind; label: string; hint: string }[] = [
    { value: 'text', label: 'Short text', hint: 'A name, a passport number, an address line.' },
    { value: 'long_text', label: 'Long text', hint: 'Several lines, such as an address or remarks.' },
    { value: 'number', label: 'Number', hint: 'A budget, a score, a headcount.' },
    { value: 'date', label: 'Date', hint: 'A deadline, a date of birth, an expiry.' },
    { value: 'email', label: 'Email', hint: 'An extra email address.' },
    { value: 'phone', label: 'Phone', hint: 'An extra phone number.' },
    { value: 'link', label: 'Link', hint: 'A website or a shared folder.' },
    { value: 'select', label: 'Choice (pick one)', hint: 'One option from a list.' },
    { value: 'multi_select', label: 'Choice (pick several)', hint: 'Any number of options from a list.' },
    { value: 'checkbox', label: 'Yes / no', hint: 'A tick box.' },
];
export const fieldKey = (field: { id: number }) => `f${field.id}`;
export const hasChoices = (kind: LeadFieldKind) => kind === 'select' || kind === 'multi_select';

export type Lead = {
    id: number;
    lead_step_id: number;
    owner_id: number | null;
    name: string;
    company: string;
    email: string;
    phone: string;
    source: string;
    value: number;
    priority: 'low' | 'medium' | 'high';
    expected_close: string | null;
    next_follow_up: string | null;
    notes: string;
    fields: Record<string, string> | null;
    created_at: string;
    updated_at: string;
    owner?: { id: number; name: string };
    documents: LeadDocument[] | null;
};
export type LeadActivity = {
    id: number;
    kind: string;
    detail: string;
    created_at: string;
    user?: { id: number; name: string };
};
export type Member = { id: number; name: string };
// The page of one stage: `leads` are the ones in it, `summary` counts every step of every stage.
export type LeadStageProps = {
    team: Team;
    stage: { id: number; name: string };
    stages: LeadStage[];
    leads: Lead[];
    summary: Record<string, { count: number; value: number }> | null;
    members: Member[];
    fields: LeadField[];
};
export type LeadProps = {
    team: Team;
    lead: Lead;
    stages: LeadStage[];
    activities: LeadActivity[];
    members: Member[];
    fields: LeadField[];
};
export type LeadFieldsProps = { team: Team; fields: LeadField[] };

export const stageColors = ['#64748B', '#6366F1', '#A855F7', '#06B6D4', '#22C55E', '#F59E0B', '#EC4899', '#EF4444'];
export const leadSources = ['Website', 'Referral', 'Cold call', 'Email campaign', 'Social media', 'Event', 'Partner'];

const amount = new Intl.NumberFormat('en-US');
export function money(value: number) {
    return amount.format(value);
}

export function stageOf(stages: LeadStage[], stepId: number) {
    return stages.find((stage) => (stage.steps ?? []).some((step) => step.id === stepId));
}

export const priorityTone: Record<Lead['priority'], string> = {
    high: 'bg-danger-tint text-danger-ink',
    medium: 'bg-warn-tint text-warn-ink',
    low: 'bg-surface-2 text-ink-3',
};
