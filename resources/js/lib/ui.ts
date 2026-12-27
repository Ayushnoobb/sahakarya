// Tailwind utility strings for styles shared by more than one area of the app.
// Each constant reproduces the base look of one legacy class (named in the comment above it).
//
// How to use them:
// - Combine with `cn()` from '@/lib/utils' and put contextual overrides last:
//   `cn(button, buttonPrimary, 'min-h-8 px-3 text-[12.5px]')`.
// - Several constants style their children through variants such as `[&_input]:h-[42px]`.
//   Those selectors are more specific than a plain utility written on the child itself, so
//   override them on the SAME element with the SAME variant: `cn(field, '[&_input]:h-[46px]')`.
// - Elements still inherit the defaults of the `.teamspace` root (font, `button:disabled`,
//   `:focus-visible` outline, `h1`/`h2` sizes). Popups rendered in a portal keep `teamspace` on their root.
// - Shadows: write `shadow-(--shadow-sm)` / `-md` / `-lg` for the app's own shadows. Plain `shadow-sm`
//   compiles to Tailwind's default shadow, not the app's `--shadow-sm`.
// - <Avatar>, <Brand> and <FormModal> still carry their old class (`sk-avatar`, `sk-brand`, `ts-form-modal`) as a
//   hook with no styles of its own, so rules such as `.sk-profile-identity > .sk-avatar` keep working until the
//   parent is converted. When you convert such a parent, carry the rule over as a variant on the parent,
//   e.g. `[&>.sk-avatar]:-mt-[58px]`.
// - `.teamspace button, input, select { font: inherit }` outranks a single legacy class, so on those elements a
//   legacy `font-size` / `font-weight` / `line-height` often never applied. The constants account for that
//   (e.g. `[&:is(button)]:leading-[inherit]`); check the same thing for your own classes.
// - Dark mode is handled by the colour tokens; the few dark-only rules use `[:root[data-theme='dark']_&]:`.

// .ts-button
// Contextual rules seen elsewhere (not included): `.ts-onboarding-form .ts-button` (mt-[22px] min-w-[120px]),
// `.ts-invite-form .ts-button` (min-h-[41px]), `.ts-auth-fields .ts-button`, `.sk-hero .ts-button`,
// `@media (max-width: 760px) .ts-page-heading .ts-button` (text-[11px]) and many `.sk-hr …` size overrides.
export const button = [
    'inline-flex items-center justify-center gap-[7px] min-h-9 py-[7px] px-4 border border-line-strong',
    'rounded-full bg-surface text-ink text-[13px] font-[550] leading-[1.4] [&:is(button)]:leading-[inherit]',
    'whitespace-nowrap shadow-(--shadow-sm) transition-[background,border-color,transform,box-shadow]',
    'duration-[120ms] ease-[ease] hover:border-ink-4 hover:bg-surface-2',
    '[&:active:not(:disabled)]:[transform:translateY(1px)]',
].join(' ');

// .ts-primary (with .ts-button)
// Contextual: `.sa-auth .ts-primary` (min-h-[46px] rounded-[11px] text-[15px] font-[650]),
// `.ts-category-task-form .ts-primary`, `.sk-hero`/`.sk-hr-hero .ts-button.ts-primary`, `.sk-step-actions .ts-primary`,
// and `.is-guest :is(.ts-page-heading .ts-primary, .sk-panel-empty .ts-primary)` is `display: none !important`.
export const buttonPrimary = [
    'border-transparent bg-brand text-on-brand shadow-[inset_0_1px_0_#ffffff26,0_8px_18px_-8px_#12131680]',
    "hover:border-transparent hover:bg-brand-strong [:root[data-theme='dark']_&]:text-[#0b0d17]",
    "[:root[data-theme='dark']_&]:shadow-[inset_0_1px_0_#ffffff33,0_1px_2px_#0b102033,0_6px_16px_-6px_color-mix(in_srgb,var(--brand)_70%,transparent)]",
].join(' ');

// .ts-danger (with .ts-button)
export const buttonDanger = [
    'border-transparent bg-danger text-white hover:border-transparent hover:bg-danger-ink',
    "[:root[data-theme='dark']_&]:hover:bg-danger [:root[data-theme='dark']_&]:hover:brightness-110",
].join(' ');

// .ts-icon-button
// Contextual: `.ts-task-card-top .ts-icon-button` (opacity), `.ts-task-column-heading .ts-icon-button:hover`,
// and `.is-guest` hides it inside task columns, cards and list items.
export const iconButton = [
    'inline-grid place-items-center shrink-0 w-[29px] h-[29px] rounded-[8px] text-ink-3',
    'transition-[background,color] duration-[120ms] ease-[ease]',
    'hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] hover:text-ink',
].join(' ');

// .sk-icon-action
// Contextual: `.pb-nav .sk-icon-action` (public header).
export const iconAction = [
    'grid place-items-center shrink-0 w-10 h-10 border border-line rounded-full bg-surface text-ink-2',
    'transition-[background,color] duration-[120ms] ease-[ease]',
    'hover:bg-[color-mix(in_srgb,var(--ink)_7%,transparent)] hover:text-ink',
].join(' ');

// .ts-field (label + control). Styles its first `span` (the label text) and any `input` / `select` inside.
// Contextual: `.sa-auth .ts-field input` (h-[46px] text-[15px], 16px on small screens), `.sk-hr .ts-field …`,
// `.sk-hr-dialog-form .ts-field` (see `hrDialogField`), `.sk-org-empty .ts-field`, `.ts-invite-form .ts-field` (flex-1).
export const field = [
    'flex flex-col gap-2 text-left [&>span:first-child]:text-ink-2 [&>span:first-child]:text-[12.5px]',
    '[&>span:first-child]:font-semibold [&_:is(input,select)]:h-[42px] [&_:is(input,select)]:border',
    '[&_:is(input,select)]:border-line-strong [&_:is(input,select)]:rounded-[10px]',
    '[&_:is(input,select)]:bg-surface [&_:is(input,select)]:text-ink [&_:is(input,select)]:text-[14px]',
    '[&_:is(input,select)]:shadow-(--shadow-sm) [&_:is(input,select)]:transition-[border-color,box-shadow]',
    '[&_:is(input,select)]:duration-150 [&_:is(input,select)]:ease-[ease] [&_input]:w-full [&_input]:min-w-0',
    '[&_input]:py-[10px] [&_input]:px-3 [&_input]:placeholder:text-ink-4 [&_select]:w-full [&_select]:py-0',
    "[&_select]:px-3 [&_input:hover:not(:focus-visible):not([aria-invalid='true'])]:border-ink-4",
    "[&_input:focus-visible]:outline-0 [&_input:focus-visible:not([aria-invalid='true'])]:border-brand",
    "[&_input:focus-visible:not([aria-invalid='true'])]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)]",
    "[&_input[aria-invalid='true']]:border-danger",
    "[&_input[aria-invalid='true']]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--danger)_14%,transparent)]",
    "[&_input[type='file']]:h-auto [&_input[type='file']]:p-[7px] [&_input[type='file']]:text-ink-3",
    "[&_input[type='file']]:text-[12.5px] [&_input[type='file']]:file:mr-[10px]",
    "[&_input[type='file']]:file:py-[6px] [&_input[type='file']]:file:px-[11px]",
    "[&_input[type='file']]:file:border-0 [&_input[type='file']]:file:rounded-[7px]",
    "[&_input[type='file']]:file:bg-tint [&_input[type='file']]:file:text-brand-ink",
    "[&_input[type='file']]:file:font-semibold [&_input[type='file']]:file:cursor-pointer",
].join(' ');

// .ts-error
// Contextual: `.sa-auth .ts-error` (m-0), `.ts-message-composer .ts-error`, `.sk-hr form:has(.ts-field) > .ts-error`,
// `.sk-hr-dialog-form > .ts-error` (see `hrDialogError`).
export const errorText = 'my-2 mx-0 text-danger-ink text-[12px] leading-[1.6]';

// .ts-caption
// Contextual: `.ts-header-switcher .ts-caption` (hidden), `.ts-task-column-heading > .ts-caption`,
// `.ts-task-card-top .ts-caption`, `.ts-task-list-heading > .ts-caption`, `.ts-message-composer .ts-caption`,
// `.ts-picture-field .ts-caption` (mt-2), `@media (max-width: 760px) .ts-list-toolbar > .ts-caption` (text-[11px]).
export const caption = 'block text-ink-3 text-[12px]';

// .ts-table-wrap
export const tableWrap = 'overflow-x-auto border border-line rounded-[24px] bg-surface shadow-(--shadow-sm)';

// .ts-table
// Contextual: `.sk-hr .ts-table :is(td, th)` (whitespace-nowrap).
export const table = [
    'w-full border-collapse text-left max-[760px]:min-w-[470px] [&_th]:py-[11px] [&_th]:px-5 [&_th]:border-b',
    '[&_th]:border-line [&_th]:bg-surface-2 [&_th]:text-ink-3 [&_th]:text-[11px] [&_th]:font-semibold',
    '[&_th]:tracking-[0.06em] [&_th]:uppercase [&_th:first-child]:w-[60%] [&_td]:border-t [&_td]:border-line',
    '[&_td]:py-[13px] [&_td]:px-5 [&_td]:text-ink-2 [&_td]:text-[13px] [&_tbody_tr:first-child_td]:border-t-0',
    '[&_tr:hover_td]:bg-surface-2',
].join(' ');

// .ts-role
export const role = [
    'inline-flex items-center gap-[5px] py-[2px] px-2 border border-line rounded-full bg-surface-2 text-ink-2',
    'text-[11.5px] font-[550]',
].join(' ');

// .ts-owner (with .ts-role)
export const roleOwner = 'border-transparent bg-purple-tint text-purple-ink';

// .ts-page-heading (its `h1` is sized by `.teamspace h1`)
// Contextual: `.ts-onboarding .ts-page-heading`, `.sk-orgpage .ts-page-heading`, `.ts-page-heading .sk-eyebrow` (mt-0),
// `.ts-page-heading + .ts-list-toolbar` (mt-0), `@media (max-width: 760px) .ts-page-heading .ts-button` (text-[11px]).
export const pageHeading = [
    'flex items-end justify-between gap-5 mb-7 max-[860px]:flex-col max-[860px]:items-start',
    'max-[380px]:flex-wrap [&_p]:mt-[10px] [&_p]:max-w-[640px] [&_p]:text-ink-3 [&_p]:text-[14.5px]',
].join(' ');

// .ts-empty
export const empty = [
    'flex flex-col items-center gap-[6px] py-10 px-5 text-ink-4 text-center [&_h2]:mt-[6px] [&_h2]:text-ink',
    '[&_h2]:text-[14.5px] [&_h2]:font-semibold [&_p]:max-w-[300px] [&_p]:text-ink-3 [&_p]:text-[13px]',
].join(' ');

// .sk-panel-empty
// Contextual: `.sk-hr .sk-panel-empty form` (mt-[14px]), `.is-guest .sk-panel-empty .ts-primary` (hidden).
export const panelEmpty = [
    'flex flex-col items-center gap-[6px] py-10 px-5 text-ink-4 text-center [&_h3]:mt-[6px] [&_h3]:text-ink',
    '[&_h3]:text-[14.5px] [&_h3]:font-semibold [&_p]:max-w-[300px] [&_p]:text-ink-3 [&_p]:text-[13px]',
].join(' ');

// .sk-panel
// Contextual: `@media (max-width: 1100px) .sk-bento > .sk-panel` (grid-area auto, span 12).
export const panel = 'min-w-0 pt-[22px] px-6 pb-4 border border-line rounded-[24px] bg-surface shadow-(--shadow-sm)';

// .sk-panel-heading
export const panelHeading = [
    'flex items-baseline justify-between gap-3 mb-3 [&_h2]:text-[17px] [&_h2]:font-[650]',
    '[&_h2]:tracking-[-0.2px]',
].join(' ');

// .ts-onboarding-form
// Not included: `.ts-onboarding-form .ts-button` (add 'mt-[22px] min-w-[120px]' to buttons inside it)
// and everything under `.sk-hr .ts-onboarding-form`, which restyles the card almost completely.
export const onboardingForm = [
    'mt-9 p-6 border border-line rounded-[16px] bg-surface shadow-(--shadow-sm)',
    'animate-[sk-rise_0.3s_var(--ease-out)_both] [&>p]:mt-[7px] [&>p]:text-ink-3 [&>p]:text-[13px]',
    '[&_form]:mt-[25px] [&_h2]:text-[17px]',
].join(' ');

// .ts-project-form (styles any `textarea` inside)
export const projectForm = [
    'mt-[22px] flex flex-col gap-[14px] max-w-[650px] [&_textarea]:w-full [&_textarea]:h-auto',
    '[&_textarea]:min-h-[100px] [&_textarea]:resize-y [&_textarea]:py-[10px] [&_textarea]:px-3',
    '[&_textarea]:border [&_textarea]:border-line-strong [&_textarea]:rounded-[10px] [&_textarea]:bg-surface',
    '[&_textarea]:text-ink [&_textarea]:text-[14px] [&_textarea]:leading-[1.55]',
    '[&_textarea]:shadow-(--shadow-sm) [&_textarea]:transition-[border-color,box-shadow]',
    '[&_textarea]:duration-150 [&_textarea]:ease-[ease]',
    "[&_textarea:hover:not(:focus-visible):not([aria-invalid='true'])]:border-ink-4",
    "[&_textarea:focus-visible]:outline-0 [&_textarea:focus-visible:not([aria-invalid='true'])]:border-brand",
    "[&_textarea:focus-visible:not([aria-invalid='true'])]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)]",
    "[&_textarea[aria-invalid='true']]:border-danger",
    "[&_textarea[aria-invalid='true']]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--danger)_14%,transparent)]",
].join(' ');

// .ts-form-modal .ts-project-form — add to `projectForm` when the form sits inside <FormModal>.
export const projectFormInModal = 'max-w-none m-0';

// .ts-project-form-actions
// Contextual: `.sk-profile-form .ts-project-form-actions` (mt-1), `.sk-hr-dialog-form …` (see `hrDialogActions`).
export const projectFormActions = 'flex gap-[10px]';

// .ts-form-modal .ts-project-form-actions — add to `projectFormActions` when the row sits inside <FormModal>.
export const projectFormActionsInModal =
    'justify-end mt-[6px] pt-[18px] border-t border-line [&>button:first-child]:order-1';

// .sk-hr-dialog-form (two-column form used inside <FormModal>)
// The legacy rules also reached children by class. Those are separate constants below:
// `hrDialogField` for fields, `hrDialogError` for a direct-child error, `hrDialogActions` for the button row.
// Not included: `.sk-hr-check` (direct child spans all columns: 'col-span-full'), `fieldset > .sk-hr-break-row`
// ('col-span-full'), `fieldset > .ts-button` ('justify-self-start min-h-9'), `fieldset.sk-hr-group:last-of-type`
// ('grid-cols-[repeat(2,minmax(0,1fr))]'), and `.ts-form-modal:has(.sk-hr-dialog-form.is-wide)` which widens the
// modal: <FormModal> does that itself when it contains the `modal-wide` marker class, see `hrDialogFormWide`.
export const hrDialogForm = [
    'grid grid-cols-[repeat(2,minmax(0,1fr))] items-end gap-[14px] max-[640px]:grid-cols-[1fr]',
    '[&>label:first-of-type:nth-last-of-type(odd)]:col-span-full [&>:is(fieldset,p)]:col-span-full',
    '[&_fieldset]:grid [&_fieldset]:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] [&_fieldset]:items-end',
    '[&_fieldset]:gap-3 [&_fieldset]:min-w-0 [&_fieldset]:m-0 [&_fieldset]:p-[14px] [&_fieldset]:border',
    '[&_fieldset]:border-line [&_fieldset]:rounded-[14px] [&_fieldset]:bg-surface-2',
    '[&_fieldset>p]:col-span-full [&_legend]:py-0 [&_legend]:px-[6px] [&_legend]:text-ink-2',
    '[&_legend]:text-[12px] [&_legend]:font-[650] [&_legend]:tracking-[0.04em] [&_legend]:uppercase',
    '[&_p]:text-ink-3 [&_p]:text-[12.5px] [&_p]:leading-[1.5]',
].join(' ');

// .sk-hr-dialog-form.is-wide — combine with `hrDialogForm`. `modal-wide` is a marker class with no CSS:
// <FormModal> widens to 760px when it contains it (was `.ts-form-modal:has(.sk-hr-dialog-form.is-wide)`).
export const hrDialogFormWide = [
    'modal-wide grid-cols-[repeat(3,minmax(0,1fr))] max-[640px]:grid-cols-[1fr]',
    '[&>label:first-of-type:nth-last-of-type(odd)]:col-auto',
].join(' ');

// .sk-hr-dialog-form .ts-field — use instead of `field` inside an `hrDialogForm`.
export const hrDialogField = [
    'grid gap-[6px] min-w-0 m-0 text-left [&>span]:text-ink-2 [&>span]:text-[12.5px] [&>span]:font-semibold',
    '[&_:is(input,select,textarea)]:w-full [&_:is(input,select,textarea)]:min-h-[42px]',
    '[&_:is(input,select,textarea)]:py-[9px] [&_:is(input,select,textarea)]:px-3',
    '[&_:is(input,select,textarea)]:border [&_:is(input,select,textarea)]:border-line',
    '[&_:is(input,select,textarea)]:rounded-[11px] [&_:is(input,select,textarea)]:bg-surface',
    '[&_:is(input,select,textarea)]:text-ink [&_:is(input,select,textarea)]:text-[14px]',
    '[&_:is(input,select)]:h-[42px] [&_:is(input,select)]:shadow-(--shadow-sm)',
    '[&_:is(input,select)]:transition-[border-color,box-shadow] [&_:is(input,select)]:duration-150',
    '[&_:is(input,select)]:ease-[ease] [&_input]:min-w-0 [&_input]:placeholder:text-ink-4',
    '[&_:is(input,select,textarea):focus-visible]:border-brand',
    '[&_:is(input,select,textarea):focus-visible]:outline-[3px]',
    '[&_:is(input,select,textarea):focus-visible]:outline-solid',
    '[&_:is(input,select,textarea):focus-visible]:outline-brand-soft',
    '[&_:is(input,select,textarea):focus-visible]:outline-offset-0',
    "[&_input:focus-visible:not([aria-invalid='true'])]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)]",
    "[&_input[aria-invalid='true']]:shadow-[0_0_0_4px_color-mix(in_srgb,var(--danger)_14%,transparent)]",
    "[&_input[type='file']]:h-auto [&_input[type='file']]:file:mr-[10px] [&_input[type='file']]:file:py-[6px]",
    "[&_input[type='file']]:file:px-[11px] [&_input[type='file']]:file:border-0",
    "[&_input[type='file']]:file:rounded-[7px] [&_input[type='file']]:file:bg-tint",
    "[&_input[type='file']]:file:text-brand-ink [&_input[type='file']]:file:font-semibold",
    "[&_input[type='file']]:file:cursor-pointer",
].join(' ');

// .sk-hr-dialog-form > .ts-error — combine with `errorText`.
export const hrDialogError = 'col-span-full m-0 pl-[18px]';

// .sk-hr-dialog-form .ts-project-form-actions — combine with `projectFormActions` (+ `projectFormActionsInModal`).
export const hrDialogActions = 'col-span-full mt-1';

// .ts-profile-positioner
export const profilePositioner = 'z-50';

// .teamspace.ts-profile-popup — keep the `teamspace` class on the popup next to this constant.
export const profilePopup = [
    'w-[215px] max-w-[calc(100vw-24px)] p-[6px] border border-line rounded-[14px] bg-surface text-ink',
    'shadow-(--shadow-lg) animate-[sk-pop-in_0.16s_var(--ease-out)]',
].join(' ');

// .ts-profile-menu-item
// Contextual: `.ts-profile-menu-item.ts-category-menu-option[data-highlighted|data-checked]` and
// `.ts-category-actions-popup .ts-profile-menu-item:not(.ts-delete-option)[data-highlighted]` (category colours).
export const profileMenuItem = [
    'flex items-center gap-[9px] py-2 px-[10px] rounded-[8px] text-ink-2 text-[13.5px] font-medium',
    '[&:is(button,input,select)]:[font:inherit] cursor-pointer',
    '[&:not(:is(button,a):focus-visible)]:outline-none data-[highlighted]:bg-surface-2',
    'data-[highlighted]:text-ink',
].join(' ');

// .ts-delete-option (with .ts-profile-menu-item)
export const deleteOption = 'text-danger-ink data-[highlighted]:bg-danger-tint data-[highlighted]:text-danger-ink';

// .ts-status-dot (the colour comes from an inline `background`)
// Contextual: `.sk-chip > span:last-child:not(.ts-status-dot)` styles the chip's count, not the dot.
export const statusDot = [
    'inline-block shrink-0 w-2 h-2 rounded-[50%]',
    'shadow-[0_0_0_3px_color-mix(in_srgb,currentColor_0%,transparent)]',
].join(' ');

// .ts-priority — combine with `priorityLevel[level]`.
// Contextual: inside `.sk-task-rows` on screens up to 640px a priority that directly follows the row title
// gets 'max-[640px]:ml-5'.
export const priority = [
    'inline-flex items-center gap-1 py-[2px] px-[7px] rounded-[6px] bg-surface-2 text-ink-3 text-[11.5px]',
    'font-[550] capitalize',
].join(' ');

// .ts-priority-low / -medium / -high / -urgent, keyed by level: `cn(priority, priorityLevel[task.priority])`
export const priorityLevel: Record<string, string> = {
    low: '[&_svg]:text-ink-4',
    medium: '[&_svg]:text-brand',
    high: 'bg-warn-tint text-warn-ink',
    urgent: 'bg-danger-tint text-danger-ink',
};

// .ts-team-initial (the hue comes from an inline `--h`)
// Contextual: `.ts-header-switcher .ts-team-initial` (28px round, text-[13px]).
export const teamInitial = [
    'grid place-items-center shrink-0 w-[34px] h-[34px] rounded-[10px]',
    'bg-[oklch(var(--avatar-l)_var(--avatar-c)_var(--h,280))]',
    'text-[oklch(var(--avatar-ink-l)_0.13_var(--h,280))] text-[15px] font-[650]',
].join(' ');

// .sk-avatar (prefer the <Avatar> component; the hue comes from an inline `--h`)
// Contextual: `.ts-task-assignee.sk-avatar` (26px, text-[10px]), `.ts-chat-message > .ts-task-assignee.sk-avatar`,
// `.sk-profile-identity > .sk-avatar` (-mt-[58px]), `.sk-avatar-stack .sk-avatar`.
export const avatar = [
    'inline-grid place-items-center shrink-0 w-[34px] h-[34px] overflow-hidden rounded-[50%]',
    'bg-[oklch(var(--avatar-l)_var(--avatar-c)_var(--h,280))]',
    'text-[oklch(var(--avatar-ink-l)_0.13_var(--h,280))] text-[12px] font-[650] tracking-[0.02em]',
    'leading-none',
].join(' ');

// .sk-project-glyph (the hue comes from an inline `--h`)
export const projectGlyph = [
    'grid place-items-center shrink-0 w-[34px] h-[34px] rounded-[10px] bg-[oklch(0.62_0.19_var(--h,280))]',
    "text-white [:root[data-theme='dark']_&]:bg-[oklch(var(--avatar-l)_var(--avatar-c)_var(--h,280))]",
    "[:root[data-theme='dark']_&]:text-[oklch(0.6_0.17_var(--h,280))]",
].join(' ');

// .ts-workspace-name
export const workspaceName = 'flex-1 min-w-0 [overflow-wrap:anywhere]';

// .ts-list-toolbar
// Contextual: `.ts-page-heading + .ts-list-toolbar` (mt-0).
export const listToolbar = 'flex items-center justify-between gap-[15px] mt-[18px] mb-4 mx-0';

// .ts-search (a wrapper around an icon and an `input`)
// Contextual: `.ts-search.ts-task-search` (w-60 max-w-full ml-auto; full width and ml-0 up to 860px).
export const search = [
    'flex items-center gap-[9px] w-[290px] max-w-[75%] h-[38px] py-0 px-[11px] border border-line-strong',
    'rounded-full bg-surface text-ink-4 shadow-(--shadow-sm) focus-within:border-brand focus-within:outline-0',
    'focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--brand)_20%,transparent)] [&_input]:w-full',
    '[&_input]:min-w-0 [&_input]:h-full [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-ink',
    '[&_input]:text-[13px] [&_input:not(:focus-visible)]:outline-none',
    '[&_input::-webkit-search-cancel-button]:[filter:grayscale(1)]',
].join(' ');

// .ts-modal-backdrop
export const modalBackdrop = 'fixed inset-0 z-40 bg-[#05071099] backdrop-blur-[4px] animate-[sk-fade_0.18s_ease-out]';

// .ts-modal-heading
export const modalHeading = [
    'flex items-start gap-4 mb-6 [&>div]:flex-1 [&_h2]:text-[19px] [&_h2]:font-[650] [&_h2]:tracking-[-0.3px]',
    '[&_p]:mt-[6px] [&_p]:text-ink-3 [&_p]:text-[13.5px] [&_p]:leading-[1.5]',
].join(' ');

// .sk-eyebrow
// Contextual: `.ts-page-heading .sk-eyebrow` (mt-0).
export const eyebrow = 'mb-[10px] text-brand-ink text-[11.5px] font-semibold tracking-[0.09em] uppercase';

// .sk-file (attachment chip)
// Contextual: `.ts-message-composer > .sk-file` (mb-2).
export const file = [
    'inline-flex items-center gap-1 max-w-full py-[6px] pr-2 pl-[11px] border border-line rounded-[10px]',
    'bg-surface-2 text-ink text-[12.5px] [&:is(button)]:text-[length:inherit] [&>:is(a,span)]:inline-flex',
    '[&>:is(a,span)]:items-center [&>:is(a,span)]:gap-[7px] [&>:is(a,span)]:min-w-0 [&_b]:overflow-hidden',
    '[&_b]:max-w-[220px] [&_b]:font-semibold [&_b]:text-ellipsis [&_b]:whitespace-nowrap [&_small]:shrink-0',
    '[&_small]:text-ink-3 [&_small]:text-[11.5px] [&>button]:grid [&>button]:place-items-center',
    '[&>button]:w-5 [&>button]:h-5 [&>button]:rounded-[50%] [&>button]:text-ink-3 [&>button:hover]:bg-line',
    '[&>button:hover]:text-ink [&:is(a,:has(a)):hover_b]:underline',
    '[&:is(a,:has(a)):hover_b]:underline-offset-[3px]',
].join(' ');

// a.sk-file (the whole chip is a link) — combine with `file`.
export const fileLink = 'gap-[7px] w-fit mt-[6px] pr-[11px]';

// button.sk-file.is-add (the dashed "attach" chip) — combine with `file`.
export const fileAdd = [
    'gap-[7px] pr-[11px] border-dashed bg-transparent text-ink-2 font-semibold hover:border-ink-3',
    'hover:text-ink',
].join(' ');

// .sk-task-rows (a `ul` of task links; styles the `a`, `small` and `time` inside)
// Not included, because they were keyed on child classes: on screens up to 640px the row title
// (`.sk-task-row-title`) takes 'max-[640px]:basis-[calc(100%-24px)]' (compact lists: 'max-[640px]:basis-0'),
// and a `.sk-due` / `.ts-priority` directly after the title takes 'max-[640px]:ml-5'. The 520px rule that
// hid `.sk-due` / `.ts-priority` is cancelled by the later 640px rule (`display: inline-flex`).
export const taskRows = [
    'list-none my-0 -mx-[10px] p-0 [&_a]:flex [&_a]:items-center [&_a]:gap-3 [&_a]:p-[10px]',
    '[&_a]:rounded-[10px] [&_a]:transition-[background] [&_a]:duration-[120ms] [&_a]:ease-[ease]',
    '[&_a]:max-[640px]:flex-wrap [&_a]:max-[640px]:gap-y-[7px] [&_a:hover]:bg-surface-2',
    '[&_small]:overflow-hidden [&_small]:text-ink-3 [&_small]:text-[12px] [&_small]:text-ellipsis',
    '[&_small]:whitespace-nowrap [&_time]:shrink-0 [&_time]:text-ink-4 [&_time]:text-[12px]',
].join(' ');

// .sk-task-rows.is-compact — combine with `taskRows`.
export const taskRowsCompact = '[&_a]:py-2';

// .sk-task-row-title
export const taskRowTitle = [
    'flex flex-1 flex-col gap-[3px] min-w-0 [&_strong]:overflow-hidden [&_strong]:text-ink',
    '[&_strong]:text-[13.5px] [&_strong]:font-semibold [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap',
].join(' ');

// Sidebar navigation rows (links, group toggles, "new project", chat rooms). Was `.sk-sidebar .ts-nav a`,
// `.sk-sidebar .ts-project-nav-toggle`, `.sk-sidebar .ts-project-nav-create`, `.sk-sidebar .ts-chat-navigation a`
// and `.sk-sidebar .ts-chat-start`. Add padding and font size per row, then `navItemIdle` or `navItemActive`.
export const navItem = [
    'relative flex items-center gap-[10px] w-full rounded-full text-ink-2 font-medium',
    'transition-[background,color] duration-[120ms] ease-[ease] [&>svg]:shrink-0',
].join(' ');

// …:hover, and the muted icon of a row that is not the current page
export const navItemIdle = 'hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-ink [&>svg]:text-ink-3';

// …a.is-active (the current page)
export const navItemActive = [
    "bg-ink text-white font-semibold shadow-none [&>svg]:text-white [:root[data-theme='dark']_&]:bg-surface",
    "[:root[data-theme='dark']_&]:text-ink",
    "[:root[data-theme='dark']_&]:[box-shadow:var(--shadow-sm),0_0_0_1px_var(--line)]",
    "[:root[data-theme='dark']_&]:[&>svg]:text-brand",
].join(' ');
