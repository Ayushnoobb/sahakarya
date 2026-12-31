export type FeatureGroup = {
    id: string;
    image: string;
    width: number;
    height: number;
    alt: string;
    title: string;
    summary: string;
    features: { title: string; detail: string }[];
};

export const featureGroups: FeatureGroup[] = [
    {
        id: 'projects',
        image: '/site/board.jpg',
        width: 2336,
        height: 1520,
        alt: 'A project board with task cards in Backlog, In progress and Review columns',
        title: 'Projects & task boards',
        summary: 'Plan work on boards your team shapes itself, or switch to a list when you need to scan.',
        features: [
            {
                title: 'Kanban boards',
                detail: 'Drag tasks between columns and reorder them; the board saves as you go.',
            },
            {
                title: 'Comments and @mentions',
                detail: 'Discuss a task where it lives, and mention a teammate to bring them in.',
            },
            { title: 'Files on tasks', detail: 'Attach documents and images of up to 10 MB to any task.' },
            { title: 'Your own columns', detail: 'Create, rename, colour and remove categories per project.' },
            { title: 'Board and list views', detail: 'Flip between a visual board and a compact, sortable list.' },
            {
                title: 'Activity history',
                detail: 'Every task keeps a record of who changed its status, assignee, due date or column.',
            },
            {
                title: 'Rich task details',
                detail: 'Descriptions, assignees, four priority levels, due dates and image attachments.',
            },
            {
                title: 'Filters that stick to the point',
                detail: 'Search tasks, filter by status, or show only what is assigned to you.',
            },
            {
                title: 'Progress at a glance',
                detail: 'Every project shows how much is done, on its card and in its header.',
            },
        ],
    },
    {
        id: 'overview',
        image: '/site/overview.jpg',
        width: 2320,
        height: 1720,
        alt: 'The overview dashboard with a greeting, completion ring and task counters',
        title: 'Overview dashboard',
        summary: 'One screen that answers “what needs me today?” for you and for the team.',
        features: [
            { title: 'Your workload', detail: 'Open, due this week, overdue and completed counts, always current.' },
            { title: 'Assigned to you', detail: 'Your next tasks ordered by due date, with overdue work flagged.' },
            {
                title: 'Team pulse',
                detail: 'A status chart of everything in flight and a completion ring for the workspace.',
            },
            { title: 'Recently updated', detail: 'See what moved across the team without opening every project.' },
            {
                title: 'My tasks',
                detail: 'One list of everything assigned to you, across every workspace you belong to.',
            },
            {
                title: 'Calendar',
                detail: 'A month view of due dates, with your shifts and approved leave alongside.',
            },
            {
                title: 'My day',
                detail: 'Clock in, see today’s shift and check your leave balance without leaving the overview.',
            },
        ],
    },
    {
        id: 'chat',
        image: '/site/chat.jpg',
        width: 2400,
        height: 1280,
        alt: 'A channel conversation with the notification panel open',
        title: 'Team chat',
        summary: 'Conversations live next to the work, so decisions and tasks stay in the same place.',
        features: [
            { title: 'Channels', detail: 'Open spaces for topics and projects; every workspace starts with #general.' },
            { title: 'Direct messages', detail: 'One-to-one conversations with anyone in your workspace.' },
            { title: 'Live delivery', detail: 'Messages arrive in real time over websockets — no refreshing.' },
            {
                title: 'Unread tracking',
                detail: 'Unread counts per conversation and a clear marker of where you left off.',
            },
            { title: 'Readable history', detail: 'Messages grouped by day and author, shown in your local time.' },
            { title: 'File sharing', detail: 'Send a document or image along with a message.' },
        ],
    },
    {
        id: 'notifications',
        image: '/site/email.jpg',
        width: 1280,
        height: 1400,
        alt: 'An email telling someone a task was assigned to them',
        title: 'Notifications & email',
        summary: 'The right nudge at the right time — in the app and in your inbox.',
        features: [
            {
                title: 'In-app notification centre',
                detail: 'Assignments, moves and reminders collect under the bell, live.',
            },
            {
                title: 'Due-date reminders',
                detail: 'A reminder when a task is due today or tomorrow, sent once per deadline.',
            },
            {
                title: 'Branded email',
                detail: 'Invitations, assignments, completions and HR updates arrive as clean, readable emails.',
            },
            {
                title: 'Daily and weekly digests',
                detail: 'Unread-message digests and a Monday task summary — switch them off any time.',
            },
        ],
    },
    {
        id: 'workspaces',
        image: '/site/people.jpg',
        width: 2336,
        height: 1280,
        alt: 'The people page with a member list and an invite link',
        title: 'Workspaces & people',
        summary: 'One account for every team you belong to, and simple ways to bring people in.',
        features: [
            {
                title: 'Multiple workspaces',
                detail: 'Create or join as many teams as you need and switch without signing out.',
            },
            {
                title: 'Share a join link',
                detail: 'Send one link; new people sign up and land directly in the workspace.',
            },
            {
                title: 'Team codes and email invitations',
                detail: 'Prefer a code or a personal invitation? Both work, and invitations expire on their own.',
            },
            { title: 'People directory', detail: 'See members, roles and pending invitations for each workspace.' },
            {
                title: 'Admin, member and guest roles',
                detail: 'Let admins invite people, and give guests a view-and-chat-only seat.',
            },
            { title: 'Organizations', detail: 'Group several workspaces under one organization with a single owner.' },
        ],
    },
    {
        id: 'hr',
        image: '/site/hr.jpg',
        width: 2320,
        height: 1600,
        alt: 'The HR workspace showing leave balances and a pending leave request',
        title: 'HR & payroll',
        summary: 'People operations for your organization, switched on when you need them.',
        features: [
            { title: 'Employees and roles', detail: 'Invite employees, set job titles and appoint HR admins.' },
            {
                title: 'Shifts and roster',
                detail: 'Define shifts, roster people by day and publish — with clash checks against leave and other shifts.',
            },
            { title: 'Attendance', detail: 'Clock in and out, with an audited correction trail for HR admins.' },
            {
                title: 'Leave management',
                detail: 'Leave policies per year, balances with carry-over, requests and approvals.',
            },
            { title: 'Documents', detail: 'Share contracts and payslips privately with each employee.' },
            {
                title: 'Payroll and payslips',
                detail: 'Prepare monthly pay with allowances, bonuses and deductions, publish payslips and export to CSV.',
            },
        ],
    },
    {
        id: 'experience',
        image: '/site/palette.jpg',
        width: 2400,
        height: 1400,
        alt: 'The command palette listing pages, projects and conversations',
        title: 'Made to feel fast',
        summary: 'Small things that add up when you use a tool all day.',
        features: [
            { title: 'Command palette', detail: 'Press ⌘K to jump to any project, conversation or action.' },
            { title: 'Search everything', detail: 'The same palette searches task text and your message history.' },
            { title: 'Light and dark themes', detail: 'Pick one, or follow your system setting.' },
            { title: 'Works on your phone', detail: 'Every screen adapts, from the board to the HR workspace.' },
            {
                title: 'Secure by default',
                detail: 'Password reset by email, rate-limited sign-in and private-by-design HR records.',
            },
        ],
    },
];
