import { Link, router, usePage } from '@inertiajs/react';
import { Menu } from '@base-ui/react/menu';
import { CaretUpDown, Shield, SignOut, UserCircle } from '@phosphor-icons/react';
import { useState } from 'react';
import Avatar from '@/components/ui/Avatar';
import { profileMenuItem, profilePopup, profilePositioner } from '@/lib/ui';
import { cn } from '@/lib/utils';
import type { TeamPageProps } from '@/types/teams';

type User = { name: string; email: string };
export default function ProfileMenu({ user }: { user: User }) {
    const { platformAdmin } = usePage<TeamPageProps>().props;
    const [processing, setProcessing] = useState(false);
    function logout() {
        setProcessing(true);
        router.post('/logout', {}, { onFinish: () => setProcessing(false) });
    }
    return (
        <Menu.Root>
            <Menu.Trigger
                className="flex items-center gap-[9px] w-full p-2 rounded-[10px] text-left hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] data-[popup-open]:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] [&>svg]:shrink-0 [&>svg]:text-ink-3"
                aria-label="User profile menu"
                disabled={processing}
            >
                <Avatar name={user.name} />
                <span className="flex-1 min-w-0">
                    <strong className="block overflow-hidden text-[13px] font-semibold text-ellipsis whitespace-nowrap">
                        {user.name}
                    </strong>
                    <span className="block overflow-hidden text-ink-3 text-[11.5px] text-ellipsis whitespace-nowrap">
                        {user.email}
                    </span>
                </span>
                <CaretUpDown size={17} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner side="top" align="start" sideOffset={8} className={profilePositioner}>
                    <Menu.Popup className={cn('teamspace', profilePopup)}>
                        <Menu.LinkItem render={<Link href="/profile" />} className={profileMenuItem}>
                            <UserCircle size={18} />
                            View profile
                        </Menu.LinkItem>
                        {platformAdmin && (
                            <Menu.LinkItem render={<Link href="/platform-admin/organizations" />} className={profileMenuItem}>
                                <Shield size={18} />
                                Sahakarya admin
                            </Menu.LinkItem>
                        )}
                        <Menu.Separator className="h-px my-1 mx-[5px] bg-line" />
                        <Menu.Item onClick={logout} disabled={processing} className={profileMenuItem}>
                            <SignOut size={18} />
                            Log out
                        </Menu.Item>
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
