import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import type { TeamPageProps } from '@/types/teams';

export function useLogin() {
    const { invitation } = usePage<TeamPageProps>().props;
    const form = useForm({ email: invitation?.email ?? '', password: '' });

    function updateField(field: keyof typeof form.data, value: string) {
        form.setData(field, value);
        form.clearErrors(field);
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (form.processing) return;
        const errors: Partial<Record<'email' | 'password', string>> = {};
        const email = form.data.email.trim();
        if (!email) errors.email = 'Enter your email address.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
        else if (Array.from(email).length > 255) errors.email = 'Use at most 255 characters.';
        if (!form.data.password) errors.password = 'Enter your password.';
        form.clearErrors();
        if (Object.keys(errors).length) {
            form.setError(errors);
            return;
        }
        form.transform((data) => ({ ...data, email: data.email.trim() }));
        form.post('/login', {
            onFinish: () => form.reset('password'),
        });
    }

    return { ...form, invitation, updateField, submit };
}
