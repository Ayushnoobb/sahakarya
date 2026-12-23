import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import type { TeamPageProps } from '@/types/teams';

const initialValues = { name: '', email: '', password: '', password_confirmation: '', invitation: '' };
type RegisterValues = typeof initialValues;
type Errors = Partial<Record<keyof RegisterValues, string>>;

export function useRegister() {
    const { invitation } = usePage<TeamPageProps>().props;
    const form = useForm({ ...initialValues, email: invitation?.email ?? '' });
    const formValue = form.data;
    function updateField(field: keyof RegisterValues, value: string) {
        form.setData(field, value);
        form.clearErrors(field);
    }
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (form.processing) return;
        const nextErrors: Errors = {};
        if (!formValue.name.trim()) nextErrors.name = 'Enter your name.';
        else if (Array.from(formValue.name.trim()).length > 255) nextErrors.name = 'Use at most 255 characters.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValue.email.trim()))
            nextErrors.email = 'Enter a valid email address.';
        if (Array.from(formValue.email.trim()).length > 255) nextErrors.email = 'Use at most 255 characters.';
        if (Array.from(formValue.password).length < 8) nextErrors.password = 'Use at least 8 characters.';
        else if (new TextEncoder().encode(formValue.password).length > 72)
            nextErrors.password = 'Use at most 72 bytes (some characters use more than one byte).';
        if (!formValue.password_confirmation) nextErrors.password_confirmation = 'Confirm your password.';
        else if (formValue.password !== formValue.password_confirmation)
            nextErrors.password_confirmation = 'Passwords do not match.';
        form.clearErrors();
        form.setError(nextErrors);
        if (Object.keys(nextErrors).length) return;
        form.transform((data) => ({ ...data, name: data.name.trim(), email: data.email.trim() }));
        form.post('/register', { onFinish: () => form.reset('password', 'password_confirmation') });
    }

    return { formValue, errors: form.errors, updateField, handleSubmit, invitation, processing: form.processing };
}
