import { useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState, type FormEvent } from 'react';
import type { TeamPageProps } from '@/types/teams';

const initialValues = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    invitation: '',
    workspace_mode: 'individual',
    verification_code: '',
};
type RegisterValues = typeof initialValues;
type Errors = Partial<Record<keyof RegisterValues, string>>;

export const steps = ['Your details', 'Password', 'Verify email'] as const;
const stepFields: (keyof RegisterValues)[][] = [
    ['workspace_mode', 'name', 'email'],
    ['password', 'password_confirmation'],
    ['verification_code', 'invitation'],
];
const resendDelay = 60;

export function useRegister() {
    const { invitation } = usePage<TeamPageProps>().props;
    const form = useForm({ ...initialValues, email: invitation?.email ?? '' });
    const formValue = form.data;
    const [step, setStep] = useState(0);
    const [sendingCode, setSendingCode] = useState(false);
    const [codeEmail, setCodeEmail] = useState('');
    const [resendIn, setResendIn] = useState(0);
    const email = formValue.email.trim().toLowerCase();

    useEffect(() => {
        if (resendIn <= 0) return;
        const timer = window.setTimeout(() => setResendIn(resendIn - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendIn]);

    function updateField(field: keyof RegisterValues, value: string) {
        form.setData(field, value);
        form.clearErrors(field);
    }

    function validate(index: number): Errors {
        const errors: Errors = {};
        if (index === 0) {
            if (!formValue.name.trim()) errors.name = 'Enter your name.';
            else if (Array.from(formValue.name.trim()).length > 255) errors.name = 'Use at most 255 characters.';
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
            else if (Array.from(email).length > 255) errors.email = 'Use at most 255 characters.';
        }
        if (index === 1) {
            if (Array.from(formValue.password).length < 8) errors.password = 'Use at least 8 characters.';
            else if (new TextEncoder().encode(formValue.password).length > 72)
                errors.password = 'Use at most 72 bytes (some characters use more than one byte).';
            if (!formValue.password_confirmation) errors.password_confirmation = 'Confirm your password.';
            else if (formValue.password !== formValue.password_confirmation)
                errors.password_confirmation = 'Passwords do not match.';
        }
        if (index === 2 && !/^[0-9]{6}$/.test(formValue.verification_code.trim()))
            errors.verification_code = 'Enter the six-digit code from the email.';
        return errors;
    }

    async function sendCode() {
        if (sendingCode) return;
        form.clearErrors('verification_code');
        setSendingCode(true);
        try {
            await axios.post('/api/auth/register/code', { email }, { headers: { Accept: 'application/json' } });
            setCodeEmail(email);
            setResendIn(resendDelay);
        } catch (error) {
            form.setError(
                'verification_code',
                axios.isAxiosError(error) && error.response?.status === 429
                    ? 'Too many requests. Wait a minute before trying again.'
                    : 'Could not send the code. Try again.',
            );
        } finally {
            setSendingCode(false);
        }
    }

    function back() {
        setStep(Math.max(0, step - 1));
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (form.processing || sendingCode) return;
        const errors = invitation ? { ...validate(0), ...validate(1) } : validate(step);
        form.clearErrors();
        if (Object.keys(errors).length) {
            form.setError(errors);
            return;
        }
        if (!invitation && step < 2) {
            setStep(step + 1);
            if (step === 1 && codeEmail !== email) {
                form.setData('verification_code', '');
                void sendCode();
            }
            return;
        }
        form.transform((data) => ({
            ...data,
            name: data.name.trim(),
            email: data.email.trim(),
            verification_code: data.verification_code.trim(),
        }));
        form.post('/register', {
            onError: (failed) => {
                const first = stepFields.findIndex((fields) => fields.some((field) => field in failed));
                if (first >= 0 && !invitation) setStep(first);
            },
        });
    }

    return {
        formValue,
        errors: form.errors,
        updateField,
        handleSubmit,
        invitation,
        processing: form.processing,
        step,
        back,
        sendCode,
        sendingCode,
        resendIn,
        email,
    };
}
