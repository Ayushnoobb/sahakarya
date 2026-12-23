import { Link, router } from '@inertiajs/react';
import { Menu } from '@base-ui/react/menu';
import { CaretUpDown, SignOut, UserCircle } from '@phosphor-icons/react';
import { useState } from 'react';

type User = { name: string; email: string };
export default function ProfileMenu({ user }: { user: User }) {
    const [processing, setProcessing] = useState(false);
    function logout() {
        setProcessing(true);
        router.post('/logout', {}, { onFinish: () => setProcessing(false) });
    }
    return (
        <Menu.Root>
            <Menu.Trigger className="ts-profile-trigger" aria-label="User profile menu" disabled={processing}>
                <span className="ts-avatar">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="ts-profile-label">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                </span>
                <CaretUpDown size={17} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
                <Menu.Positioner side="top" align="start" sideOffset={8} className="ts-profile-positioner">
                    <Menu.Popup className="teamspace ts-profile-popup">
                        <Menu.LinkItem render={<Link href="/profile" />} className="ts-profile-menu-item">
                            <UserCircle size={18} />
                            View profile
                        </Menu.LinkItem>
                        <Menu.Separator className="ts-profile-menu-separator" />
                        <Menu.Item onClick={logout} disabled={processing} className="ts-profile-menu-item">
                            <SignOut size={18} />
                            Log out
                        </Menu.Item>
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    );
}
